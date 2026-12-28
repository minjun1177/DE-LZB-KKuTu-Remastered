# Shared by the scripts in this directory; not meant to be run.
set -euo pipefail

DEPLOY_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
SERVER_DIR=$(cd "${DEPLOY_DIR}/../Server" && pwd)
RUN_USER=$(stat -c %U "${SERVER_DIR}")
GAME=(kkutu-game@0.service kkutu-game@1.service)
WEB=(kkutu-web.service)
TUNNEL=()
# tunnel.sh holds a secret, so it is not in the repository and may be missing.
[ ! -x "${SERVER_DIR}/tunnel.sh" ] || TUNNEL=(kkutu-tunnel.service)
JOURNAL_CONF=/etc/systemd/journald.conf.d/kkutu.conf
ALL=("${GAME[@]}" "${WEB[@]}" "${TUNNEL[@]}")

find_node() {
	local home
	home=$(getent passwd "${RUN_USER}" | cut -d: -f6)
	ls -d "${home}"/.nvm/versions/node/v*/bin/node 2>/dev/null | sort -V | tail -1 | grep . || command -v node
}
# Starts the script again with sudo unless it already runs as root.
need_root() {
	[ "$(id -u)" = 0 ] || exec sudo "NODE=${NODE:-}" "KKT_SV_NAME=${KKT_SV_NAME:-}" "${DEPLOY_DIR}/$(basename "$0")" "$@"
}
need_installed() {
	[ -e /etc/systemd/system/kkutu-web.service ] || { echo "Not installed. Run deploy/install.sh first." >&2; exit 1; }
}
# Sets UNITS from the arguments: game, web, tunnel or all.
select_units() {
	local target
	UNITS=()
	for target in "$@"; do
		case "${target}" in
			game) UNITS+=("${GAME[@]}") ;;
			web) UNITS+=("${WEB[@]}") ;;
			tunnel) UNITS+=("${TUNNEL[@]}") ;;
			all) UNITS+=("${ALL[@]}") ;;
			*) echo "Unknown target '${target}'. Use: game, web, tunnel, all" >&2; exit 1 ;;
		esac
	done
	[ "${#UNITS[@]}" -gt 0 ] || { echo "Server/tunnel.sh does not exist, so there is no tunnel." >&2; exit 1; }
}
