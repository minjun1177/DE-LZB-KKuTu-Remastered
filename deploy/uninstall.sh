#!/usr/bin/env bash
# Stops the services and removes them from systemd. The game's files and data stay.
source "$(dirname "$0")/common.sh"
need_installed
need_root "$@"
systemctl disable --now "${ALL[@]}"
rm -f /etc/systemd/system/kkutu-{game@,web,tunnel}.service "${JOURNAL_CONF}"
systemctl daemon-reload
echo "Removed. Server/server-start-linux.sh starts the servers by hand again."
