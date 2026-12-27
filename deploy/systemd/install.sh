#!/usr/bin/env bash
# Runs the game servers, the web server and the tunnel as systemd services, so
# that they start at boot and restart after a crash.
#
#   sudo deploy/systemd/install.sh            # install or update, then (re)start
#   deploy/systemd/install.sh --print <dir>   # only write the units to <dir>
#   sudo deploy/systemd/install.sh --remove
#
# NODE=<path> selects the Node binary (24 or newer), KKT_SV_NAME the server name.
set -euo pipefail

SERVER_DIR=$(cd "$(dirname "$0")/../../Server" && pwd)
RUN_USER=$(stat -c %U "${SERVER_DIR}")
SV_NAME=${KKT_SV_NAME:-DE LZB KKuTu}
UNITS=(kkutu-game@0.service kkutu-game@1.service kkutu-web.service)
# tunnel.sh holds a secret, so it is not in the repository and may be missing.
[ -x "${SERVER_DIR}/tunnel.sh" ] && UNITS+=(kkutu-tunnel.service)

find_node() {
	local home
	home=$(getent passwd "${RUN_USER}" | cut -d: -f6)
	ls -d "${home}"/.nvm/versions/node/v*/bin/node 2>/dev/null | sort -V | tail -1 | grep . || command -v node
}
write_unit() { # <file> <description> <command> [more unit lines]
	cat > "$1" <<UNIT
[Unit]
Description=$2
Wants=network-online.target
After=network-online.target postgresql.service redis-server.service
${4:-}

[Service]
User=${RUN_USER}
WorkingDirectory=${SERVER_DIR}
Environment="KKT_SV_NAME=${SV_NAME}"
ExecStart=$3
Restart=always
RestartSec=3
NoNewPrivileges=yes

[Install]
WantedBy=multi-user.target
UNIT
}
write_units() {
	local node=${NODE:-$(find_node)}
	if [ "$("${node}" -p 'process.versions.node.split(".")[0]')" -lt 24 ]; then
		echo "${node} is older than Node 24. Set NODE=<path>." >&2
		exit 1
	fi
	write_unit "$1/kkutu-game@.service" "KKuTu game server %i" "${node} lib/Game/cluster.js %i 1"
	write_unit "$1/kkutu-web.service" "KKuTu web server" "${node} lib/Web/cluster.js 1" "After=kkutu-game@0.service kkutu-game@1.service"
	if [ -x "${SERVER_DIR}/tunnel.sh" ]; then
		write_unit "$1/kkutu-tunnel.service" "KKuTu tunnel to the public relay" "${SERVER_DIR}/tunnel.sh --foreground"
	fi
}

case "${1:-}" in
	--print)
		write_units "${2:?directory}"
		exit
		;;
	--remove)
		systemctl disable --now "${UNITS[@]}"
		rm -f /etc/systemd/system/kkutu-{game@,web,tunnel}.service
		systemctl daemon-reload
		exit
		;;
esac

[ "$(id -u)" = 0 ] || { echo "Run this with sudo." >&2; exit 1; }
write_units /etc/systemd/system
systemctl daemon-reload
systemctl stop "${UNITS[@]}"
# Copies started by hand still hold the ports.
for pid in $(pgrep -u "${RUN_USER}" -f 'lib/(Game|Web)/cluster\.js|^\./minitunnel client' || true); do
	if [ "$(readlink "/proc/${pid}/cwd")" = "${SERVER_DIR}" ]; then kill "${pid}" 2>/dev/null || true; fi
done
sleep 2
systemctl enable --now "${UNITS[@]}"
sleep 5
systemctl --no-pager --lines=0 status "${UNITS[@]}"
