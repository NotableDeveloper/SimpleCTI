// [Composition API]
import { ref, computed, toValue, onUnmounted } from 'vue';

/**
 * Asterisk 채널명(예: PJSIP/5005-00000001)에서 내선/엔드포인트 식별자를 추출합니다.
 */
export function extractChannelExtension(channelName) {
  if (!channelName || typeof channelName !== 'string') return null;
  const slashIdx = channelName.indexOf('/');
  const endpointPart = slashIdx >= 0 ? channelName.slice(slashIdx + 1) : channelName;
  const lastDash = endpointPart.lastIndexOf('-');
  const ext = lastDash > 0 ? endpointPart.slice(0, lastDash) : endpointPart;
  return ext || null;
}

/**
 * Asterisk 채널 실시간 모니터링 composable.
 *
 * 백엔드 SSE(/api/channel-events)에 EventSource로 구독하여
 * 채널 이벤트(NewChannel/Hangup/BridgeEnter/BridgeLeave)를 수신합니다.
 *
 * @param {string|import('vue').Ref<string>|(() => string)} agentAccount - 모니터링 대상 내선 (예: '5005')
 */
export function useChannelMonitor(agentAccount) {
  // ==================== 상태 ====================

  const eventSource = ref(null);
  const sseConnected = ref(false);
  const channelMap = ref({});

  // ==================== Computed ====================

  /** 현재 모니터링 대상 내선 번호 (반응형) */
  const watchedExtension = computed(() => {
    const raw = toValue(agentAccount);
    return raw ? String(raw).trim() : '';
  });

  /** 상담사 채널 정보 (채널명 엔드포인트 일치 우선, 브리지/Up 상태 우선) */
  const agentChannel = computed(() => {
    const ext = watchedExtension.value;
    if (!ext) return null;
    const channels = Object.values(channelMap.value);
    const byEndpoint = channels.filter(c => extractChannelExtension(c.channel) === ext);
    const candidates = byEndpoint.length > 0
      ? byEndpoint
      : channels.filter(c => !c.channel && c.callerIdNum === ext);
    if (candidates.length === 0) return null;
    return candidates.find(c => c.bridgeUniqueId) ||
      candidates.find(c => c.channelStateDesc === 'Up') ||
      candidates[0];
  });

  /** 현재 내선 통화 세션의 linkedId. 내선이 지정된 경우 해당 내선 채널 기준으로 격리합니다. */
  const activeLinkedId = computed(() => {
    if (watchedExtension.value) {
      return agentChannel.value?.linkedId || null;
    }
    const channels = Object.values(channelMap.value);
    const bridged = channels.find(c => c.bridgeUniqueId);
    if (bridged) return bridged.linkedId;
    return channels.length > 0 ? channels[channels.length - 1].linkedId : null;
  });

  /** 상대(고객 또는 타 내선) 채널 정보 (같은 브리지 우선, 미브리지 시 같은 linkedId) */
  const customerChannel = computed(() => {
    const agent = agentChannel.value;
    const agentUniqueId = agent?.uniqueId;
    const channels = Object.values(channelMap.value);

    if (agent?.bridgeUniqueId) {
      const bridgedPeer = channels.find(c =>
        c.bridgeUniqueId === agent.bridgeUniqueId && c.uniqueId !== agentUniqueId
      );
      if (bridgedPeer) return bridgedPeer;
    }

    const linkedId = activeLinkedId.value;
    if (!linkedId) return null;
    const found = channels.find(c =>
      c.linkedId === linkedId && c.uniqueId !== agentUniqueId
    );
    return found || null;
  });

  const isBridged = computed(() =>
    !!(agentChannel.value?.bridgeUniqueId && (
      !customerChannel.value || customerChannel.value.bridgeUniqueId === agentChannel.value.bridgeUniqueId
    )) || !!(customerChannel.value?.bridgeUniqueId && agentChannel.value)
  );

  /** 현재 상담사 채널이 참여 중인 ConfBridge 회의실 ID */
  const activeConferenceRoom = computed(() =>
    agentChannel.value?.conferenceRoom || customerChannel.value?.conferenceRoom || ''
  );

  /** 현재 회의실에 참여 중인 모든 채널 목록 */
  const conferenceParticipants = computed(() => {
    const room = activeConferenceRoom.value;
    if (!room) return [];
    return Object.values(channelMap.value).filter(c => c.conferenceRoom === room);
  });

  /** PBX 전체 활성 통화 그룹 (linkedId 기준, 추후 관리자 감청 등에서 재사용) */
  const allActiveCalls = computed(() => {
    const groups = new Map();
    Object.values(channelMap.value).forEach(ch => {
      const key = ch.bridgeUniqueId || ch.linkedId || ch.uniqueId;
      if (!groups.has(key)) {
        groups.set(key, {
          key,
          linkedId: ch.linkedId || null,
          bridgeUniqueId: ch.bridgeUniqueId || null,
          conferenceRoom: ch.conferenceRoom || null,
          channels: []
        });
      }
      groups.get(key).channels.push(ch);
    });
    return Array.from(groups.values());
  });

  // ==================== SSE 연결 ====================

  function connectSse() {
    if (eventSource.value) return;

    eventSource.value = new EventSource('/api/channel-events');

    eventSource.value.addEventListener('connected', () => {
      sseConnected.value = true;
      fetchSnapshot();
    });

    eventSource.value.addEventListener('channel-update', (event) => {
      try {
        const info = JSON.parse(event.data);
        applyChannelUpdate(info);
      } catch (e) {
        console.warn('[ChannelMonitor] Data parse error:', e);
      }
    });

    eventSource.value.onerror = () => {
      sseConnected.value = false;
    };
  }

  function disconnectSse() {
    if (eventSource.value) {
      eventSource.value.close();
      eventSource.value = null;
      sseConnected.value = false;
      channelMap.value = {};
    }
  }

  /** SSE 연결을 재시도합니다. */
  function reconnectSse() {
    disconnectSse();
    connectSse();
  }

  // ==================== 채널 맵 관리 ====================

  function applyChannelUpdate(info) {
    if (!info || !info.uniqueId) return;

    const newMap = { ...channelMap.value };
    if (info.eventType === 'Hangup') {
      delete newMap[info.uniqueId];
    } else {
      newMap[info.uniqueId] = { ...(newMap[info.uniqueId] || {}), ...info };
    }
    channelMap.value = newMap;
  }

  async function fetchSnapshot() {
    try {
      const before = channelMap.value;
      const res = await fetch('/api/channels');
      if (!res.ok) return;
      const channels = await res.json();
      // 늦게 도착한 응답으로 최신 SSE 이벤트를 덮어쓰지 않는다.
      if (channelMap.value !== before) return;
      const map = {};
      channels.forEach(c => { map[c.uniqueId] = c; });
      channelMap.value = map;
    } catch (e) {
      console.warn('[ChannelMonitor] Failed to fetch snapshot:', e);
    }
  }

  function clearChannels() {
    channelMap.value = {};
  }

  onUnmounted(() => {
    disconnectSse();
  });

  // ==================== 유틸리티 (UI 표시용) ====================

  function getStateLabel(stateDesc) {
    const labels = {
      'Down':        '비활성',
      'OffHook':     '오프훅',
      'Dialing':     '발신 중',
      'Ring':        '링백',
      'Ringing':     '링잉',
      'Up':          '통화 중',
      'Busy':        '통화 중(바쁨)',
      'Hangup':      '통화 종료',
      'BridgeLeave': '연결 해제',
    };
    return labels[stateDesc] || stateDesc || '-';
  }

  function getStateClass(stateDesc) {
    if (!stateDesc) return 'state-unknown';
    if (stateDesc === 'Up') return 'state-up';
    if (['Ring', 'Ringing', 'Dialing'].includes(stateDesc)) return 'state-ringing';
    if (['Hangup', 'Down', 'BridgeLeave'].includes(stateDesc)) return 'state-down';
    return 'state-other';
  }

  return {
    sseConnected,
    channelMap,
    watchedExtension,
    activeLinkedId,
    agentChannel,
    customerChannel,
    isBridged,
    activeConferenceRoom,
    conferenceParticipants,
    allActiveCalls,
    connectSse,
    disconnectSse,
    reconnectSse,
    clearChannels,
    getStateLabel,
    getStateClass,
  };
}
