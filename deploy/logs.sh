#!/usr/bin/env bash
# Follows the logs; Ctrl+C ends it. Usage: deploy/logs.sh [game|web|tunnel|all]...   (default: all)
source "$(dirname "$0")/common.sh"
need_installed
select_units "${@:-all}"
need_root "$@"
exec journalctl --lines=100 --follow "${UNITS[@]/#/--unit=}"
