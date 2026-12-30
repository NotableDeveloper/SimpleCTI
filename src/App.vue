<template>
  <div id="main-app" class="desk-shell">

    <!-- ==================== 상단 색인 헤더 & 폴더 탭 레일 ==================== -->
    <header class="desk-header">
      <div class="desk-header-left">
        <!-- 브랜드 앵커 -->
        <a
          href="#status"
          class="desk-brand"
          aria-label="Simple CTI 대시보드로 이동"
          @click.prevent="navigateTo('status')"
        >
          <span class="brand-seal" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
              <path d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1-9.4 0-17-7.6-17-17 0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1L6.6 10.8z"/>
            </svg>
          </span>
          <span class="brand-copy">
            <span class="brand-title">Simple CTI</span>
            <span class="brand-subtitle">Admin Console</span>
          </span>
        </a>

        <!-- 상단 물리 폴더 탭 내비게이션 -->
        <nav class="folder-tabs" aria-label="화면 탐색">
          <button
            type="button"
            class="folder-tab"
            :class="{ active: currentView === 'status' }"
            :aria-current="currentView === 'status' ? 'page' : undefined"
            @click="navigateTo('status')"
          >
            <span class="tab-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                <rect x="3" y="3" width="7" height="7" rx="1.5"/>
                <rect x="14" y="3" width="7" height="7" rx="1.5"/>
                <rect x="3" y="14" width="7" height="7" rx="1.5"/>
                <rect x="14" y="14" width="7" height="7" rx="1.5"/>
              </svg>
            </span>
            <span class="tab-label">대시보드</span>
          </button>

          <button
            type="button"
            class="folder-tab"
            :class="{ active: currentView === 'dial' }"
            :aria-current="currentView === 'dial' ? 'page' : undefined"
            @click="navigateTo('dial')"
          >
            <span class="tab-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                <path d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1-9.4 0-17-7.6-17-17 0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1L6.6 10.8z"/>
              </svg>
            </span>
            <span class="tab-label">수동 콜</span>
            <span
              v-if="activeCall.isInProgress"
              class="nav-live-dot"
              aria-label="통화 진행 중"
              title="통화 진행 중"
            ></span>
          </button>

          <button type="button" class="folder-tab"
            :class="{ active: currentView === 'inbound' }"
            :aria-current="currentView === 'inbound' ? 'page' : undefined"
            @click="navigateTo('inbound')">
            <span class="tab-label">인바운드</span>
            <span v-if="activeCall.callStatus === 'Ringing'" class="nav-live-dot" aria-label="수신 전화"></span>
          </button>

          <button
            type="button"
            class="folder-tab"
            :class="{ active: currentView === 'recordings' }"
            :aria-current="currentView === 'recordings' ? 'page' : undefined"
            @click="navigateTo('recordings')"
          >
            <span class="tab-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 15c1.66 0 3-1.34 3-3V6c0-1.66-1.34-3-3-3S9 4.34 9 6v6c0 1.66 1.34 3 3 3zm5.91-3c-.49 0-.9.36-.98.85C16.52 15.2 14.47 17 12 17s-4.52-1.8-4.93-4.15c-.08-.49-.49-.85-.98-.85-.61 0-1.09.54-1 1.14.49 3 2.89 5.35 5.91 5.78V21c0 .55.45 1 1 1s1-.45 1-1v-2.08c3.02-.43 5.42-2.78 5.91-5.78.1-.6-.39-1.14-1-1.14z"/>
              </svg>
            </span>
            <span class="tab-label">녹음 파일</span>
          </button>

          <button
            type="button"
            class="folder-tab"
            :class="{ active: currentView === 'cdr' }"
            :aria-current="currentView === 'cdr' ? 'page' : undefined"
            @click="navigateTo('cdr')"
          >
            <span class="tab-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                <path d="M13 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9l-6-6zm-1 14H7v-2h5v2zm3-4H7v-2h8v2zm0-4H7V7h8v2z"/>
              </svg>
            </span>
            <span class="tab-label">통화 이력</span>
          </button>
        </nav>
      </div>

      <!-- 우측 상시 상태 리본 & 뷰 액션 -->
      <div class="status-ribbon">
        <!-- 타 뷰 탐색 중 활성 통화 미니 배너 -->
        <div
          v-if="activeCall.isInProgress && currentView !== activeCallView"
          class="active-call-pill"
          role="status"
          aria-live="polite"
        >
          <span class="badge-dot pulse active-call-dot" aria-hidden="true"></span>
          <span class="active-call-num">{{ activeCall.targetNumber || '통화 중' }}</span>
          <span class="active-call-time">{{ formattedActiveElapsed }}</span>
          <button
            type="button"
            class="active-call-return"
            @click="navigateTo(activeCallView)"
          >
            통화 화면으로
          </button>
          <button
            type="button"
            class="active-call-hangup"
            aria-label="활성 통화 종료"
            @click="hangupActiveCall"
          >
            종료
          </button>
        </div>

        <!-- 상시 라이브 헬스 플레이트 -->
        <button
          type="button"
          class="ribbon-plate"
          :class="appRibbonClass"
          :title="`Application Server 상태: ${appStatus.status}`"
          @click="navigateTo('status')"
        >
          <span class="badge-dot" :class="{ pulse: appStatus.status === 'UP' }" aria-hidden="true"></span>
          <span>APP {{ appStatus.status === 'CHECKING...' ? '확인' : appStatus.status }}</span>
        </button>

        <button
          type="button"
          class="ribbon-plate"
          :class="asteriskRibbonClass"
          :title="`Asterisk AMI 연결 상태: ${asteriskStatus.connectionState}`"
          @click="navigateTo('status')"
        >
          <span class="badge-dot" :class="{ pulse: asteriskStatus.connectionState === 'CONNECTED' }" aria-hidden="true"></span>
          <span>AMI {{ asteriskRibbonLabel }}</span>
        </button>

        <button
          type="button"
          class="ribbon-plate"
          :class="sipRibbonClass"
          :title="`WebRTC SIP 상태: ${activeCall.extension ? activeCall.extension + ' ' : ''}${sipRibbonLabel}`"
          @click="navigateTo('dial')"
        >
          <span class="badge-dot" :class="{ pulse: activeCall.isInProgress }" aria-hidden="true"></span>
          <span>SIP {{ activeCall.extension ? `${activeCall.extension} ` : '' }}{{ sipRibbonLabel }}</span>
        </button>

        <!-- 다이얼러 뷰: 대시보드 복귀 / 기타 뷰: 현재 뷰 새로고침 -->
        <button
          v-if="currentView === 'dial'"
          type="button"
          class="refresh-btn"
          @click="navigateTo('status')"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
          대시보드
        </button>

        <button
          v-else
          type="button"
          class="refresh-btn"
          :class="{ spinning: isViewRefreshing }"
          :disabled="isViewRefreshing"
          :aria-label="`${topbarTitle} 새로고침`"
          @click="refreshCurrentView"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polyline points="23 4 23 10 17 10"/>
            <polyline points="1 20 1 14 7 14"/>
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
          </svg>
          새로고침
        </button>
      </div>
    </header>

    <!-- ==================== 통합 아이보리 작업 시트 ==================== -->
    <main class="desk-sheet">
      <!-- 시트 상단 기준선 헤더 -->
      <div class="sheet-header">
        <div class="sheet-header-left">
          <h1 class="sheet-heading">{{ topbarTitle }}</h1>
          <span class="sheet-subtitle">{{ sheetSubtitle }}</span>
        </div>
        <div class="sheet-header-right">
          <template v-if="currentView === 'status'">
            <span class="sheet-meta-item">마지막 상태 확인 {{ formattedLastUpdated }}</span>
            <span class="sheet-meta-sep" aria-hidden="true">·</span>
            <span class="sheet-meta-item">30초 자동 갱신</span>
          </template>
          <span v-else class="sheet-meta-item">{{ viewMetaLabel }}</span>
        </div>
      </div>

      <!-- 본문 라우팅 영역 -->
      <div class="sheet-body">
        <DashboardView
          v-if="currentView === 'status'"
          :appStatus="appStatus"
          :asteriskStatus="asteriskStatus"
          :lastUpdated="lastUpdated"
          :isLoading="isHealthLoading"
          :apiPort="apiPortLabel"
          @navigate="navigateTo"
          @retry="checkHealth"
        />

        <!-- 수동 콜(Dialer) 뷰: 최초 진입 후 v-show로 유지하여 통화·SIP 로그 보존 -->
        <div v-if="dialMounted" v-show="['dial', 'inbound'].includes(currentView)" class="sheet-view sheet-view--dialer">
          <Dialer
            ref="dialerView"
            :inbound="currentView === 'inbound'"
            @back="navigateTo('status')"
            @call-state-change="handleCallStateChange"
          />
        </div>

        <div v-if="currentView === 'recordings'" class="sheet-view sheet-view--recordings">
          <Recordings ref="recordingsView" @back="navigateTo('status')" />
        </div>

        <CallHistory v-if="currentView === 'cdr'" ref="callHistoryView" />
      </div>

      <!-- 시트 하단 기준 푸터 -->
      <footer class="sheet-footer">
        <span>Simple CTI · 브라우저 기반 WebRTC · Asterisk AMI 운영 콘솔</span>
        <span class="sheet-version">v1.0.0</span>
      </footer>
    </main>

  </div>
</template>

<script>
import Dialer from './components/Dialer.vue'
import Recordings from './components/Recordings.vue'
import DashboardView from './components/dashboard/DashboardView.vue'
import CallHistory from './components/CallHistory.vue'
import { CALL_STATUS } from './composables/useSip'

export default {
  name: 'App',
  components: {
    Dialer,
    Recordings,
    DashboardView,
    CallHistory
  },
  data() {
    return {
      currentView: 'status', // 'status' | 'dial' | 'recordings' | 'cdr'
      dialMounted: false,    // 수동 콜 첫 진입 후 v-show로 세션 유지
      refreshInterval: null,
      lastUpdated: null,
      isHealthLoading: true,
      isViewRefreshing: false,
      activeCall: {
        extension: '',
        isInProgress: false,
        callStatus: CALL_STATUS.IDLE,
        targetNumber: '',
        elapsedSeconds: 0
      },
      appStatus: {
        status: 'CHECKING...',
        timestamp: null
      },
      asteriskStatus: {
        host: null,
        username: null,
        connectionState: 'UNKNOWN',
        asteriskVersion: null
      }
    }
  },
  mounted() {
    this.syncViewFromHash();
    window.addEventListener('hashchange', this.syncViewFromHash);
    this.checkHealth();
    // 30초마다 헬스 체크 반복
    this.refreshInterval = setInterval(this.checkHealth, 30000);
  },
  beforeUnmount() {
    window.removeEventListener('hashchange', this.syncViewFromHash);
    if (this.refreshInterval) {
      clearInterval(this.refreshInterval);
    }
  },
  computed: {
    activeCallView() {
      return this.activeCall.isIncoming ? 'inbound' : 'dial';
    },
    topbarTitle() {
      const titles = {
        status: '시스템 운영 대시보드',
        dial: '수동 콜 워크스페이스',
        inbound: '인바운드 수신',
        recordings: '녹음 파일 관리',
        cdr: '통화 이력 (CDR)'
      };
      return titles[this.currentView] ?? '';
    },
    sheetSubtitle() {
      const subtitles = {
        status: '발신·모니터링·이력 빠른 진입 및 백엔드·PBX 연결 상태',
        dial: 'WebRTC 발신 · Asterisk AMI 채널 모니터 · 실시간 SIP 시그널링',
        inbound: '걸려온 전화를 확인하고 브라우저에서 응답하세요',
        recordings: '서버 통화 녹음 WAV 검색 · 인라인 재생 · 일괄 다운로드',
        cdr: 'MariaDB 통화 이력 필터 조회 · 통화시간 및 녹음 확인'
      };
      return subtitles[this.currentView] ?? '';
    },
    viewMetaLabel() {
      const labels = {
        dial: 'WebRTC · SSE 실시간 연동',
        inbound: '수신 대기 · 응답 · 통화 종료',
        recordings: '서버 WAV 보관함',
        cdr: 'MariaDB 통화 원장'
      };
      return labels[this.currentView] ?? '';
    },
    apiPortLabel() {
      const baseUrl = process.env.VUE_APP_API_BASE_URL || '';
      try {
        if (baseUrl) {
          const parsed = new URL(baseUrl);
          return parsed.port ? `:${parsed.port}` : parsed.host;
        }
      } catch (e) {
        // URL 파싱 실패 시 기본 프록시 표시
      }
      return ':8090';
    },
    formattedActiveElapsed() {
      const sec = this.activeCall.elapsedSeconds || 0;
      const m = Math.floor(sec / 60).toString().padStart(2, '0');
      const s = (sec % 60).toString().padStart(2, '0');
      return `${m}:${s}`;
    },
    formattedLastUpdated() {
      if (!this.lastUpdated) return '--:--:--';
      const hh = String(this.lastUpdated.getHours()).padStart(2, '0');
      const mm = String(this.lastUpdated.getMinutes()).padStart(2, '0');
      const ss = String(this.lastUpdated.getSeconds()).padStart(2, '0');
      return `${hh}:${mm}:${ss}`;
    },
    appRibbonClass() {
      if (this.appStatus.status === 'UP') return 'plate-success';
      if (this.appStatus.status === 'CHECKING...') return 'plate-warning';
      return 'plate-error';
    },
    asteriskRibbonClass() {
      const s = this.asteriskStatus.connectionState;
      if (s === 'CONNECTED') return 'plate-success';
      if (s === 'UNKNOWN' || s === 'CONNECTING') return 'plate-warning';
      return 'plate-error';
    },
    asteriskRibbonLabel() {
      const s = this.asteriskStatus.connectionState;
      if (s === 'CONNECTED') return 'UP';
      if (s === 'UNKNOWN' || s === 'CONNECTING') return '확인';
      return s;
    },
    sipRibbonClass() {
      const s = this.activeCall.callStatus;
      if (s === CALL_STATUS.IN_CALL) return 'plate-violet';
      if (s === CALL_STATUS.DIALING || s === CALL_STATUS.RINGING || s === CALL_STATUS.REGISTERING) {
        return 'plate-warning';
      }
      if (s === CALL_STATUS.REGISTERED) return 'plate-success';
      return 'plate-idle';
    },
    sipRibbonLabel() {
      const s = this.activeCall.callStatus;
      if (s === CALL_STATUS.IN_CALL) return '통화 중';
      if (s === CALL_STATUS.RINGING) return '수신 중';
      if (s === CALL_STATUS.DIALING) return '연결 중';
      if (s === CALL_STATUS.REGISTERING) return '등록 중';
      if (s === CALL_STATUS.REGISTERED) return '연결됨';
      return '대기';
    }
  },
  methods: {
    navigateTo(view) {
      if (!['status', 'dial', 'inbound', 'recordings', 'cdr'].includes(view)) return;
      if (view === 'dial' || view === 'inbound') {
        this.dialMounted = true;
      }
      this.currentView = view;
      if (window.location.hash !== `#${view}`) window.location.hash = view;
    },
    syncViewFromHash() {
      this.navigateTo(window.location.hash.slice(1) || 'status');
    },
    handleCallStateChange(state) {
      if (state.callStatus === CALL_STATUS.RINGING && this.activeCall.callStatus !== CALL_STATUS.RINGING) {
        this.navigateTo('inbound');
      }
      this.activeCall = { ...this.activeCall, ...state };
    },
    hangupActiveCall() {
      this.$refs.dialerView?.hangup();
    },
    async refreshCurrentView() {
      if (this.isViewRefreshing) return;
      this.isViewRefreshing = true;
      try {
        if (this.currentView === 'status') {
          await this.checkHealth();
        } else if (this.currentView === 'recordings') {
          await this.$refs.recordingsView?.loadRecordings();
        } else if (this.currentView === 'cdr') {
          await this.$refs.callHistoryView?.refresh();
        }
      } finally {
        setTimeout(() => {
          this.isViewRefreshing = false;
        }, 500);
      }
    },
    async checkHealth() {
      this.isHealthLoading = true;
      await Promise.all([
        this.fetchAppHealth(),
        this.fetchAsteriskStatus()
      ]);
      this.lastUpdated = new Date();
      this.isHealthLoading = false;
    },
    async fetchAppHealth() {
      try {
        const base = process.env.VUE_APP_API_BASE_URL || '';
        const response = await fetch(`${base}/api/health`);
        if (response.ok) {
          const data = await response.json();
          this.appStatus = data;
        } else {
          this.appStatus = { status: 'DOWN', timestamp: null };
        }
      } catch (error) {
        console.error('Error fetching app health:', error);
        this.appStatus = { status: 'OFFLINE', timestamp: null };
      }
    },
    async fetchAsteriskStatus() {
      try {
        const base = process.env.VUE_APP_API_BASE_URL || '';
        const response = await fetch(`${base}/api/health/asterisk`);
        if (response.ok) {
          const data = await response.json();
          this.asteriskStatus = data;
        } else {
          console.error('Failed to fetch asterisk status');
          this.asteriskStatus = {
            host: null,
            username: null,
            connectionState: 'ERROR',
            asteriskVersion: null
          };
        }
      } catch (error) {
        console.error('Error fetching asterisk status:', error);
        this.asteriskStatus = {
          host: null,
          username: null,
          connectionState: 'OFFLINE',
          asteriskVersion: null
        };
      }
    }
  }
}
</script>

<style>
/*
 * App.vue 레이아웃 뼈대: Archival Index Desk (상단 물리 폴더 탭 + 통합 아이보리 작업 시트)
 * 전역 디자인 토큰은 assets/styles/variables.css에서 관리합니다.
 */

.desk-shell {
  width: 100%;
  max-width: 1600px;
  min-height: 100vh;
  margin: 0 auto;
  padding: 14px 24px 20px;
  display: flex;
  flex-direction: column;
}

/* ==================== 상단 색인 헤더 & 폴더 탭 ==================== */

.desk-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  padding: 0 28px;
  flex-wrap: wrap;
}

.desk-header-left {
  display: flex;
  align-items: flex-end;
  gap: 20px;
  min-width: 0;
  flex-wrap: wrap;
}

.desk-brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 4px 0 11px;
  text-decoration: none;
  color: var(--color-text-primary);
  border-radius: 6px;
  flex-shrink: 0;
}

.brand-seal {
  width: 30px;
  height: 30px;
  border-radius: 6px;
  background: var(--color-text-primary);
  color: var(--color-sheet);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.brand-seal svg {
  width: 15px;
  height: 15px;
}

.brand-copy {
  display: flex;
  align-items: baseline;
  gap: 7px;
}

.brand-title {
  font-size: 15px;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--color-text-primary);
}

.brand-subtitle {
  font-size: 11px;
  font-weight: 600;
  color: var(--color-text-secondary);
  letter-spacing: 0.03em;
}

/* 물리 폴더 탭 레일 */
.folder-tabs {
  display: flex;
  align-items: flex-end;
  gap: 4px;
}

.folder-tab {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 10px 18px;
  border: 1px solid var(--color-border);
  border-bottom: none;
  border-radius: 8px 8px 0 0;
  background: var(--color-tab-inactive);
  color: var(--color-text-secondary);
  font-size: 13.5px;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  position: relative;
  transition: background 0.15s, color 0.15s, padding-top 0.15s;
  white-space: nowrap;
}

.folder-tab:hover:not(.active) {
  background: var(--color-tab-hover);
  color: var(--color-text-primary);
}

.folder-tab.active {
  background: var(--color-sheet);
  color: var(--color-text-primary);
  font-weight: 700;
  border-color: var(--color-border-strong);
  padding-top: 12px;
  margin-bottom: -1px;
  z-index: 3;
}

/* 활성 탭과 작업 시트 사이의 경계선을 완벽히 연결 */
.folder-tab.active::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: -2px;
  height: 3px;
  background: var(--color-sheet);
}

.tab-icon {
  width: 15px;
  height: 15px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--color-text-secondary);
  flex-shrink: 0;
}

.folder-tab.active .tab-icon {
  color: var(--color-primary);
}

.tab-icon svg {
  width: 14px;
  height: 14px;
}

.nav-live-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--color-violet);
  flex-shrink: 0;
  animation: pulse 2s ease-in-out infinite;
}

/* ==================== 우측 상시 상태 리본 ==================== */

.status-ribbon {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-bottom: 9px;
  flex-wrap: wrap;
}

.ribbon-plate {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  border-radius: 5px;
  border: 1px solid var(--color-border);
  background: var(--color-sheet);
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.02em;
  cursor: pointer;
  transition: border-color 0.15s, background 0.15s;
  white-space: nowrap;
}

.ribbon-plate.plate-success {
  background: var(--color-success-bg);
  border-color: var(--color-success-border);
  color: var(--color-success-ink);
}

.ribbon-plate.plate-success .badge-dot { background: var(--color-success); }

.ribbon-plate.plate-warning {
  background: var(--color-warning-bg);
  border-color: var(--color-warning-border);
  color: var(--color-warning-ink);
}

.ribbon-plate.plate-warning .badge-dot { background: var(--color-warning); }

.ribbon-plate.plate-error {
  background: var(--color-error-bg);
  border-color: var(--color-error-border);
  color: var(--color-error-ink);
}

.ribbon-plate.plate-error .badge-dot { background: var(--color-error); }

.ribbon-plate.plate-violet {
  background: var(--color-violet-bg);
  border-color: var(--color-violet-border);
  color: var(--color-violet-deep);
}

.ribbon-plate.plate-violet .badge-dot { background: var(--color-violet); }

.ribbon-plate.plate-idle {
  background: var(--color-sheet);
  border-color: var(--color-border-strong);
  color: var(--color-text-secondary);
}

.ribbon-plate.plate-idle .badge-dot { background: var(--color-text-secondary); }

.ribbon-plate .badge-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex-shrink: 0;
}

/* 활성 통화 미니 배너 */
.active-call-pill {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 4px 8px 4px 10px;
  border-radius: 6px;
  background: var(--color-violet-bg);
  border: 1px solid var(--color-violet-border);
  color: var(--color-violet-deep);
  font-size: 12px;
  font-weight: 600;
}

.active-call-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--color-violet);
  flex-shrink: 0;
}

.active-call-num,
.active-call-time {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}

.active-call-return {
  padding: 3px 8px;
  border-radius: 4px;
  border: 1px solid var(--color-violet-border);
  background: var(--color-card);
  color: var(--color-violet-deep);
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  font-family: inherit;
}

.active-call-return:hover {
  background: var(--color-violet-border);
}

.active-call-hangup {
  padding: 3px 8px;
  border-radius: 4px;
  border: none;
  background: var(--color-error);
  color: #ffffff;
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  font-family: inherit;
}

.active-call-hangup:hover {
  background: var(--color-error-hover);
}

.refresh-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 6px;
  border: 1px solid var(--color-border-strong);
  background: var(--color-sheet);
  color: var(--color-text-primary);
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s, color 0.15s;
  font-family: inherit;
  white-space: nowrap;
}

.refresh-btn:hover:not(:disabled) {
  border-color: var(--color-primary);
  color: var(--color-primary);
  background: var(--color-primary-bg);
}

.refresh-btn:disabled {
  opacity: 0.6;
  cursor: wait;
}

.refresh-btn svg {
  width: 13px;
  height: 13px;
}

.refresh-btn.spinning svg {
  animation: topbar-spin 0.6s linear infinite;
}

@keyframes topbar-spin {
  to { transform: rotate(360deg); }
}

/* ==================== 통합 아이보리 작업 시트 ==================== */

.desk-sheet {
  flex: 1;
  background: var(--color-sheet);
  border: 1px solid var(--color-border-strong);
  border-radius: 10px;
  box-shadow: 0 2px 12px rgba(31, 28, 24, 0.06);
  display: flex;
  flex-direction: column;
  min-width: 0;
  position: relative;
  z-index: 2;
}

.sheet-header {
  padding: 20px 0 14px;
  border-bottom: 2px solid var(--color-rule-ink);
  margin: 0 28px;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}

.sheet-header-left {
  display: flex;
  align-items: baseline;
  gap: 12px;
  flex-wrap: wrap;
  min-width: 0;
}

.sheet-heading {
  font-size: 22px;
  font-weight: 800;
  color: var(--color-text-primary);
  letter-spacing: -0.02em;
  line-height: 1.2;
  margin: 0;
}

.sheet-subtitle {
  font-size: 13px;
  color: var(--color-text-secondary);
  font-weight: 500;
}

.sheet-header-right {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 12px;
  color: var(--color-text-secondary);
  white-space: nowrap;
}

.sheet-meta-sep {
  color: var(--color-border-strong);
}

.sheet-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

@keyframes sheetIndexReveal {
  from {
    opacity: 0.92;
    transform: translateY(3px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.sheet-body > * {
  animation: sheetIndexReveal 0.16s cubic-bezier(0.16, 1, 0.3, 1);
}

.page-body,
.sheet-view {
  padding: 22px 28px 24px;
  flex: 1;
  min-width: 0;
}

.sheet-footer {
  margin: 0 28px;
  padding: 12px 0 14px;
  border-top: 1px solid var(--color-border-soft);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 11.5px;
  color: var(--color-text-secondary);
}

.sheet-version {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-weight: 600;
}

/* ==================== 전역 상태 배지 (격리된 플레이트) ==================== */

.status-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 4px;
  font-family: var(--font-mono);
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.02em;
  white-space: nowrap;
}

.status-badge .badge-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  flex-shrink: 0;
}

.badge-success {
  background: var(--color-success-bg);
  color: var(--color-success-ink);
  border: 1px solid var(--color-success-border);
}

.badge-success .badge-dot { background: var(--color-success); }

.badge-error {
  background: var(--color-error-bg);
  color: var(--color-error-ink);
  border: 1px solid var(--color-error-border);
}

.badge-error .badge-dot { background: var(--color-error); }

.badge-warning {
  background: var(--color-warning-bg);
  color: var(--color-warning-ink);
  border: 1px solid var(--color-warning-border);
}

.badge-warning .badge-dot { background: var(--color-warning); }

.badge-offline {
  background: var(--color-muted-bg);
  color: var(--color-text-secondary);
  border: 1px solid var(--color-border);
}

.badge-offline .badge-dot { background: var(--color-text-secondary); }

/* 라이브 상태 점 pulse 애니메이션 */
@keyframes pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.48; transform: scale(0.86); }
}

.badge-dot.pulse {
  animation: pulse 2s ease-in-out infinite;
}

/* ==================== 반응형 ==================== */

@media (max-width: 1220px) {
  .desk-shell {
    padding: 12px 16px 18px;
  }

  .desk-header {
    padding: 0 12px;
    display: grid;
    grid-template-columns: auto 1fr;
    align-items: center;
    row-gap: 8px;
    column-gap: 12px;
  }

  .desk-header-left {
    display: contents;
  }

  .desk-brand {
    grid-column: 1;
    grid-row: 1;
    padding: 2px 0;
  }

  .status-ribbon {
    grid-column: 2;
    grid-row: 1;
    justify-content: flex-end;
    padding-bottom: 0;
  }

  .folder-tabs {
    grid-column: 1 / -1;
    grid-row: 2;
  }
}

@media (max-width: 720px) {
  .desk-shell {
    padding: 10px 10px 16px;
  }

  /* 폴더 탭이 시트 외곽선과 0px 오차로 정확히 맞물리도록 헤더 좌우 패딩 제거 */
  .desk-header {
    padding: 0;
    grid-template-columns: 1fr;
    row-gap: 8px;
  }

  .desk-brand {
    grid-column: 1;
    grid-row: 1;
    padding: 2px 4px;
  }

  .brand-subtitle {
    display: none;
  }

  .status-ribbon {
    grid-column: 1;
    grid-row: 2;
    justify-content: flex-start;
    padding: 0 4px;
  }

  .folder-tabs {
    grid-column: 1;
    grid-row: 3;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 3px;
    width: 100%;
  }

  .folder-tab {
    justify-content: center;
    padding: 9px 4px;
    font-size: 12px;
    gap: 4px;
  }

  .folder-tab.active {
    padding-top: 10px;
  }

  .tab-icon {
    display: none;
  }

  .desk-sheet {
    border-radius: 0 0 10px 10px;
  }

  .sheet-header {
    margin: 0 16px;
    padding: 16px 0 12px;
  }

  .sheet-heading {
    font-size: 21px;
  }

  .sheet-subtitle {
    font-size: 12px;
  }

  .page-body,
  .sheet-view {
    padding: 16px;
  }

  .sheet-footer {
    margin: 0 16px;
    flex-direction: column;
    align-items: flex-start;
    gap: 4px;
  }

  .active-call-num {
    display: none;
  }
}
</style>
