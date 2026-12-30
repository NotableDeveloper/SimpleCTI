# Simple CTI Softphone

Simple CTI 시스템의 Vue.js 3 프론트엔드 웹 애플리케이션이다. 관리자 콘솔 형태로 시스템 상태 대시보드, WebRTC 수동 콜 다이얼러, 실시간 SIP 로그 및 채널 모니터, 녹음 파일 관리, 통화 이력(CDR) 조회 기능을 제공한다.

## 주요 기능

- **대시보드 (`DashboardView`)**: Application Server 및 Asterisk AMI 연결 상태를 주기적으로 모니터링한다.
- **수동 콜 다이얼러 (`Dialer`)**:
  - `sip.js` 기반 WebRTC 발신/수신 및 통화 시간 타이머(`MM:SS`)
  - 통화 전 녹음 활성화 토글 및 웹 종료 시 고객 채널 강제 종료(`/api/hangup`) 연동
  - **실시간 SIP 로그 뷰어 (`SipLogPanel`)**: 송수신 SIP 메시지 파싱, 응답 코드 계열별 필터링(`request`, `1xx`~`5xx`), 상세 펼치기
  - **실시간 채널 모니터 (`ChannelMonitorPanel`)**: 백엔드 SSE(`/api/channel-events`)를 구독해 상담사/고객 채널 상태와 브리지 연결 여부를 실시간 시각화
- **녹음 파일 관리 (`Recordings`)**: 서버 녹음 파일 목록 조회, 날짜/시각 파싱, 개별 및 일괄 다운로드
- **통화 이력 (`CallHistory`)**: CDR 목록 조회, 발신·수신번호 및 상태(`ANSWERED`, `NO ANSWER`, `BUSY`, `FAILED`) 필터링, 페이지네이션, 녹음 파일 다운로드

## 기술 스택

- **Framework**: Vue.js 3 (Composition API / `<script setup>`)
- **WebRTC / SIP**: `sip.js`
- **Build Tool**: Vue CLI 5
- **Communication**: Native Fetch API, EventSource (SSE)
- **Testing**: Vitest, `@vue/test-utils`, `jsdom`

## 프로젝트 구조

```text
src/
├── components/
│   ├── common/AppTopbar.vue
│   ├── dashboard/DashboardView.vue
│   ├── dialer/
│   │   ├── ChannelMonitorPanel.vue
│   │   ├── DialerActions.vue
│   │   ├── DialerDisplay.vue
│   │   ├── DialerKeypad.vue
│   │   └── SipLogPanel.vue
│   ├── CallHistory.vue
│   ├── Dialer.vue
│   └── Recordings.vue
├── composables/
│   ├── useCdr.js
│   ├── useChannelMonitor.js
│   ├── useRecordings.js
│   ├── useSip.js
│   └── useSipLog.js
└── assets/styles/variables.css
```

## 환경 변수 설정

`.env.template`을 참고하여 `.env` 파일을 구성한다.

```env
VUE_APP_SIP_SERVER=ws://{your_server_ip}:{your_server_port}/ws
VUE_APP_SIP_URI=sip:{your_extension}@{your_server_ip}
VUE_APP_SIP_PASSWORD={your_password}
VUE_APP_SIP_DISPLAY_NAME={your_display_name}
VUE_APP_API_BASE_URL=http://{your_server_ip}:{your_api_port}
```

## 설치 및 실행

```bash
# 의존성 설치
npm install

# 개발 서버 실행
npm run serve

# 프로덕션 빌드
npm run build

# 코드 스타일 체크
npm run lint
```

## 테스트

Vitest + `@vue/test-utils` (`jsdom`) 기반으로 Composable 및 핵심 컴포넌트 단위 테스트를 실행한다.

```bash
# 전체 테스트 1회 실행
npm test

# 감시 모드 실행
npm run test:watch
```

| 테스트 파일 | 대상 | 테스트 수 |
|------------|------|---------|
| `tests/unit/useChannelMonitor.spec.js` | `useChannelMonitor` SSE 연결·채널 매핑·상태 라벨 | 4 |
| `tests/unit/useCdr.spec.js` | `useCdr` API 조회·필터·시간/날짜 포맷·배지 클래스 | 6 |
| `tests/unit/useRecordings.spec.js` | `useRecordings` 정렬·파싱·전체선택·다운로드 | 3 |
| `tests/unit/useSipLog.spec.js` | `useSipLog` SIP 파싱·필터·카운트·초기화 | 3 |
| `tests/unit/ChannelMonitorPanel.spec.js` | `ChannelMonitorPanel.vue` 렌더링·SSE 브리지 표시·초기화 | 2 |
| `tests/unit/CallHistory.spec.js` | `CallHistory.vue` 마운트 조회·요약 통계·에러 표시 | 2 |

**총 6개 파일, 20개 테스트 전체 통과**

## 백엔드 연동

개발 서버 실행 시 [vue.config.js](vue.config.js) 설정에 따라 `/api` 및 `/originate` 요청이 백엔드(`http://localhost:8090`)로 프록시된다. 실시간 채널 모니터 SSE는 `http://localhost:8090/api/channel-events`에 직접 연결한다.


## 인바운드 수신

PSTN 실행 환경에서 `http://127.0.0.1:18081/#inbound`를 열면 기존 SIP 계정으로 등록하고 수신 대기합니다.
전화가 오면 발신번호와 **전화 받기 / 거절** 버튼을 표시하며, 응답 후 마이크 음소거와 종료를 지원합니다.
처음 응답할 때 브라우저의 마이크 권한을 허용하세요. 음성 자동 재생이 차단되면 **음성 재생**을 누릅니다.

인바운드와 수동 콜 화면은 하나의 SIP 세션을 공유합니다. 등록 후 다른 메뉴로 이동해도 수신을 유지하고,
착신 시 인바운드 화면으로 전환합니다. 같은 내선을 여러 브라우저 탭에서 동시에 등록하지 마세요.
탭 종료 시 등록을 해제합니다. 재접속이 필요하면 상단의 **SIP 재연결**을 사용합니다.

로컬 Asterisk의 내선 시험 착신으로 표시·거절·대기 복귀를 확인했습니다.
실제 KAT 외부 착신과 양방향 음성 확인은 별도의 실통화 시험이 필요합니다.
