// [Composition API]
import { ref, computed } from 'vue';
import { UserAgent, Registerer, Inviter, SessionState } from 'sip.js';

/**
 * callStatus가 가질 수 있는 상태 상수입니다.
 * 모든 컴포넌트와 composable에서 이 상수를 통해 상태를 참조합니다.
 */
export const CALL_STATUS = {
  IDLE:        'Idle',
  REGISTERING: 'Registering',
  REGISTERED:  'Registered',
  RINGING:     'Ringing',
  DIALING:     'Dialing',
  IN_CALL:     'InCall',
};

/**
 * SIP UA 초기화, 등록, 발신·수신·종료, 음소거, 통화 타이머를 담당하는 composable입니다.
 *
 * @param {import('vue').Ref<HTMLAudioElement|null>} remoteAudioRef - 원격 오디오 재생 DOM ref
 * @param {Function} logConnector - SIP.js logConnector 콜백 (useSipLog의 handleSipLogConnector)
 * @returns {Object} SIP 상태 및 조작 함수
 */
export function useSip(remoteAudioRef, logConnector) {
  // ==================== 상태 ====================

  // 통화 시간 타이머
  const timer          = ref(null); // setInterval 핸들러 (clearInterval 용)
  const elapsedSeconds = ref(0);    // 경과 초

  // SIP / WebRTC 상태
  const userAgent          = ref(null);
  const registerer         = ref(null);
  const session            = ref(null);
  const callStatus         = ref(CALL_STATUS.IDLE); // CALL_STATUS 상수 참조
  const sipError           = ref('');               // 인라인 오류 안내 메시지
  const incomingInvitation = ref(null);             // 수신 대기 중인 초대 객체
  const isMuted            = ref(false);            // 로컬 마이크 음소거 여부

  // SIP 및 CTI 환경 설정: process.env는 이 파일에서 중앙 관리합니다.
  const sipConfig = {
    server:       process.env.VUE_APP_SIP_SERVER,
    uri:          process.env.VUE_APP_SIP_URI,
    password:     process.env.VUE_APP_SIP_PASSWORD,
    displayName:  process.env.VUE_APP_SIP_DISPLAY_NAME,
    ctiMode:      process.env.VUE_APP_CTI_MODE || '',
    agentAccount: process.env.VUE_APP_AGENT_ACCOUNT || '5005',
  };

  // ==================== Computed ====================

  /** 통화 진행 중 여부 (InCall | Ringing | Dialing) */
  const isInProgress = computed(() =>
    [CALL_STATUS.IN_CALL, CALL_STATUS.RINGING, CALL_STATUS.DIALING].includes(callStatus.value)
  );

  /** 수신 전화 발신자 표시 번호 */
  const incomingCaller = computed(() =>
    incomingInvitation.value?.remoteIdentity?.uri?.user || '알 수 없는 번호'
  );

  // ==================== 타이머 ====================

  /** 통화 타이머를 시작합니다. (SessionState.Established 시 호출) */
  function startCallTimer() {
    clearInterval(timer.value);
    elapsedSeconds.value = 0;
    timer.value = setInterval(() => { elapsedSeconds.value++; }, 1000);
  }

  /** 통화 타이머를 정지하고 초기화합니다. */
  function stopCallTimer() {
    clearInterval(timer.value);
    timer.value = null;
    elapsedSeconds.value = 0;
  }

  /**
   * 경과 초를 MM:SS 형식으로 변환합니다.
   * @returns {string} "MM:SS" 형식의 시간 문자열
   */
  function formattedElapsed() {
    const m = Math.floor(elapsedSeconds.value / 60).toString().padStart(2, '0');
    const s = (elapsedSeconds.value % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }

  /** 오류 배너를 닫습니다. */
  function clearSipError() {
    sipError.value = '';
  }

  // ==================== SIP 초기화 ====================

  /**
   * SIP UserAgent를 초기화하고 서버에 등록합니다.
   * logConnector 옵션으로 SIP 내부 로그를 수집하고,
   * transportOptions.traceSip: true 로 WebSocket raw 메시지를 로거로 라우팅합니다.
   */
  async function initSip() {
    sipError.value = '';
    const transportOptions = {
      server: sipConfig.server,
      traceSip: true
    };

    const uri = UserAgent.makeURI(sipConfig.uri);
    if (!uri) {
      sipError.value = 'SIP URI 설정이 올바르지 않습니다. .env 설정을 확인해주세요.';
      callStatus.value = CALL_STATUS.IDLE;
      console.error('Invalid URI');
      return;
    }

    userAgent.value = new UserAgent({
      uri,
      transportOptions,
      authorizationUsername: uri.user,
      authorizationPassword: sipConfig.password,
      displayName: sipConfig.displayName,
      delegate: {
        onInvite: (invitation) => {
          handleIncomingCall(invitation);
        }
      },
      logConnector: logConnector || null
    });

    try {
      callStatus.value = CALL_STATUS.REGISTERING;
      await userAgent.value.start();

      registerer.value = new Registerer(userAgent.value);
      await registerer.value.register();
      callStatus.value = CALL_STATUS.REGISTERED;
    } catch (error) {
      console.error('UserAgent 시작 또는 등록 실패', error);
      sipError.value = 'SIP 서버 등록에 실패했습니다. WebSocket 서버 상태와 계정을 확인한 뒤 재연결해주세요.';
      callStatus.value = CALL_STATUS.IDLE;
    }
  }

  /** 기존 세션을 정리한 뒤 SIP 서버에 재등록합니다. */
  async function reconnectSip() {
    await destroySip();
    await initSip();
  }

  // ==================== 통화 처리 ====================

  /**
   * 수신 전화를 인라인 상태로 보관합니다. (window.confirm 차단 팝업 대체)
   * @param {Object} invitation - SIP 초대 객체
   */
  function handleIncomingCall(invitation) {
    session.value = invitation;
    incomingInvitation.value = invitation;
    callStatus.value = CALL_STATUS.RINGING;
  }

  /** 대기 중인 수신 전화를 수락합니다. */
  async function acceptIncomingCall() {
    const invitation = incomingInvitation.value || session.value;
    if (!invitation) return;

    sipError.value = '';
    incomingInvitation.value = null;

    const options = {
      sessionDescriptionHandlerOptions: {
        constraints: { audio: true, video: false }
      }
    };

    try {
      setupSessionDelegate(invitation);
      await invitation.accept(options);
      callStatus.value = CALL_STATUS.IN_CALL;
    } catch (error) {
      console.error('수신 통화 수락 실패', error);
      sipError.value = '수신 통화를 연결하지 못했습니다.';
      session.value = null;
      callStatus.value = CALL_STATUS.REGISTERED;
    }
  }

  /** 대기 중인 수신 전화를 거절합니다. */
  async function rejectIncomingCall() {
    const invitation = incomingInvitation.value || session.value;
    incomingInvitation.value = null;
    if (invitation && typeof invitation.reject === 'function') {
      try {
        await invitation.reject();
      } catch (e) {
        console.warn('수신 거절 오류:', e);
      }
    }
    session.value = null;
    callStatus.value = CALL_STATUS.REGISTERED;
  }

  function clearRemoteAudio() {
    const audio = remoteAudioRef?.value;
    if (!audio?.srcObject) return;
    audio.pause();
    audio.srcObject = null;
  }

  function attachRemoteAudio(sdh) {
    const audio = remoteAudioRef?.value;
    // SIP.js가 SDP 협상 후 도착하는 트랙을 이 스트림에 추가한다.
    const stream = sdh?.remoteMediaStream;
    if (!audio || !stream || audio.srcObject === stream) return;
    audio.srcObject = stream;
    audio.play().catch(error => {
      if (audio.srcObject === stream) console.warn('오디오 재생 중단:', error);
    });
  }

  /** 로컬 송신 오디오 트랙 음소거 상태를 전환합니다. */
  function toggleMute() {
    const nextMuted = !isMuted.value;
    const pc = session.value?.sessionDescriptionHandler?.peerConnection;
    if (pc && typeof pc.getSenders === 'function') {
      pc.getSenders().forEach(sender => {
        if (sender.track && sender.track.kind === 'audio') {
          sender.track.enabled = !nextMuted;
        }
      });
    }
    isMuted.value = nextMuted;
  }

  /**
   * 세션 상태 변화 리스너와 오디오 스트림 설정을 등록합니다.
   * @param {Object} sess - SIP 세션 객체
   */
  function setupSessionDelegate(sess) {
    sess.stateChange.addListener((newState) => {
      if (session.value !== sess) return;
      if (newState === SessionState.Established) {
        callStatus.value = CALL_STATUS.IN_CALL;
        isMuted.value = false;
        attachRemoteAudio(sess.sessionDescriptionHandler);
        startCallTimer(); // 통화 연결 시 타이머 시작
      } else if (newState === SessionState.Terminated) {
        clearRemoteAudio();
        stopCallTimer(); // 통화 종료 시 타이머 정지
        isMuted.value = false;
        incomingInvitation.value = null;
        session.value = null;
        callStatus.value = CALL_STATUS.REGISTERED;
      }
    });

    sess.delegate = {
      onSessionDescriptionHandler: (sdh) => {
        if (session.value === sess) attachRemoteAudio(sdh);
      }
    };
  }

  /** 발신 통화를 시작합니다. */
  async function dial(targetNumber, recordingEnabled = false) {
    sipError.value = '';
    const trimmed = String(targetNumber || '').trim();

    if (!trimmed) {
      sipError.value = '발신할 전화번호를 입력해주세요.';
      return false;
    }

    if (!userAgent.value || callStatus.value === CALL_STATUS.IDLE || callStatus.value === CALL_STATUS.REGISTERING) {
      sipError.value = 'SIP이 등록되지 않았습니다. 연결 상태를 확인하거나 재연결해주세요.';
      return false;
    }

    try {
      await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e) {
      if (e.name === 'NotFoundError' || e.name === 'DevicesNotFoundError') {
        sipError.value = '마이크를 찾을 수 없습니다. 오디오 입력 장치를 연결하고 권한을 확인해주세요.';
      } else if (e.name === 'NotAllowedError' || e.name === 'PermissionDeniedError') {
        sipError.value = '마이크 접근이 거부되었습니다. 브라우저 주소창에서 마이크 권한을 허용해주세요.';
      } else {
        sipError.value = `마이크 접근 중 오류가 발생했습니다: ${e.message}`;
      }
      return false;
    }

    const domain = sipConfig.uri ? sipConfig.uri.split('@')[1] : '';
    const targetURI = UserAgent.makeURI(`sip:${trimmed}@${domain}`);
    if (!targetURI) {
      sipError.value = '유효하지 않은 전화번호 형식입니다. 숫자와 *, # 기호만 입력해주세요.';
      return false;
    }

    session.value = new Inviter(userAgent.value, targetURI, {
      extraHeaders: recordingEnabled ? ['X-Record-Call: true'] : []
    });
    setupSessionDelegate(session.value);

    const options = {
      sessionDescriptionHandlerOptions: {
        constraints: { audio: true, video: false }
      }
    };

    try {
      callStatus.value = CALL_STATUS.DIALING;
      await session.value.invite(options);
      return true;
    } catch (error) {
      clearRemoteAudio();
      console.error('발신 실패', error);
      sipError.value = '발신 요청에 실패했습니다. 대상 번호와 PBX 연결 상태를 확인해주세요.';
      session.value = null;
      callStatus.value = CALL_STATUS.REGISTERED;
      return false;
    }
  }

  /** 통화를 종료합니다. */
  async function hangup() {
    if (incomingInvitation.value && !session.value) {
      await rejectIncomingCall();
      return;
    }
    if (!session.value) return;

    clearRemoteAudio();
    const state = session.value.state;

    if (state === SessionState.Terminated || state === SessionState.Terminating) {
      session.value = null;
      incomingInvitation.value = null;
      isMuted.value = false;
      callStatus.value = CALL_STATUS.REGISTERED;
      return;
    }

    try {
      if (session.value instanceof Inviter && state === SessionState.Establishing) {
        await session.value.cancel();
      } else if (typeof session.value.bye === 'function') {
        await session.value.bye();
      } else if (typeof session.value.reject === 'function') {
        await session.value.reject();
      }
    } catch (e) {
      console.warn('통화 종료 오류:', e);
    } finally {
      // 고객 채널이 남아있는 경우를 대비해 AMI HangupAction 추가 전송
      fetch('/api/hangup', { method: 'POST' }).catch(err => console.warn('AMI hangup 요청 오류:', err));
      stopCallTimer();
      isMuted.value = false;
      incomingInvitation.value = null;
      session.value = null;
      callStatus.value = CALL_STATUS.REGISTERED;
    }
  }

  // ==================== UI 헬퍼 ====================

  function getSipBadgeClass(status) {
    switch (status) {
      case CALL_STATUS.REGISTERED:  return 'badge-success';
      case CALL_STATUS.REGISTERING: return 'badge-warning';
      case CALL_STATUS.DIALING:     return 'badge-warning';
      case CALL_STATUS.RINGING:     return 'badge-warning';
      case CALL_STATUS.IN_CALL:     return 'badge-incall';
      case CALL_STATUS.IDLE:
      default:                      return 'badge-offline';
    }
  }

  function getSipStatusLabel(status) {
    switch (status) {
      case CALL_STATUS.IDLE:        return '미연결';
      case CALL_STATUS.REGISTERING: return '등록 중';
      case CALL_STATUS.REGISTERED:  return '연결됨';
      case CALL_STATUS.DIALING:     return '발신 중';
      case CALL_STATUS.RINGING:     return '수신 중';
      case CALL_STATUS.IN_CALL:     return '통화 중';
      default:                      return status;
    }
  }

  // ==================== 정리 ====================

  /** UA 등록 해제 및 정지 (beforeUnmount 시 호출) */
  async function destroySip() {
    clearRemoteAudio();
    stopCallTimer();
    isMuted.value = false;
    incomingInvitation.value = null;
    if (registerer.value) {
      try { await registerer.value.unregister(); } catch (e) { /* 무시 */ }
      registerer.value = null;
    }
    if (userAgent.value) {
      try { await userAgent.value.stop(); } catch (e) { /* 무시 */ }
      userAgent.value = null;
    }
  }

  return {
    callStatus,
    elapsedSeconds,
    isInProgress,
    sipError,
    incomingInvitation,
    incomingCaller,
    isMuted,
    sipConfig,
    initSip,
    reconnectSip,
    destroySip,
    clearSipError,
    dial,
    hangup,
    acceptIncomingCall,
    rejectIncomingCall,
    toggleMute,
    formattedElapsed,
    startCallTimer,
    stopCallTimer,
    getSipBadgeClass,
    getSipStatusLabel
  };
}
