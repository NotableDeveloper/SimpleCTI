# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary (Evaluators):** 개발자 포트폴리오 및 기술 데모를 검토하는 면접관, 채용 담당자, 엔지니어링 리더. WebRTC·Asterisk 기반 CTI 아키텍처 이해도와 실시간 모니터링 구현 역량을 확인하고 평가하는 상황.
- **Secondary (Presenter / Developer):** 로컬 또는 Docker 스택에서 직접 기능을 시연·검증하는 프로젝트 개발자 본인.

## Product Purpose

별도의 네이티브 소프트폰이나 상용 CTI 클라이언트 설치 없이, 웹 브라우저 단일 콘솔에서 시스템 헬스 모니터링, WebRTC 수동 발신/수신, 실시간 SIP 시그널링 및 Asterisk AMI 채널(SSE) 추적, 통화 녹음 관리, 통화 이력(CDR) 조회까지 완결되는 경량 웹 CTI를 제공하고 그 아키텍처 역량을 시연한다.

## Positioning

별도 네이티브 소프트폰 설치 없이 브라우저에서 즉시 발신·실시간 SIP/채널 가시화·녹음·CDR 조회까지 한 흐름으로 완결되는 경량 오픈소스 웹 CTI.

## Operating Context

- `git worktree` 기반 4개 모듈(`softphone/`, `application/`, `infra/`, `main/`) 중 Vue.js 3 프론트엔드(`softphone/`).
- 로컬 개발 및 데모 시 `npm run serve`(포트 8080, `/api`·`/originate` → `http://localhost:8090` 프록시, SSE `/api/channel-events` 직접 연결) 또는 `infra/docker-compose.yml`(Asterisk 20, SIPp, SFTP, MariaDB)로 전체 스택을 구동한다.
- 라이브 시연과 함께 README 스크린샷 및 데모 영상으로 평가된다.

## Capabilities and Constraints

- **확인된 핵심 화면 및 기능 (4개 뷰):**
  - 시스템 대시보드(`DashboardView`): Application Server 및 Asterisk AMI 연결 상태 주기적 폴링(30초) 및 수동 새로고침.
  - 수동 콜 다이얼러(`Dialer`): `sip.js` 기반 WebRTC 발신/수신, 통화 타이머(`MM:SS`), 녹음 토글, 웹 종료 시 고객 채널 강제 종료(`/api/hangup`), 실시간 SIP 로그 뷰어(`SipLogPanel`), 실시간 채널 모니터(`ChannelMonitorPanel`, SSE).
  - 녹음 파일 관리(`Recordings`): 서버 녹음 목록 조회, 날짜/시각 파싱, 개별 및 일괄 WAV 다운로드.
  - 통화 이력(`CallHistory`): MariaDB CDR 조회, 발신·수신번호 및 상태(`ANSWERED`, `NO ANSWER`, `BUSY`, `FAILED`) 필터링, 페이지네이션, 녹음 파일 다운로드.
- **보존해야 할 엔지니어링 제약 (`../.claude/rules/softphone-coding-conventions.md`):**
  - 기존 파일(`src/App.vue`, `src/components/Dialer.vue`, `src/components/Recordings.vue`)은 Vue Options API를 유지한다(변경 금지).
  - 신규 파일·하위 컴포넌트·composable은 `<script setup>`과 정해진 선언 순서를 따른다.
  - 외부 아이콘 라이브러리(Font Awesome, Heroicons 등)를 추가하지 않고 모든 아이콘을 인라인 SVG로 유지한다(3회 이상 중복 시 `src/components/common/`으로 추출).
  - `callStatus`는 `src/composables/useSip.js`의 `CALL_STATUS` 상수로만 참조한다(문자열 리터럴 직접 비교 금지).
  - `process.env.VUE_APP_*` 접근은 `src/composables/useSip.js` 내부로 제한한다(기존 `App.vue` 외 컴포넌트 직접 참조 금지).
  - CSS 스코핑: 전역 토큰·reset은 `src/assets/styles/variables.css`, 레이아웃 뼈대는 `src/App.vue`, 신규 컴포넌트는 `<style scoped>` + 컴포넌트 접두사 kebab-case 클래스명 사용.
  - UI 언어는 한국어를 유지한다.
  - Vitest 단위 테스트(6개 파일, 20개 테스트, `npm test`)가 모두 통과해야 한다.
- **미확정 사항 (Undecided):**
  - 공식 지원 뷰포트/모바일 대응 범위(현재 720px 축소 사이드바 존재, 정식 요구사항 미확정).
  - 목표 접근성 표준(예: WCAG AA 준수 여부 미지정).

## Brand Commitments

- 제품명: `Simple CTI` (콘솔 부제: `Admin Console`)
- 언어 및 톤: 한국어 UI 라벨·상태 메시지·코드 주석 유지.

## Evidence on Hand

- 실제 구현 소스 및 4개 동작 화면(`src/App.vue`, `src/components/dashboard/DashboardView.vue`, `src/components/Dialer.vue`, `src/components/Recordings.vue`, `src/components/CallHistory.vue`).
- 단위 테스트 6개 파일, 20개 테스트(`tests/unit/*.spec.js`).
- 실제 구동 스크린샷 4장(`../main/docs/images/dashboard.png`, `dialer.png`, `recordings.png`, `call-history.png`) 및 `../main/README.md` 데모 영상 링크.
- **부재 (임의 생성 금지):** 실제 고객사·운영 콜 수·성능 벤치마크·사용자 추천사·요금제 정보 없음.

## Product Principles

- **브라우저 완결성:** 별도 설치 없이 발신, 모니터링, 녹음, 이력 검증까지 한 콘솔 안에서 흐름이 끊기지 않는다.
- **프로토콜 가시성:** WebRTC SIP 시그널링과 Asterisk AMI 채널 상태가 실시간으로 투명하게 드러나 아키텍처 역량을 증명한다.
- **데모 진정성:** 과장된 마케팅 문구나 가상 지표 대신 실제 동작하는 백엔드·Asterisk 연동 사실에 충실한다.
- **엔지니어링 규율 유지:** 인라인 SVG, 기존 Options API 보존, CSS 스코핑, 테스트 통과 등 기존 코드베이스 컨벤션을 훼손하지 않는다.
