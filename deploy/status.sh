#!/usr/bin/env bash
# Shows whether each service runs, and since when.
source "$(dirname "$0")/common.sh"
need_installed
printf '%-24s %-10s %-9s %-9s %s\n' SERVICE STATE AT-BOOT RESTARTS SINCE
for unit in "${ALL[@]}"; do
	printf '%-24s %-10s %-9s %-9s %s\n' "${unit%.service}" \
		"$(systemctl is-active "${unit}" || true)" "$(systemctl is-enabled "${unit}" 2>/dev/null || true)" \
		"$(systemctl show "${unit}" -p NRestarts --value)" "$(systemctl show "${unit}" -p ActiveEnterTimestamp --value)"
done
