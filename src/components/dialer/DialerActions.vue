<template>
  <!-- ==================== 녹음 토글 옵션 ==================== -->
  <div class="dialer-options">
    <label class="record-toggle" :class="{ disabled: callStatus !== CALL_STATUS.REGISTERED }">
      <input
        type="checkbox"
        class="sr-only"
        role="switch"
        :aria-checked="recordingEnabled"
        :checked="recordingEnabled"
        @change="$emit('update:recordingEnabled', $event.target.checked)"
        :disabled="callStatus !== CALL_STATUS.REGISTERED"
      />
      <div class="toggle-track" aria-hidden="true"></div>
      <span class="record-label" :class="{ 'record-label-active': recordingEnabled && callStatus === CALL_STATUS.REGISTERED }">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M12 15c1.66 0 3-1.34 3-3V6c0-1.66-1.34-3-3-3S9 4.34 9 6v6c0 1.66 1.34 3 3 3zm5.91-3c-.49 0-.9.36-.98.85C16.52 15.2 14.47 17 12 17s-4.52-1.8-4.93-4.15c-.08-.49-.49-.85-.98-.85-.61 0-1.09.54-1 1.14.49 3 2.89 5.35 5.91 5.78V21c0 .55.45 1 1 1s1-.45 1-1v-2.08c3.02-.43 5.42-2.78 5.91-5.78.1-.6-.39-1.14-1-1.14z"/>
        </svg>
        통화 녹음
      </span>
    </label>
  </div>

  <!-- ==================== 발신 / 음소거 / 종료 버튼 ==================== -->
  <div class="dialer-actions">

    <!-- 발신 버튼: 통화 진행 중이 아닐 때 표시 (REGISTERING/IDLE에서는 비활성) -->
    <div v-if="!isInProgress" class="action-btn-wrap">
      <button
        type="button"
        class="action-btn-circle btn-call"
        @click="$emit('dial')"
        :disabled="callStatus !== CALL_STATUS.REGISTERED"
        :aria-label="callStatus === CALL_STATUS.REGISTERING ? 'SIP 등록 중' : '발신'"
      >
        <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <path d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1-9.4 0-17-7.6-17-17 0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1L6.6 10.8z"/>
        </svg>
      </button>
      <div class="btn-label">{{ callStatus === CALL_STATUS.REGISTERING ? '등록 중...' : '발신' }}</div>
    </div>

    <!-- 통화 진행 중: 음소거(InCall 시) + 종료 버튼 -->
    <template v-else>
      <div v-if="callStatus === CALL_STATUS.IN_CALL" class="action-btn-wrap">
        <button
          type="button"
          class="action-btn-circle btn-mute"
          :class="{ 'is-muted': isMuted }"
          :aria-pressed="isMuted"
          :aria-label="isMuted ? '음소거 해제' : '마이크 음소거'"
          @click="$emit('toggle-mute')"
        >
          <svg v-if="!isMuted" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
            <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
            <line x1="12" y1="19" x2="12" y2="23"/>
            <line x1="8" y1="23" x2="16" y2="23"/>
          </svg>
          <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <line x1="1" y1="1" x2="23" y2="23"/>
            <path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6"/>
            <path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23"/>
            <line x1="12" y1="19" x2="12" y2="23"/>
            <line x1="8" y1="23" x2="16" y2="23"/>
          </svg>
        </button>
        <div class="btn-label">{{ isMuted ? '음소거됨' : '음소거' }}</div>
      </div>

      <div class="action-btn-wrap">
        <button
          type="button"
          class="action-btn-circle btn-hangup"
          @click="$emit('hangup')"
          aria-label="통화 종료"
        >
          <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg" style="transform: rotate(135deg);" aria-hidden="true">
            <path d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1-9.4 0-17-7.6-17-17 0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1L6.6 10.8z"/>
          </svg>
        </button>
        <div class="btn-label">종료</div>
      </div>
    </template>

  </div>
</template>

<script setup>
// 2. 내부 모듈 import
import { CALL_STATUS } from '@/composables/useSip';

// 3. defineProps / defineEmits
defineProps({
  callStatus:       { type: String,  required: true },
  recordingEnabled: { type: Boolean, required: true },
  isInProgress:     { type: Boolean, required: true },
  isMuted:          { type: Boolean, default: false }
});

defineEmits(['update:recordingEnabled', 'dial', 'hangup', 'toggle-mute']);
</script>

<style scoped>
/* ==================== 녹음 토글 옵션 ==================== */

.dialer-options {
  padding: 0 22px 16px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.record-toggle {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  user-select: none;
  position: relative;
}

.toggle-track {
  width: 36px;
  height: 20px;
  border-radius: 10px;
  background: var(--color-muted-track);
  position: relative;
  transition: background 0.2s, box-shadow 0.15s;
  flex-shrink: 0;
}

.toggle-track::after {
  content: '';
  position: absolute;
  top: 3px;
  left: 3px;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: var(--color-card);
  box-shadow: 0 1px 3px rgba(31, 28, 24, 0.22);
  transition: transform 0.2s;
}

.record-toggle input:checked + .toggle-track {
  background: var(--color-success);
}

.record-toggle input:checked + .toggle-track::after {
  transform: translateX(16px);
}

.record-toggle input:focus-visible + .toggle-track {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.record-toggle.disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.record-label {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--color-text-secondary);
  display: flex;
  align-items: center;
  gap: 5px;
}

.record-label svg {
  width: 13px;
  height: 13px;
}

.record-label-active {
  color: var(--color-success-ink);
  font-weight: 700;
}

/* ==================== 발신 / 음소거 / 종료 버튼 ==================== */

.dialer-actions {
  padding: 0 22px 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 24px;
}

.action-btn-wrap {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.action-btn-circle {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 0.15s, box-shadow 0.15s, transform 0.15s;
  box-shadow: 0 3px 10px rgba(31, 28, 24, 0.16);
  flex-shrink: 0;
}

.action-btn-circle svg {
  width: 26px;
  height: 26px;
}

.btn-call {
  background: var(--color-success);
  color: #ffffff;
}

.btn-call:hover:not(:disabled) {
  background: var(--color-success-hover);
  box-shadow: 0 5px 16px rgba(22, 128, 60, 0.32);
  transform: translateY(-1px) scale(1.03);
}

.btn-call:active:not(:disabled) {
  transform: scale(0.94);
}

.btn-call:disabled {
  opacity: 0.45;
  cursor: not-allowed;
  box-shadow: none;
}

.btn-mute {
  width: 54px;
  height: 54px;
  background: var(--color-surface-subtle);
  color: var(--color-text-primary);
  border: 1.5px solid var(--color-border);
  box-shadow: 0 2px 6px rgba(31, 28, 24, 0.08);
}

.btn-mute svg {
  width: 22px;
  height: 22px;
}

.btn-mute:hover {
  border-color: var(--color-primary-border);
  background: var(--color-primary-bg);
  color: var(--color-primary);
}

.btn-mute.is-muted {
  background: var(--color-warning-bg);
  border-color: var(--color-warning-border);
  color: var(--color-warning-ink);
}

.btn-hangup {
  background: var(--color-error);
  color: #ffffff;
}

.btn-hangup:hover {
  background: var(--color-error-hover);
  box-shadow: 0 5px 16px rgba(196, 43, 51, 0.32);
  transform: translateY(-1px) scale(1.03);
}

.btn-hangup:active {
  transform: scale(0.94);
}

.btn-label {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--color-text-secondary);
  text-align: center;
  margin-top: 6px;
  letter-spacing: 0.2px;
}
</style>
