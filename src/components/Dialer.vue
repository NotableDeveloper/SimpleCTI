<template>
  <div class="dialer-page">

    <!-- ==================== SIP 상태 배너 ==================== -->
    <div class="sip-status-banner">
      <div class="sip-status-card" role="status" aria-live="polite">
        <div class="sip-status-left">
          <div class="sip-icon-wrap" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1-9.4 0-17-7.6-17-17 0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1L6.6 10.8z"/>
            </svg>
          </div>
          <div class="sip-label-group">
            <span class="sip-label">SIP 계정 {{ modeLabel }}</span>
            <div class="sip-ext-row">
              <select
                class="sip-ext-select"
                aria-label="SIP 내선 선택"
                :value="activeExtension"
                :disabled="isInProgress"
                @change="handleExtensionChange($event.target.value)"
              >
                <option
                  v-for="item in availableExtensions"
                  :key="item.extension"
                  :value="item.extension"
                >
                  {{ item.extension }} · {{ item.role === 'SUPERVISOR' ? '관리자' : '상담사' }}
                </option>
              </select>
            </div>
          </div>
        </div>

        <div class="sip-status-right">
          <button
            v-if="callStatus === CALL_STATUS.IDLE"
            type="button"
            class="sip-reconnect-btn"
            @click="reconnectSip"
          >
            SIP 재연결
          </button>
          <span class="status-badge" :class="getSipBadgeClass(callStatus)">
            <span class="badge-dot" :class="{ pulse: callStatus !== CALL_STATUS.IDLE }" aria-hidden="true"></span>
            {{ getSipStatusLabel(callStatus) }}
          </span>
        </div>
      </div>

      <!-- 인라인 SIP 오류 배너 (window.alert 대체) -->
      <div v-if="sipError" class="sip-alert-banner" role="alert">
        <div class="sip-alert-left">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10"/>
            <line x1="12" y1="8" x2="12" y2="12"/>
            <line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
          <span>{{ sipError }}</span>
        </div>
        <div class="sip-alert-actions">
          <button
            v-if="callStatus === CALL_STATUS.IDLE"
            type="button"
            class="sip-alert-btn"
            @click="reconnectSip"
          >
            재연결
          </button>
          <button
            type="button"
            class="sip-alert-close"
            aria-label="오류 메시지 닫기"
            @click="clearSipError"
          >
            닫기
          </button>
        </div>
      </div>

      <!-- 인라인 수신 전화 카드 (window.confirm 대체) -->
      <div v-if="incomingInvitation && !inbound" class="incoming-call-banner" role="alertdialog" aria-label="수신 전화 알림">
        <div class="incoming-call-info">
          <span class="badge-dot pulse incoming-dot" aria-hidden="true"></span>
          <span class="incoming-label">수신 전화</span>
          <span class="incoming-caller">{{ incomingCaller }}</span>
        </div>
        <div class="incoming-call-actions">
          <button type="button" class="incoming-btn incoming-accept" @click="acceptIncomingCall">
            수락
          </button>
          <button type="button" class="incoming-btn incoming-reject" @click="rejectIncomingCall">
            거절
          </button>
        </div>
      </div>
    </div>

    <div v-if="audioPlaybackBlocked" class="sip-alert-banner" role="alert">
      <span>브라우저가 상대방 음성 재생을 차단했습니다.</span>
      <button type="button" class="sip-reconnect-btn" @click="resumeRemoteAudio">음성 재생</button>
    </div>

    <!-- 3단 레이아웃: 다이얼러(왼쪽) + 채널 모니터(중간) + SIP 로그(오른쪽) -->
    <InboundCallPanel v-if="inbound"
      :status="callStatus" :caller="remoteCaller" :elapsed="formattedElapsed()"
      :extension="activeExtension" :muted="isMuted" :pending="isAnswering"
      @accept="acceptIncomingCall" @reject="rejectIncomingCall"
      @hangup="hangup" @mute="toggleMute">
      <template #controls>
        <CallControlPanel
          v-if="callStatus === CALL_STATUS.IN_CALL"
          :activeExtension="activeExtension"
          :availableExtensions="availableExtensions"
          :isOnHold="isOnHold"
          :isHoldPending="isHoldPending"
          :consultStatus="consultStatus"
          :consultTarget="consultTarget"
          :conferenceRoom="conferenceRoom"
          :monitorConferenceRoom="monitorConferenceRoom"
          :conferenceParticipants="conferenceParticipants"
          :isCallControlBusy="isCallControlBusy"
          @toggle-hold="toggleHold"
          @start-transfer="startAttendedTransfer"
          @complete-transfer="completeAttendedTransfer"
          @cancel-transfer="cancelAttendedTransfer"
          @start-conference="startConference"
          @merge-conference="mergeToConference"
          @kick-participant="handleKickParticipant"
        />
      </template>
    </InboundCallPanel>

    <div v-show="!inbound" class="dual-layout">

      <!-- ===== 왼쪽: 다이얼러 카드 ===== -->
      <section class="dialer-card" aria-label="수동 발신 다이얼러">
        <DialerDisplay
          v-model="targetNumber"
          :callStatus="callStatus"
          :isInProgress="isInProgress"
          :elapsedSeconds="elapsedSeconds"
          :recentNumbers="recentNumbers"
          :dialHint="dialHint"
          @backspace="backspace"
          @clear="clearNumber"
          @select-recent="selectRecent"
          @submit="handleDial"
        />

        <DialerKeypad :disabled="isInProgress" @digit-pressed="appendDigit" />

        <DialerActions
          :callStatus="callStatus"
          :recordingEnabled="recordingEnabled"
          :isInProgress="isInProgress"
          :isMuted="isMuted"
          @update:recordingEnabled="recordingEnabled = $event"
          @dial="handleDial"
          @hangup="hangup"
          @toggle-mute="toggleMute"
        />

        <CallControlPanel
          v-if="callStatus === CALL_STATUS.IN_CALL"
          :activeExtension="activeExtension"
          :availableExtensions="availableExtensions"
          :isOnHold="isOnHold"
          :isHoldPending="isHoldPending"
          :consultStatus="consultStatus"
          :consultTarget="consultTarget"
          :conferenceRoom="conferenceRoom"
          :monitorConferenceRoom="monitorConferenceRoom"
          :conferenceParticipants="conferenceParticipants"
          :isCallControlBusy="isCallControlBusy"
          @toggle-hold="toggleHold"
          @start-transfer="startAttendedTransfer"
          @complete-transfer="completeAttendedTransfer"
          @cancel-transfer="cancelAttendedTransfer"
          @start-conference="startConference"
          @merge-conference="mergeToConference"
          @kick-participant="handleKickParticipant"
        />
      </section>

      <!-- ===== 중간: 채널 모니터 패널 ===== -->
      <ChannelMonitorPanel
        :agent-account="activeExtension"
        :call-status="callStatus"
        @conference-update="handleConferenceUpdate"
      />

      <!-- ===== 오른쪽: SIP 로그 패널 ===== -->
      <SipLogPanel ref="sipLogPanel" :call-status="callStatus" />

    </div>

    <!-- WebRTC 원격 오디오 (숨김 요소) -->
    <audio ref="remoteAudio" autoplay></audio>

  </div>
</template>

<script>
import InboundCallPanel from './dialer/InboundCallPanel.vue';
import CallControlPanel from './dialer/CallControlPanel.vue';
import { ref } from 'vue';
import { useSip, CALL_STATUS } from '@/composables/useSip';
import SipLogPanel from './dialer/SipLogPanel.vue';
import DialerDisplay from './dialer/DialerDisplay.vue';
import DialerKeypad from './dialer/DialerKeypad.vue';
import DialerActions from './dialer/DialerActions.vue';
import ChannelMonitorPanel from './dialer/ChannelMonitorPanel.vue';

export default {
  name: 'DialerPage',
  emits: ['back', 'call-state-change'],
  props: { inbound: { type: Boolean, default: false } },
  components: { InboundCallPanel, CallControlPanel, SipLogPanel, DialerDisplay, DialerKeypad, DialerActions, ChannelMonitorPanel },
  setup() {
    const sipLogPanel = ref(null);
    const logConnector = (level, category, label, content) => {
      sipLogPanel.value?.handleSipLogConnector(level, category, label, content);
    };

    const remoteAudio = ref(null);
    const sip = useSip(remoteAudio, logConnector);

    return { sipLogPanel, remoteAudio, CALL_STATUS, ...sip };
  },
  data() {
    const mode = this.sipConfig.ctiMode;
    const modeLabels = {
      develop: '· 개발용 모의 발신',
      pstn: '· PSTN'
    };
    const dialHints = {
      develop: '개발 모드: 내선(5005·5006·5099) 또는 테스트 번호 입력 후 Enter',
      pstn: 'PSTN 모드: 내선(5XXX) 또는 9 + 국내 전화번호 입력 후 Enter'
    };
    return {
      modeLabel: modeLabels[mode] || '',
      dialHint: dialHints[mode] || '번호를 입력하거나 키패드를 눌러 발신하세요',
      targetNumber: '',
      recordingEnabled: false,
      recentNumbers: [],
      monitorConferenceRoom: '',
      conferenceParticipants: []
    };
  },
  watch: {
    callStatus() {
      this.emitCallState();
    },
    activeExtension() {
      this.emitCallState();
    },
    elapsedSeconds() {
      if (this.isInProgress) this.emitCallState();
    },
    targetNumber() {
      if (this.isInProgress) this.emitCallState();
    }
  },
  methods: {
    emitCallState() {
      this.$emit('call-state-change', {
        extension: this.activeExtension,
        isInProgress: this.isInProgress,
        isIncoming: Boolean(this.remoteCaller),
        callStatus: this.callStatus,
        targetNumber: this.remoteCaller || this.targetNumber,
        elapsedSeconds: this.elapsedSeconds
      });
    },
    async handleExtensionChange(ext) {
      await this.switchExtension(ext);
    },
    handleConferenceUpdate({ room, participants }) {
      this.monitorConferenceRoom = room || '';
      this.conferenceParticipants = participants || [];
    },
    async handleKickParticipant({ channel, roomId }) {
      await this.kickConferenceParticipant(channel, roomId);
    },
    appendDigit(digit) {
      if (this.targetNumber.length >= 20) return;
      this.targetNumber += digit;
    },
    backspace() {
      this.targetNumber = this.targetNumber.slice(0, -1);
    },
    clearNumber() {
      this.targetNumber = '';
    },
    selectRecent(num) {
      if (!this.isInProgress) {
        this.targetNumber = num;
      }
    },
    async handleDial() {
      const ok = await this.dial(this.targetNumber, this.recordingEnabled);
      if (ok) {
        const cleaned = this.targetNumber.trim();
        this.recentNumbers = [
          cleaned,
          ...this.recentNumbers.filter(n => n !== cleaned)
        ].slice(0, 3);
      }
    }
  },
  mounted() {
    this.loadExtensions();
    this.initSip();
    this.emitCallState();
  },
  beforeUnmount() {
    this.destroySip();
  }
};
</script>

<style scoped>
/* ==================== 페이지 래퍼 ==================== */

.dialer-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}

/* ==================== SIP 상태 배너 (원장 리본 스타일) ==================== */

.sip-status-banner {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.sip-status-card {
  background: var(--color-surface-subtle);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  padding: 12px 18px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.sip-status-left {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.sip-status-right {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.sip-icon-wrap {
  width: 34px;
  height: 34px;
  border-radius: 6px;
  background: var(--color-card);
  border: 1px solid var(--color-border);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.sip-icon-wrap svg {
  width: 17px;
  height: 17px;
  color: var(--color-primary);
}

.sip-label-group {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.sip-label {
  font-size: 12px;
  color: var(--color-text-secondary);
  font-weight: 600;
}

.sip-ext-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 2px;
}

.sip-ext-select {
  padding: 3px 8px;
  border-radius: 5px;
  border: 1px solid var(--color-border);
  background: var(--color-card);
  color: var(--color-text-primary);
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
}

.sip-ext-select:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.sip-ext-select:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.sip-reconnect-btn {
  padding: 5px 11px;
  border-radius: 5px;
  border: 1px solid var(--color-primary-border);
  background: var(--color-card);
  color: var(--color-primary);
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s;
  font-family: inherit;
}

.sip-reconnect-btn:hover {
  background: var(--color-primary-bg);
  border-color: var(--color-primary);
}

/* 인라인 오류 배너 */
.sip-alert-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 11px 16px;
  border-radius: 8px;
  background: var(--color-error-bg);
  border: 1px solid var(--color-error-border);
  color: var(--color-error-ink);
  font-size: 13px;
}

.sip-alert-left {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.sip-alert-left svg {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}

.sip-alert-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.sip-alert-btn,
.sip-alert-close {
  padding: 4px 10px;
  border-radius: 5px;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  font-family: inherit;
}

.sip-alert-btn {
  border: 1px solid var(--color-error-border);
  background: var(--color-card);
  color: var(--color-error-ink);
}

.sip-alert-btn:hover {
  background: var(--color-error-border);
}

.sip-alert-close {
  border: none;
  background: transparent;
  color: var(--color-error-ink);
}

.sip-alert-close:hover {
  text-decoration: underline;
}

/* 인라인 수신 전화 배너 */
.incoming-call-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 16px;
  border-radius: 8px;
  background: var(--color-violet-bg);
  border: 1px solid var(--color-violet-border);
  color: var(--color-violet-deep);
}

.incoming-call-info {
  display: flex;
  align-items: center;
  gap: 10px;
}

.incoming-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--color-violet);
}

.incoming-label {
  font-size: 12.5px;
  font-weight: 700;
}

.incoming-caller {
  font-family: var(--font-mono);
  font-size: 14px;
  font-weight: 700;
}

.incoming-call-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.incoming-btn {
  padding: 6px 14px;
  border-radius: 6px;
  border: none;
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
  color: #ffffff;
  font-family: inherit;
}

.incoming-accept {
  background: var(--color-success);
}

.incoming-accept:hover {
  background: var(--color-success-hover);
}

.incoming-reject {
  background: var(--color-error);
}

.incoming-reject:hover {
  background: var(--color-error-hover);
}

/* ==================== 상태 배지 (badge-incall) ==================== */

.badge-incall {
  background: var(--color-violet-bg);
  color: var(--color-violet-deep);
  border: 1px solid var(--color-violet-border);
}

.badge-incall .badge-dot {
  background: var(--color-violet);
}

/* ==================== 3단 워크벤치 그리드 ==================== */

.dual-layout {
  display: grid;
  grid-template-columns: minmax(308px, 344px) minmax(292px, 326px) minmax(0, 1fr);
  gap: 18px;
  align-items: stretch;
  min-width: 0;
}

/* ==================== 다이얼러 원장 패널 ==================== */

.dialer-card {
  width: 100%;
  background: var(--color-card);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

/* ==================== 반응형 ==================== */

@media (max-width: 1280px) {
  .dual-layout {
    grid-template-columns: minmax(308px, 352px) minmax(0, 1fr);
  }

  .dual-layout > :nth-child(2) {
    grid-column: 1 / -1;
    grid-row: 2;
  }
}

@media (max-width: 1024px) {
  .dual-layout {
    grid-template-columns: 1fr;
  }

  .dual-layout > :nth-child(2) {
    grid-column: auto;
    grid-row: auto;
  }

  .dialer-card {
    max-width: 460px;
    margin: 0 auto;
  }
}

@media (max-width: 480px) {
  .dialer-card {
    max-width: 100%;
  }

  .sip-status-card,
  .sip-alert-banner,
  .incoming-call-banner {
    flex-wrap: wrap;
  }
}
</style>
