#!/usr/bin/env bash
# Starts the services. Usage: deploy/start.sh [game|web|tunnel|all]...   (default: all)
source "$(dirname "$0")/common.sh"
need_installed
select_units "${@:-all}"
need_root "$@"
systemctl start "${UNITS[@]}"
"${DEPLOY_DIR}/status.sh"
