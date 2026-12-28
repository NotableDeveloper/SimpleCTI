# PSTN 공용 Asterisk

KAT Cloud ↔ **PSTN** ↔ Simple-CTI Asterisk ↔ SIP.js 내선 5005

- PSTN은 별도 Compose 프로젝트다. KAT 계정과 DID 배정표는 PSTN만 읽는다.
- 내부 트렁크는 Docker 브리지 `pstn-trunks`에서 UDP 5060, G.711, RTP를 쓴다. REGISTER 없이 고정 IP와 양방향 Digest로 인증한다. 내부 음성은 암호화되지 않으므로 신뢰하는 로컬 교환기만 연결한다.
- PSTN은 172.29.51.10, Simple-CTI는 172.29.51.100이다. SIP 포트는 호스트에 게시하지 않는다. 양쪽 모두 direct_media=no로 음성을 중계한다.
- KAT 발신은 TLS, SDES-SRTP를 사용한다. KAT의 발신번호는 kat.conf에서 고정한다.

## 기동 및 확인

infra 디렉터리에서 처음에는 PSTN을 먼저 시작해 공유 네트워크를 만든다.

```sh
./deploy.sh pstn
docker exec PSTN asterisk -rx 'pjsip show aor simple-cti'
docker exec PSTN asterisk -rx 'pjsip qualify kat'
CTI_MODE=pstn docker compose exec asterisk asterisk -rx 'pjsip show contacts'
```

내부 상대방은 Avail로 표시된다. KAT는 주기적 OPTIONS를 보내지 않으므로 NonQual이 정상이다.
Simple-CTI만 중지할 때는 `CTI_MODE=pstn docker compose down`을 사용한다.
다른 시스템이 연결된 동안 PSTN만 재시작할 때는 `docker compose -f compose.pstn.yml restart`를 사용한다.
전체 종료 시 내부 시스템을 먼저 내린 후 `docker compose -f compose.pstn.yml down`을 실행한다.

`./asterisk/pstn/test-trunk.sh`는 임시 내부망에서 두 교환기를 실행한다. 실제 KAT와 5005 대신 로컬 Answer로 응답해 양방향 INVITE와 거절 조건을 검사한다. 실제 음성 품질은 검사하지 않는다.

## 라우팅

- Simple-CTI가 외선 접두사 9를 제거한다. 내부 교환기는 하이픈 없는 국내 번호를 PSTN에 보낸다.
- PSTN의 from-simple-cti는 kat-domestic을 포함한다. 010, 070과 지정한 국내 지역번호만 발신한다. 미허용 번호를 다른 트렁크로 우회하지 않는다.
- from-kat은 +82 번호를 국내 형식으로 바꾸며 국내 형식도 받는다. kat-dids는 명시적으로 등록한 번호만 해당 교환기로 보낸다. 상대가 응답하지 않아도 다른 교환기로 재발신하지 않는다.
- Simple-CTI의 from-pstn은 수신을 5005로만 보낸다. 수신 컨텍스트에 발신 경로를 포함하지 않는다.

## 로컬 파일

`~/.config/simple-cti/` 디렉터리 권한은 700, 아래 다섯 파일은 600으로 유지한다. 시작 전에 파일을 준비한다.
공인 IP 변경 시 KAT 허용 IP와 kat.conf의 두 external 주소를 함께 갱신하고 PSTN을 재생성한다.

### simple-cti-auth.conf

두 교환기만 공유하는 내부 전용 계정이다. 비밀번호는 시스템마다 별도로 생성한다.

```ini
[simple-cti-auth]
type=auth
auth_type=userpass
username=simple-cti
password=<openssl rand -hex 32로 생성한 값>
```

### pstn-dids.conf

섹션 헤더 없이 실제 소유한 국내 번호별로 작성한다.

```ini
exten => <국내 착신번호>,1,Dial(PJSIP/${EXTEN}@simple-cti,30)
 same => n,Hangup()
```

### kat.conf

```ini
[kat-auth]
type=auth
auth_type=userpass
username=<KAT 계정>
password=<KAT 비밀번호>

[kat-tls]
type=transport
protocol=tls
bind=0.0.0.0:<로컬 TLS 포트>
method=tlsv1_2
verify_server=yes
ca_list_file=/etc/ssl/certs/ca-certificates.crt
external_media_address=<공인 IPv4>
external_signaling_address=<공인 IPv4>
local_net=172.29.51.0/24

[kat]
type=aor
contact=sip:<사업자 SIP 호스트>:<사업자 TLS 포트>\;transport=tls

[kat](kat-base)
from_user=<발신번호>

[kat-source]
type=identify
endpoint=kat
match=<사업자 SIP 호스트>
```

### pstn-rtp.conf

```ini
[general]
rtpstart=<시작 포트>
rtpend=<종료 포트>
icesupport=no
```

### pstn-media.yml

컨테이너와 호스트의 RTP 범위를 위 파일과 일치시킨다. 로컬 전용 포트는 루프백에만 게시한다.

```yaml
services:
  media:
    ports:
      - "127.0.0.1:<시작>-<종료>:<시작>-<종료>/udp"
```

## 접속 정보 관리

- 외부 SIP 주소, 포트, 인증정보와 DID는 저장소에 복사하지 않는다. 기존 구성에서 이전할 때는 kat.conf에 AOR와 identify를 추가하고 RTP 범위도 두 로컬 파일로 옮긴다.
- 공용 PSTN은 Docker 로그 전송을 사용하지 않는다. 경고와 오류는 컨테이너의 /var/log/asterisk/messages.log에 남는다. 관리자용 로그에 접속 정보가 포함될 수 있으므로 원문을 공유하지 않는다.
- 컨테이너 상태는 `docker compose -f compose.pstn.yml ps --format '{{.Service}} {{.Status}}'`로 확인한다. Docker inspect, 전체 Compose 출력, PJSIP 상세 정보, 패킷 캡처에는 주소나 포트가 나타날 수 있다.
- 로컬 파일 변경 시 모든 트렁크의 통화 종료를 확인한 다음 `docker compose -f compose.pstn.yml up -d --force-recreate --wait`로 적용한다. 일반 배포는 실행 중인 공용 교환기를 교체하지 않는다.

## 다른 교환기 추가

1. 새 교환기를 외부 Docker 네트워크 `pstn-trunks`에 연결하고 중복되지 않는 고정 IP를 지정한다.
2. 전용 인증 파일을 만들어 PSTN과 해당 교환기에만 읽기 전용으로 마운트한다. PSTN pjsip.conf에서 simple-cti 예시를 따라 internal-peer 템플릿을 상속하고 별도 endpoint, AOR, identify(/32), auth, context를 지정한다.
3. 발신을 허용할 때만 시스템별 컨텍스트에 `include => kat-domestic`을 추가한다. 착신에는 pstn-dids.conf에 별도 DID와 해당 endpoint를 배정한다. 같은 DID를 중복 지정하지 않는다.
4. 상대 시스템에서는 Simple-CTI의 [PJSIP 설정](../kat/pjsip.conf)을 참고해 PSTN 주소만 신뢰하고 수신 전용 컨텍스트를 둔다. 마운트 변경 시 통화가 없는 시간에 PSTN을 재생성한다.

## 외부 착신 개통 전제

현재는 로컬 전용이다. 외부 착신에는 KAT가 도달할 공인 호스트, 해당 호스트의 서버 인증서와 키(kat-tls의 cert_file, priv_key_file), KAT 신호 및 미디어 주소로 제한한 방화벽과 NAT 설정이 필요하다. PSTN 쪽에만 TLS와 SRTP 포트를 게시하고 내부 UDP 5060은 공개하지 않는다. KAT 콘솔의 인바운드 상대 주소와 번호별 받는 곳을 설정하고 peerRequestUser를 비워 원래 DID를 전달한다. 현재 로컬 포트 매핑만으로는 인터넷에서 착신할 수 없다.

[KAT SIP 연동 가이드](https://katcloud.kr/docs/sip) · [방화벽 안내](https://katcloud.kr/docs/console#sip-trunk)
