<template>
  <!-- ==================== 대시보드 뷰 (작업 진입 우선 + 원장 스펙) ==================== -->
  <div class="page-body dashboard-desk">

    <!-- 상단: 3열 비대칭 즉시 작업 론치 레인 -->
    <section class="launch-section" aria-label="빠른 작업 진입">
      <div class="launch-grid">

        <!-- [1] 주 작업: 수동 콜 발신 · 실시간 모니터링 -->
        <button
          type="button"
          class="launch-tile launch-tile--primary"
          @click="$emit('navigate', 'dial')"
        >
          <div class="launch-top">
            <span class="launch-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1-9.4 0-17-7.6-17-17 0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1L6.6 10.8z"/>
              </svg>
            </span>
            <span class="launch-live-tag" :class="isDialReady ? 'is-ready' : 'is-warn'">
              <span class="live-tag-dot" aria-hidden="true"></span>
              {{ isDialReady ? '발신 준비 완료' : '서버 상태 확인 필요' }}
            </span>
          </div>

          <div class="launch-copy">
            <h2 class="launch-title">수동 콜 발신 · 실시간 모니터링</h2>
            <p class="launch-desc">
              별도 소프트폰 없이 브라우저에서 WebRTC 발신과 Asterisk AMI 채널 브리지, 실시간 SIP 패킷을 바로 검증합니다.
            </p>
          </div>

          <div class="launch-foot">
            <span>다이얼러 워크스페이스 열기</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <line x1="5" y1="12" x2="19" y2="12"/>
              <polyline points="12 5 19 12 12 19"/>
            </svg>
          </div>
        </button>

        <!-- [2] 보조 작업: 녹음 파일 관리 -->
        <button
          type="button"
          class="launch-tile"
          @click="$emit('navigate', 'recordings')"
        >
          <div class="launch-top">
            <span class="launch-icon launch-icon--subtle" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 15c1.66 0 3-1.34 3-3V6c0-1.66-1.34-3-3-3S9 4.34 9 6v6c0 1.66 1.34 3 3 3z"/>
                <path d="M19 11a7 7 0 0 1-14 0"/>
                <line x1="12" y1="18" x2="12" y2="22"/>
              </svg>
            </span>
            <span class="launch-meta-tag">{{ appStatus.status === 'UP' ? 'WAV 보관함 정상' : 'API 확인 필요' }}</span>
          </div>

          <div class="launch-copy">
            <h2 class="launch-title">녹음 파일 관리</h2>
            <p class="launch-desc">
              서버 통화 녹음 WAV 목록을 검색하고 인라인 오디오 재생 또는 선택 일괄 다운로드를 실행합니다.
            </p>
          </div>

          <div class="launch-foot">
            <span>녹음 보관함 이동</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <line x1="5" y1="12" x2="19" y2="12"/>
              <polyline points="12 5 19 12 12 19"/>
            </svg>
          </div>
        </button>

        <!-- [3] 보조 작업: 통화 이력 (CDR) -->
        <button
          type="button"
          class="launch-tile"
          @click="$emit('navigate', 'cdr')"
        >
          <div class="launch-top">
            <span class="launch-icon launch-icon--subtle" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14 2 14 8 20 8"/>
                <line x1="16" y1="13" x2="8" y2="13"/>
                <line x1="16" y1="17" x2="8" y2="17"/>
              </svg>
            </span>
            <span class="launch-meta-tag">MariaDB CDR</span>
          </div>

          <div class="launch-copy">
            <h2 class="launch-title">통화 이력 (CDR)</h2>
            <p class="launch-desc">
              발신·수신번호와 통화 상태(ANSWERED · NO ANSWER · BUSY · FAILED)별 이력과 녹음을 조회합니다.
            </p>
          </div>

          <div class="launch-foot">
            <span>통화 이력 조회</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <line x1="5" y1="12" x2="19" y2="12"/>
              <polyline points="12 5 19 12 12 19"/>
            </svg>
          </div>
        </button>

      </div>
    </section>

    <!-- 하단: 2열 시스템 연결 스펙 원장 (시트 위 1px 직선 분할 — 중첩 카드 배제) -->
    <section class="ledger-section" aria-label="시스템 연결 상태 원장">
      <div class="ledger-section-head">
        <h2 class="ledger-section-title">연결 서비스 상태 원장</h2>
        <span class="ledger-section-meta">2개 핵심 노드 · Spring Boot &amp; Asterisk AMI</span>
      </div>

      <div class="ledger-grid">

        <!-- Application Server 원장 열 -->
        <div class="ledger-col" role="region" aria-label="Application Server 연결 상태">
          <div class="ledger-head">
            <div class="ledger-title-group">
              <h3 class="ledger-title">Application Server</h3>
              <span class="ledger-subtitle">Spring Boot Backend · REST API &amp; SSE</span>
            </div>
            <span class="status-badge" :class="getStatusClass(appStatus.status)">
              <span class="badge-dot" :class="appStatus.status === 'UP' ? 'pulse' : ''" aria-hidden="true"></span>
              {{ appStatus.status }}
            </span>
          </div>

          <div class="ledger-body">
            <div class="ledger-row">
              <span class="ledger-key">서비스 포트</span>
              <span class="ledger-val mono">{{ apiPort }}</span>
            </div>
            <div class="ledger-row">
              <span class="ledger-key">헬스 엔드포인트</span>
              <span class="ledger-val mono">/api/health</span>
            </div>
            <div class="ledger-row">
              <span class="ledger-key">응답 상태</span>
              <span class="ledger-val mono">{{ appStatus.status === 'UP' ? '200 OK' : appStatus.status }}</span>
            </div>
            <div class="ledger-row">
              <span class="ledger-key">실시간 이벤트 채널</span>
              <span class="ledger-val mono">/api/channel-events</span>
            </div>
            <div v-if="isAppFailed" class="ledger-error-bar" role="alert">
              <span>Application Server에 연결할 수 없습니다.</span>
              <button type="button" class="ledger-retry-btn" @click="$emit('retry')">다시 시도</button>
            </div>
          </div>
        </div>

        <!-- Asterisk PBX 원장 열 -->
        <div class="ledger-col" role="region" aria-label="Asterisk PBX 연결 상태">
          <div class="ledger-head">
            <div class="ledger-title-group">
              <h3 class="ledger-title">Asterisk PBX</h3>
              <span class="ledger-subtitle">VoIP Telephony Engine · AMI &amp; PJSIP</span>
            </div>
            <span class="status-badge" :class="getConnectionClass(asteriskStatus.connectionState)">
              <span class="badge-dot" :class="asteriskStatus.connectionState === 'CONNECTED' ? 'pulse' : ''" aria-hidden="true"></span>
              {{ asteriskStatus.connectionState }}
            </span>
          </div>

          <div class="ledger-body">
            <div class="ledger-row">
              <span class="ledger-key">AMI 호스트</span>
              <span class="ledger-val mono">{{ formatField(asteriskStatus.host) }}</span>
            </div>
            <div class="ledger-row">
              <span class="ledger-key">AMI 계정</span>
              <span class="ledger-val mono">{{ formatField(asteriskStatus.username) }}</span>
            </div>
            <div class="ledger-row">
              <span class="ledger-key">Asterisk 버전</span>
              <span class="ledger-val mono">{{ formatField(asteriskStatus.asteriskVersion) }}</span>
            </div>
            <div class="ledger-row">
              <span class="ledger-key">헬스 체크 주기</span>
              <span class="ledger-val mono">30s 자동 폴링</span>
            </div>
            <div v-if="isAsteriskFailed" class="ledger-error-bar" role="alert">
              <span>Asterisk AMI 서버에 연결할 수 없습니다.</span>
              <button type="button" class="ledger-retry-btn" @click="$emit('retry')">다시 시도</button>
            </div>
          </div>
        </div>

      </div>
    </section>

  </div>
</template>

<script setup>
// 1. 외부 라이브러리 import
import { computed } from 'vue';

// 3. defineProps / defineEmits
const props = defineProps({
  appStatus: {
    type: Object,
    required: true
  },
  asteriskStatus: {
    type: Object,
    required: true
  },
  lastUpdated: {
    type: Date,
    default: null
  },
  isLoading: {
    type: Boolean,
    default: false
  },
  apiPort: {
    type: String,
    default: ':8090'
  }
});

defineEmits(['navigate', 'retry']);

// 6. computed
const isAppFailed = computed(() =>
  ['DOWN', 'OFFLINE', 'ERROR'].includes(props.appStatus.status)
);

const isAsteriskFailed = computed(() =>
  ['ERROR', 'OFFLINE', 'DISCONNECTED'].includes(props.asteriskStatus.connectionState)
);

const isDialReady = computed(() =>
  props.appStatus.status === 'UP' && props.asteriskStatus.connectionState === 'CONNECTED'
);

// 7. 일반 함수

function formatField(value) {
  if (props.isLoading && !value) return '확인 중...';
  return value || '—';
}

function getStatusClass(status) {
  if (status === 'UP') return 'badge-success';
  if (status === 'CHECKING...') return 'badge-warning';
  return 'badge-error';
}

function getConnectionClass(state) {
  if (state === 'CONNECTED') return 'badge-success';
  if (state === 'UNKNOWN' || state === 'CONNECTING') return 'badge-warning';
  return 'badge-error';
}
</script>

<style scoped>
.dashboard-desk {
  display: flex;
  flex-direction: column;
  gap: 26px;
}

/* ==================== 상단 3열 비대칭 작업 론치 레인 ==================== */

.launch-grid {
  display: grid;
  grid-template-columns: 1.45fr 1fr 1fr;
  gap: 16px;
}

.launch-tile {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 14px;
  padding: 20px 22px;
  border-radius: 8px;
  border: 1px solid var(--color-border);
  background: var(--color-surface-warm);
  color: var(--color-text-primary);
  text-align: left;
  cursor: pointer;
  font-family: inherit;
  transition: border-color 0.16s, background 0.16s, transform 0.16s, box-shadow 0.16s;
}

.launch-tile:hover {
  border-color: var(--color-primary);
  background: var(--color-card);
  transform: translateY(-1px);
  box-shadow: 0 4px 14px rgba(31, 28, 24, 0.08);
}

.launch-tile--primary {
  background: var(--color-primary);
  border-color: var(--color-primary-hover);
  color: #ffffff;
}

.launch-tile--primary:hover {
  background: var(--color-primary-hover);
  border-color: var(--color-primary-hover);
  box-shadow: 0 6px 18px rgba(39, 76, 119, 0.24);
}

.launch-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.launch-icon {
  width: 34px;
  height: 34px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.15);
  color: #ffffff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.launch-icon--subtle {
  background: var(--color-card);
  border: 1px solid var(--color-border);
  color: var(--color-primary);
}

.launch-icon svg {
  width: 17px;
  height: 17px;
}

.launch-live-tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 9px;
  border-radius: 4px;
  font-size: 11.5px;
  font-weight: 700;
  white-space: nowrap;
}

.launch-live-tag.is-ready {
  background: rgba(255, 255, 255, 0.16);
  color: #f0fdf4;
}

.launch-live-tag.is-warn {
  background: rgba(254, 248, 231, 0.18);
  color: #fef3c7;
}

.live-tag-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #6ee7b7;
}

.launch-live-tag.is-warn .live-tag-dot {
  background: #fcd34d;
}

.launch-meta-tag {
  font-family: var(--font-mono);
  font-size: 11.5px;
  font-weight: 700;
  color: var(--color-text-secondary);
  padding: 3px 8px;
  border-radius: 4px;
  background: var(--color-surface-subtle);
  border: 1px solid var(--color-border-soft);
  white-space: nowrap;
}

.launch-copy {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.launch-title {
  font-size: 16.5px;
  font-weight: 800;
  letter-spacing: -0.015em;
  line-height: 1.3;
  margin: 0;
}

.launch-desc {
  font-size: 13px;
  line-height: 1.5;
  color: var(--color-text-secondary);
  word-break: keep-all;
  text-wrap: pretty;
}

.launch-tile--primary .launch-desc {
  color: #dbe8f8;
}

.launch-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 12px;
  border-top: 1px solid var(--color-border-soft);
  font-size: 12.5px;
  font-weight: 700;
  color: var(--color-primary);
}

.launch-tile--primary .launch-foot {
  border-top-color: rgba(255, 255, 255, 0.22);
  color: #ffffff;
}

.launch-foot svg {
  width: 15px;
  height: 15px;
  transition: transform 0.16s;
}

.launch-tile:hover .launch-foot svg {
  transform: translateX(3px);
}

/* ==================== 하단 2열 시스템 연결 스펙 원장 (플랫 아카이브 룰) ==================== */

.ledger-section {
  display: flex;
  flex-direction: column;
  gap: 0;
  border-top: 1.5px solid var(--color-border-strong);
  border-bottom: 1px solid var(--color-border);
  padding-top: 16px;
}

.ledger-section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--color-border);
}

.ledger-section-title {
  font-size: 15px;
  font-weight: 800;
  color: var(--color-text-primary);
  margin: 0;
}

.ledger-section-meta {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 12px;
  color: var(--color-text-secondary);
}

.ledger-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0;
}

.ledger-col {
  display: flex;
  flex-direction: column;
  padding: 16px 0 12px;
}

.ledger-col:first-child {
  padding-right: 28px;
  border-right: 1px solid var(--color-border);
}

.ledger-col:last-child {
  padding-left: 28px;
}

.ledger-head {
  padding-bottom: 12px;
  border-bottom: 1px solid var(--color-border-soft);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.ledger-title-group {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.ledger-title {
  font-size: 14.5px;
  font-weight: 800;
  color: var(--color-text-primary);
  margin: 0;
}

.ledger-subtitle {
  font-size: 12px;
  color: var(--color-text-secondary);
}

.ledger-body {
  display: flex;
  flex-direction: column;
  flex: 1;
}

.ledger-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 11px 0;
  border-bottom: 1px solid var(--color-border-soft);
}

.ledger-row:last-child {
  border-bottom: none;
}

.ledger-key {
  font-size: 13px;
  font-weight: 600;
  color: var(--color-text-secondary);
}

.ledger-val {
  font-size: 13px;
  font-weight: 700;
  color: var(--color-text-primary);
  text-align: right;
}

.ledger-val.mono {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}

.ledger-error-bar {
  margin-top: 8px;
  padding: 10px 12px;
  border-radius: 6px;
  background: var(--color-error-bg);
  border: 1px solid var(--color-error-border);
  color: var(--color-error-ink);
  font-size: 12px;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.ledger-retry-btn {
  padding: 4px 10px;
  border-radius: 5px;
  border: 1px solid var(--color-error-border);
  background: var(--color-card);
  color: var(--color-error-ink);
  font-size: 11.5px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  font-family: inherit;
}

.ledger-retry-btn:hover {
  background: var(--color-error-border);
}

/* ==================== 반응형 ==================== */

@media (max-width: 1080px) {
  .launch-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 900px) {
  .ledger-grid {
    grid-template-columns: 1fr;
  }

  .ledger-col:first-child {
    padding-right: 0;
    border-right: none;
    border-bottom: 1px solid var(--color-border);
    padding-bottom: 16px;
  }

  .ledger-col:last-child {
    padding-left: 0;
    padding-top: 16px;
  }
}
</style>
