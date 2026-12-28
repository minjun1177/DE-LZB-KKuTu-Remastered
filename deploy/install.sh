#!/usr/bin/env bash
# Registers the game servers, the web server and the tunnel as systemd services,
# so that they start at boot and restart after a crash. Run it again to update.
# It also sets how much of the systemd journal, which holds the logs, is kept.
#
#   deploy/install.sh                 # register and (re)start
#   deploy/install.sh --print <dir>   # only write the units and journal.conf to <dir>
#
# NODE=<path> selects the Node binary (24 or newer), KKT_SV_NAME the server name.
source "$(dirname "$0")/common.sh"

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
Environment="KKT_SV_NAME=${KKT_SV_NAME:-DE LZB KKuTu}"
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
# The default keeps 4 GB of the disk free, so a fuller disk leaves less room for old logs.
# journald has no limits per service: these apply to the logs of the whole machine.
write_journal_conf() { # <file>
	cat > "$1" <<CONF
[Journal]
Storage=persistent
SystemMaxUse=2G
SystemKeepFree=1G
CONF
}

if [ "${1:-}" = --print ]; then
	write_units "${2:?directory}"
	write_journal_conf "$2/journal.conf"
	exit
fi

need_root "$@"
write_units /etc/systemd/system
mkdir -p "$(dirname "${JOURNAL_CONF}")"
write_journal_conf "${JOURNAL_CONF}"
systemctl daemon-reload
systemctl restart systemd-journald.service
systemctl stop "${ALL[@]}"
# Copies started by hand still hold the ports.
for pid in $(pgrep -u "${RUN_USER}" -f 'lib/(Game|Web)/cluster\.js|^\./minitunnel client' || true); do
	if [ "$(readlink "/proc/${pid}/cwd")" = "${SERVER_DIR}" ]; then kill "${pid}" 2>/dev/null || true; fi
done
sleep 2
systemctl enable --now "${ALL[@]}"
sleep 5
"${DEPLOY_DIR}/status.sh"
