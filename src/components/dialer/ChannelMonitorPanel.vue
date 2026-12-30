<template>
  <section class="channel-monitor-panel" aria-label="실시간 채널 모니터">

    <!-- ==================== 패널 헤더 ==================== -->
    <div class="monitor-header">
      <div class="monitor-header-left">
        <div class="monitor-icon" :class="{ 'monitor-icon--active': isBridged }" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
               stroke-linecap="round" stroke-linejoin="round">
            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>
          </svg>
        </div>
        <div class="monitor-title-group">
          <h3 class="monitor-title">채널 모니터</h3>
          <span class="monitor-subtitle">실시간 AMI 브리지 상태</span>
        </div>
      </div>

      <div class="monitor-header-right">
        <span
          class="sse-badge"
          :class="sseConnected ? 'sse-badge--on' : 'sse-badge--off'"
          :title="sseConnected ? 'SSE 실시간 스트림 연결됨' : 'SSE 스트림 미연결'"
          role="status"
          aria-live="polite"
        >{{ sseConnected ? 'LIVE' : 'OFF' }}</span>
        <button
          v-if="!sseConnected"
          type="button"
          class="monitor-action-btn"
          aria-label="SSE 채널 모니터 재연결"
          @click="reconnectSse"
        >재연결</button>
        <button
          type="button"
          class="monitor-clear-btn"
          aria-label="채널 모니터 상태 초기화"
          @click="clearChannels"
        >초기화</button>
      </div>
    </div>

    <!-- ==================== 메인 콘텐츠 (세로 배치) ==================== -->
    <div class="monitor-content" aria-live="polite">

      <!-- [1] 고객 채널 카드 (TOP) -->
      <div class="channel-card customer-card" :class="getCardClass(customerChannel)">
        <div class="role-tag role-customer">
          고객 (External)
          <span v-if="customerChannel?.onHold" class="hold-pill">HOLD</span>
        </div>
        <div v-if="customerChannel" class="card-inner">
          <div class="main-info">
            <span class="number">{{ customerChannel.callerIdNum || '-' }}</span>
            <span class="state-label" :class="getStateClass(customerChannel.channelStateDesc)">
              {{ getStateLabel(customerChannel.channelStateDesc) }}
            </span>
          </div>
          <div class="sub-info">
            <span class="channel-name">{{ customerChannel.channel }}</span>
          </div>
        </div>
        <div v-else class="card-empty">고객 채널 대기 중...</div>
      </div>

      <!-- [2] 연결 커넥터 (VERTICAL) -->
      <div class="v-connector" :class="{ 'v-connector--active': isBridged }">
        <div class="v-line"></div>
        <div class="v-icon" :title="isBridged ? 'Asterisk 브리지 연결됨' : '브리지 대기'">
          <svg v-if="isBridged" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="8 7 12 3 16 7"/>
            <polyline points="16 17 12 21 8 17"/>
            <line x1="12" y1="3" x2="12" y2="21"/>
          </svg>
          <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <line x1="12" y1="5" x2="12" y2="19"/>
            <circle cx="12" cy="12" r="2.5"/>
          </svg>
        </div>
        <span v-if="activeConferenceRoom" class="v-bridge-label">CONF ({{ conferenceParticipants.length }})</span>
        <span v-else-if="isBridged" class="v-bridge-label">BRIDGED</span>
        <div class="v-line"></div>
      </div>

      <!-- [3] 상담사 채널 카드 (BOTTOM) -->
      <div class="channel-card agent-card" :class="getCardClass(agentChannel)">
        <div class="role-tag role-agent">
          상담사 (Agent)
          <span v-if="agentChannel?.onHold" class="hold-pill">HOLD</span>
        </div>
        <div v-if="agentChannel" class="card-inner">
          <div class="main-info">
            <span class="number">{{ agentChannel.callerIdNum || '-' }}</span>
            <span class="state-label" :class="getStateClass(agentChannel.channelStateDesc)">
              {{ getStateLabel(agentChannel.channelStateDesc) }}
            </span>
          </div>
          <div class="sub-info">
            <span class="channel-name">{{ agentChannel.channel }}</span>
          </div>
        </div>
        <div v-else class="card-empty">상담사 채널 대기 중...</div>
      </div>

    </div>

    <!-- ==================== 푸터 (통화 상세 정보) ==================== -->
    <div v-if="activeLinkedId" class="monitor-footer">
      <div class="footer-row">
        <span class="footer-label" title="Asterisk에서 하나의 통화 세션을 묶는 공통 식별자">Linked ID</span>
        <span class="footer-value">{{ activeLinkedId }}</span>
      </div>
      <div v-if="isBridged" class="footer-row">
        <span class="footer-label" title="상담사와 고객 채널이 음성으로 연결된 브리지 고유 식별자">Bridge ID</span>
        <span class="footer-value">{{ agentChannel?.bridgeUniqueId || customerChannel?.bridgeUniqueId }}</span>
      </div>
      <div v-if="activeConferenceRoom" class="footer-row">
        <span class="footer-label">ConfBridge</span>
        <span class="footer-value">{{ activeConferenceRoom }} ({{ conferenceParticipants.length }}명)</span>
      </div>
    </div>

  </section>
</template>

<script setup>
// 1. 외부 라이브러리 import
import { onMounted, onUnmounted, watch } from 'vue';

// 2. 내부 모듈 import
import { useChannelMonitor } from '@/composables/useChannelMonitor';
import { CALL_STATUS } from '@/composables/useSip';

// 3. defineProps / defineEmits
const props = defineProps({
  agentAccount: { type: String, default: '5005' },
  callStatus:   { type: String, default: CALL_STATUS.IDLE }
});

const emit = defineEmits(['conference-update']);

// 4. composable 호출
const {
  sseConnected,
  activeLinkedId,
  agentChannel,
  customerChannel,
  isBridged,
  activeConferenceRoom,
  conferenceParticipants,
  connectSse,
  disconnectSse,
  reconnectSse,
  clearChannels,
  getStateLabel,
  getStateClass,
} = useChannelMonitor(() => props.agentAccount);

watch([activeConferenceRoom, conferenceParticipants], ([room, participants]) => {
  emit('conference-update', { room, participants });
}, { immediate: true });

// 7. 일반 함수
function getCardClass(channel) {
  if (!channel) return 'card--empty';
  if (channel.bridgeUniqueId) return 'card--bridged';
  if (channel.channelStateDesc === 'Up') return 'card--up';
  return 'card--active';
}

// 8. lifecycle hooks
onMounted(() => {
  connectSse();
});

onUnmounted(() => {
  disconnectSse();
});
</script>

<style scoped>
.channel-monitor-panel {
  background: var(--color-card);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
}

/* 헤더 */
.monitor-header {
  padding: 12px 14px;
  border-bottom: 1px solid var(--color-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  background: var(--color-surface-subtle);
  flex-wrap: nowrap;
}

.monitor-header-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.monitor-icon {
  width: 30px;
  height: 30px;
  background: var(--color-card);
  border: 1px solid var(--color-border);
  border-radius: 6px;
  color: var(--color-text-secondary);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.monitor-icon--active {
  background: var(--color-success-bg);
  border-color: var(--color-success-border);
  color: var(--color-success-ink);
}

.monitor-icon svg {
  width: 15px;
  height: 15px;
}

.monitor-title-group {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.monitor-title {
  font-size: 13px;
  font-weight: 800;
  color: var(--color-text-primary);
  margin: 0;
  white-space: nowrap;
}

.monitor-subtitle {
  font-size: 11px;
  color: var(--color-text-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.monitor-header-right {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-shrink: 0;
}

.sse-badge {
  font-size: 11px;
  font-weight: 700;
  padding: 3px 7px;
  border-radius: 4px;
  font-family: var(--font-mono);
}

.sse-badge--on {
  background: var(--color-success-bg);
  color: var(--color-success-ink);
  border: 1px solid var(--color-success-border);
}

.sse-badge--off {
  background: var(--color-muted-bg);
  color: var(--color-text-secondary);
  border: 1px solid var(--color-border);
}

.monitor-action-btn,
.monitor-clear-btn {
  padding: 4px 8px;
  border-radius: 5px;
  border: 1px solid var(--color-border);
  background: var(--color-card);
  color: var(--color-text-secondary);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.15s, color 0.15s, background 0.15s;
  font-family: inherit;
  white-space: nowrap;
}

.monitor-action-btn:hover {
  border-color: var(--color-primary-border);
  color: var(--color-primary);
  background: var(--color-primary-bg);
}

.monitor-clear-btn:hover {
  border-color: var(--color-error-border);
  color: var(--color-error-ink);
  background: var(--color-error-bg);
}

/* 메인 콘텐츠 영역 */
.monitor-content {
  padding: 22px 16px 20px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  flex: 1;
  gap: 4px;
}

/* 공통 카드 스타일 */
.channel-card {
  border: 1px solid var(--color-border);
  border-radius: 8px;
  padding: 16px 12px 14px;
  position: relative;
  background: var(--color-card);
  transition: border-color 0.2s, background 0.2s;
}

.card--empty {
  background: var(--color-surface-warm);
  border-style: dashed;
}

.card--active {
  border-color: var(--color-primary-border);
  background: var(--color-primary-bg);
}

.card--up {
  border-color: var(--color-violet-border);
  background: var(--color-violet-bg);
}

.card--bridged {
  border-color: var(--color-success);
  background: var(--color-success-bg);
}

/* 대기 상태 중립 아카이브 인덱스 라벨 (상태색은 활성/브리지 플레이트에만 격리) */
.role-tag {
  position: absolute;
  top: -10px;
  left: 12px;
  font-size: 11px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 4px;
  letter-spacing: 0.2px;
  background: var(--color-surface-subtle);
  color: var(--color-text-primary);
  border: 1px solid var(--color-border-strong);
}

.card--active .role-customer {
  background: var(--color-primary);
  border-color: var(--color-primary);
  color: #ffffff;
}

.card--up .role-agent {
  background: var(--color-violet);
  border-color: var(--color-violet);
  color: #ffffff;
}

.card--bridged .role-customer,
.card--bridged .role-agent {
  background: var(--color-success);
  border-color: var(--color-success);
  color: #ffffff;
}

.card-inner {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: 2px;
}

.main-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.number {
  font-size: 15px;
  font-weight: 700;
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  color: var(--color-text-primary);
}

.state-label {
  font-size: 11px;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 4px;
  white-space: nowrap;
}

.state-up {
  background: var(--color-success-bg);
  color: var(--color-success-ink);
  border: 1px solid var(--color-success-border);
}

.state-ringing {
  background: var(--color-warning-bg);
  color: var(--color-warning-ink);
  border: 1px solid var(--color-warning-border);
}

.state-down {
  background: var(--color-error-bg);
  color: var(--color-error-ink);
  border: 1px solid var(--color-error-border);
}

.state-unknown,
.state-other {
  background: var(--color-muted-bg);
  color: var(--color-text-secondary);
  border: 1px solid var(--color-border);
}

.sub-info {
  font-size: 11px;
  color: var(--color-text-secondary);
  font-family: var(--font-mono);
  word-break: break-all;
}

.card-empty {
  min-height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  color: var(--color-text-secondary);
}

/* 세로 커넥터 */
.v-connector {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-height: 46px;
}

.v-line {
  width: 2px;
  flex: 1;
  min-height: 8px;
  background: var(--color-border);
}

.v-connector--active .v-line {
  background: var(--color-success);
}

.v-icon {
  width: 24px;
  height: 24px;
  border: 1px solid var(--color-border);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--color-card);
  color: var(--color-text-secondary);
  margin: 2px 0;
}

.v-connector--active .v-icon {
  border-color: var(--color-success);
  color: var(--color-success-ink);
  background: var(--color-success-bg);
}

.v-icon svg {
  width: 14px;
  height: 14px;
}

.v-bridge-label {
  font-size: 11px;
  font-weight: 700;
  color: var(--color-success-ink);
  font-family: var(--font-mono);
  letter-spacing: 0.4px;
  margin-bottom: 2px;
}

/* 푸터 */
.monitor-footer {
  padding: 12px 16px;
  background: var(--color-surface-subtle);
  border-top: 1px solid var(--color-border);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.footer-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  font-size: 11.5px;
}

.footer-label {
  color: var(--color-text-secondary);
  font-weight: 600;
  white-space: nowrap;
}

.footer-value {
  color: var(--color-text-primary);
  font-family: 'SF Mono', 'Fira Code', 'Consolas', monospace;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.hold-pill {
  margin-left: 6px;
  padding: 1px 6px;
  border-radius: 3px;
  background: var(--color-warning-bg);
  border: 1px solid var(--color-warning-border);
  color: var(--color-warning-ink);
  font-family: var(--font-mono);
  font-size: 10px;
  font-weight: 700;
}
</style>
