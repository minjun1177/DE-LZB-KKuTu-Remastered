#!/usr/bin/env bash
# Follows the logs; Ctrl+C ends it. Usage: deploy/logs.sh [--all] [game|web|tunnel|all]...   (default: all)
# --all shows every stored line instead, for example: deploy/logs.sh --all game > game.log
source "$(dirname "$0")/common.sh"
need_installed
args=("$@")
range=(--lines=100 --follow)
if [ "${1:-}" = --all ]; then
	range=()
	shift
fi
select_units "${@:-all}"
need_root "${args[@]}"
exec journalctl "${range[@]}" "${UNITS[@]/#/--unit=}"
