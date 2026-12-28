# Simple-CTI 수동 발신

[독립 PSTN 교환기 설정과 기동 순서](../pstn/README.md)를 먼저 확인한다.
infra에서 `./deploy.sh pstn`로 Simple-CTI를 시작한다.
Simple-CTI는 내부 pstn 트렁크만 사용한다. KAT 인증정보는 필요하지 않다.

http://127.0.0.1:18081 에서 수동 콜을 열고 5005 Registered를 확인한다.
9 다음에 010, 070 또는 지역번호로 시작하는 국내 번호를 숫자로 입력하면 실제 과금 가능한 발신을 한다.
접두사가 없는 번호는 차단한다. PSTN이 전달하는 착신은 5005로 연결한다.

[두 환경의 실행과 중지](../../README.md)
