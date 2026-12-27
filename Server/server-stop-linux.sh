#!/usr/bin/env bash
# Rule the words! DE LZB KKuTu
# You can see this file in <https://github.com/minjun1177/DE-LZB-KKuTu>
# (shebang must be the first line or it is ignored)
set -euo pipefail

if systemctl is-enabled --quiet kkutu-web.service 2>/dev/null; then
  echo "systemd runs the servers. Use: sudo systemctl start|stop|restart kkutu-game@0 kkutu-game@1 kkutu-web" >&2
  exit 1
fi

PIDS=$(pgrep -f "node lib/(Game|Web)/cluster\.js" || true)

if [ -z "${PIDS}" ]; then
  echo "No running KKuTu cluster process found."
  exit 0
fi

echo "Stopping KKuTu cluster processes: ${PIDS}"
kill ${PIDS} || true

sleep 1
REMAINING=$(pgrep -f "node lib/(Game|Web)/cluster\.js" || true)

if [ -n "${REMAINING}" ]; then
  echo "Force stopping remaining processes: ${REMAINING}"
  kill -9 ${REMAINING} || true
fi

echo "KKuTu server stopped."
