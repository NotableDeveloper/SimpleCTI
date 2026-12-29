---
name: Simple CTI Softphone
description: Archival Index Desk — a full-width top-indexed Vue 3 web CTI console where physical folder tabs fuse into a single warm ivory operational sheet, placing instant task launch above hairline-ruled server ledgers and a warm obsidian SIP terminal.
colors:
  desk-linen: "#eee9de"
  sheet-ivory: "#fcfbf7"
  ledger-paper: "#ffffff"
  parchment-subtle: "#f5f2ea"
  parchment-warm: "#f8f6ef"
  tab-inactive: "#e4dfd3"
  tab-hover: "#eae5da"
  espresso-ink: "#1f1c18"
  umber-muted: "#5c554a"
  parchment-rule: "#d5cdbe"
  parchment-strong: "#bfb5a3"
  parchment-soft: "#e6dfd2"
  archival-slate: "#274c77"
  archival-slate-hover: "#1e3c5e"
  archival-slate-tint: "#edf3f9"
  archival-slate-border: "#b5cae0"
  live-emerald: "#16803c"
  live-emerald-hover: "#146b32"
  live-emerald-ink: "#145a2e"
  live-emerald-tint: "#eef9f1"
  live-emerald-border: "#a7d5b5"
  alert-crimson: "#c42b33"
  alert-crimson-hover: "#a8222a"
  alert-crimson-ink: "#9f1b23"
  alert-crimson-tint: "#fdf1f1"
  alert-crimson-border: "#eab5b8"
  caution-amber: "#d97706"
  caution-amber-ink: "#854d0e"
  caution-amber-tint: "#fef8e7"
  caution-amber-border: "#f0d28b"
  active-call-violet: "#6d28d9"
  active-call-violet-deep: "#5320a8"
  active-call-violet-tint: "#f4f0fd"
  active-call-violet-border: "#d5c7f5"
  terminal-charcoal: "#141311"
  terminal-ink: "#e7e2d9"
  terminal-muted: "#a69f93"
  terminal-blue: "#7ab8ff"
typography:
  display:
    fontFamily: "'JetBrains Mono', 'SF Mono', Menlo, monospace"
    fontSize: "22px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "1.5px"
  headline:
    fontFamily: "'Public Sans', 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif"
    fontSize: "22px"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  title:
    fontFamily: "'Public Sans', 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif"
    fontSize: "16.5px"
    fontWeight: 800
    lineHeight: 1.3
    letterSpacing: "-0.015em"
  body:
    fontFamily: "'Public Sans', 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: 1.5
    letterSpacing: "0px"
  label:
    fontFamily: "'Public Sans', 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif"
    fontSize: "11.5px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0.02em"
  mono-data:
    fontFamily: "'JetBrains Mono', 'SF Mono', Menlo, monospace"
    fontSize: "12.5px"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "0px"
    fontFeature: "'tnum'"
rounded:
  xs: "4px"
  sm: "5px"
  md: "6px"
  lg: "8px"
  sheet: "10px"
  full: "50%"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  2xl: "24px"
  sheet-x: "28px"
  sheet-y: "22px"
components:
  folder-tab:
    backgroundColor: "{colors.tab-inactive}"
    textColor: "{colors.umber-muted}"
    typography: "{typography.body}"
    rounded: "8px 8px 0 0"
    padding: "10px 18px"
  folder-tab-active:
    backgroundColor: "{colors.sheet-ivory}"
    textColor: "{colors.espresso-ink}"
  button-primary:
    backgroundColor: "{colors.archival-slate}"
    textColor: "{colors.ledger-paper}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "8px 20px"
  button-primary-hover:
    backgroundColor: "{colors.archival-slate-hover}"
  button-secondary:
    backgroundColor: "{colors.sheet-ivory}"
    textColor: "{colors.espresso-ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "6px 12px"
  button-call:
    backgroundColor: "{colors.live-emerald}"
    textColor: "{colors.ledger-paper}"
    rounded: "{rounded.full}"
    width: "64px"
    height: "64px"
  button-hangup:
    backgroundColor: "{colors.alert-crimson}"
    textColor: "{colors.ledger-paper}"
    rounded: "{rounded.full}"
    width: "64px"
    height: "64px"
  status-plate-success:
    backgroundColor: "{colors.live-emerald-tint}"
    textColor: "{colors.live-emerald-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.xs}"
    padding: "4px 10px"
  status-plate-error:
    backgroundColor: "{colors.alert-crimson-tint}"
    textColor: "{colors.alert-crimson-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.xs}"
    padding: "4px 10px"
  status-plate-warning:
    backgroundColor: "{colors.caution-amber-tint}"
    textColor: "{colors.caution-amber-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.xs}"
    padding: "4px 10px"
  launch-tile-primary:
    backgroundColor: "{colors.archival-slate}"
    textColor: "{colors.ledger-paper}"
    rounded: "{rounded.lg}"
    padding: "20px 22px"
  launch-tile:
    backgroundColor: "{colors.parchment-warm}"
    textColor: "{colors.espresso-ink}"
    rounded: "{rounded.lg}"
    padding: "20px 22px"
  sip-terminal-panel:
    backgroundColor: "{colors.terminal-charcoal}"
    textColor: "{colors.terminal-ink}"
    typography: "{typography.mono-data}"
    rounded: "{rounded.lg}"
---

# Design System: Simple CTI Softphone — Archival Index Desk

## Overview

**Creative North Star: "Archival Index Desk"**

Simple CTI Softphone은 기존의 고정 다크 사이드바 SaaS 틀을 완전히 폐기하고, 상단 물리 폴더 탭이 단일 아이보리 작업 시트와 이음새 없이 결합되는 **아카이브 색인 데스크(Archival Index Desk)** 체계로 재설계된 웹 CTI 운영 콘솔입니다.

따뜻한 리넨 작업대 바탕(`#eee9de`) 위에 아이보리 작업 시트(`#fcfbf7`)가 중심을 잡고, 상단 우측의 상시 상태 리본(`APP`, `AMI`, `SIP` 3종 플레이트)이 모든 화면에서 실시간 연결 상태를 전달합니다. 대시보드 첫 화면은 스크롤 없이 작업 진입(비대칭 3열 론치 레인)을 최상단에 두고, 그 아래 1px 직선으로 분할된 2열 서버 스펙 원장을 중첩 카드 없이 배치합니다. 실시간 원시 패킷이 흐르는 `SipLogPanel`만 웜 옵시디언 차콜(`#141311`) 터미널 표면으로 분리하여 운영 제어와 저수준 프로토콜 검사를 한 시야 안에서 명료하게 구분합니다.

## Colors

### Desk, Sheet & Ledger Neutrals
- **Desk Linen** (`#eee9de`, `--color-bg`): 최외곽 작업대 배경.
- **Sheet Ivory** (`#fcfbf7`, `--color-sheet`): 활성 폴더 탭과 일체화되는 메인 작업 시트 표면.
- **Ledger Paper** (`#ffffff`, `--color-card`): 원장 테이블·입력 필드·다이얼러 워크벤치 패널 표면.
- **Parchment Subtle / Warm** (`#f5f2ea` / `#f8f6ef`): 테이블 헤더, 패널 헤더, 보조 론치 타일, 요약 칩 표면.
- **Folder Tab Inactive / Hover** (`#e4dfd3` / `#eae5da`): 비활성 색인 폴더 탭 표면.
- **Espresso Ink** (`#1f1c18`, `--color-text-primary`) & **Umber Muted** (`#5c554a`, `--color-text-secondary`): 본문·헤딩 잉크(15.8:1) 및 보조 설명·키 라벨 잉크(6.7:1, WCAG AA 준수).
- **Parchment Rules** (`#d5cdbe` / `#bfb5a3` / `#e6dfd2`): 1px 구조선, 시트 외곽선, 행 구분선.

### Primary Accent
- **Archival Slate Blue** (`#274c77`, `--color-primary` / hover `#1e3c5e` / tint `#edf3f9` / border `#b5cae0`): 대시보드 주 작업 론치 타일(`수동 콜`), 활성 폴더 탭 아이콘, 검색·다운로드 실행 버튼, 포커스 링에 사용합니다.

### Semantic Status Plates (Quarantined)
- **Live Emerald** (`#16803c` / ink `#145a2e` / tint `#eef9f1` / border `#a7d5b5`): `UP`, `CONNECTED`, `ANSWERED`, `BRIDGED`, 발신 버튼, 녹음 활성화.
- **Alert Crimson** (`#c42b33` / ink `#9f1b23` / tint `#fdf1f1` / border `#eab5b8`): `DOWN`, `OFFLINE`, `FAILED`, 에러 배너, 통화 종료 버튼.
- **Caution Amber** (`#d97706` / ink `#854d0e` / tint `#fef8e7` / border `#f0d28b`): `CHECKING...`, `Ringing`/`Dialing`, 미응답 경고.
- **Active Call Violet** (`#6d28d9` / deep `#5320a8` / tint `#f4f0fd` / border `#d5c7f5`): 실제 통화 진행 중(`InCall`) 상태 배지·타이머 슬롯·상단 활성 통화 배너에만 격리 적용합니다.

### Terminal Surface
- **Terminal Charcoal** (`#141311`), **Terminal Ink** (`#e7e2d9`), **Terminal Muted** (`#a69f93`), **Terminal Blue** (`#7ab8ff`): `SipLogPanel` 원시 SIP 패킷 스트림 전용 표면.

### Named Rules

**The Status-Plate Quarantine Rule.** 유채색 상태 신호(Emerald, Crimson, Amber, Violet)는 반드시 테두리가 있는 상태 플레이트·활성 통화 배너·실행 버튼 내부에만 격리하여 사용하며, 대기 상태 라벨이나 장식 배경에는 중립 양피지 톤을 유지합니다.

**The Single Warm-Obsidian Terminal Rule.** 어두운 표면(`#141311`)은 `SipLogPanel` 원시 패킷 스트림에만 허용하며, 나머지 모든 운영 화면은 Desk Linen 위 Sheet Ivory 명도 위계를 일관 유지합니다.

## Typography

자체 호스팅 variable WOFF2 서체(`src/assets/fonts/`)를 사용합니다.
- **UI & Headings (`--font-sans`)**: `'Public Sans', 'Apple SD Gothic Neo', 'Noto Sans KR', -apple-system, BlinkMacSystemFont, sans-serif` (`public-sans-latin.woff2`, `public-sans-latin-ext.woff2`, weights `400..800`).
- **Telemetry & Ledger Mono (`--font-mono`)**: `'JetBrains Mono', 'SF Mono', Menlo, 'Consolas', monospace` (`jetbrains-mono-latin.woff2`, `jetbrains-mono-latin-ext.woff2`, weights `400..700`, `font-variant-numeric: tabular-nums`).

### Scale
- **Sheet Heading (`h1`)**: `22px` (`<=720px` 시 `21px`), weight `800`, line-height `1.2`, tracking `-0.02em`, 하단 `2px solid #1f1c18` 기준선.
- **Launch Tile Title (`h2`)**: `16.5px`, weight `800`, line-height `1.3`.
- **Ledger / Section Title (`h2` / `h3`)**: `14.5px`–`15px`, weight `800`.
- **Body**: `13px`, weight `500`, line-height `1.5`, `text-wrap: pretty`.
- **Mono Telemetry**: `11.5px`–`13px`, weight `600`–`700`, `tabular-nums` (전화번호 입력 `22px` 700).

## Layout & Grid

- **App Shell (`App.vue`)**: 좌측 사이드바 없이 `max-width: 1600px` 풀와이드 셸(`padding: 14px 24px 20px`). 상단 색인 헤더(`.desk-header`, 좌우 `28px` 정렬)에 브랜드 마크 + 4개 물리 폴더 탭(`.folder-tabs`) + 우측 3종 상시 상태 플레이트(`APP`, `AMI`, `SIP`) 및 새로고침 버튼을 배치하고, 활성 폴더 탭이 `margin-bottom: -1px`로 `.desk-sheet`와 이음새 없이 결합됩니다.
- **Dashboard (`DashboardView.vue`)**: 상단 **3열 비대칭 작업 론치 그리드**(`1.45fr 1fr 1fr`, `gap: 16px`, 좌측 Archival Slate Blue 주 타일) + 하단 **중첩 카드 없는 2열 1px 직선 서버 원장**(`.ledger-grid`, 수직 1px 분할선 + 수평 행 규칙). 1440×900 첫 화면에 스크롤 없이 완결됩니다.
- **Dialer Workspace (`Dialer.vue`)**: 상단 SIP 계정 리본 + 하단 **3단 균일 높이 워크벤치**(`grid-template-columns: minmax(308px, 344px) minmax(292px, 326px) minmax(0, 1fr)`, `align-items: stretch`). 다이얼러·채널 모니터·SIP 로그 3개 패널이 동일한 하단 기준선에 정렬됩니다.
- **Recordings & CallHistory**: 컴팩트 웜 요약 스트립(`.summary-strip`) + 검색·필터 바 + 1.5px 상단 헤더 기준선을 지닌 풀와이드 원장 테이블(`.rec-table`, `.cdr-table`).
- **Breakpoints**:
  - `<= 1280px`: 다이얼러 3단 → 2단 + 하단 채널 모니터.
  - `<= 1220px`: 상단 헤더 2행 그리드(브랜드+상태 리본 1행, 폴더 탭 2행).
  - `<= 1080px` / `<= 900px`: 대시보드 론치 그리드·서버 원장·CDR 필터 1열 적층.
  - `<= 720px`: `.desk-header` 좌우 패딩 제거 + `.folder-tabs` 4열 균등 그리드로 `.desk-sheet` 외곽선과 0px 오차 밀착.

## Elevation, Shapes & Motion

- **Flat Archival Hierarchy**: 중첩 카드 그림자를 배제합니다. 메인 `.desk-sheet`에만 미세 접지 그림자(`0 2px 12px rgba(31, 28, 24, 0.06)`)를 두고, 내부 원장과 패널은 `1px solid #d5cdbe` 경계선과 표면 명도 차이(`#fcfbf7` / `#f8f6ef` / `#ffffff`)로 층위를 구분합니다.
- **Radii**: 상태 플레이트 `4px`, 보조 버튼/칩 `5px`–`6px`, 론치 타일/워크벤치 패널/테이블 래퍼 `8px`, 메인 작업 시트 `10px`, 발신·종료 물리 버튼 `50%`.
- **Motion**: 폴더 탭 전환 시 시트 본문이 `sheetIndexReveal (0.16s cubic-bezier(0.16, 1, 0.3, 1))`로 정갈하게 전환되며, `prefers-reduced-motion: reduce`에서 모든 펄스·전환 애니메이션을 비활성화합니다.

## Do's and Don'ts

### Do
- **Do** 모든 UI 아이콘은 외부 라이브러리 없이 일관된 스트로크의 인라인 SVG로 작성합니다(유니코드 화살표·이모지 대체 금지).
- **Do** 자체 호스팅 `Public Sans` / `JetBrains Mono` 토큰(`--font-sans`, `--font-mono`)과 `variables.css` 변수를 참조합니다.
- **Do** 기존 `App.vue`, `Dialer.vue`, `Recordings.vue`의 Options API 구조, `CALL_STATUS` 상수, 한국어 UI, Vitest 22개 테스트 통과를 유지합니다.

### Don't
- **Don't** 메인 `.desk-sheet` 내부에 둥근 그림자 카드를 이중 중첩하지 않습니다 — 1px 직선 분할 원장을 우선합니다.
- **Don't** 대기 상태 라벨이나 장식 요소에 상태 색상(Emerald/Crimson/Amber/Violet)을 소비하지 않습니다.
- **Don't** 헤딩 위에 키커/아이브로우 라벨이나 무의미한 섹션 번호(`01 / 02`)를 붙이지 않습니다.
