#!/bin/sh
set -eu
cd "$(dirname "$0")"
case "${1:-}" in
  develop|pstn) export CTI_MODE="$1" ;;
  *) echo "Usage: ./deploy.sh develop|pstn" >&2; exit 2 ;;
esac

# Refuse tracked or non-ignored local credentials, including files added with git add -f.
if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  for file in asterisk/etc/manager.conf asterisk/etc/pjsip.conf \
              ../application/src/main/resources/application.properties ../softphone/.env; do
    if ! git -C "$(dirname "$file")" check-ignore -q -- "$(basename "$file")"; then
      echo "Deployment stopped: $file must be untracked and ignored." >&2
      exit 1
    fi
  done
fi

for file in asterisk/etc/manager.conf asterisk/etc/pjsip.conf \
            "$HOME/.config/simple-cti/mariadb.env" "$HOME/.config/simple-cti/sftp-users.conf"; do
  if [ ! -s "$file" ] || grep -q REPLACE_BEFORE_START "$file"; then
    echo "Missing or unconfigured: $file. See infra/README.md" >&2
    exit 1
  fi
done
docker compose -f docker-compose.yml config -q
if [ "$CTI_MODE" = pstn ]; then
  for file in kat.conf simple-cti-auth.conf pstn-dids.conf pstn-rtp.conf pstn-media.yml; do
    if [ ! -s "$HOME/.config/simple-cti/$file" ]; then
      echo "Missing $file. See asterisk/pstn/README.md" >&2
      exit 1
    fi
  done
fi
(cd ../application && ./gradlew bootJar)
if [ "$CTI_MODE" = pstn ]; then
  docker compose -f compose.pstn.yml up -d --no-recreate --wait --wait-timeout 90
fi
docker compose -f docker-compose.yml up -d --build --wait --wait-timeout 180
docker compose -f docker-compose.yml port softphone 8081
