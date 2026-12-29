<template>
  <!-- ==================== 전화번호 입력 영역 ==================== -->
  <div class="dialer-display">
    <label for="dialer-number-input" class="display-label">전화번호 입력</label>
    <div class="display-input-row">
      <div class="display-input-wrap">
        <input
          id="dialer-number-input"
          type="tel"
          class="display-input"
          :value="modelValue"
          @input="$emit('update:modelValue', $event.target.value)"
          placeholder="번호를 입력하세요"
          maxlength="20"
          autocomplete="off"
          inputmode="numeric"
          :disabled="isInProgress"
          @keyup.enter="$emit('submit')"
        />
        <button
          v-if="modelValue && !isInProgress"
          type="button"
          class="clear-input-btn"
          aria-label="입력 번호 전체 지우기"
          title="전체 지우기"
          @click="$emit('clear')"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <line x1="18" y1="6" x2="6" y2="18"/>
            <line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      </div>
      <button
        type="button"
        class="backspace-btn"
        @click="$emit('backspace')"
        :disabled="isInProgress || !modelValue"
        aria-label="한 자리 지우기"
        title="한 자리 지우기"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z"/>
          <line x1="18" y1="9" x2="12" y2="15"/>
          <line x1="12" y1="9" x2="18" y2="15"/>
        </svg>
      </button>
    </div>

    <!-- 최근 발신 번호 빠른 재다이얼 (최대 3건) -->
    <div v-if="recentNumbers.length > 0 && !isInProgress" class="recent-numbers" aria-label="최근 발신 번호">
      <span class="recent-label">최근</span>
      <button
        v-for="num in recentNumbers"
        :key="num"
        type="button"
        class="recent-chip"
        @click="$emit('select-recent', num)"
      >
        {{ num }}
      </button>
    </div>
  </div>

  <!-- ==================== 고정 높이 상태 / 타이머 슬롯 (CLS 방지) ==================== -->
  <div
    class="call-status-slot"
    :class="{ 'is-active': isInProgress, 'is-incall': callStatus === CALL_STATUS.IN_CALL }"
    role="status"
    aria-live="polite"
  >
    <template v-if="isInProgress">
      <div class="incall-left">
        <span class="incall-pulse-dot" aria-hidden="true"></span>
        <span class="incall-number">{{ modelValue || '--' }}</span>
        <span v-if="callStatus === CALL_STATUS.RINGING || callStatus === CALL_STATUS.DIALING" class="incall-connecting">
          {{ callStatus === CALL_STATUS.RINGING ? '수신 중...' : '연결 중...' }}
        </span>
        <span v-else-if="callStatus === CALL_STATUS.IN_CALL" class="incall-status-label">통화 중</span>
      </div>
      <div v-if="callStatus === CALL_STATUS.IN_CALL" class="incall-timer-wrap">
        <svg class="incall-clock-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9"/>
          <polyline points="12 7 12 12 15.5 15.5"/>
        </svg>
        <span class="incall-timer">{{ formattedElapsed }}</span>
      </div>
    </template>
    <span v-else class="dial-hint">{{ dialHint }}</span>
  </div>
</template>

<script setup>
// 1. 외부 라이브러리 import
import { computed } from 'vue';

// 2. 내부 모듈 import
import { CALL_STATUS } from '@/composables/useSip';

// 3. defineProps / defineEmits
const props = defineProps({
  modelValue:     { type: String,  required: true },
  callStatus:     { type: String,  required: true },
  isInProgress:   { type: Boolean, required: true },
  elapsedSeconds: { type: Number,  required: true },
  recentNumbers:  { type: Array,   default: () => [] },
  dialHint:       { type: String,  default: '번호를 입력하거나 키패드를 눌러 발신하세요' }
});

defineEmits(['update:modelValue', 'backspace', 'clear', 'select-recent', 'submit']);

// 6. computed: 경과 초를 MM:SS 형식으로 변환
const formattedElapsed = computed(() => {
  const m = Math.floor(props.elapsedSeconds / 60).toString().padStart(2, '0');
  const s = (props.elapsedSeconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
});
</script>

<style scoped>
/* ==================== 전화번호 입력 영역 ==================== */

.dialer-display {
  padding: 20px 22px 16px;
  border-bottom: 1px solid var(--color-border);
  background: var(--color-surface-subtle);
}

.display-label {
  display: block;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--color-text-secondary);
  letter-spacing: 0.4px;
  margin-bottom: 8px;
}

.display-input-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.display-input-wrap {
  position: relative;
  flex: 1;
  min-width: 0;
}

.display-input {
  width: 100%;
  border: 1.5px solid var(--color-border);
  border-radius: 8px;
  padding: 10px 34px 10px 14px;
  font-size: 22px;
  font-weight: 700;
  color: var(--color-text-primary);
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  letter-spacing: 1.5px;
  background: var(--color-card);
  transition: border-color 0.15s, box-shadow 0.15s;
  text-align: center;
}

.display-input::placeholder {
  color: var(--color-text-secondary);
  font-size: 14px;
  letter-spacing: 0.4px;
  font-weight: 400;
}

.display-input:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px rgba(39, 76, 119, 0.18);
}

.display-input:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.clear-input-btn {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: none;
  background: var(--color-surface-subtle);
  color: var(--color-text-secondary);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}

.clear-input-btn:hover {
  background: var(--color-error-bg);
  color: var(--color-error-ink);
}

.clear-input-btn svg {
  width: 12px;
  height: 12px;
}

.backspace-btn {
  width: 44px;
  height: 44px;
  border-radius: 8px;
  border: 1.5px solid var(--color-border);
  background: var(--color-card);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: var(--color-text-secondary);
  transition: border-color 0.15s, color 0.15s, background 0.15s, transform 0.12s;
  flex-shrink: 0;
}

.backspace-btn:hover:not(:disabled) {
  border-color: var(--color-error-border);
  color: var(--color-error-ink);
  background: var(--color-error-bg);
}

.backspace-btn:active:not(:disabled) {
  transform: scale(0.94);
}

.backspace-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.backspace-btn svg {
  width: 18px;
  height: 18px;
}

/* 최근 발신 번호 칩 */
.recent-numbers {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 10px;
  flex-wrap: wrap;
}

.recent-label {
  font-size: 11px;
  font-weight: 600;
  color: var(--color-text-secondary);
}

.recent-chip {
  padding: 3px 9px;
  border-radius: 5px;
  border: 1px solid var(--color-border);
  background: var(--color-card);
  color: var(--color-text-primary);
  font-family: var(--font-mono);
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.15s, background 0.15s, color 0.15s;
}

.recent-chip:hover {
  border-color: var(--color-primary-border);
  background: var(--color-primary-bg);
  color: var(--color-primary);
}

/* ==================== 고정 높이 통화 상태 / 타이머 슬롯 ==================== */

.call-status-slot {
  min-height: 44px;
  padding: 10px 22px;
  background: var(--color-card);
  border-bottom: 1px solid var(--color-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  transition: background 0.15s, border-color 0.15s;
}

.call-status-slot.is-active {
  background: var(--color-violet-bg);
  border-bottom-color: var(--color-violet-border);
}

.dial-hint {
  font-size: 12px;
  color: var(--color-text-secondary);
  width: 100%;
  text-align: center;
}

.incall-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.incall-pulse-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-violet);
  flex-shrink: 0;
  animation: incallPulse 1.5s ease-in-out infinite;
}

@keyframes incallPulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50%       { opacity: 0.6; transform: scale(0.88); }
}

.incall-number {
  font-size: 13px;
  font-weight: 700;
  color: var(--color-violet-deep);
  font-family: 'SF Mono', 'Fira Code', 'Consolas', monospace;
  letter-spacing: 0.4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.incall-connecting {
  font-size: 12px;
  font-weight: 600;
  color: var(--color-warning-ink);
}

.incall-status-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--color-violet-deep);
  flex-shrink: 0;
}

.incall-timer-wrap {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--color-violet-deep);
  flex-shrink: 0;
}

.incall-clock-icon {
  width: 14px;
  height: 14px;
}

.incall-timer {
  font-family: 'SF Mono', 'Fira Code', 'Consolas', monospace;
  font-variant-numeric: tabular-nums;
  font-size: 14px;
  font-weight: 700;
}
</style>
