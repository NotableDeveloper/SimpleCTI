# Simple-CTI 로컬 배포

`infra`, `application`, `softphone`은 같은 상위 폴더에 둔다. JDK 17, Docker Compose v2.38.2에서 검증했다. 기존 application/src/main/resources/application.properties와 softphone/.env에 AMI, DB, SFTP, 내선 계정이 맞게 설정되어 있어야 한다. 실제 인증정보는 커밋하지 않는다.

| 모드 | 소프트폰 | WebSocket | RTP(UDP) | 발신 |
|---|---|---|---|---|
| develop (기본) | http://127.0.0.1:18082 | 18089 | 12200–12239 | 로컬 SIPp |
| pstn | http://127.0.0.1:18081 | 18088 | 12000–12039 | 독립 PSTN, 실제 과금 가능 |

## 최초 설치 시 로컬 설정

기존 파일이 있으면 덮어쓰지 않는다. 새 환경에서는 다음 파일을 준비한다.

- `asterisk/etc/manager.conf.example`과 `asterisk/etc/pjsip.conf.example`을 같은 폴더에 `.example` 없이 복사한다. 각각 `REPLACE_BEFORE_START`를 백엔드의 `asterisk.password`, 소프트폰의 `VUE_APP_SIP_PASSWORD`와 일치하는 값으로 교체한다.
- `~/.config/simple-cti/mariadb.env`에 `MARIADB_ROOT_PASSWORD`와 `MARIADB_PASSWORD`를 한 줄씩 `이름=값` 형식으로 설정한다. 후자는 백엔드의 `spring.datasource.password`와 일치해야 한다. 기존 DB의 비밀번호는 이 파일 수정만으로 바뀌지 않는다.
- `~/.config/simple-cti/sftp-users.conf`에는 `ippbx:<비밀번호 해시>:e:1000::monitor` 한 줄을 넣는다. `openssl passwd -6`의 대화형 입력에 백엔드의 `sftp.password`와 같은 값을 넣어 해시를 만든다. 서버 시작 로그에 사용자 설정이 포함되므로 평문을 쓰지 않는다.
- 로컬 설정 디렉터리는 700, 인증 파일은 600 권한으로 유지한다. 실제 값이 보일 수 있는 Compose 전체 출력은 공유하지 않는다.

## 비밀번호 교체

실제 인증 파일은 Git 추적에서 제외한다. 배포 스크립트는 Git 작업 공간에서 AMI, 내선, 백엔드, 소프트폰 설정 파일의 제외 상태를 확인한다.

- AMI와 내선 설정을 변경할 때는 각각 백엔드와 소프트폰의 대응 값도 교체한다. SFTP는 서버에 해시를, 백엔드에 원래 값을 설정한다.
- MariaDB 초기화 환경 파일은 기존 계정을 변경하지 않는다. 두 환경의 DB에서 앱 계정 및 관리자 계정의 호스트별 비밀번호를 먼저 변경하고 파일을 갱신한다.
- 통화가 없는 시간에 두 환경을 다시 배포한다. 로컬 인증 파일만 바뀌면 Compose가 변경을 감지하지 못할 수 있다. 이때 해당 모드에서 `docker compose up -d --force-recreate --wait`로 컨테이너를 재생성하고 소프트폰을 새로고침한다. 데이터 볼륨은 유지한다.

## 빌드 및 실행

infra 폴더에서 원하는 환경을 실행한다. 포트와 프로젝트가 달라 두 환경을 함께 실행할 수 있다.

```sh
./deploy.sh develop
./deploy.sh pstn
```

배포 스크립트는 Gradle bootJar로 백엔드를 빌드하고 Compose로 이미지를 갱신한다. 소프트폰에서 해당 백엔드를 통해 AMI 연결을 확인할 때까지 기다린다. 수동 콜 화면에서 발신 모드와 내선 5005의 Registered 상태를 확인한다.

- develop은 KAT 설정이나 외부 트렁크 네트워크가 필요 없다. SIPp는 Asterisk와 네트워크를 공유하며 127.0.0.1:5070에서 응답한다.
- pstn은 [공용 교환기 설정](asterisk/pstn/README.md)이 필요하다. 배포 시 독립 프로젝트인 `compose.pstn.yml`을 먼저 기동하고 실행 중인 PSTN 컨테이너는 재생성하지 않는다. Simple-CTI의 Asterisk만 내부 SIP망에도 연결한다. 소프트폰과 /originate 모두 9 + 국내번호 형식을 사용한다. 실제 외부 착신 개통은 별도다.
- 녹음은 수동 콜에서 녹음 스위치를 켠 발신에 적용한다. KAT 자체의 녹음 정책은 별도로 관리한다.

## 상태 조회 및 종료

```sh
CTI_MODE=develop docker compose ps
CTI_MODE=pstn docker compose ps
CTI_MODE=develop docker compose down
CTI_MODE=pstn docker compose down
```

Simple-CTI를 내려도 공용 PSTN과 데이터 볼륨은 남는다. 기존 infra 및 simple-cti-kat 프로젝트 볼륨은 그대로 보존되며 자동으로 이관되지 않는다. 볼륨 삭제 옵션은 DB와 녹음 파일을 삭제할 수 있다.

## 구성 파일

`docker-compose.yml`은 `compose.common.yml`에 `deploy/develop.yml` 또는 `deploy/pstn.yml`을 병합한다. `compose.kat.yml`은 기존 PSTN 클라이언트 실행 명령과 호환하기 위한 진입점이다. 빌드된 JAR가 있으면 `CTI_MODE=pstn docker compose up -d --build --wait`처럼 직접 실행할 수도 있다.

각 환경의 Asterisk, Spring Boot, MariaDB, 녹음용 SFTP, Vue 개발 서버는 전용 네트워크와 볼륨을 사용한다. API와 SSE는 같은 소프트폰 주소의 /api 경로로 접속한다. 호스트에는 루프백으로만 포트를 게시한다. 운영망에 공개하기 위한 구성은 아니다.
