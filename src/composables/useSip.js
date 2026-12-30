// [Composition API]
import { ref, shallowRef, computed } from 'vue';
import { UserAgent, Registerer, RegistererState, Inviter, SessionState } from 'sip.js';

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

export const CONSULT_STATUS = {
  IDLE:        'Idle',
  DIALING:     'Dialing',
  ESTABLISHED: 'Established',
};

function holdSdpModifier(description) {
  if (!description || typeof description.sdp !== 'string') {
    return Promise.resolve(description);
  }
  const sdp = description.sdp
    .replace(/a=sendrecv/g, 'a=sendonly')
    .replace(/a=recvonly/g, 'a=inactive');
  return Promise.resolve({ ...description, sdp });
}

function unholdSdpModifier(description) {
  if (!description || typeof description.sdp !== 'string') {
    return Promise.resolve(description);
  }
  const sdp = description.sdp
    .replace(/a=sendonly/g, 'a=sendrecv')
    .replace(/a=inactive/g, 'a=sendrecv');
  return Promise.resolve({ ...description, sdp });
}

const EXTENSION_STORAGE_KEY = 'simple_cti_extension';
const EXTENSION_PATTERN = /^[0-9A-Za-z_-]{1,32}$/;

function extractExtensionFromUri(uri) {
  if (!uri || typeof uri !== 'string') return '';
  const cleaned = uri.replace(/^sip:/i, '');
  const atIdx = cleaned.indexOf('@');
  return atIdx > 0 ? cleaned.slice(0, atIdx) : '';
}

function extractDomainFromUri(uri) {
  if (!uri || typeof uri !== 'string') return '';
  const cleaned = uri.replace(/^sip:/i, '');
  const atIdx = cleaned.indexOf('@');
  return atIdx > 0 ? cleaned.slice(atIdx + 1) : '';
}

function resolveInitialExtension(defaultExt) {
  if (typeof window !== 'undefined') {
    try {
      const urlExt = new URLSearchParams(window.location.search).get('ext');
      if (urlExt && EXTENSION_PATTERN.test(urlExt.trim())) {
        return urlExt.trim();
      }
      const saved = window.sessionStorage?.getItem(EXTENSION_STORAGE_KEY);
      if (saved && EXTENSION_PATTERN.test(saved.trim())) {
        return saved.trim();
      }
    } catch (e) {
      // sessionStorage 접근 불가 환경 무시
    }
  }
  return defaultExt;
}

function buildFallbackExtensions(activeExt) {
  const raw = process.env.VUE_APP_SIP_EXTENSIONS || '5005,5006,5099';
  const list = raw
    .split(',')
    .map(s => s.trim())
    .filter(s => EXTENSION_PATTERN.test(s));
  if (activeExt && !list.includes(activeExt)) {
    list.unshift(activeExt);
  }
  return list.map(ext => ({
    extension: ext,
    role: ext === '5099' ? 'SUPERVISOR' : 'AGENT'
  }));
}

/**
 * SIP UA 초기화, 등록, 발신·수신·종료, 음소거, 보류, Attended 호 전환, 3자 통화, 내선 전환을 담당하는 composable입니다.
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
  const userAgent          = shallowRef(null);
  const registerer         = shallowRef(null);
  const session            = shallowRef(null);
  const callStatus         = ref(CALL_STATUS.IDLE); // CALL_STATUS 상수 참조
  const sipError           = ref('');               // 인라인 오류 안내 메시지
  const incomingInvitation = shallowRef(null);             // 수신 대기 중인 초대 객체
  const audioPlaybackBlocked = ref(false);
  const isAnswering = ref(false);
  const isRegistered = ref(false);
  const remoteCaller = ref('');
  const isMuted            = ref(false);            // 로컬 마이크 음소거 여부
  const isOnHold           = ref(false);            // 1차 통화 보류 여부
  const isHoldPending      = ref(false);            // 보류/재개 요청 처리 중 여부
  const consultSession     = shallowRef(null);      // Attended Transfer 협의용 2차 SIP 세션
  const consultStatus      = ref(CONSULT_STATUS.IDLE);
  const consultTarget      = ref('');
  const conferenceRoom     = ref('');
  const isCallControlBusy  = ref(false);

  // SIP 및 CTI 환경 설정: process.env는 이 파일에서 중앙 관리합니다.
  const defaultAccount =
    process.env.VUE_APP_AGENT_ACCOUNT ||
    extractExtensionFromUri(process.env.VUE_APP_SIP_URI) ||
    '5005';

  const sipConfig = {
    server:       process.env.VUE_APP_SIP_SERVER,
    uri:          process.env.VUE_APP_SIP_URI,
    password:     process.env.VUE_APP_SIP_PASSWORD,
    displayName:  process.env.VUE_APP_SIP_DISPLAY_NAME,
    ctiMode:      process.env.VUE_APP_CTI_MODE || '',
    agentAccount: defaultAccount,
  };

  const activeExtension = ref(resolveInitialExtension(defaultAccount));
  const availableExtensions = ref(buildFallbackExtensions(activeExtension.value));

  // ==================== Computed ====================

  /** 통화 진행 중 여부 (InCall | Ringing | Dialing) */
  const isInProgress = computed(() =>
    [CALL_STATUS.IN_CALL, CALL_STATUS.RINGING, CALL_STATUS.DIALING].includes(callStatus.value)
  );

  /** 수신 전화 발신자 표시 번호 */
  const incomingCaller = computed(() =>
    incomingInvitation.value?.remoteIdentity?.uri?.user || '알 수 없는 번호'
  );

  // ==================== 내선 관리 ====================

  function resolveEffectiveSipUri() {
    const domain = extractDomainFromUri(sipConfig.uri);
    const ext = activeExtension.value || extractExtensionFromUri(sipConfig.uri);
    if (ext && domain) {
      return `sip:${ext}@${domain}`;
    }
    return sipConfig.uri;
  }

  /** 백엔드(/api/extensions)에서 관리 내선 목록을 불러옵니다. 실패 시 기본 목록을 유지합니다. */
  async function loadExtensions() {
    try {
      const base = process.env.VUE_APP_API_BASE_URL || '';
      const response = await fetch(`${base}/api/extensions`);
      if (!response.ok) return;
      const data = await response.json();
      if (!Array.isArray(data) || data.length === 0) return;

      const normalized = data
        .filter(item => item && EXTENSION_PATTERN.test(String(item.extension || '')))
        .map(item => ({
          extension: String(item.extension),
          role: item.role || 'AGENT'
        }));
      if (normalized.length === 0) return;

      if (!normalized.some(item => item.extension === activeExtension.value)) {
        normalized.unshift({ extension: activeExtension.value, role: 'AGENT' });
      }
      availableExtensions.value = normalized;
    } catch (e) {
      // 백엔드 미응답 시 기본 내선 목록 유지
    }
  }

  /** 현재 브라우저 탭의 활성 SIP 내선을 전환하고 재등록합니다. */
  async function switchExtension(nextExtension) {
    const trimmed = String(nextExtension || '').trim();
    if (!EXTENSION_PATTERN.test(trimmed)) {
      sipError.value = '유효하지 않은 내선 번호입니다.';
      return false;
    }
    if (isInProgress.value) {
      sipError.value = '통화 중에는 내선을 변경할 수 없습니다.';
      return false;
    }
    if (trimmed === activeExtension.value && isRegistered.value) {
      return true;
    }

    activeExtension.value = trimmed;
    sipConfig.agentAccount = trimmed;
    const domain = extractDomainFromUri(sipConfig.uri);
    if (domain) {
      sipConfig.uri = `sip:${trimmed}@${domain}`;
    }

    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage?.setItem(EXTENSION_STORAGE_KEY, trimmed);
        const url = new URL(window.location.href);
        url.searchParams.set('ext', trimmed);
        window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
      } catch (e) {
        // jsdom/제한된 브라우저 환경 무시
      }
    }

    await reconnectSip();
    return true;
  }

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

    const effectiveUri = resolveEffectiveSipUri();
    const uri = UserAgent.makeURI(effectiveUri);
    if (!uri) {
      sipError.value = 'SIP URI 설정이 올바르지 않습니다. .env 설정을 확인해주세요.';
      callStatus.value = CALL_STATUS.IDLE;
      console.error('Invalid URI');
      return;
    }

    const displayName =
      activeExtension.value === defaultAccount && sipConfig.displayName
        ? sipConfig.displayName
        : activeExtension.value;

    userAgent.value = new UserAgent({
      uri,
      transportOptions,
      authorizationUsername: uri.user || activeExtension.value,
      authorizationPassword: sipConfig.password,
      displayName,
      delegate: {
        onDisconnect: () => {
          isRegistered.value = false;
          sipError.value = 'SIP 연결이 끊어졌습니다. 통화 종료 후 재연결해주세요.';
          if (!session.value) callStatus.value = CALL_STATUS.IDLE;
        },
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
      registerer.value.stateChange.addListener(state => {
        isRegistered.value = state === RegistererState.Registered;
        if (!session.value) {
          callStatus.value = isRegistered.value ? CALL_STATUS.REGISTERED : CALL_STATUS.IDLE;
        }
        if (state === RegistererState.Unregistered) sipError.value = '내선 등록이 해제되었습니다. 재연결해주세요.';
      });
      await registerer.value.register({ requestDelegate: {
        onReject: () => {
          isRegistered.value = false;
          if (!session.value) callStatus.value = CALL_STATUS.IDLE;
          sipError.value = '내선 등록이 거절되었습니다. 계정과 연결 설정을 확인해주세요.';
        }
      } });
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
  function readyStatus() {
    return isRegistered.value ? CALL_STATUS.REGISTERED : CALL_STATUS.IDLE;
  }

  function handleIncomingCall(invitation) {
    if (session.value) {
      invitation.reject({ statusCode: 486 }).catch(error => console.warn('통화 중 거절 실패', error));
      return;
    }
    session.value = invitation;
    incomingInvitation.value = invitation;
    remoteCaller.value = invitation.remoteIdentity?.uri?.user || '알 수 없는 번호';
    setupSessionDelegate(invitation);
    callStatus.value = CALL_STATUS.RINGING;
  }

  async function acceptIncomingCall() {
    const invitation = incomingInvitation.value;
    if (!invitation || isAnswering.value) return;
    isAnswering.value = true;
    sipError.value = '';
    try {
      await invitation.accept({
        sessionDescriptionHandlerOptions: { constraints: { audio: true, video: false } }
      });
      // 연결 상태는 SIP Established 이벤트에서만 변경합니다.
    } catch (error) {
      if (session.value === invitation) {
        sipError.value = '전화를 받지 못했습니다. 마이크 연결과 브라우저 권한을 확인해주세요.';
        try { await invitation.reject({ statusCode: 480 }); } catch (e) { /* 이미 종료됨 */ }
        if (session.value === invitation) {
          clearRemoteAudio();
          stopCallTimer();
          session.value = null;
          incomingInvitation.value = null;
          remoteCaller.value = '';
          callStatus.value = readyStatus();
        }
      }
    } finally {
      if (!session.value || session.value === invitation) isAnswering.value = false;
    }
  }

  async function rejectIncomingCall() {
    const invitation = incomingInvitation.value;
    if (!invitation || isAnswering.value) return;
    try {
      await invitation.reject({ statusCode: 486 });
    } catch (error) {
      sipError.value = '수신 거절에 실패했습니다. 다시 시도해주세요.';
      return;
    }
    if (session.value === invitation) {
      incomingInvitation.value = null;
      session.value = null;
      remoteCaller.value = '';
      callStatus.value = readyStatus();
    }
  }

  function clearRemoteAudio() {
    audioPlaybackBlocked.value = false;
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
      if (audio.srcObject === stream) {
        audioPlaybackBlocked.value = true;
        console.warn('오디오 재생 중단:', error);
      }
    });
  }

  async function resumeRemoteAudio() {
    try {
      await remoteAudioRef?.value?.play();
      audioPlaybackBlocked.value = false;
    } catch (error) {
      sipError.value = '상대방 음성을 재생하지 못했습니다. 브라우저의 소리 설정을 확인해주세요.';
    }
  }

  /** 지정한 세션의 로컬 송신 오디오 트랙 활성 여부를 제어합니다. */
  function setLocalAudioEnabled(sess, enabled) {
    const pc = sess?.sessionDescriptionHandler?.peerConnection;
    if (pc && typeof pc.getSenders === 'function') {
      pc.getSenders().forEach(sender => {
        if (sender.track && sender.track.kind === 'audio') {
          sender.track.enabled = enabled;
        }
      });
    }
  }

  /** 로컬 송신 오디오 트랙 음소거 상태를 전환합니다. */
  function toggleMute() {
    const nextMuted = !isMuted.value;
    const activeSess = consultSession.value || session.value;
    setLocalAudioEnabled(activeSess, !nextMuted && (activeSess === consultSession.value || !isOnHold.value));
    isMuted.value = nextMuted;
  }

  /** 1차 통화의 보류(Hold) 상태를 설정합니다 (SIP re-INVITE + 로컬 미디어 제어). */
  async function setHold(hold) {
    if (!session.value || callStatus.value !== CALL_STATUS.IN_CALL) return false;
    if (isOnHold.value === hold) return true;
    if (isHoldPending.value) return false;

    isHoldPending.value = true;
    sipError.value = '';
    try {
      if (typeof session.value.invite === 'function') {
        await session.value.invite({
          sessionDescriptionHandlerModifiers: [hold ? holdSdpModifier : unholdSdpModifier]
        });
      }
      setLocalAudioEnabled(session.value, !hold && !isMuted.value);
      isOnHold.value = hold;
      return true;
    } catch (error) {
      console.error('통화 보류/재개 실패', error);
      sipError.value = hold
        ? '통화 보류 요청에 실패했습니다.'
        : '통화 보류 해제(재개)에 실패했습니다.';
      return false;
    } finally {
      isHoldPending.value = false;
    }
  }

  /** 통화 보류/재개를 전환합니다. */
  async function toggleHold() {
    if (consultStatus.value !== CONSULT_STATUS.IDLE && isOnHold.value) {
      sipError.value = '협의 통화를 종료하거나 취소한 뒤 보류를 해제해주세요.';
      return false;
    }
    return setHold(!isOnHold.value);
  }

  /** 협의 세션만 안전하게 종료·정리합니다. */
  async function terminateConsultSession() {
    const consult = consultSession.value;
    consultSession.value = null;
    consultStatus.value = CONSULT_STATUS.IDLE;
    consultTarget.value = '';
    if (!consult) return;
    try {
      const state = consult.state;
      if (state === SessionState.Terminated || state === SessionState.Terminating) return;
      if (consult instanceof Inviter && state === SessionState.Establishing && typeof consult.cancel === 'function') {
        await consult.cancel();
      } else if (typeof consult.bye === 'function') {
        await consult.bye();
      }
    } catch (e) {
      console.warn('협의 세션 종료 오류:', e);
    }
  }

  function setupConsultDelegate(consult) {
    consult.stateChange.addListener((newState) => {
      if (consultSession.value !== consult) return;
      if (newState === SessionState.Established) {
        consultStatus.value = CONSULT_STATUS.ESTABLISHED;
        attachRemoteAudio(consult.sessionDescriptionHandler);
      } else if (newState === SessionState.Terminated) {
        consultSession.value = null;
        consultStatus.value = CONSULT_STATUS.IDLE;
        consultTarget.value = '';
        if (session.value) {
          attachRemoteAudio(session.value.sessionDescriptionHandler);
        } else {
          clearRemoteAudio();
        }
      }
    });

    consult.delegate = {
      onSessionDescriptionHandler: (sdh) => {
        if (consultSession.value === consult) attachRemoteAudio(sdh);
      }
    };
  }

  /**
   * 협의 전환(Attended Transfer) 1단계: 현재 통화를 보류하고 대상 번호로 협의 발신을 시작합니다.
   */
  async function startAttendedTransfer(targetNumber) {
    sipError.value = '';
    if (!session.value || callStatus.value !== CALL_STATUS.IN_CALL) {
      sipError.value = '진행 중인 통화가 있을 때만 호 전환을 시작할 수 있습니다.';
      return false;
    }
    if (consultSession.value) {
      sipError.value = '이미 협의 통화가 진행 중입니다.';
      return false;
    }
    const trimmed = String(targetNumber || '').trim();
    if (!trimmed) {
      sipError.value = '전환할 대상 내선 또는 번호를 입력해주세요.';
      return false;
    }
    if (trimmed === activeExtension.value) {
      sipError.value = '현재 사용 중인 내선으로는 전환할 수 없습니다.';
      return false;
    }

    const domain = extractDomainFromUri(sipConfig.uri);
    const targetURI = UserAgent.makeURI(`sip:${trimmed}@${domain}`);
    if (!targetURI) {
      sipError.value = '유효하지 않은 전환 대상 번호입니다.';
      return false;
    }

    isCallControlBusy.value = true;
    try {
      if (!isOnHold.value) {
        const held = await setHold(true);
        if (!held) return false;
      }

      const consult = new Inviter(userAgent.value, targetURI);
      consultSession.value = consult;
      consultTarget.value = trimmed;
      consultStatus.value = CONSULT_STATUS.DIALING;
      setupConsultDelegate(consult);

      await consult.invite({
        sessionDescriptionHandlerOptions: {
          constraints: { audio: true, video: false }
        }
      });
      return true;
    } catch (error) {
      console.error('협의 전환 발신 실패', error);
      consultSession.value = null;
      consultStatus.value = CONSULT_STATUS.IDLE;
      consultTarget.value = '';
      sipError.value = '협의 대상 발신에 실패했습니다. 기존 통화를 재개합니다.';
      await setHold(false);
      return false;
    } finally {
      isCallControlBusy.value = false;
    }
  }

  /**
   * 협의 전환(Attended Transfer) 2단계: 고객과 협의 대상을 연결하고 전환을 완료합니다.
   * SIP REFER(Replaces)를 우선 수행하고, 미지원/오류 시 AMI Bridge API로 폴백합니다.
   */
  async function completeAttendedTransfer() {
    sipError.value = '';
    if (!session.value || !consultSession.value || consultStatus.value !== CONSULT_STATUS.ESTABLISHED) {
      sipError.value = '협의 대상과 통화가 연결된 상태에서 전환을 완료할 수 있습니다.';
      return false;
    }

    isCallControlBusy.value = true;
    try {
      if (typeof session.value.refer === 'function') {
        await session.value.refer(consultSession.value);
        return true;
      }
      const base = process.env.VUE_APP_API_BASE_URL || '';
      const res = await fetch(
        `${base}/api/calls/transfer/attended/complete?extension=${encodeURIComponent(activeExtension.value)}`,
        { method: 'POST' }
      );
      if (!res.ok) throw new Error('AMI attended transfer failed');
      return true;
    } catch (error) {
      console.error('협의 전환 완료 실패', error);
      sipError.value = '호 전환 완료에 실패했습니다. 대상 상태를 확인해주세요.';
      return false;
    } finally {
      isCallControlBusy.value = false;
    }
  }

  /**
   * 협의 전환 취소: 협의 통화를 종료하고 보류 중이던 기존 통화를 재개합니다.
   */
  async function cancelAttendedTransfer() {
    sipError.value = '';
    isCallControlBusy.value = true;
    try {
      await terminateConsultSession();
      if (session.value) {
        attachRemoteAudio(session.value.sessionDescriptionHandler);
        if (isOnHold.value) {
          await setHold(false);
        }
      }
      return true;
    } finally {
      isCallControlBusy.value = false;
    }
  }

  /**
   * 3자 통화(ConfBridge) 시작 또는 기존 회의실에 추가 참가자를 초대합니다.
   */
  async function startConference(inviteNumber) {
    sipError.value = '';
    if (!session.value || callStatus.value !== CALL_STATUS.IN_CALL) {
      sipError.value = '통화 중일 때만 3자 통화를 시작할 수 있습니다.';
      return false;
    }
    const trimmed = String(inviteNumber || '').trim();
    if (!/^[0-9]{1,20}$/.test(trimmed)) {
      sipError.value = '초대할 숫자 내선 또는 전화번호를 입력해주세요.';
      return false;
    }
    if (trimmed === activeExtension.value) {
      sipError.value = '현재 내선 번호는 초대할 수 없습니다.';
      return false;
    }

    isCallControlBusy.value = true;
    try {
      if (isOnHold.value) {
        await setHold(false);
      }
      const base = process.env.VUE_APP_API_BASE_URL || '';
      const params = new URLSearchParams({
        extension: activeExtension.value,
        inviteNumber: trimmed
      });
      const res = await fetch(`${base}/api/calls/conference?${params.toString()}`, { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        sipError.value = data.message || '3자 통화 초대에 실패했습니다.';
        return false;
      }
      conferenceRoom.value = data.roomId || conferenceRoom.value;
      return true;
    } catch (error) {
      console.error('3자 통화 초대 실패', error);
      sipError.value = '3자 통화 요청 중 오류가 발생했습니다.';
      return false;
    } finally {
      isCallControlBusy.value = false;
    }
  }

  /**
   * 진행 중인 협의 통화(보류 고객 + 협의 상대 + 본인)를 3자 통화(ConfBridge)로 합칩니다.
   */
  async function mergeToConference() {
    sipError.value = '';
    if (!session.value || !consultSession.value || consultStatus.value !== CONSULT_STATUS.ESTABLISHED) {
      sipError.value = '협의 통화가 연결된 상태에서 3자 통화로 합칠 수 있습니다.';
      return false;
    }

    isCallControlBusy.value = true;
    try {
      const base = process.env.VUE_APP_API_BASE_URL || '';
      const res = await fetch(
        `${base}/api/calls/conference/merge?extension=${encodeURIComponent(activeExtension.value)}`,
        { method: 'POST' }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        sipError.value = data.message || '3자 통화 병합에 실패했습니다.';
        return false;
      }

      // 백엔드가 비보류(활성) 협의 채널을 회의실에 유지하므로, consultSession을 주 세션으로 승격합니다.
      const promoted = consultSession.value;
      const oldHeld = session.value;
      consultSession.value = null;
      consultStatus.value = CONSULT_STATUS.IDLE;
      consultTarget.value = '';
      isOnHold.value = false;
      conferenceRoom.value = data.roomId || '';

      session.value = promoted;
      setupSessionDelegate(promoted);
      attachRemoteAudio(promoted.sessionDescriptionHandler);

      if (oldHeld && typeof oldHeld.bye === 'function') {
        oldHeld.bye().catch(() => { /* Asterisk가 이미 종료한 경우 무시 */ });
      }
      return true;
    } catch (error) {
      console.error('3자 통화 병합 실패', error);
      sipError.value = '3자 통화 병합 중 오류가 발생했습니다.';
      return false;
    } finally {
      isCallControlBusy.value = false;
    }
  }

  /** 회의실에서 특정 참가자 채널을 퇴장시킵니다. */
  async function kickConferenceParticipant(channel, roomIdOverride = '') {
    const room = roomIdOverride || conferenceRoom.value;
    if (!room || !channel) return false;
    try {
      const base = process.env.VUE_APP_API_BASE_URL || '';
      const params = new URLSearchParams({ roomId: room, channel });
      const res = await fetch(`${base}/api/calls/conference/kick?${params.toString()}`, { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        sipError.value = data.message || '참가자 퇴장에 실패했습니다.';
        return false;
      }
      return true;
    } catch (error) {
      sipError.value = '참가자 퇴장 요청 중 오류가 발생했습니다.';
      return false;
    }
  }

  /**
   * 세션 상태 변화 리스너와 오디오 스트림 설정을 등록합니다.
   * @param {Object} sess - SIP 세션 객체
   */
  function setupSessionDelegate(sess) {
    sess.stateChange.addListener((newState) => {
      if (session.value !== sess) return;
      if (newState === SessionState.Established) {
        incomingInvitation.value = null;
        callStatus.value = CALL_STATUS.IN_CALL;
        isMuted.value = false;
        isOnHold.value = false;
        attachRemoteAudio(sess.sessionDescriptionHandler);
        startCallTimer(); // 통화 연결 시 타이머 시작
      } else if (newState === SessionState.Terminated) {
        // 협의 통화가 이미 연결된 상태에서 1차(고객) 통화가 먼저 끊기면 협의 세션을 주 세션으로 승격
        if (consultSession.value && consultStatus.value === CONSULT_STATUS.ESTABLISHED) {
          const promoted = consultSession.value;
          const promotedTarget = consultTarget.value;
          consultSession.value = null;
          consultStatus.value = CONSULT_STATUS.IDLE;
          consultTarget.value = '';
          isOnHold.value = false;
          session.value = promoted;
          remoteCaller.value = promotedTarget;
          setupSessionDelegate(promoted);
          attachRemoteAudio(promoted.sessionDescriptionHandler);
          return;
        }
        isAnswering.value = false;
        clearRemoteAudio();
        stopCallTimer(); // 통화 종료 시 타이머 정지
        isMuted.value = false;
        isOnHold.value = false;
        conferenceRoom.value = '';
        incomingInvitation.value = null;
        session.value = null;
        remoteCaller.value = '';
        callStatus.value = readyStatus();
      }
    });

    sess.delegate = {
      onSessionDescriptionHandler: (sdh) => {
        if (session.value === sess && !consultSession.value) attachRemoteAudio(sdh);
      }
    };
  }

  /** 발신 통화를 시작합니다. */
  async function dial(targetNumber, recordingEnabled = false) {
    sipError.value = '';
    if (session.value) {
      sipError.value = '진행 중인 통화를 먼저 종료해주세요.';
      return false;
    }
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
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks?.().forEach(track => track.stop());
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
      callStatus.value = readyStatus();
      return false;
    }
  }

  /** 통화를 종료합니다. */
  async function hangup() {
    if (incomingInvitation.value) {
      await rejectIncomingCall();
      return;
    }
    if (consultSession.value) {
      await terminateConsultSession();
    }
    if (!session.value) return;

    clearRemoteAudio();
    const state = session.value.state;

    if (state && (state === SessionState.Terminated || state === SessionState.Terminating)) {
      session.value = null;
      incomingInvitation.value = null;
      isMuted.value = false;
      isOnHold.value = false;
      conferenceRoom.value = '';
      callStatus.value = readyStatus();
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
      // 고객 채널이 남아있는 경우를 대비해 현재 내선 기준으로 AMI HangupAction 추가 전송
      const base = process.env.VUE_APP_API_BASE_URL || '';
      const extQuery = activeExtension.value ? `?extension=${encodeURIComponent(activeExtension.value)}` : '';
      fetch(`${base}/api/hangup${extQuery}`, { method: 'POST' }).catch(err => console.warn('AMI hangup 요청 오류:', err));
      stopCallTimer();
      isMuted.value = false;
      isOnHold.value = false;
      conferenceRoom.value = '';
      remoteCaller.value = '';
      incomingInvitation.value = null;
      session.value = null;
      callStatus.value = readyStatus();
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
    await terminateConsultSession();
    clearRemoteAudio();
    stopCallTimer();
    isMuted.value = false;
    isOnHold.value = false;
    conferenceRoom.value = '';
    isRegistered.value = false;
    incomingInvitation.value = null;
    session.value = null;
    remoteCaller.value = '';
    callStatus.value = CALL_STATUS.IDLE;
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
    remoteCaller,
    isAnswering,
    audioPlaybackBlocked,
    resumeRemoteAudio,
    isMuted,
    isOnHold,
    isHoldPending,
    consultStatus,
    consultTarget,
    conferenceRoom,
    isCallControlBusy,
    sipConfig,
    activeExtension,
    availableExtensions,
    loadExtensions,
    switchExtension,
    initSip,
    reconnectSip,
    destroySip,
    clearSipError,
    dial,
    hangup,
    acceptIncomingCall,
    rejectIncomingCall,
    toggleMute,
    setHold,
    toggleHold,
    startAttendedTransfer,
    completeAttendedTransfer,
    cancelAttendedTransfer,
    startConference,
    mergeToConference,
    kickConferenceParticipant,
    formattedElapsed,
    startCallTimer,
    stopCallTimer,
    getSipBadgeClass,
    getSipStatusLabel
  };
}
