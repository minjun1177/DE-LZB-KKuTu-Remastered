#!/usr/bin/env bash
# Restarts the services, for example after editing global.json or auth.json.
# Usage: deploy/restart.sh [game|web|tunnel|all]...   (default: game web)
# Restarting game ends every running game; auth.json needs only web.
source "$(dirname "$0")/common.sh"
need_installed
[ "$#" -gt 0 ] || set -- game web
select_units "$@"
need_root "$@"
systemctl restart "${UNITS[@]}"
sleep 3
"${DEPLOY_DIR}/status.sh"
