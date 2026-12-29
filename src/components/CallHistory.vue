<template>
  <!-- ==================== 통화 이력 페이지 ==================== -->
  <div class="page-body">

    <!-- 요약 스트립 -->
    <div class="summary-strip" role="status" aria-live="polite">
      <div class="summary-chip">
        <span class="chip-dot primary" aria-hidden="true"></span>
        <span class="chip-label">총 통화</span>
        <span class="chip-value">{{ totalElements }}건</span>
      </div>
      <div class="summary-chip" title="현재 페이지에 표시된 통화 중 응답(ANSWERED) 건수">
        <span class="chip-dot success" aria-hidden="true"></span>
        <span class="chip-label">현재 페이지 응답</span>
        <span class="chip-value">{{ answeredCount }}건</span>
      </div>
      <div class="summary-chip" title="현재 페이지에 표시된 통화 중 미응답(NO ANSWER, BUSY, FAILED) 건수">
        <span class="chip-dot error" aria-hidden="true"></span>
        <span class="chip-label">현재 페이지 미응답</span>
        <span class="chip-value">{{ unansweredCount }}건</span>
      </div>
      <div class="last-updated-bar" v-if="lastFetchedAt">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
             stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10"/>
          <polyline points="12 6 12 12 16 14"/>
        </svg>
        마지막 갱신:&nbsp;<span class="time-value">{{ lastFetchedAt }}</span>
      </div>
    </div>

    <!-- 인라인 오디오 플레이어 바 (CDR 행 녹음 바로 듣기) -->
    <div v-if="playingRecording" class="audio-player-bar" role="region" aria-label="통화 녹음 재생기">
      <div class="audio-player-meta">
        <span class="audio-player-badge">재생 중</span>
        <span class="audio-player-name">{{ playingRecording }}</span>
      </div>
      <audio
        class="audio-player-control"
        controls
        autoplay
        :src="getRecordingUrl(playingRecording)"
        @ended="playingRecording = ''"
      ></audio>
      <button
        type="button"
        class="filter-reset-btn"
        aria-label="오디오 플레이어 닫기"
        @click="playingRecording = ''"
      >
        닫기
      </button>
    </div>

    <!-- 필터 바 -->
    <div class="cdr-filter-bar" role="search" aria-label="통화 이력 검색 및 필터">
      <div class="filter-input-wrap">
        <svg class="filter-input-icon" viewBox="0 0 24 24" fill="none"
             stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="11" cy="11" r="8"/>
          <line x1="21" y1="21" x2="16.65" y2="16.65"/>
        </svg>
        <input
          id="cdr-search-number"
          v-model="searchNumber"
          class="filter-input"
          type="text"
          placeholder="발신·수신 번호 검색..."
          aria-label="발신 또는 수신 번호 검색"
          @keydown.enter="handleFilter"
        />
      </div>

      <select
        id="cdr-search-disposition"
        v-model="searchDisposition"
        class="filter-select"
        aria-label="통화 상태 필터"
        @change="handleFilter"
      >
        <option
          v-for="opt in DISPOSITION_OPTIONS"
          :key="opt.value"
          :value="opt.value"
        >{{ opt.label }}</option>
      </select>

      <button id="cdr-search-btn" type="button" class="filter-search-btn" @click="handleFilter">
        검색
      </button>

      <button
        v-if="hasActiveFilter"
        type="button"
        class="filter-reset-btn"
        @click="resetFilter"
      >
        필터 초기화
      </button>
    </div>

    <!-- 섹션 헤더 -->
    <div class="section-header">
      <h2 class="section-title">통화 이력</h2>
      <span class="section-count">{{ totalElements }}건</span>
    </div>

    <!-- 로딩 -->
    <div v-if="loading" class="cdr-loading" role="status" aria-live="polite">
      <div class="cdr-spinner" aria-hidden="true"></div>
      <span>불러오는 중...</span>
    </div>

    <!-- 에러 -->
    <div v-else-if="errorMessage" class="cdr-error" role="alert">
      <div class="cdr-error-left">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
             stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10"/>
          <line x1="12" y1="8" x2="12" y2="12"/>
          <line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>
        <span>{{ errorMessage }}</span>
      </div>
      <button type="button" class="cdr-retry-btn" @click="refresh">다시 시도</button>
    </div>

    <!-- 테이블 -->
    <div v-else class="cdr-table-wrap">
      <div class="cdr-table-scroll">
        <table class="cdr-table">
          <thead>
            <tr>
              <th>통화 일시</th>
              <th>발신번호</th>
              <th>수신번호</th>
              <th>상태</th>
              <th class="col-duration" title="벨 울림을 포함한 전체 통화 경과 시간">통화시간</th>
              <th class="col-duration" title="상대방 응답 이후 실제 통화가 진행된 과금 시간(billsec)">과금시간</th>
              <th class="col-recording">녹음</th>
            </tr>
          </thead>
          <tbody>
            <!-- 데이터 없음 -->
            <tr v-if="records.length === 0">
              <td colspan="7" class="cdr-empty">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"
                     stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                  <polyline points="14 2 14 8 20 8"/>
                  <line x1="16" y1="13" x2="8" y2="13"/>
                  <line x1="16" y1="17" x2="8" y2="17"/>
                </svg>
                <div class="cdr-empty-text">
                  {{ hasActiveFilter ? '검색 조건에 해당하는 통화 이력이 없습니다.' : '조회된 통화 이력이 없습니다.' }}
                </div>
                <button
                  v-if="hasActiveFilter"
                  type="button"
                  class="filter-reset-btn cdr-empty-reset"
                  @click="resetFilter"
                >
                  필터 초기화
                </button>
              </td>
            </tr>
            <!-- CDR 행 -->
            <tr v-for="cdr in records" :key="cdr.id" class="cdr-row">
              <td class="cell-calldate">{{ formatCalldate(cdr.calldate) }}</td>
              <td class="cell-number">{{ cdr.src || '—' }}</td>
              <td class="cell-number">{{ cdr.dst || '—' }}</td>
              <td>
                <span class="status-badge" :class="dispositionBadgeClass(cdr.disposition)">
                  <span class="badge-dot" aria-hidden="true"></span>
                  {{ cdr.disposition || '—' }}
                </span>
              </td>
              <td class="cell-duration">{{ formatDuration(cdr.duration) }}</td>
              <td class="cell-duration">{{ formatDuration(cdr.billsec) }}</td>
              <td class="col-recording">
                <div v-if="cdr.recordingFile" class="cdr-rec-actions">
                  <button
                    type="button"
                    class="cdr-play-btn"
                    :class="{ 'is-playing': playingRecording === cdr.recordingFile }"
                    :title="`녹음 재생: ${cdr.recordingFile}`"
                    :aria-label="`${cdr.recordingFile} 재생`"
                    @click="togglePlayRecording(cdr.recordingFile)"
                  >
                    <svg v-if="playingRecording !== cdr.recordingFile" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <polygon points="6 4 20 12 6 20 6 4"/>
                    </svg>
                    <svg v-else viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <rect x="6" y="6" width="12" height="12" rx="1"/>
                    </svg>
                  </button>
                  <button
                    type="button"
                    class="cdr-rec-btn"
                    :title="`녹음 다운로드: ${cdr.recordingFile}`"
                    :aria-label="`${cdr.recordingFile} 다운로드`"
                    @click="downloadRecording(cdr.recordingFile)"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
                         stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                      <polyline points="7 10 12 15 17 10"/>
                      <line x1="12" y1="15" x2="12" y2="3"/>
                    </svg>
                  </button>
                </div>
                <span v-else class="cdr-rec-none">—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- 페이지네이션 -->
      <div class="cdr-pagination" v-if="totalElements > 0">
        <span class="pagination-info">{{ summaryText }}</span>
        <div class="pagination-buttons">
          <button
            id="cdr-prev-btn"
            type="button"
            class="pagination-btn"
            aria-label="이전 페이지"
            :disabled="!hasPrev"
            @click="prevPage"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
                 stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="15 18 9 12 15 6"/>
            </svg>
          </button>
          <span class="pagination-page">{{ currentPage + 1 }} / {{ totalPages }}</span>
          <button
            id="cdr-next-btn"
            type="button"
            class="pagination-btn"
            aria-label="다음 페이지"
            :disabled="!hasNext"
            @click="nextPage"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
                 stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="9 18 15 12 9 6"/>
            </svg>
          </button>
        </div>
      </div>
    </div>

  </div>
</template>

<script setup>
// 1. 외부 라이브러리 import
import { ref, computed, onMounted } from 'vue'

// 2. 내부 모듈 import
import { useCdr, DISPOSITION_OPTIONS } from '@/composables/useCdr'

// 4. composable 호출
const {
  records,
  totalElements,
  totalPages,
  currentPage,
  loading,
  errorMessage,
  searchNumber,
  searchDisposition,
  hasPrev,
  hasNext,
  summaryText,
  fetchCdr,
  applyFilter,
  prevPage,
  nextPage,
  formatDuration,
  formatCalldate,
  dispositionBadgeClass,
} = useCdr()

// 5. 로컬 state
const lastFetchedAt = ref('')
const playingRecording = ref('')

// 6. computed
const answeredCount = computed(() =>
  records.value.filter(r => r.disposition?.toUpperCase() === 'ANSWERED').length
)

const unansweredCount = computed(() =>
  records.value.filter(r => {
    const d = r.disposition?.toUpperCase() ?? ''
    return d === 'NO ANSWER' || d === 'BUSY' || d === 'FAILED'
  }).length
)

const hasActiveFilter = computed(() =>
  Boolean(searchNumber.value.trim() || searchDisposition.value)
)

// 7. 일반 함수
function getRecordingUrl(filename) {
  const base = process.env.VUE_APP_API_BASE_URL || ''
  return `${base}/api/recordings/${encodeURIComponent(filename)}`
}

function downloadRecording(filename) {
  const a = document.createElement('a')
  a.href = getRecordingUrl(filename)
  a.download = filename
  a.click()
}

function togglePlayRecording(filename) {
  playingRecording.value = playingRecording.value === filename ? '' : filename
}

function updateTimestamp() {
  const now = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  lastFetchedAt.value = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`
}

async function refresh() {
  await fetchCdr(currentPage.value)
  updateTimestamp()
}

async function handleFilter() {
  applyFilter()
  updateTimestamp()
}

async function resetFilter() {
  searchNumber.value = ''
  searchDisposition.value = ''
  await fetchCdr(0)
  updateTimestamp()
}

defineExpose({ refresh })

// 8. lifecycle hooks
onMounted(async () => {
  await fetchCdr(0)
  updateTimestamp()
})
</script>

<style scoped>
/* ==================== 요약 스트립 ==================== */

.summary-strip {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 18px;
  flex-wrap: wrap;
}

.summary-chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: var(--color-surface-warm);
  border: 1px solid var(--color-border);
  border-radius: 6px;
  padding: 8px 14px;
  font-size: 13px;
  color: var(--color-text-secondary);
}

.chip-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
}

.chip-dot.primary { background: var(--color-primary); }
.chip-dot.success { background: var(--color-success); }
.chip-dot.error   { background: var(--color-error); }

.chip-label {
  font-weight: 600;
  color: var(--color-text-primary);
}

.chip-value {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-weight: 700;
  color: var(--color-text-primary);
}

.last-updated-bar {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--color-text-secondary);
  background: var(--color-surface-warm);
  border: 1px solid var(--color-border);
  border-radius: 6px;
  padding: 8px 14px;
}

.last-updated-bar svg {
  width: 13px;
  height: 13px;
}

.time-value {
  font-weight: 700;
  color: var(--color-text-primary);
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}

/* ==================== 인라인 오디오 플레이어 ==================== */

.audio-player-bar {
  margin-bottom: 16px;
  padding: 12px 16px;
  border-radius: 8px;
  background: var(--color-card);
  border: 1px solid var(--color-primary-border);
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
}

.audio-player-meta {
  display: flex;
  align-items: center;
  gap: 8px;
}

.audio-player-badge {
  padding: 3px 8px;
  border-radius: 4px;
  background: var(--color-primary-bg);
  border: 1px solid var(--color-primary-border);
  color: var(--color-primary);
  font-size: 11px;
  font-weight: 700;
}

.audio-player-name {
  font-family: var(--font-mono);
  font-size: 12.5px;
  font-weight: 600;
  color: var(--color-text-primary);
}

.audio-player-control {
  flex: 1;
  min-width: 220px;
  height: 34px;
}

/* ==================== 필터 바 ==================== */

.cdr-filter-bar {
  display: flex;
  gap: 10px;
  margin-bottom: 18px;
  align-items: center;
  flex-wrap: wrap;
}

.filter-input-wrap {
  position: relative;
  flex: 1;
  min-width: 200px;
}

.filter-input-icon {
  position: absolute;
  left: 10px;
  top: 50%;
  transform: translateY(-50%);
  width: 14px;
  height: 14px;
  color: var(--color-text-secondary);
  pointer-events: none;
}

.filter-input {
  width: 100%;
  padding: 8px 12px 8px 32px;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  font-size: 13px;
  background: var(--color-card);
  color: var(--color-text-primary);
  transition: border-color 0.15s, box-shadow 0.15s;
}

.filter-input:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px rgba(39, 76, 119, 0.16);
}

.filter-select {
  padding: 8px 12px;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  font-size: 13px;
  background: var(--color-card);
  color: var(--color-text-primary);
  cursor: pointer;
  transition: border-color 0.15s, box-shadow 0.15s;
  min-width: 150px;
  font-family: inherit;
}

.filter-select:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px rgba(39, 76, 119, 0.16);
}

.filter-search-btn {
  padding: 8px 20px;
  background: var(--color-primary);
  color: #ffffff;
  border: none;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.15s;
  white-space: nowrap;
  font-family: inherit;
}

.filter-search-btn:hover {
  background: var(--color-primary-hover);
}

.filter-reset-btn {
  padding: 8px 14px;
  background: var(--color-card);
  color: var(--color-text-primary);
  border: 1px solid var(--color-border-strong);
  border-radius: 6px;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.15s, color 0.15s, background 0.15s;
  white-space: nowrap;
  font-family: inherit;
}

.filter-reset-btn:hover {
  border-color: var(--color-primary);
  color: var(--color-primary);
  background: var(--color-primary-bg);
}

/* ==================== 섹션 헤더 ==================== */

.section-header {
  display: flex;
  align-items: baseline;
  gap: 10px;
  margin-bottom: 12px;
}

.section-title {
  font-size: 15px;
  font-weight: 800;
  color: var(--color-text-primary);
  margin: 0;
}

.section-count {
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 600;
  color: var(--color-text-secondary);
}

/* ==================== 로딩 / 에러 ==================== */

.cdr-loading {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 44px;
  justify-content: center;
  color: var(--color-text-secondary);
  font-size: 13.5px;
  background: var(--color-card);
  border: 1px solid var(--color-border);
  border-radius: 8px;
}

.cdr-spinner {
  width: 20px;
  height: 20px;
  border: 2px solid var(--color-border);
  border-top-color: var(--color-primary);
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.cdr-error {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 15px 18px;
  background: var(--color-error-bg);
  border: 1px solid var(--color-error-border);
  border-radius: 8px;
  color: var(--color-error-ink);
  font-size: 13px;
  font-weight: 600;
}

.cdr-error-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.cdr-error-left svg {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}

.cdr-retry-btn {
  padding: 6px 12px;
  border-radius: 5px;
  border: 1px solid var(--color-error-border);
  background: var(--color-card);
  color: var(--color-error-ink);
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  font-family: inherit;
}

.cdr-retry-btn:hover {
  background: var(--color-error-border);
}

/* ==================== 원장 테이블 ==================== */

.cdr-table-wrap {
  background: var(--color-card);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  overflow: hidden;
}

.cdr-table-scroll {
  width: 100%;
  overflow-x: auto;
}

.cdr-table {
  width: 100%;
  min-width: 720px;
  border-collapse: collapse;
  font-size: 13px;
}

.cdr-table thead tr {
  background: var(--color-surface-subtle);
  border-bottom: 1.5px solid var(--color-border-strong);
}

.cdr-table th {
  padding: 11px 16px;
  text-align: left;
  font-size: 12px;
  font-weight: 700;
  color: var(--color-text-secondary);
  letter-spacing: 0.02em;
  white-space: nowrap;
}

.cdr-table th.col-duration {
  text-align: right;
}

.cdr-table td {
  padding: 12px 16px;
  color: var(--color-text-primary);
  border-bottom: 1px solid var(--color-border-soft);
  vertical-align: middle;
}

.cdr-row:last-child td {
  border-bottom: none;
}

.cdr-row:hover td {
  background: var(--color-surface-warm);
}

.cell-calldate {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 12.5px;
  color: var(--color-text-secondary);
  white-space: nowrap;
}

.cell-number {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 12.5px;
  font-weight: 600;
}

.cell-duration {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 12.5px;
  text-align: right;
  color: var(--color-text-secondary);
  white-space: nowrap;
}

.col-recording {
  text-align: center;
  width: 96px;
}

/* ==================== 녹음 재생 / 다운로드 버튼 ==================== */

.cdr-rec-actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.cdr-play-btn,
.cdr-rec-btn {
  width: 30px;
  height: 30px;
  border-radius: 5px;
  border: 1px solid var(--color-border);
  background: var(--color-card);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: var(--color-primary);
  transition: background 0.15s, border-color 0.15s;
}

.cdr-play-btn:hover,
.cdr-rec-btn:hover,
.cdr-play-btn.is-playing {
  background: var(--color-primary-bg);
  border-color: var(--color-primary);
}

.cdr-play-btn svg,
.cdr-rec-btn svg {
  width: 14px;
  height: 14px;
}

.cdr-rec-none {
  color: var(--color-text-secondary);
}

/* ==================== 데이터 없음 ==================== */

.cdr-empty {
  text-align: center;
  padding: 48px 20px;
  color: var(--color-text-secondary);
  font-size: 13.5px;
}

.cdr-empty svg {
  display: block;
  margin: 0 auto 12px;
  width: 32px;
  height: 32px;
  color: var(--color-text-secondary);
}

.cdr-empty-text {
  margin-bottom: 12px;
}

/* ==================== 페이지네이션 ==================== */

.cdr-pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 18px;
  border-top: 1px solid var(--color-border);
  background: var(--color-surface-subtle);
}

.pagination-info {
  font-size: 12.5px;
  color: var(--color-text-secondary);
  font-variant-numeric: tabular-nums;
}

.pagination-buttons {
  display: flex;
  align-items: center;
  gap: 8px;
}

.pagination-page {
  font-family: var(--font-mono);
  font-size: 12.5px;
  color: var(--color-text-primary);
  font-weight: 700;
  min-width: 48px;
  text-align: center;
  font-variant-numeric: tabular-nums;
}

.pagination-btn {
  width: 30px;
  height: 30px;
  border-radius: 5px;
  border: 1px solid var(--color-border);
  background: var(--color-card);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: var(--color-text-primary);
  transition: border-color 0.15s, color 0.15s, background 0.15s;
}

.pagination-btn:hover:not(:disabled) {
  border-color: var(--color-primary);
  color: var(--color-primary);
  background: var(--color-primary-bg);
}

.pagination-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.pagination-btn svg {
  width: 13px;
  height: 13px;
}

/* ==================== 반응형 ==================== */

@media (max-width: 900px) {
  .cdr-filter-bar {
    flex-direction: column;
    align-items: stretch;
  }

  .filter-input-wrap {
    min-width: unset;
  }
}

@media (max-width: 720px) {
  .last-updated-bar {
    margin-left: 0;
  }
}
</style>
