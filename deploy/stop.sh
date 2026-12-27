#!/usr/bin/env bash
# Stops the services. Usage: deploy/stop.sh [game|web|tunnel|all]...   (default: all)
source "$(dirname "$0")/common.sh"
need_installed
select_units "${@:-all}"
need_root "$@"
systemctl stop "${UNITS[@]}"
"${DEPLOY_DIR}/status.sh"
