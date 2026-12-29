<template>
  <div class="recordings-page">

    <!-- ==================== 요약 스트립 (타 뷰와 통일된 패턴) ==================== -->
    <div class="summary-strip" role="status" aria-live="polite">
      <div class="summary-chip">
        <span class="chip-dot primary" aria-hidden="true"></span>
        <span class="chip-label">전체 파일</span>
        <span class="chip-value">{{ recordings.length }}건</span>
      </div>
      <div class="summary-chip">
        <span class="chip-dot success" aria-hidden="true"></span>
        <span class="chip-label">선택됨</span>
        <span class="chip-value">{{ selectedRecordings.length }}건</span>
      </div>
      <div class="last-updated-bar">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10"/>
          <polyline points="12 6 12 12 16 14"/>
        </svg>
        마지막 갱신:&nbsp;<span class="time-value">{{ lastUpdated || '--:--:--' }}</span>
      </div>
    </div>

    <!-- ==================== 다운로드 알림 토스트 ==================== -->
    <div v-if="downloadToast" class="rec-toast" role="status" aria-live="polite">
      <span>{{ downloadToast }}</span>
    </div>

    <!-- ==================== 인라인 오디오 플레이어 바 ==================== -->
    <div v-if="playingFile" class="audio-player-bar" role="region" aria-label="녹음 파일 재생기">
      <div class="audio-player-meta">
        <span class="audio-player-badge">재생 중</span>
        <span class="audio-player-name">{{ playingFile }}</span>
      </div>
      <audio
        ref="inlineAudio"
        class="audio-player-control"
        controls
        autoplay
        :src="audioUrl"
        @ended="stopPlayback"
      ></audio>
      <button
        type="button"
        class="btn-icon-sm"
        aria-label="오디오 플레이어 닫기"
        @click="stopPlayback"
      >
        닫기
      </button>
    </div>

    <!-- ==================== 테이블 툴바 ==================== -->
    <div class="table-toolbar">
      <div class="toolbar-left">
        <h2 class="section-title">녹음 파일 목록</h2>
        <span class="section-count">{{ filteredRecordings.length }}건</span>
      </div>

      <div class="toolbar-right">
        <div class="search-input-wrap">
          <svg class="search-input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="11" cy="11" r="8"/>
            <line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input
            v-model="searchQuery"
            type="text"
            class="search-input"
            placeholder="파일명·날짜 검색..."
            aria-label="녹음 파일명 또는 날짜 검색"
          />
          <button
            v-if="searchQuery"
            type="button"
            class="search-clear-btn"
            aria-label="검색어 지우기"
            @click="searchQuery = ''"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <button
          type="button"
          class="btn btn-primary"
          :disabled="selectedRecordings.length === 0"
          @click="handleDownloadSelected"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="7 10 12 15 17 10"/>
            <line x1="12" y1="15" x2="12" y2="3"/>
          </svg>
          선택 다운로드
        </button>
      </div>
    </div>

    <!-- ==================== 로딩 상태 ==================== -->
    <div v-if="isLoading" class="rec-loading" role="status" aria-live="polite">
      <div class="rec-spinner" aria-hidden="true"></div>
      <span>녹음 파일 목록을 불러오는 중...</span>
    </div>

    <!-- ==================== 에러 상태 ==================== -->
    <div v-else-if="errorMessage" class="rec-error" role="alert">
      <div class="rec-error-left">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10"/>
          <line x1="12" y1="8" x2="12" y2="12"/>
          <line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>
        <span>{{ errorMessage }}</span>
      </div>
      <button type="button" class="rec-retry-btn" @click="loadRecordings">다시 시도</button>
    </div>

    <!-- ==================== 파일 테이블 카드 ==================== -->
    <div v-else class="table-card">

      <!-- 파일이 있을 때: 테이블 렌더링 -->
      <template v-if="filteredRecordings.length > 0">
        <div class="table-scroll">
          <table class="rec-table">
            <thead>
              <tr>
                <th class="col-checkbox">
                  <input
                    type="checkbox"
                    class="custom-checkbox"
                    aria-label="모든 녹음 파일 선택"
                    :checked="isAllSelected"
                    :indeterminate.prop="isIndeterminate"
                    @change="isAllSelected = $event.target.checked"
                  />
                </th>
                <th>파일명</th>
                <th class="col-ext">형식</th>
                <th class="col-datetime">녹음 일시</th>
                <th class="col-action">작업</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="item in filteredRecordings"
                :key="item.filename"
                :class="{
                  'row-selected': selectedRecordings.includes(item.filename),
                  'row-playing': playingFile === item.filename
                }"
              >
                <td class="col-checkbox">
                  <input
                    type="checkbox"
                    class="custom-checkbox"
                    :aria-label="`${item.filename} 선택`"
                    :value="item.filename"
                    v-model="selectedRecordings"
                  />
                </td>

                <td>
                  <div class="filename-cell">
                    <div class="file-icon-wrap" aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M9 18V5l12-2v13"/>
                        <circle cx="6" cy="18" r="3"/>
                        <circle cx="18" cy="16" r="3"/>
                      </svg>
                    </div>
                    <span class="filename-text">{{ item.filename }}</span>
                  </div>
                </td>

                <td class="col-ext">
                  <span class="ext-badge">WAV</span>
                </td>

                <td class="col-datetime">
                  <div class="datetime-cell">
                    <span class="datetime-date">{{ item.datetime.date }}</span>
                    <span v-if="item.datetime.time" class="datetime-time">{{ item.datetime.time }}</span>
                  </div>
                </td>

                <td class="col-action">
                  <div class="row-actions">
                    <button
                      type="button"
                      class="btn-icon-sm"
                      :class="{ 'is-playing': playingFile === item.filename }"
                      :aria-label="`${item.filename} ${playingFile === item.filename ? '재생 중지' : '브라우저 재생'}`"
                      @click="togglePlay(item.filename)"
                    >
                      <svg v-if="playingFile !== item.filename" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <polygon points="6 4 20 12 6 20 6 4"/>
                      </svg>
                      <svg v-else viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <rect x="6" y="6" width="12" height="12" rx="1"/>
                      </svg>
                      {{ playingFile === item.filename ? '중지' : '재생' }}
                    </button>
                    <button
                      type="button"
                      class="btn-icon-sm"
                      :aria-label="`${item.filename} 다운로드`"
                      @click="handleDownloadSingle(item.filename)"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                        <polyline points="7 10 12 15 17 10"/>
                        <line x1="12" y1="15" x2="12" y2="3"/>
                      </svg>
                      다운로드
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>

      <!-- 검색 결과 없음 상태 -->
      <div v-else-if="recordings.length > 0 && searchQuery" class="empty-state">
        <div class="empty-title">검색 조건에 맞는 녹음 파일이 없습니다</div>
        <div class="empty-desc">검색어를 지우고 전체 녹음 목록을 확인해보세요.</div>
        <button type="button" class="btn btn-outline" @click="searchQuery = ''">검색 초기화</button>
      </div>

      <!-- 빈 상태 UI -->
      <div v-else class="empty-state">
        <div class="empty-icon-wrap" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 15c1.66 0 3-1.34 3-3V6c0-1.66-1.34-3-3-3S9 4.34 9 6v6c0 1.66 1.34 3 3 3z"/>
            <path d="M17.91 12c-.49 0-.9.36-.98.85C16.52 15.2 14.47 17 12 17s-4.52-1.8-4.93-4.15c-.08-.49-.49-.85-.98-.85-.61 0-1.09.54-1 1.14.49 3 2.89 5.35 5.91 5.78V21c0 .55.45 1 1 1s1-.45 1-1v-2.08c3.02-.43 5.42-2.78 5.91-5.78.1-.6-.39-1.14-1-1.14z"/>
          </svg>
        </div>
        <div class="empty-title">녹음 파일이 없습니다</div>
        <div class="empty-desc">
          통화 녹음이 활성화된 상태에서 발신 통화를 진행하면<br>
          이 목록에 파일이 표시됩니다.
        </div>
        <button type="button" class="btn btn-outline" @click="loadRecordings">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="23 4 23 10 17 10"/>
            <polyline points="1 20 1 14 7 14"/>
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
          </svg>
          새로고침
        </button>
      </div>

    </div>

  </div>
</template>

<script>
import { useRecordings } from '@/composables/useRecordings';

export default {
  name: 'RecordingsPage',
  emits: ['back'],
  setup() {
    const {
      recordings,
      selectedRecordings,
      isRefreshing,
      isLoading,
      errorMessage,
      lastUpdated,
      isAllSelected,
      isIndeterminate,
      parsedRecordings,
      loadRecordings,
      downloadFile,
      downloadSelected
    } = useRecordings();

    return {
      recordings,
      selectedRecordings,
      isRefreshing,
      isLoading,
      errorMessage,
      lastUpdated,
      isAllSelected,
      isIndeterminate,
      parsedRecordings,
      loadRecordings,
      downloadFile,
      downloadSelected
    };
  },
  data() {
    return {
      searchQuery: '',
      playingFile: '',
      downloadToast: '',
      toastTimer: null
    };
  },
  computed: {
    filteredRecordings() {
      const q = this.searchQuery.trim().toLowerCase();
      if (!q) return this.parsedRecordings;
      return this.parsedRecordings.filter(item =>
        item.filename.toLowerCase().includes(q) ||
        item.datetime.date.toLowerCase().includes(q) ||
        item.datetime.time.toLowerCase().includes(q)
      );
    },
    audioUrl() {
      if (!this.playingFile) return '';
      return `/api/recordings/${encodeURIComponent(this.playingFile)}`;
    }
  },
  methods: {
    togglePlay(filename) {
      if (this.playingFile === filename) {
        this.stopPlayback();
      } else {
        this.playingFile = filename;
      }
    },
    stopPlayback() {
      this.playingFile = '';
    },
    showToast(message) {
      this.downloadToast = message;
      clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => {
        this.downloadToast = '';
      }, 2800);
    },
    handleDownloadSingle(filename) {
      this.downloadFile(filename);
      this.showToast(`${filename} 다운로드를 시작합니다.`);
    },
    handleDownloadSelected() {
      const count = this.selectedRecordings.length;
      if (count === 0) return;
      this.downloadSelected();
      this.showToast(
        count > 1
          ? `${count}개 파일 다운로드를 시작합니다. 브라우저에서 다중 다운로드 허용이 필요할 수 있습니다.`
          : `${this.selectedRecordings[0]} 다운로드를 시작합니다.`
      );
    }
  },
  mounted() {
    this.loadRecordings();
  },
  beforeUnmount() {
    clearTimeout(this.toastTimer);
  }
};
</script>

<style scoped>
.recordings-page {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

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

/* ==================== 토스트 & 인라인 오디오 플레이어 ==================== */

.rec-toast {
  margin-bottom: 14px;
  padding: 10px 14px;
  border-radius: 6px;
  background: var(--color-primary-bg);
  border: 1px solid var(--color-primary-border);
  color: var(--color-text-primary);
  font-size: 12.5px;
  font-weight: 600;
}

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
  min-width: 0;
}

.audio-player-badge {
  padding: 3px 8px;
  border-radius: 4px;
  background: var(--color-primary-bg);
  border: 1px solid var(--color-primary-border);
  color: var(--color-primary);
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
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

/* ==================== 테이블 툴바 ==================== */

.table-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
  gap: 12px;
  flex-wrap: wrap;
}

.toolbar-left {
  display: flex;
  align-items: baseline;
  gap: 10px;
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

.toolbar-right {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.search-input-wrap {
  position: relative;
  min-width: 240px;
}

.search-input-icon {
  position: absolute;
  left: 10px;
  top: 50%;
  transform: translateY(-50%);
  width: 14px;
  height: 14px;
  color: var(--color-text-secondary);
  pointer-events: none;
}

.search-input {
  width: 100%;
  padding: 8px 30px 8px 32px;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  font-size: 13px;
  background: var(--color-card);
  color: var(--color-text-primary);
  transition: border-color 0.15s, box-shadow 0.15s;
}

.search-input:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px rgba(39, 76, 119, 0.16);
}

.search-clear-btn {
  position: absolute;
  right: 7px;
  top: 50%;
  transform: translateY(-50%);
  width: 20px;
  height: 20px;
  border-radius: 50%;
  border: none;
  background: var(--color-surface-subtle);
  color: var(--color-text-secondary);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.search-clear-btn svg {
  width: 11px;
  height: 11px;
}

/* ==================== 버튼 ==================== */

.btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s, color 0.15s;
  border: 1px solid transparent;
  white-space: nowrap;
  font-family: inherit;
}

.btn svg {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
}

.btn-primary {
  background: var(--color-primary);
  color: #ffffff;
}

.btn-primary:hover:not(:disabled) {
  background: var(--color-primary-hover);
}

/* 고대비 중립 비활성 상태 (WCAG AA 6.0:1+) */
.btn-primary:disabled {
  background: var(--color-muted-bg);
  color: var(--color-text-secondary);
  border-color: var(--color-border);
  cursor: not-allowed;
}

.btn-outline {
  background: var(--color-card);
  color: var(--color-text-primary);
  border-color: var(--color-border-strong);
}

.btn-outline:hover {
  border-color: var(--color-primary);
  color: var(--color-primary);
  background: var(--color-primary-bg);
}

.btn-icon-sm {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 5px 10px;
  border-radius: 5px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.15s, color 0.15s, background 0.15s;
  border: 1px solid var(--color-border);
  background: var(--color-card);
  color: var(--color-text-primary);
  white-space: nowrap;
  font-family: inherit;
}

.btn-icon-sm svg {
  width: 13px;
  height: 13px;
}

.btn-icon-sm:hover,
.btn-icon-sm.is-playing {
  border-color: var(--color-primary);
  color: var(--color-primary);
  background: var(--color-primary-bg);
}

/* ==================== 로딩 / 에러 ==================== */

.rec-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 48px 20px;
  color: var(--color-text-secondary);
  font-size: 13.5px;
  background: var(--color-card);
  border: 1px solid var(--color-border);
  border-radius: 8px;
}

.rec-spinner {
  width: 20px;
  height: 20px;
  border: 2px solid var(--color-border);
  border-top-color: var(--color-primary);
  border-radius: 50%;
  animation: recSpin 0.7s linear infinite;
}

@keyframes recSpin {
  to { transform: rotate(360deg); }
}

.rec-error {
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

.rec-error-left {
  display: flex;
  align-items: center;
  gap: 8px;
}

.rec-error-left svg {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
}

.rec-retry-btn {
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

.rec-retry-btn:hover {
  background: var(--color-error-border);
}

/* ==================== 원장 테이블 ==================== */

.table-card {
  background: var(--color-card);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  overflow: hidden;
}

.table-scroll {
  width: 100%;
  overflow-x: auto;
}

.rec-table {
  width: 100%;
  min-width: 640px;
  border-collapse: collapse;
}

.rec-table thead {
  background: var(--color-surface-subtle);
  border-bottom: 1.5px solid var(--color-border-strong);
}

.rec-table thead th {
  padding: 11px 16px;
  font-size: 12px;
  font-weight: 700;
  color: var(--color-text-secondary);
  text-align: left;
  letter-spacing: 0.02em;
  white-space: nowrap;
}

.rec-table thead th.col-checkbox {
  width: 48px;
  text-align: center;
}

.rec-table thead th.col-ext {
  width: 84px;
}

.rec-table thead th.col-datetime {
  width: 180px;
}

.rec-table thead th.col-action {
  width: 184px;
  text-align: right;
}

.rec-table tbody tr {
  border-bottom: 1px solid var(--color-border-soft);
  transition: background 0.1s;
}

.rec-table tbody tr:last-child {
  border-bottom: none;
}

.rec-table tbody tr:hover {
  background: var(--color-surface-warm);
}

.rec-table tbody tr.row-selected,
.rec-table tbody tr.row-playing {
  background: var(--color-primary-bg);
}

.rec-table tbody td {
  padding: 12px 16px;
  font-size: 13px;
  color: var(--color-text-primary);
  vertical-align: middle;
}

.rec-table tbody td.col-checkbox {
  text-align: center;
}

.row-actions {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  width: 100%;
}

/* ==================== 커스텀 체크박스 ==================== */

.custom-checkbox {
  appearance: none;
  -webkit-appearance: none;
  width: 16px;
  height: 16px;
  border: 1.5px solid var(--color-border-strong);
  border-radius: 4px;
  background: var(--color-card);
  cursor: pointer;
  transition: border-color 0.15s, background 0.15s;
  position: relative;
  vertical-align: middle;
  flex-shrink: 0;
}

.custom-checkbox:hover {
  border-color: var(--color-primary);
}

.custom-checkbox:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.custom-checkbox:checked {
  background: var(--color-primary);
  border-color: var(--color-primary);
}

.custom-checkbox:checked::after {
  content: '';
  position: absolute;
  top: 1px;
  left: 4px;
  width: 4px;
  height: 7px;
  border: 2px solid #ffffff;
  border-top: none;
  border-left: none;
  transform: rotate(45deg);
}

.custom-checkbox:indeterminate {
  background: var(--color-primary);
  border-color: var(--color-primary);
}

.custom-checkbox:indeterminate::after {
  content: '';
  position: absolute;
  top: 5px;
  left: 2px;
  width: 8px;
  height: 2px;
  background: #ffffff;
}

/* ==================== 파일명 · 확장자 · 일시 셀 ==================== */

.filename-cell {
  display: flex;
  align-items: center;
  gap: 10px;
}

.file-icon-wrap {
  width: 30px;
  height: 30px;
  border-radius: 6px;
  background: var(--color-surface-subtle);
  border: 1px solid var(--color-border);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.file-icon-wrap svg {
  width: 15px;
  height: 15px;
  color: var(--color-primary);
}

.filename-text {
  font-family: var(--font-mono);
  font-size: 12.5px;
  font-weight: 600;
  color: var(--color-text-primary);
}

.ext-badge {
  display: inline-flex;
  align-items: center;
  padding: 3px 8px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.04em;
  background: var(--color-surface-subtle);
  color: var(--color-text-secondary);
  border: 1px solid var(--color-border);
  font-family: var(--font-mono);
}

.datetime-cell {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.datetime-date {
  font-size: 13px;
  font-weight: 600;
  color: var(--color-text-primary);
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}

.datetime-time {
  font-size: 11.5px;
  color: var(--color-text-secondary);
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}

/* ==================== 빈 상태 UI ==================== */

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 56px 28px;
  text-align: center;
  gap: 12px;
}

.empty-icon-wrap {
  width: 56px;
  height: 56px;
  border-radius: 10px;
  background: var(--color-surface-subtle);
  border: 1px solid var(--color-border);
  display: flex;
  align-items: center;
  justify-content: center;
}

.empty-icon-wrap svg {
  width: 28px;
  height: 28px;
  color: var(--color-text-secondary);
}

.empty-title {
  font-size: 14.5px;
  font-weight: 800;
  color: var(--color-text-primary);
}

.empty-desc {
  font-size: 13px;
  color: var(--color-text-secondary);
  line-height: 1.6;
  max-width: 340px;
}

@media (max-width: 720px) {
  .last-updated-bar {
    margin-left: 0;
  }

  .search-input-wrap {
    flex: 1;
    min-width: 180px;
  }
}
</style>
