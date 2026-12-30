<template>
  <section class="call-control-panel" aria-label="통화 고급 제어">
    <div class="control-header">
      <span class="control-title">통화 제어</span>
      <div class="control-badges">
        <span v-if="isOnHold" class="ctrl-badge ctrl-badge--hold">보류 중</span>
        <span v-if="activeRoom" class="ctrl-badge ctrl-badge--conf">3자 회의 · {{ activeRoom }}</span>
      </div>
    </div>

    <!-- [1] 홀드 / 재개 -->
    <div class="control-row">
      <button
        type="button"
        class="ctrl-btn ctrl-btn--hold"
        :class="{ 'is-active': isOnHold }"
        :disabled="isHoldPending || (consultStatus !== 'Idle' && isOnHold)"
        :aria-pressed="isOnHold"
        @click="$emit('toggle-hold')"
      >
        {{ isOnHold ? '보류 해제 (재개)' : '통화 보류 (Hold)' }}
      </button>
    </div>

    <!-- [2] Attended Transfer (협의 전환) -->
    <div class="control-block">
      <div class="block-label">협의 호 전환 (Attended Transfer)</div>

      <template v-if="consultStatus === 'Idle'">
        <div class="input-action-row">
          <input
            v-model="transferTarget"
            type="text"
            class="ctrl-input"
            placeholder="대상 내선 (예: 5006)"
            aria-label="협의 전환 대상 번호"
            :disabled="isCallControlBusy"
            @keyup.enter="submitTransfer"
          />
          <button
            type="button"
            class="ctrl-btn ctrl-btn--primary"
            :disabled="isCallControlBusy || !transferTarget.trim()"
            @click="submitTransfer"
          >
            협의 발신
          </button>
        </div>

        <div v-if="quickTargets.length > 0" class="quick-chips">
          <button
            v-for="item in quickTargets"
            :key="`tr-${item.extension}`"
            type="button"
            class="quick-chip"
            :disabled="isCallControlBusy"
            @click="transferTarget = item.extension"
          >
            {{ item.extension }} ({{ item.role === 'SUPERVISOR' ? '관리자' : '상담사' }})
          </button>
        </div>
      </template>

      <div v-else class="consult-card" role="status" aria-live="polite">
        <div class="consult-status-line">
          <span class="consult-dot" :class="{ established: consultStatus === 'Established' }" aria-hidden="true"></span>
          <span class="consult-target">{{ consultTarget }}</span>
          <span class="consult-desc">
            {{ consultStatus === 'Established' ? '협의 통화 중 (고객 보류)' : '협의 발신 중...' }}
          </span>
        </div>
        <div class="consult-actions">
          <button
            type="button"
            class="ctrl-btn ctrl-btn--success"
            :disabled="isCallControlBusy || consultStatus !== 'Established'"
            @click="$emit('complete-transfer')"
          >
            전환 완료
          </button>
          <button
            type="button"
            class="ctrl-btn ctrl-btn--primary"
            :disabled="isCallControlBusy || consultStatus !== 'Established'"
            @click="$emit('merge-conference')"
          >
            3자 합치기
          </button>
          <button
            type="button"
            class="ctrl-btn ctrl-btn--danger"
            :disabled="isCallControlBusy"
            @click="$emit('cancel-transfer')"
          >
            협의 취소
          </button>
        </div>
      </div>
    </div>

    <!-- [3] 3자 통화 (ConfBridge) -->
    <div v-if="consultStatus === 'Idle'" class="control-block">
      <div class="block-label">3자 통화 (ConfBridge)</div>
      <div class="input-action-row">
        <input
          v-model="conferenceTarget"
          type="text"
          class="ctrl-input"
          placeholder="초대할 내선 또는 번호"
          aria-label="3자 통화 초대 번호"
          :disabled="isCallControlBusy"
          @keyup.enter="submitConference"
        />
        <button
          type="button"
          class="ctrl-btn ctrl-btn--secondary"
          :disabled="isCallControlBusy || !conferenceTarget.trim()"
          @click="submitConference"
        >
          {{ activeRoom ? '추가 초대' : '3자 초대' }}
        </button>
      </div>

      <div v-if="quickTargets.length > 0" class="quick-chips">
        <button
          v-for="item in quickTargets"
          :key="`cf-${item.extension}`"
          type="button"
          class="quick-chip"
          :disabled="isCallControlBusy"
          @click="conferenceTarget = item.extension"
        >
          {{ item.extension }}
        </button>
      </div>

      <div v-if="conferenceParticipants.length > 0" class="conf-participants">
        <div class="participants-title">참가자 ({{ conferenceParticipants.length }}명)</div>
        <ul class="participants-list">
          <li v-for="ch in conferenceParticipants" :key="ch.uniqueId" class="participant-item">
            <span class="participant-name">{{ ch.callerIdNum || ch.channel }}</span>
            <button
              v-if="!isOwnChannel(ch.channel)"
              type="button"
              class="participant-kick"
              @click="$emit('kick-participant', { channel: ch.channel, roomId: activeRoom })"
            >
              퇴장
            </button>
            <span v-else class="participant-self">나</span>
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, computed } from 'vue';
import { extractChannelExtension } from '@/composables/useChannelMonitor';

const props = defineProps({
  activeExtension:        { type: String,  default: '5005' },
  availableExtensions:    { type: Array,   default: () => [] },
  isOnHold:               { type: Boolean, default: false },
  isHoldPending:          { type: Boolean, default: false },
  consultStatus:          { type: String,  default: 'Idle' },
  consultTarget:          { type: String,  default: '' },
  conferenceRoom:         { type: String,  default: '' },
  monitorConferenceRoom:  { type: String,  default: '' },
  conferenceParticipants: { type: Array,   default: () => [] },
  isCallControlBusy:      { type: Boolean, default: false }
});

const emit = defineEmits([
  'toggle-hold',
  'start-transfer',
  'complete-transfer',
  'cancel-transfer',
  'start-conference',
  'merge-conference',
  'kick-participant'
]);

const transferTarget = ref('');
const conferenceTarget = ref('');

const activeRoom = computed(() => props.monitorConferenceRoom || props.conferenceRoom || '');

const quickTargets = computed(() =>
  props.availableExtensions.filter(item => item && item.extension !== props.activeExtension)
);

function isOwnChannel(channelName) {
  return extractChannelExtension(channelName) === props.activeExtension;
}

function submitTransfer() {
  const num = transferTarget.value.trim();
  if (!num) return;
  emit('start-transfer', num);
}

function submitConference() {
  const num = conferenceTarget.value.trim();
  if (!num) return;
  emit('start-conference', num);
  conferenceTarget.value = '';
}
</script>

<style scoped>
.call-control-panel {
  border-top: 1px solid var(--color-border-soft);
  padding: 16px 20px 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  background: var(--color-surface-subtle);
}

.control-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.control-title {
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: var(--color-text-secondary);
  text-transform: uppercase;
}

.control-badges {
  display: flex;
  align-items: center;
  gap: 6px;
}

.ctrl-badge {
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 700;
  font-family: var(--font-mono);
}

.ctrl-badge--hold {
  background: var(--color-warning-bg);
  border: 1px solid var(--color-warning-border);
  color: var(--color-warning-ink);
}

.ctrl-badge--conf {
  background: var(--color-violet-bg);
  border: 1px solid var(--color-violet-border);
  color: var(--color-violet-deep);
}

.control-row {
  display: flex;
  gap: 8px;
}

.control-block {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.block-label {
  font-size: 12px;
  font-weight: 700;
  color: var(--color-text-primary);
}

.input-action-row {
  display: flex;
  gap: 6px;
}

.ctrl-input {
  flex: 1;
  min-width: 0;
  padding: 7px 10px;
  border-radius: 6px;
  border: 1px solid var(--color-border);
  background: var(--color-card);
  color: var(--color-text-primary);
  font-family: var(--font-mono);
  font-size: 13px;
}

.ctrl-input:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 1px;
}

.ctrl-btn {
  padding: 7px 12px;
  border-radius: 6px;
  border: 1px solid var(--color-border);
  background: var(--color-card);
  color: var(--color-text-primary);
  font-size: 12px;
  font-weight: 700;
  font-family: inherit;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.15s, border-color 0.15s;
}

.ctrl-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.ctrl-btn--hold {
  width: 100%;
  padding: 9px 12px;
}

.ctrl-btn--hold.is-active {
  background: var(--color-warning-bg);
  border-color: var(--color-warning-border);
  color: var(--color-warning-ink);
}

.ctrl-btn--primary {
  background: var(--color-primary);
  border-color: var(--color-primary);
  color: #ffffff;
}

.ctrl-btn--secondary {
  border-color: var(--color-primary-border);
  color: var(--color-primary);
}

.ctrl-btn--success {
  background: var(--color-success);
  border-color: var(--color-success);
  color: #ffffff;
}

.ctrl-btn--danger {
  background: var(--color-error-bg);
  border-color: var(--color-error-border);
  color: var(--color-error-ink);
}

.quick-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.quick-chip {
  padding: 3px 8px;
  border-radius: 4px;
  border: 1px solid var(--color-border);
  background: var(--color-card);
  color: var(--color-text-secondary);
  font-family: var(--font-mono);
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
}

.quick-chip:hover:not(:disabled) {
  border-color: var(--color-primary-border);
  color: var(--color-primary);
}

.consult-card {
  padding: 10px 12px;
  border-radius: 6px;
  border: 1px solid var(--color-primary-border);
  background: var(--color-card);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.consult-status-line {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 12.5px;
}

.consult-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-warning);
  flex-shrink: 0;
}

.consult-dot.established {
  background: var(--color-success);
}

.consult-target {
  font-family: var(--font-mono);
  font-weight: 700;
  color: var(--color-text-primary);
}

.consult-desc {
  color: var(--color-text-secondary);
  font-size: 12px;
}

.consult-actions {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
}

.conf-participants {
  margin-top: 4px;
  padding-top: 8px;
  border-top: 1px dashed var(--color-border);
}

.participants-title {
  font-size: 11.5px;
  font-weight: 700;
  color: var(--color-text-secondary);
  margin-bottom: 6px;
}

.participants-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.participant-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4px 8px;
  border-radius: 4px;
  background: var(--color-card);
  border: 1px solid var(--color-border-soft);
  font-size: 12px;
}

.participant-name {
  font-family: var(--font-mono);
  color: var(--color-text-primary);
}

.participant-kick {
  padding: 2px 7px;
  border-radius: 4px;
  border: 1px solid var(--color-error-border);
  background: var(--color-error-bg);
  color: var(--color-error-ink);
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
}

.participant-self {
  font-size: 11px;
  font-weight: 700;
  color: var(--color-text-secondary);
}
</style>
