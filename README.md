# SimpleCTI Application

SimpleCTI의 Spring Boot 백엔드 모듈이다. Asterisk Manager Interface(AMI)와 연동하여 아웃바운드 발신/종료, 통화 녹음 관리, CDR(통화 이력) 저장·조회, 실시간 채널 모니터링(SSE) 기능을 제공한다.

## 주요 기능

- **Asterisk AMI 연동 & 헬스체크**: 애플리케이션 시작 시 AMI에 자동 로그인하고 종료 시 안전하게 로그오프한다. 서버 및 Asterisk 연결 상태를 조회할 수 있다.
- **아웃바운드 발신 & 채널 종료**: `OriginateAction`으로 상담사↔고객 통화를 발신하고, 필요 시 활성 상담사 채널을 `HangupAction`으로 강제 종료한다.
- **통화 녹음 및 SFTP 연동**: 통화 브리지 진입 시 녹음 설정(`G_RECORD_CALL`)에 따라 `MixMonitor`를 실행하고, SFTP를 통해 녹음 파일 목록 조회 및 다운로드를 제공한다.
- **CDR(통화 이력) 저장 및 조회**: AMI `CdrEvent`를 수신해 MariaDB에 중복 없이 저장하고, 번호·상태 필터 및 페이지네이션 조회를 지원한다.
- **실시간 채널 모니터링 (SSE)**: AMI 채널 이벤트(`NewChannel`, `Hangup`, `BridgeEnter`, `BridgeLeave`)를 추적해 SSE(`/api/channel-events`)로 프론트엔드에 실시간 Push한다.

## API 요약

| Method | Endpoint | 설명 |
|--------|----------|------|
| `POST` | `/originate` | 아웃바운드 발신 (`targetNumber`, `recordingEnabled=false`) |
| `POST` | `/api/hangup` | 현재 활성 상담사 채널 종료 |
| `GET` | `/api/health` | 애플리케이션 서버 헬스체크 |
| `GET` | `/api/health/asterisk` | Asterisk AMI 연결 상태 및 버전 조회 |
| `GET` | `/api/recordings/list` | SFTP 녹음 파일 목록 조회 |
| `GET` | `/api/recordings/{filename}` | SFTP 녹음 파일 다운로드 |
| `GET` | `/api/cdr/list` | CDR 목록 조회 (`number`, `disposition`, `page`) |
| `GET` | `/api/channel-events` | 실시간 Asterisk 채널 상태 SSE 구독 (`text/event-stream`) |

## 시스템 아키텍처 및 주요 컴포넌트

- **AMI 연결 관리 (`AmiConnectionManager`)**: `@PostConstruct`에서 AMI 연결을 생성하고 `@PreDestroy`에서 로그오프한다.
- **아웃바운드 발신 (`DialController` → `OutboundCallCommand`)**: `application.properties`의 `outbound.*` 설정으로 `OriginateAction`을 생성·전송한다.
- **AMI 이벤트 리스너** (내부 `ExecutorService`로 비동기 처리):
  - `RecordingEventListener`: `BridgeEnterEvent` 수신 시 `G_RECORD_CALL` 확인 후 `MixMonitorAction` 실행
  - `CdrEventListener`: `CdrEvent` 수신 시 `Cdr` 엔티티로 변환 후 `CdrService.save()` 호출
  - `ChannelEventListener`: `NewChannel`/`Hangup`/`BridgeEnter`/`BridgeLeave` 이벤트를 `channelMap`에 반영하고 `ChannelMonitorService`로 SSE Push
- **SSE 스트리밍 (`ChannelController` → `ChannelMonitorService`)**: `CopyOnWriteArrayList<SseEmitter>`로 다중 구독자를 관리하며 연결 직후 `connected` 이벤트, 상태 변경 시 `channel-update` JSON 이벤트를 전송한다.

## 설정

`src/main/resources/application.properties.example`을 복사해 `src/main/resources/application.properties`를 생성하고 환경에 맞게 수정한다.

```properties
server.port=8090

# Asterisk AMI
asterisk.host=192.168.1.xxx
asterisk.username=your_ami_username
asterisk.password=your_ami_password

# Outbound call routing
outbound.channel=PJSIP/
outbound.gateway=@GATEWAY
outbound.context=outbound_sample
outbound.main_number=0XXXXXXXXXX
outbound.account=XXXX

# Recording & SFTP
recording.base-path=/var/spool/asterisk/monitor/
sftp.host=192.168.1.xxx
sftp.port=22
sftp.username=your_sftp_username
sftp.password=your_sftp_password

# MariaDB (CDR)
spring.datasource.url=jdbc:mariadb://localhost:3306/simple_cti
spring.datasource.username=simple_cti_user
spring.datasource.password=your_database_password
```

## 실행 방법

Java 17 환경이 필요하다.

```shell
./gradlew bootRun
```

기본 포트는 `8090`이며 `http://localhost:8090/api/health`로 기동 상태를 확인할 수 있다.

---

## 테스트

### 실행 방법

```shell
# 전체 테스트 실행
./gradlew test

# 특정 클래스만 실행
./gradlew test --tests "simple.simple_cti.ami.ChannelEventListenerTest"
```

### Mock 전략 (A방식)

외부 시스템 직전 경계에서만 Mock을 적용하고, 내부 코드는 실제 객체로 실행한다.

| 외부 시스템 / 경계 | Mock 대상 |
|--------------------|----------|
| Asterisk 서버 (AMI) | `ManagerConnection` |
| SFTP 서버 | `JSch`, `Session`, `ChannelSftp` |
| 데이터베이스 (JPA) | `CdrRepository` |

### 테스트 범위

| 클래스 | 테스트 파일 | 방식 | 테스트 수 | 주요 검증 항목 |
|--------|------------|------|---------|--------------|
| `AmiConnectionManager` | `ami/AmiConnectionManagerTest` | 단위 테스트 | 9 | `getConnectionState()`·`getAsteriskVersion()` null 분기, `disconnect()` 상태별 `logoff()` 호출 여부 |
| `OutboundCallCommand` | `ami/OutboundCallCommandTest` | 단위 테스트 | 4 | 연결 상태별 발신 성공/실패, 녹음 활성화 시 `G_RECORD_CALL` 변수 전달 |
| `RecordingEventListener` | `ami/RecordingEventListenerTest` | 단위 테스트 | 7 | `BridgeEnterEvent` 필터링, `G_RECORD_CALL` 값에 따른 `MixMonitorAction` 전송 (비동기) |
| `CdrEventListener` | `ami/CdrEventListenerTest` | 단위 테스트 | 7 | 리스너 등록, `CdrEvent` 필드 매핑(`src`/`dst`/`disposition`) 및 null 대체 (비동기) |
| `ChannelEventListener` | `ami/ChannelEventListenerTest` | 단위 테스트 | 11 | 리스너 등록, `NewChannel`/`Hangup`/`BridgeEnter`/`BridgeLeave` 맵 관리 및 SSE Push (비동기) |
| `DialController` | `controller/DialControllerTest` | `@WebMvcTest` | 4 | AMI 연결 상태별 `/originate` 응답, 필수 파라미터 누락 시 400 |
| `HealthCheckController` | `controller/HealthCheckControllerTest` | `@WebMvcTest` | 3 | `/api/health` 응답 구조, `/api/health/asterisk` 연결 상태 반영 |
| `RecordingController` | `controller/RecordingControllerTest` | `@WebMvcTest` | 4 | 파일 목록 조회, 다운로드 헤더(`Content-Type`, `Content-Disposition`), 오류 시 500 |
| `CdrController` | `controller/CdrControllerTest` | `@WebMvcTest` | 3 | `/api/cdr/list` 정상·빈 목록·예외 시 응답 구조 |
| `ChannelController` | `controller/ChannelControllerTest` | `@WebMvcTest` | 2 | `/api/channel-events` SSE 스트림 응답 및 CORS 헤더 검증 |
| `RecordingService` | `service/RecordingServiceTest` | 단위 테스트 | 7 | SFTP 경로 조합, 디렉터리 항목 필터링, 리소스 해제(`disconnect`) 보장 |
| `CdrService` | `service/CdrServiceTest` | 단위 테스트 | 5 | `uniqueid` 중복 방지, 저장 예외 격리, 필터·페이지 조회 |
| `ChannelMonitorService` | `service/ChannelMonitorServiceTest` | 단위 테스트 | 5 | `SseEmitter` 생성, `connected`/`channel-update` JSON 스트림 전송, 다중 구독자 및 종료 emitter 예외 격리 |

**총 13개 테스트 클래스, 71개 테스트 전체 통과**

### 비동기 이벤트 리스너 테스트

`RecordingEventListener`, `CdrEventListener`, `ChannelEventListener`는 내부 `ExecutorService`로 이벤트를 비동기 처리한다.

- **호출이 발생해야 하는 케이스**: `Mockito.timeout(1000)`으로 최대 1초 대기 후 검증
- **호출이 발생하면 안 되는 케이스**: `Mockito.after(200).never()`로 미호출 검증
