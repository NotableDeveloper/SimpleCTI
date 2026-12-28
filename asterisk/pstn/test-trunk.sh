#!/bin/sh
# 실제 인증정보, 외부망, 전화기 없이 두 Asterisk의 SIP INVITE와 라우팅을 검사한다.
set -eu
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
net="pstn-test-$$"
cleanup() {
  docker rm -fv "$net-cti" "$net-pstn" >/dev/null 2>&1 || true
  docker network rm "$net" >/dev/null 2>&1 || true
  rm -rf "$tmp"
}
trap cleanup EXIT
docker network create --internal --subnet 172.29.53.0/24 "$net" >/dev/null
cat > "$tmp/auth.conf" <<'AUTH'
[simple-cti-auth]
type=auth
auth_type=userpass
username=simple-cti
password=test-only
AUTH
cat > "$tmp/dids.conf" <<'DID'
exten => 07000000000,1,Dial(PJSIP/${EXTEN}@simple-cti,5)
 same => n,Hangup()
DID
# KAT 트렁크 전체를 제외하고 각 종단의 실제 Dial만 로컬 응답으로 대체한다.
sed '/^\[kat-base\]/,/^\[internal-peer\]/{ /^\[internal-peer\]/!d; }
s/172\.29\.51\./172.29.53./g' pstn/pjsip.conf > "$tmp/pstn.conf"
sed 's/172\.29\.51\./172.29.53./g' kat/pjsip.conf > "$tmp/cti.conf"
sed 's|Dial(PJSIP/.*@kat,30)|Answer()\
 same => n,Wait(1)|' pstn/extensions.conf > "$tmp/pstn-ext.conf"
sed 's|Dial(PJSIP/5005,30)|Answer()\
 same => n,Wait(1)|' kat/extensions.conf > "$tmp/cti-ext.conf"
start() {
  docker run -d --name "$net-$1" --network "$net" --ip "172.29.53.$2" \
    -v "$tmp/$1.conf:/etc/asterisk/pjsip.conf:ro" \
    -v "$tmp/$1-ext.conf:/etc/asterisk/extensions.conf:ro" \
    -v "$tmp/auth.conf:/run/simple-cti-auth.conf:ro" \
    -v "$tmp/dids.conf:/run/pstn-dids.conf:ro" \
    -v "$PWD/etc/pjsip.conf.example:/etc/asterisk/simple-pjsip.conf:ro" \
    andrius/asterisk:20 >/dev/null
}
start pstn 10
start cti 100
cli() { docker exec "$net-$1" asterisk -rx "$2"; }
for side in pstn cti; do
  for i in $(seq 1 15); do
    if cli "$side" 'pjsip show contacts' 2>/dev/null | grep -q 'sip:172.29.53.'; then break; fi
    sleep 1
  done
done
call() { cli "$1" "channel originate Local/$2 application Wait 2"; }
call cti 901000000000@from-internal
call pstn +827000000000@from-kat
call pstn 07000000000@from-kat
call pstn +827011111111@from-kat
call cti 01000000000@from-internal
call cti 900123456789@from-internal
sleep 3
for side in pstn cti; do
  docker logs "$net-$side" 2>&1 | sed 's/[^[:print:]]\[[0-9;]*m//g' > "$tmp/$side.log"
done
check() {
  if ! grep -Eq "$2" "$tmp/$1.log"; then
    echo "FAIL: $1 $2"
    grep -E 'Executing|Called |answered|failed|ERROR' "$tmp/$1.log" | tail -25
    exit 1
  fi
}
check pstn '01000000000@from-simple-cti:.*Answer'
check cti 'PJSIP/pstn-.* answered'
check cti '07000000000@from-pstn:.*Answer'
check pstn 'PJSIP/simple-cti-.* answered'
check pstn '07011111111@kat-dids:.*Hangup'
check cti '01000000000@from-internal:1.*Hangup'
check pstn '00123456789@from-simple-cti:.*Hangup'
test "$(grep -c 'PJSIP/simple-cti-.* answered' "$tmp/pstn.log")" -eq 2
echo 'PASS: outbound, inbound (+82 and domestic), unknown DID, missing prefix, international rejection'
