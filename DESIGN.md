---
name: Simple CTI Softphone
description: The Telemetry Switchboard — a crisp layered Vue 3 web CTI console pairing a dark navigation rail, luminous operational cards, and a live dark SIP protocol terminal.
colors:
  signal-blue: "#4a7cf7"
  signal-blue-hover: "#3a6ce7"
  signal-blue-tint: "#eff4ff"
  signal-blue-border: "#c3d5fd"
  active-bridge-violet: "#7c3aed"
  active-bridge-violet-deep: "#5b21b6"
  active-bridge-violet-tint: "#f3f0ff"
  active-bridge-violet-border: "#ddd1f7"
  live-emerald: "#28a745"
  live-emerald-hover: "#218838"
  live-emerald-tint: "#e9f7ec"
  live-emerald-border: "#b7dfbe"
  alert-crimson: "#dc3545"
  alert-crimson-hover: "#c82333"
  alert-crimson-tint: "#fdf0f1"
  alert-crimson-border: "#f3b0b5"
  caution-amber: "#ffc107"
  caution-amber-ink: "#b45309"
  caution-amber-tint: "#fff9e6"
  caution-amber-border: "#ffe083"
  console-slate: "#1a1f2e"
  console-slate-hover: "#252c3f"
  console-slate-active: "#2d3650"
  console-slate-muted: "#8b93a8"
  canvas-fog: "#f0f2f5"
  surface-paper: "#ffffff"
  surface-subtle: "#f8f9fb"
  hairline-mist: "#e5e7eb"
  ink-muted: "#6b7280"
  terminal-obsidian: "#0d1117"
  terminal-ink: "#c9d1d9"
  terminal-blue: "#58a6ff"
typography:
  display:
    fontFamily: "'SF Mono', 'Fira Code', 'Consolas', monospace"
    fontSize: "22px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "2px"
  headline:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans KR', sans-serif"
    fontSize: "16px"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "0px"
  title:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans KR', sans-serif"
    fontSize: "14px"
    fontWeight: 700
    lineHeight: 1.35
    letterSpacing: "0.2px"
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans KR', sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: 1.45
    letterSpacing: "0px"
  label:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans KR', sans-serif"
    fontSize: "11.5px"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.3px"
  mono-data:
    fontFamily: "'SF Mono', 'Fira Code', 'Consolas', monospace"
    fontSize: "12.5px"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0px"
    fontFeature: "'tnum'"
rounded:
  xs: "4px"
  sm: "7px"
  md: "8px"
  lg: "10px"
  xl: "12px"
  panel: "16px"
  pill: "20px"
  full: "50%"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  2xl: "24px"
  page-y: "28px"
  page-x: "32px"
components:
  button-primary:
    backgroundColor: "{colors.signal-blue}"
    textColor: "{colors.surface-paper}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "8px 20px"
  button-primary-hover:
    backgroundColor: "{colors.signal-blue-hover}"
  button-secondary:
    backgroundColor: "{colors.surface-paper}"
    textColor: "{colors.ink-muted}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    padding: "7px 14px"
  button-secondary-hover:
    backgroundColor: "{colors.signal-blue-tint}"
    textColor: "{colors.signal-blue}"
  button-call:
    backgroundColor: "{colors.live-emerald}"
    textColor: "{colors.surface-paper}"
    rounded: "{rounded.full}"
    width: "64px"
    height: "64px"
  button-call-hover:
    backgroundColor: "{colors.live-emerald-hover}"
  button-hangup:
    backgroundColor: "{colors.alert-crimson}"
    textColor: "{colors.surface-paper}"
    rounded: "{rounded.full}"
    width: "64px"
    height: "64px"
  button-hangup-hover:
    backgroundColor: "{colors.alert-crimson-hover}"
  nav-item:
    textColor: "{colors.console-slate-muted}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "10px 12px"
  nav-item-active:
    backgroundColor: "{colors.console-slate-active}"
    textColor: "{colors.surface-paper}"
  badge-success:
    backgroundColor: "{colors.live-emerald-tint}"
    textColor: "{colors.live-emerald}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "4px 10px"
  badge-error:
    backgroundColor: "{colors.alert-crimson-tint}"
    textColor: "{colors.alert-crimson}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "4px 10px"
  badge-warning:
    backgroundColor: "{colors.caution-amber-tint}"
    textColor: "{colors.caution-amber-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "4px 10px"
  summary-chip:
    backgroundColor: "{colors.surface-paper}"
    textColor: "{colors.ink-muted}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "10px 16px"
  card-status:
    backgroundColor: "{colors.surface-paper}"
    textColor: "{colors.console-slate}"
    rounded: "{rounded.xl}"
    padding: "16px 20px"
  input-filter:
    backgroundColor: "{colors.surface-paper}"
    textColor: "{colors.console-slate}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "8px 12px 8px 32px"
  keypad-key:
    backgroundColor: "{colors.surface-paper}"
    textColor: "{colors.console-slate}"
    rounded: "{rounded.xl}"
  sip-terminal-panel:
    backgroundColor: "{colors.terminal-obsidian}"
    textColor: "{colors.terminal-ink}"
    typography: "{typography.mono-data}"
    rounded: "{rounded.panel}"
---

# Design System: Simple CTI Softphone

## Overview

**Creative North Star: "The Telemetry Switchboard"**

Simple CTI Softphone은 통신 교환대의 물리적 명료함과 프로토콜 계측기의 정밀함을 웹 콘솔로 옮겨 놓은 시스템입니다. 좌측에 고정된 깊은 다크 네이비 제어 레일이 전체 내비게이션의 닻 역할을 하며, 우측의 밝은 쿨 그레이 캔버스 위에 1px 헤어라인 경계와 미세한 리프트 그림자를 지닌 흰색 작업 카드들이 질서 있게 놓입니다. 실시간 SIP 시그널링처럼 원시 프로토콜 데이터가 밀집되는 영역만 어두운 터미널 표면으로 분리하여, 운영 제어와 저수준 디버깅을 한 시야 안에서 혼선 없이 동시에 읽을 수 있게 설계합니다.

시각 언어는 철저히 기능적 증거와 상태 판독성을 우선합니다. 과장된 마케팅 랜딩 장식(네온 글로우, 거대한 히어로 그라데이션, 가짜 통계 배지)과 장식용 아이콘 라이브러리·불필요한 일러스트를 배제하고, 모든 시각 요소를 실제 동작하는 상태 배지, 단정한 인라인 SVG, 모노스페이스 계측 수치로 구성합니다.

**Key Characteristics:**
- 다크 네이비 좌측 제어 레일과 밝은 쿨 그레이 작업 캔버스의 명확한 영역 대비
- 1px 헤어라인 경계와 미세 구조 그림자로 층위를 세우는 Crisp Layered Console 표면
- 전화번호·포트·타이머·CDR·SIP 패킷에 일관 적용되는 모노스페이스·고정폭 숫자 계측
- 상태 의미(연결·통화 중·경고·종료)를 색상·펄스 도트·배지로 즉시 전달하는 신호 체계
- 외부 아이콘 패키지 없이 일관된 스트로크와 비율로 관리되는 인라인 SVG 언어

## Colors

중립적인 다크 네이비 크롬과 밝은 쿨 그레이 캔버스 위에서, 제어(블루)·활성 통화(바이올렛)·회선 상태(에메랄드·크림슨·앰버)가 신호등처럼 분명한 역할을 나누어 갖는 계측 콘솔 팔레트입니다.

### Primary
- **Signal Blue** (`#4a7cf7`, `--color-primary`): 기본 실행 버튼, 활성 사이드바 아이콘, 포커스 링, 애플리케이션 서버 아이콘 및 링크형 호버 강조에 사용합니다.
- **Signal Blue Hover** (`#3a6ce7`, `--color-primary-hover`): 주요 블루 액션 버튼의 호버 상태에 사용합니다.
- **Signal Blue Tint** (`#eff4ff`) & **Signal Blue Border** (`#c3d5fd`): 아이콘 배지 배경, 보조 버튼 호버, 키패드 및 액션 카드 호버 강조에 사용합니다.

### Secondary
- **Active Bridge Violet** (`#7c3aed`): Asterisk PBX 식별, 통화 중(`InCall`) 상태 배지, 다이얼러 통화 중 정보 바 펄스 도트, 상담사 채널 태그에 사용합니다.
- **Active Bridge Violet Deep** (`#5b21b6`), **Tint** (`#f3f0ff`), **Border** (`#ddd1f7`): 통화 중 상태 바 텍스트, 배경 틴트 및 구분선에 사용합니다.

### Semantic Status
- **Live Emerald** (`#28a745`, `--color-success` / hover `#218838` / tint `#e9f7ec` / border `#b7dfbe`): 정상 연결(`UP`, `CONNECTED`, `ANSWERED`), 녹음 토글 활성화, 64px 원형 발신 버튼에 사용합니다.
- **Alert Crimson** (`#dc3545`, `--color-error` / hover `#c82333` / tint `#fdf0f1` / border `#f3b0b5`): 연결 오류(`DOWN`, `OFFLINE`, `FAILED`), 에러 배너, 64px 원형 통화 종료 버튼, 백스페이스 호버 경고에 사용합니다.
- **Caution Amber** (`#ffc107`, `--color-warning` / ink `#b45309` / tint `#fff9e6` / border `#ffe083`): 상태 확인 중(`CHECKING...`), 연결 중(`Ringing`/`Dialing`), 미응답 경고 배지에 사용합니다.

### Neutral
- **Console Slate** (`#1a1f2e`, `--color-sidebar` & `--color-text-primary`): 좌측 사이드바 배경과 본문 주 텍스트 잉크로 겸용하여 짙은 대비를 확보합니다. 호버(`#252c3f`), 활성(`#2d3650`), 보조 텍스트(`#8b93a8`)가 사이드바 전용 단계를 이룹니다.
- **Canvas Fog** (`#f0f2f5`, `--color-bg`): 모든 페이지 본문의 작업 캔버스 배경입니다.
- **Surface Paper** (`#ffffff`, `--color-card`) & **Surface Subtle** (`#f8f9fb`): 카드·상단 바·입력 필드 표면과 테이블 헤더·페이지네이션·호버 행 배경입니다.
- **Hairline Mist** (`#e5e7eb`, `--color-border`) & **Ink Muted** (`#6b7280`, `--color-text-secondary`): 1px 구조 구분선과 보조 설명·라벨 텍스트입니다.
- **Terminal Obsidian** (`#0d1117`), **Terminal Ink** (`#c9d1d9`), **Terminal Blue** (`#58a6ff`): `SipLogPanel` 내부의 어두운 프로토콜 로그 스트림 전용 표면과 텍스트 계층입니다.

### Named Rules

**The Signal-Only Color Rule.** 유채색(Signal Blue, Active Bridge Violet, Live Emerald, Alert Crimson, Caution Amber)은 반드시 상태·통화 생명주기·실행 의도가 있는 요소에만 사용하며, 장식 목적의 배경 그라데이션이나 의미 없는 컬러 카드를 추가하지 않습니다.

**The Single Dark Surface Rule.** 본문 영역에서 어두운 배경(`#0d1117`)은 실시간 원시 프로토콜 스트림(`SipLogPanel`)에만 허용하며, 일반 대시보드 카드·테이블·폼은 항상 Canvas Fog(`#f0f2f5`) 위 Surface Paper(`#ffffff`) 명도 계층을 유지합니다.

## Typography

**Display / Body / Label-Mono Fonts:** UI 전반은 시스템 산세리프(`-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans KR', sans-serif`)로 한국어와 영문 라벨의 즉각적인 선명도를 확보하고, 계측 수치·전화번호·포트·타임스탬프·SIP 패킷은 모노스페이스(`'SF Mono', 'Fira Code', 'Consolas', monospace`)와 고정폭 숫자(`font-variant-numeric: tabular-nums`)로 정렬 안정성을 보장합니다.

### Hierarchy
- **Display** (700, `22px`, line-height `1.2`, tracking `2px`, Mono): 다이얼러 전화번호 입력창 등 단일 초점 계측 숫자에 사용합니다. 키패드 숫자는 산세리프 700 `20px`(특수키 `18px`)로 촉각적 판독성을 확보합니다.
- **Headline** (700, `16px`, line-height `1.3`): 상단 바 페이지 제목(`.topbar-heading`) 및 채널 모니터 번호 강조에 사용합니다.
- **Title** (700, `14px`, line-height `1.35`, tracking `0.2px`): 섹션 헤더(`.section-title`), 상태 카드 제목, 빠른 이동 카드 제목, 패널 타이틀(`13.5px`~`14px`)에 사용합니다.
- **Body** (500, `13px`~`13.5px`, line-height `1.45`): 사이드바 메뉴(`13.5px`), 요약 칩, 테이블 셀, 입력 필드, 보조 버튼에 사용합니다.
- **Label** (600, `11.5px`~`12px`, line-height `1.2`, tracking `0.3px`~`0.8px`): 상태 배지(`11.5px`), 테이블 헤더(`11.5px`), 상단 브레드크럼(`12px`), 폼/카드 키 라벨(`11px`~`12px`), 사이드바 섹션 라벨(`10px`, uppercase, tracking `1px`)에 사용합니다.
- **Mono Data** (500, `12.5px`, line-height `1.4`, `tabular-nums`): 포트(`:8090`), 호스트, Asterisk 버전, CDR 일시·발신/수신번호·통화시간, SIP 내선번호(`13.5px` 700), SIP 로그 엔트리(`11px`~`12px`)에 사용합니다.

### Named Rules

**The Telemetry Mono Rule.** 변하는 값(전화번호, 통화 타이머, 포트, 호스트, CDR 타임스탬프, SIP 상태 코드)은 반드시 모노스페이스 또는 `tabular-nums`로 렌더링하여 실시간 업데이트 중 레이아웃 흔들림을 방지합니다.

## Layout

콘솔은 좌측 고정 사이드바(`220px`, `position: fixed`)와 우측 유동 메인 콘텐츠(`.main-content`, `margin-left: 220px`)의 2단 앱 셸로 구성됩니다. 상단 바(`.topbar`)는 `60px` 높이의 sticky 헤더(`padding: 0 32px`)로 현재 뷰 제목과 브레드크럼, 전역 새로고침 액션을 제공합니다.

- **페이지 본문 밀도**: 기본 본문(`.page-body`)은 `28px 32px` 패딩(Dialer/Recordings 래퍼는 `24px 32px`, `<=720px`에서는 `20px 16px`)을 유지합니다. 상단에 요약 칩 스트립(`.summary-strip`, `gap: 12px`~`16px`)을 두고, 그 아래 섹션 헤더(`margin-bottom: 16px`)와 주요 카드·테이블을 배치합니다.
- **뷰별 그리드**:
  - 대시보드: 상태 카드 2열 균등 그리드(`repeat(2, 1fr)`, `gap: 20px`), 빠른 이동 카드 균등 flex 행(`gap: 16px`).
  - 수동 콜(Dialer): 상단 풀 너비 SIP 상태 배너 + 하단 3단 워크스페이스(`.dual-layout`: 다이얼러 카드 + SSE 채널 모니터 + SIP 로그 패널).
  - 통화 이력 / 녹음 파일: 필터/컨트롤 바(`gap: 10px`, `margin-bottom: 24px`) + 풀 너비 데이터 테이블 카드.
- **관측된 브레이크포인트**:
  - `1280px` / `1024px`: 다이얼러 3단 레이아웃 축소 및 적층 전환.
  - `900px`: 대시보드 2열 카드 그리드 및 빠른 이동 행, CDR 필터 바를 1열 세로 스택으로 전환.
  - `720px`: 좌측 사이드바를 `60px` 아이콘 전용 레일로 축소(텍스트 라벨 숨김), 상단 바 및 본문 좌우 패딩을 `16px`로 축소, 요약 스트립 줄바꿈 허용.
  - `480px`: 다이얼러 소형 화면 세부 여백 축소.
- **간격 리듬**: `4px` 단위를 기본으로 컴포넌트 내부 `8px`/`12px`/`16px`, 카드 내부 `16px 20px`~`24px`, 섹션 간 `20px`~`28px` 간격을 유지합니다.

## Elevation & Depth

**Crisp Layered Console** 철학을 따릅니다. 깊이감의 1차 수단은 Canvas Fog(`#f0f2f5`)와 Surface Paper(`#ffffff`) 사이의 명도 분리 및 `1px solid #e5e7eb` 보더이며, 그림자는 표면을 과도하게 띄우지 않는 미세한 구조적 리프트로만 절제해 사용합니다.

**Shadow Vocabulary:**
- `elevation-hairline` (`0 1px 3px rgba(0, 0, 0, 0.04)`): 요약 칩, 마지막 갱신 바, 키패드 키 기본 상태의 미세한 바닥 접지감.
- `elevation-card` (`0 1px 4px rgba(0, 0, 0, 0.05)`): 상태 카드, 빠른 이동 카드, SIP 상태 배너, CDR/녹음 테이블 래퍼의 기본 카드 층위.
- `elevation-panel` (`0 2px 12px rgba(0, 0, 0, 0.07)`): 다이얼러 카드와 SIP 로그 패널 등 장시간 시선이 머무는 주 워크스페이스 패널.
- `elevation-rail` (`2px 0 12px rgba(0, 0, 0, 0.15)`): 좌측 다크 사이드바와 밝은 본문 영역 사이의 수직 경계 깊이.
- `elevation-hover` (`0 4px 16px rgba(0, 0, 0, 0.1)` / 블루 인터랙티브 `0 4px 16px rgba(74, 124, 247, 0.14)`): 호버 시 `translateY(-1px)`과 함께 카드가 살짝 반응하는 리프트 상태.
- `elevation-action-circle` (`0 4px 14px rgba(0, 0, 0, 0.15)` / 호버 발신 `0 6px 20px rgba(40, 167, 69, 0.4)` / 호버 종료 `0 6px 20px rgba(220, 53, 69, 0.4)`): 64px 원형 발신·종료 물리 버튼 전용 강조 그림자.
- `focus-ring-primary` (`0 0 0 3px rgba(74, 124, 247, 0.12)`): 전화번호 입력창 등 핵심 포커스 링.

### Named Rules

**The Crisp Border First Rule.** 모든 밝은 표면 카드와 컨트롤은 그림자만 단독으로 쓰지 않고 `1px solid #e5e7eb`(입력·키패드는 `1.5px`) 경계선을 동반하여, 저대비 모니터나 스크린샷에서도 요소 경계가 흐려지지 않게 유지합니다.

## Shapes

기능 위계에 따라 정밀하게 계단화된 모서리 반경 체계를 사용합니다.

- **마이크로 태그 (`4px`)**: 채널 모니터의 역할 태그(`.role-tag`)와 상태 라벨(`.state-label`).
- **컴팩트 액션 컨트롤 (`7px`~`8px`)**: 상단 새로고침 버튼·테이블 아이콘 버튼·페이지네이션(`7px`), 기본 버튼·필터 입력·드롭다운·요약 칩·사이드바 메뉴 항목(`8px`).
- **아이콘 컨테이너 및 다이얼러 입력 (`10px`)**: `38px`~`40px` 아이콘 배지 래퍼, 다이얼러 전화번호 입력창, 백스페이스 버튼, 에러 알림 박스.
- **표준 카드 및 키패드 (`12px`)**: 상태 카드, 빠른 이동 카드, SIP 배너, 테이블 래퍼, 키패드 버튼.
- **워크스페이스 대형 패널 (`16px`)**: 다이얼러 본체, 채널 모니터 패널, SIP 로그 패널.
- **상태 배지 필 (`20px`) & 원형 컨트롤 (`50%`)**: `.status-badge` 캡슐 형태, `6px`~`8px` 상태 점, `64px` 원형 발신·종료 버튼.

## Components

### Navigation Sidebar (`App.vue`)
콘솔 전체의 방향키 역할을 하는 고정 다크 네이비 제어 레일입니다.
- **Anatomy & Shape**: 폭 `220px`(`<=720px` 시 `60px`), Console Slate(`#1a1f2e`) 배경, 상단 `36px` Signal Blue 둥근 사각(`8px`) 로고 아이콘, 섹션 라벨(`10px` uppercase), 전체 폭 메뉴 버튼(`padding: 10px 12px`, `border-radius: 8px`, `gap: 10px`).
- **States**: 기본 텍스트 `#8b93a8` / 호버 배경 `#252c3f`·텍스트 `#d1d5db` / 활성 배경 `#2d3650`·텍스트 `#ffffff`·아이콘 `#4a7cf7` / 비활성 `opacity: 0.45`, `cursor: not-allowed`.

### Buttons & Call Actions (`App.vue`, `CallHistory.vue`, `DialerActions.vue`)
일반 콘솔 조작 버튼과 통화 생명주기를 제어하는 원형 물리 버튼의 두 계층으로 나뉩니다.
- **Primary Button (`.filter-search-btn`)**: Signal Blue(`#4a7cf7`) 배경, 흰 텍스트, `8px` 반경, `padding: 8px 20px`, `13px` 600. 호버 시 `#3a6ce7`로 전환(`0.15s`).
- **Secondary / Utility Button (`.refresh-btn`, `.pagination-btn`, `.cdr-rec-btn`)**: Surface Paper(`#ffffff`) 배경, `1px solid #e5e7eb`, `7px` 반경, `padding: 7px 14px`(아이콘 전용 `30px × 30px`). 호버 시 `#eff4ff`/`#f0f5ff` 배경과 `#4a7cf7` 보더·텍스트. 비활성 `opacity: 0.35`, `cursor: not-allowed`.
- **Circular Call / Hangup Button (`.action-btn-circle`)**: `64px × 64px` 정원(`50%`), `26px` 인라인 SVG 아이콘, 하단 `11px` 600 라벨. 발신은 Live Emerald(`#28a745` → hover `#218838`), 종료는 Alert Crimson(`#dc3545` → hover `#c82333`, 아이콘 `135deg` 회전). 호버 시 `translateY(-1px) scale(1.04)` + 컬러 그림자, 클릭 시 `scale(0.94)`, Idle 비활성 시 `opacity: 0.5`.

### Status Badges & Summary Chips (`App.vue`, `DashboardView.vue`, `CallHistory.vue`)
실시간 시스템 건강도와 집계 수치를 한눈에 스캔하게 만드는 신호 컴포넌트입니다.
- **Status Badge (`.status-badge`)**: `20px` 필 반경, `padding: 4px 10px`, `11.5px` 600, 좌측 `6px` 원형 도트(`.badge-dot`, 활성 시 `pulse` 2초 무한 애니메이션). `badge-success` / `badge-error` / `badge-warning` / `badge-offline` 변형을 전역 클래스로 공유합니다.
- **Summary Chip (`.summary-chip`)**: Surface Paper(`#ffffff`), `1px solid #e5e7eb`, `8px` 반경, `padding: 10px 16px`, `8px` 컬러 도트 + 라벨(`#1a1f2e` 500) + 수치(`#6b7280`), `elevation-hairline`.

### Operational Cards (`DashboardView.vue`)
서비스 연결 정보와 빠른 탐색 경로를 담는 단정한 계층형 카드입니다.
- **Status Card (`.status-card`)**: `12px` 반경, `1px solid #e5e7eb`, `elevation-card`. 헤더(`padding: 18px 20px 14px`, `40px` 틴트 아이콘 박스 + 제목/부제 + 상태 배지)와 키-값 행 본문(`padding: 16px 20px 18px`, `1px` 내부 구분선). 호버 시 `translateY(-1px)` + `elevation-hover`.
- **Action Card (`.action-card`)**: `12px` 반경, `padding: 20px`, `48px` 아이콘 박스 + 텍스트 + `28px` 원형 화살표. 호버 시 보더 `#c3d5fd`, 화살표 배경 `#dce8fd`, 블루 리프트 그림자. 비활성(`.action-card--disabled`)은 `opacity: 0.6`.

### Inputs & Filter Bar (`CallHistory.vue`, `DialerDisplay.vue`)
실수 없는 번호 입력과 빠른 이력 검색을 위한 고대비 입력 요소입니다.
- **Filter Input & Select (`.filter-input`, `.filter-select`)**: Surface Paper(`#ffffff`), `1px solid #e5e7eb`, `8px` 반경, `padding: 8px 12px`(좌측 검색 아이콘 포함 시 `padding-left: 32px`), `13px`. 포커스 시 보더 `#4a7cf7`.
- **Dialer Number Input (`.display-input`)**: `1.5px solid #e5e7eb`, `10px` 반경, `padding: 11px 16px`, 중앙 정렬 `22px` 700 Mono(`letter-spacing: 2px`). 포커스 시 `#4a7cf7` 보더 + `0 0 0 3px rgba(74, 124, 247, 0.12)` 링, 통화 중 비활성 `opacity: 0.6`.

### Signature: Tactile Dialer Keypad (`DialerKeypad.vue`)
물리 전화기의 촉각적 피드백을 재현한 3×4 키패드입니다.
- **Anatomy & States**: `grid-template-columns: repeat(3, 1fr)`, `gap: 10px`, 각 키는 `aspect-ratio: 1 / 0.82`, `12px` 반경, `1.5px solid #e5e7eb`, `20px` 700 숫자 + `8.5px` uppercase 영문 서브 라벨. 호버 시 `#f4f8ff` 배경·`#c3d5fd` 보더, 눌림(`:active`) 시 `scale(0.92)` + `#e8f0ff` + `#4a7cf7` 보더, 비활성 `opacity: 0.4`.

### Signature: Dark SIP Log Terminal (`SipLogPanel.vue`)
실시간 WebRTC SIP 송수신 패킷을 파싱·필터링해 보여 주는 임베디드 다크 터미널 패널입니다.
- **Anatomy & States**: 외곽 `16px` 반경 흰 헤더(`32px` `#0d1117` 아이콘 박스, 카운트 배지, 자동 스크롤 토글) 아래 `#0d1117` 본문 스트림(`min-height: 560px`, `max-height: calc(100vh - 180px)`). 응답 코드 계열별 신택스 컬러(`#58a6ff` 요청, `#56d364` 2xx, `#e3b341` 1xx/3xx, `#f85149` 4xx/5xx)와 신규 엔트리 플래시(`logEntryFlash 0.8s`), 클릭 시 원문 펼침을 제공합니다.

### Signature: SSE Channel Monitor (`ChannelMonitorPanel.vue`)
상담사 채널과 고객 채널의 Asterisk AMI 상태 및 브리지 연결을 세로 커넥터로 시각화하는 실시간 모니터링 패널입니다.
- **Anatomy & States**: `16px` 반경 패널 내부에 상·하 `12px` 반경 채널 카드와 `40px` 높이 세로 브리지 커넥터(`.v-connector`)를 배치합니다. 빈 채널은 점선 보더(`#f8fafc`), 활성 Up 상태는 바이올렛(`#6366f1` / `#f5f3ff`), 브리지 연결 완료 시 에메랄드(`#10b981` / `#f0fdf4`)로 카드와 중앙 커넥터가 동시에 점등됩니다.

## Do's and Don'ts

### Do:
- **Do** 모든 UI 아이콘은 외부 아이콘 라이브러리 없이 인라인 SVG로 작성하고, 3회 이상 반복되는 아이콘만 `src/components/common/`으로 추출합니다.
- **Do** 전역 색상·간격 토큰은 `src/assets/styles/variables.css`의 `:root` 변수(`--color-*`, `--sidebar-width`)를 우선 참조하고, 컴포넌트 고유 스타일은 `<style scoped>`와 접두사 kebab-case 클래스로 격리합니다.
- **Do** 전화번호, 통화 시간, 포트, 호스트, CDR 일시·시간, SIP 상태 코드 등 계측·변동 수치에는 `'SF Mono', 'Fira Code', 'Consolas', monospace` 또는 `font-variant-numeric: tabular-nums`를 적용합니다.
- **Do** 밝은 작업 캔버스(`#f0f2f5`) 위의 모든 카드와 입력 요소에 `1px`(입력·키패드는 `1.5px`) 경계선(`#e5e7eb`)을 유지하여 Crisp Layered Console 대비를 지킵니다.
- **Do** 기존 `App.vue`, `Dialer.vue`, `Recordings.vue`의 Options API 구조와 한국어 UI 라벨, Vitest 단위 테스트 통과 상태를 모든 UI 작업에서 유지합니다.

### Don't:
- **Don't** Font Awesome, Heroicons 같은 외부 아이콘 패키지나 장식용 일러스트, 마케팅용 네온 글로우·대형 히어로 그라데이션·가짜 통계 배지를 추가하지 않습니다.
- **Don't** `SipLogPanel`의 실시간 원시 로그 영역 외의 일반 대시보드 카드나 데이터 테이블에 임의로 다크 테마 배경(`#0d1117`)을 섞지 않습니다.
- **Don't** `callStatus` 상태를 문자열 리터럴로 직접 비교하거나, 기존 `App.vue` 외 컴포넌트에서 `process.env.VUE_APP_*`를 직접 참조하지 않습니다.
- **Don't** 컴포넌트 고유 스타일을 `variables.css`나 `App.vue` 전역 `<style>`에 추가하여 스코핑 경계를 무너뜨리지 않습니다.
- **Don't** 상태 색상을 의미 없는 장식에 소비하지 않습니다 — Live Emerald(`#28a745`), Alert Crimson(`#dc3545`), Caution Amber(`#ffc107`), Active Bridge Violet(`#7c3aed`)은 반드시 시스템·통화 상태 신호에만 할당합니다.
