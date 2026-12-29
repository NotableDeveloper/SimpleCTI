<!-- [Composition API - <script setup>] -->
<template>
  <section class="sip-log-panel" aria-label="SIP 메시지 로그">

    <!-- ==================== 패널 헤더 ==================== -->
    <div class="log-panel-header">
      <div class="log-panel-header-left">
        <div class="log-panel-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="4 17 10 11 4 5"/>
            <line x1="12" y1="19" x2="20" y2="19"/>
          </svg>
        </div>
        <div class="log-panel-title-group">
          <div class="log-panel-title-row">
            <h3 class="log-panel-title">SIP 메시지 로그</h3>
            <span class="log-count-badge" aria-label="총 로그 수">{{ sipLogs.length }}</span>
          </div>
          <span class="log-panel-subtitle">실시간 SIP 시그널링 모니터</span>
        </div>
      </div>

      <div class="log-panel-header-right">
        <!-- 자동 스크롤 토글 (키보드·스크린리더 접근 가능) -->
        <label class="autoscroll-toggle" title="새 로그 수신 시 하단으로 자동 스크롤">
          <input
            type="checkbox"
            class="sr-only"
            role="switch"
            :aria-checked="sipAutoScroll"
            v-model="sipAutoScroll"
          />
          <div class="autoscroll-toggle-track" aria-hidden="true"></div>
          <span class="autoscroll-label" :class="{ 'autoscroll-label-on': sipAutoScroll }">자동 스크롤</span>
        </label>

        <!-- 로그 초기화 버튼 -->
        <button
          type="button"
          class="log-clear-btn"
          @click="clearSipLogs"
          title="SIP 로그 비우기"
          aria-label="SIP 로그 지우기"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="3 6 5 6 21 6"/>
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
            <path d="M10 11v6M14 11v6"/>
            <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
          </svg>
          지우기
        </button>
      </div>
    </div>

    <!-- ==================== 4그룹 핵심 필터 바 ==================== -->
    <div class="log-filter-bar" role="group" aria-label="SIP 메시지 필터">
      <span class="filter-label">필터</span>

      <button
        type="button"
        class="filter-chip"
        :class="{ active: sipLogFilter === 'all' }"
        data-filter="all"
        :aria-pressed="sipLogFilter === 'all'"
        title="모든 SIP 송수신 메시지"
        @click="sipLogFilter = 'all'"
      >
        전체
        <span class="filter-chip-count">{{ sipLogs.length }}</span>
      </button>

      <button
        type="button"
        class="filter-chip"
        :class="{ active: sipLogFilter === 'request' }"
        data-filter="request"
        :aria-pressed="sipLogFilter === 'request'"
        title="INVITE, REGISTER, ACK, BYE 등 SIP 요청"
        @click="sipLogFilter = 'request'"
      >
        <span class="filter-chip-dot dot-request" aria-hidden="true"></span>
        Request
        <span class="filter-chip-count">{{ filterCount('request') }}</span>
      </button>

      <button
        type="button"
        class="filter-chip"
        :class="{ active: sipLogFilter === 'ok' }"
        data-filter="ok"
        :aria-pressed="sipLogFilter === 'ok'"
        title="1xx 진행 · 2xx 성공 · 3xx 리다이렉트 응답"
        @click="sipLogFilter = 'ok'"
      >
        <span class="filter-chip-dot dot-ok" aria-hidden="true"></span>
        1xx–3xx
        <span class="filter-chip-count">{{ filterCount('ok') }}</span>
      </button>

      <button
        type="button"
        class="filter-chip"
        :class="{ active: sipLogFilter === 'err' }"
        data-filter="err"
        :aria-pressed="sipLogFilter === 'err'"
        title="4xx 클라이언트 오류 · 5xx 서버 오류 응답"
        @click="sipLogFilter = 'err'"
      >
        <span class="filter-chip-dot dot-err" aria-hidden="true"></span>
        4xx–5xx
        <span class="filter-chip-count">{{ filterCount('err') }}</span>
      </button>
    </div>

    <!-- ==================== 로그 터미널 영역 ==================== -->
    <div class="log-terminal" ref="containerRef" aria-live="polite">

      <!-- 빈 상태 (초기) -->
      <div v-if="sipLogs.length === 0" class="log-empty-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <polyline points="4 17 10 11 4 5"/>
          <line x1="12" y1="19" x2="20" y2="19"/>
        </svg>
        <p>SIP 메시지가 없습니다.<br>통화를 시작하면 실시간 시그널링 로그가 표시됩니다.</p>
      </div>

      <!-- 필터 결과 없음 상태 -->
      <div v-else-if="filteredSipLogs.length === 0" class="log-filter-empty">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="11" cy="11" r="8"/>
          <line x1="21" y1="21" x2="16.65" y2="16.65"/>
          <line x1="8" y1="11" x2="14" y2="11"/>
        </svg>
        <p>선택한 필터에 해당하는 메시지가 없습니다.</p>
      </div>

      <!-- 로그 항목 목록: 단일 v-for로 클릭 행 바로 아래에 상세 원문 펼침 -->
      <template v-else>
        <template v-for="entry in filteredSipLogs" :key="entry.id">
          <button
            type="button"
            class="log-entry expandable"
            :class="{ 'new-entry': entry.isNew, 'is-expanded': entry.expanded }"
            :aria-expanded="entry.expanded"
            @click="toggleDetail(entry)"
          >
            <span class="log-ts">{{ entry.timestamp }}</span>
            <span class="log-dir" :class="entry.direction" :aria-label="entry.direction === 'send' ? '송신' : '수신'">
              <svg v-if="entry.direction === 'send'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <line x1="12" y1="19" x2="12" y2="5"/>
                <polyline points="6 11 12 5 18 11"/>
              </svg>
              <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <line x1="12" y1="5" x2="12" y2="19"/>
                <polyline points="18 13 12 19 6 13"/>
              </svg>
            </span>
            <span class="log-msg" :class="getSipTypeClass(entry.summary)">{{ entry.firstLine }}</span>
            <svg class="log-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="9 18 15 12 9 6"/>
            </svg>
          </button>

          <div v-if="entry.expanded" class="log-detail expanded">
            <div class="log-detail-bar">
              <span class="log-detail-meta">Raw SIP Packet</span>
              <button
                type="button"
                class="log-copy-btn"
                @click.stop="copyRaw(entry)"
              >
                {{ copiedId === entry.id ? '복사됨' : '원문 복사' }}
              </button>
            </div>
            <pre>{{ entry.raw }}</pre>
          </div>
        </template>
      </template>

    </div>

    <!-- ==================== 패널 푸터 ==================== -->
    <div class="log-panel-footer">
      <div class="log-footer-left">
        <span class="log-stat">
          <span class="log-stat-dot send" aria-hidden="true"></span>
          <span>송신</span>
          <span class="log-stat-num">{{ sendCount }}</span>
        </span>
        <span class="log-stat">
          <span class="log-stat-dot recv" aria-hidden="true"></span>
          <span>수신</span>
          <span class="log-stat-num">{{ recvCount }}</span>
        </span>
        <span v-if="sipLogFilter !== 'all'" class="log-stat-filtered">
          <span>필터 결과</span>
          <span class="log-stat-filtered-num">{{ filteredSipLogs.length }}</span>
          <span>건</span>
        </span>
      </div>
      <div class="log-footer-right">
        <span v-if="callStatus !== CALL_STATUS.IDLE" class="live-indicator">
          <span class="live-dot" aria-hidden="true"></span>
          LIVE
        </span>
      </div>
    </div>

  </section>
</template>

<script setup>
// 1. 외부 라이브러리 import
import { ref } from 'vue';

// 2. 내부 모듈 import
import { useSipLog } from '@/composables/useSipLog';
import { CALL_STATUS } from '@/composables/useSip';

// 3. defineProps
defineProps({
  callStatus: {
    type: String,
    required: true
  }
});

// 4. composable 호출
const containerRef = ref(null);
const {
  sipLogs,
  sipLogFilter,
  sipAutoScroll,
  sendCount,
  recvCount,
  filteredSipLogs,
  handleSipLogConnector,
  toggleDetail,
  clearSipLogs,
  filterCount,
  getSipTypeClass
} = useSipLog(containerRef);

// 5. 로컬 state
const copiedId = ref(null);

// 7. 일반 함수
async function copyRaw(entry) {
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(entry.raw);
      copiedId.value = entry.id;
      setTimeout(() => {
        if (copiedId.value === entry.id) copiedId.value = null;
      }, 1500);
    }
  } catch (e) {
    console.warn('SIP 원문 복사 실패:', e);
  }
}

// Dialer.vue가 logConnector를 useSip에 전달할 수 있도록 노출합니다.
defineExpose({ handleSipLogConnector });
</script>

<style scoped>
/* ==================== SIP 로그 패널 ==================== */

.sip-log-panel {
  background: var(--color-card);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 540px;
  max-height: calc(100vh - 210px);
  min-width: 0;
}

/* --- 패널 헤더 --- */

.log-panel-header {
  padding: 13px 16px;
  background: var(--color-surface-subtle);
  border-bottom: 1px solid var(--color-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  flex-shrink: 0;
}

.log-panel-header-left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.log-panel-icon {
  width: 32px;
  height: 32px;
  border-radius: 6px;
  background: var(--color-terminal-bg);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.log-panel-icon svg {
  width: 15px;
  height: 15px;
  color: var(--color-terminal-blue);
}

.log-panel-title-group {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.log-panel-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.log-panel-title {
  font-size: 13.5px;
  font-weight: 800;
  color: var(--color-text-primary);
  margin: 0;
  white-space: nowrap;
  word-break: keep-all;
}

.log-panel-subtitle {
  font-size: 11px;
  color: var(--color-text-secondary);
  white-space: nowrap;
  word-break: keep-all;
}

.log-panel-header-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.log-count-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 22px;
  height: 20px;
  padding: 0 6px;
  border-radius: 4px;
  background: var(--color-muted-bg);
  border: 1px solid var(--color-border);
  color: var(--color-text-primary);
  font-size: 11px;
  font-weight: 700;
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}

/* 자동 스크롤 토글 */
.autoscroll-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  user-select: none;
  padding: 5px 10px;
  border-radius: 5px;
  border: 1px solid var(--color-border);
  background: var(--color-card);
  transition: border-color 0.15s, background 0.15s;
  position: relative;
}

.autoscroll-toggle:hover {
  border-color: var(--color-primary-border);
  background: var(--color-primary-bg);
}

.autoscroll-toggle-track {
  width: 28px;
  height: 16px;
  border-radius: 8px;
  background: var(--color-muted-track);
  position: relative;
  transition: background 0.2s;
  flex-shrink: 0;
}

.autoscroll-toggle-track::after {
  content: '';
  position: absolute;
  top: 2px;
  left: 2px;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--color-card);
  box-shadow: 0 1px 3px rgba(31, 28, 24, 0.2);
  transition: transform 0.2s;
}

.autoscroll-toggle input:checked + .autoscroll-toggle-track {
  background: var(--color-primary);
}

.autoscroll-toggle input:checked + .autoscroll-toggle-track::after {
  transform: translateX(12px);
}

.autoscroll-toggle input:focus-visible + .autoscroll-toggle-track {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.autoscroll-label {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--color-text-secondary);
  white-space: nowrap;
}

.autoscroll-label-on {
  color: var(--color-primary);
}

/* 로그 초기화 버튼 */
.log-clear-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 10px;
  border-radius: 5px;
  border: 1px solid var(--color-border);
  background: var(--color-card);
  color: var(--color-text-secondary);
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.15s, color 0.15s, background 0.15s;
  white-space: nowrap;
  font-family: inherit;
}

.log-clear-btn:hover {
  border-color: var(--color-error-border);
  color: var(--color-error-ink);
  background: var(--color-error-bg);
}

.log-clear-btn svg {
  width: 12px;
  height: 12px;
}

/* --- 필터 바 --- */

.log-filter-bar {
  padding: 9px 16px;
  background: var(--color-surface-warm);
  border-bottom: 1px solid var(--color-border);
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  flex-shrink: 0;
}

.filter-label {
  font-size: 11px;
  font-weight: 700;
  color: var(--color-text-secondary);
  margin-right: 2px;
  white-space: nowrap;
}

.filter-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 9px;
  border-radius: 5px;
  border: 1px solid var(--color-border);
  background: var(--color-card);
  color: var(--color-text-primary);
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.12s, background 0.12s, color 0.12s;
  font-family: var(--font-mono);
  user-select: none;
  white-space: nowrap;
}

.filter-chip:hover {
  border-color: var(--color-primary-border);
  background: var(--color-primary-bg);
}

.filter-chip-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex-shrink: 0;
}

.dot-request { background: var(--color-violet); }
.dot-ok      { background: var(--color-success); }
.dot-err     { background: var(--color-error); }

.filter-chip-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 16px;
  padding: 0 4px;
  border-radius: 4px;
  background: var(--color-muted-bg);
  color: var(--color-text-secondary);
  font-size: 11px;
  font-weight: 700;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}

.filter-chip[data-filter="all"].active {
  background: var(--color-text-primary);
  border-color: var(--color-text-primary);
  color: var(--color-sheet);
}

.filter-chip[data-filter="all"].active .filter-chip-count {
  background: rgba(252, 251, 247, 0.2);
  color: var(--color-sheet);
}

.filter-chip[data-filter="request"].active {
  background: var(--color-violet-bg);
  border-color: var(--color-violet-border);
  color: var(--color-violet-deep);
}

.filter-chip[data-filter="request"].active .filter-chip-count {
  background: var(--color-violet-border);
  color: var(--color-violet-deep);
}

.filter-chip[data-filter="ok"].active {
  background: var(--color-success-bg);
  border-color: var(--color-success-border);
  color: var(--color-success-ink);
}

.filter-chip[data-filter="ok"].active .filter-chip-count {
  background: var(--color-success-border);
  color: var(--color-success-ink);
}

.filter-chip[data-filter="err"].active {
  background: var(--color-error-bg);
  border-color: var(--color-error-border);
  color: var(--color-error-ink);
}

.filter-chip[data-filter="err"].active .filter-chip-count {
  background: var(--color-error-border);
  color: var(--color-error-ink);
}

/* --- 로그 터미널 영역 --- */

.log-terminal {
  flex: 1;
  overflow-y: auto;
  background: var(--color-terminal-bg);
  font-family: var(--font-mono);
  font-size: 12px;
  line-height: 1.5;
  padding: 8px 0;
  min-height: 0;
}

.log-terminal::-webkit-scrollbar { width: 6px; }
.log-terminal::-webkit-scrollbar-track { background: transparent; }
.log-terminal::-webkit-scrollbar-thumb { background: rgba(231, 226, 217, 0.2); border-radius: 3px; }
.log-terminal::-webkit-scrollbar-thumb:hover { background: rgba(231, 226, 217, 0.34); }

/* 빈 상태 (WCAG AA 6.5:1+ 대비 확보) */
.log-empty-state,
.log-filter-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 220px;
  color: var(--color-terminal-muted);
  padding: 40px 20px;
}

.log-empty-state svg,
.log-filter-empty svg {
  width: 28px;
  height: 28px;
  color: var(--color-terminal-muted);
}

.log-empty-state p,
.log-filter-empty p {
  font-size: 12px;
  color: #b5aea1;
  text-align: center;
  line-height: 1.6;
}

/* --- 로그 항목 (<button> 전환 + 회전 chevron) --- */

.log-entry {
  width: 100%;
  border: none;
  background: transparent;
  text-align: left;
  font-family: inherit;
  display: grid;
  grid-template-columns: 82px 16px minmax(0, 1fr) 16px;
  gap: 0 8px;
  align-items: center;
  padding: 5px 14px;
  border-bottom: 1px solid transparent;
  transition: background 0.1s;
  cursor: pointer;
}

.log-entry:hover {
  background: rgba(255, 255, 255, 0.05);
}

.log-entry.is-expanded {
  background: rgba(88, 166, 255, 0.08);
}

.log-entry:focus-visible {
  outline: 2px solid var(--color-terminal-blue);
  outline-offset: -2px;
}

@keyframes logEntryFlash {
  0%   { background: rgba(88, 166, 255, 0.14); }
  100% { background: transparent; }
}

.log-entry.new-entry {
  animation: logEntryFlash 0.8s ease-out forwards;
}

.log-ts {
  font-size: 11px;
  color: #9ba5b4;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.log-dir {
  display: flex;
  align-items: center;
  justify-content: center;
}

.log-dir svg {
  width: 12px;
  height: 12px;
}

.log-dir.send { color: var(--color-terminal-blue); }
.log-dir.recv { color: #56d364; }

/* 메시지 본문 요약 + SIP 신택스 하이라이팅 */
.log-msg {
  color: var(--color-terminal-ink);
  font-size: 11.5px;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
}

.log-msg.type-invite   { color: #d2a8ff; font-weight: 600; }
.log-msg.type-register { color: #58a6ff; font-weight: 600; }
.log-msg.type-ack      { color: #a8daff; }
.log-msg.type-bye,
.log-msg.type-cancel   { color: #ff9b8f; font-weight: 600; }
.log-msg.type-options  { color: #b8c4d4; }
.log-msg.type-1xx      { color: #e3b341; }
.log-msg.type-2xx      { color: #56d364; font-weight: 600; }
.log-msg.type-3xx      { color: #79c0ff; }
.log-msg.type-4xx      { color: #ff7b72; font-weight: 600; }
.log-msg.type-5xx      { color: #f85149; font-weight: 700; }

.log-chevron {
  width: 13px;
  height: 13px;
  color: #9ba5b4;
  transition: transform 0.15s;
}

.log-entry.is-expanded .log-chevron {
  transform: rotate(90deg);
  color: var(--color-terminal-blue);
}

/* 상세 펼침 영역 (클릭 행 바로 아래 렌더링) */
.log-detail {
  padding: 8px 14px 10px 24px;
  background: rgba(255, 255, 255, 0.03);
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.log-detail-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
}

.log-detail-meta {
  font-size: 11px;
  font-weight: 600;
  color: #9ba5b4;
}

.log-copy-btn {
  padding: 2px 8px;
  border-radius: 5px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  background: rgba(255, 255, 255, 0.06);
  color: var(--color-terminal-ink);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans KR', sans-serif;
}

.log-copy-btn:hover {
  background: rgba(88, 166, 255, 0.18);
  border-color: var(--color-terminal-blue);
}

.log-detail pre {
  font-family: 'SF Mono', 'Fira Code', 'Consolas', monospace;
  font-size: 11px;
  color: var(--color-terminal-ink);
  white-space: pre-wrap;
  word-break: break-all;
  line-height: 1.55;
}

/* --- 패널 푸터 --- */

.log-panel-footer {
  padding: 8px 16px;
  background: var(--color-terminal-bg);
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-shrink: 0;
}

.log-footer-left {
  display: flex;
  align-items: center;
  gap: 14px;
}

.log-stat {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  color: #9ba5b4;
}

.log-stat-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
}

.log-stat-dot.send { background: var(--color-terminal-blue); }
.log-stat-dot.recv { background: #56d364; }

.log-stat-num {
  color: var(--color-terminal-ink);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.log-stat-filtered {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: #9ba5b4;
  padding-left: 10px;
  border-left: 1px solid rgba(255, 255, 255, 0.12);
}

.log-stat-filtered-num {
  color: #e3b341;
  font-weight: 600;
}

.log-footer-right {
  font-size: 11px;
  color: #9ba5b4;
  display: flex;
  align-items: center;
  gap: 4px;
}

@keyframes livePulse {
  0%, 100% { opacity: 1; }
  50%       { opacity: 0.35; }
}

.live-indicator {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  font-weight: 600;
  color: #56d364;
}

.live-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #56d364;
  animation: livePulse 1.2s ease-in-out infinite;
}
</style>
