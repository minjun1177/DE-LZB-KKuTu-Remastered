#!/usr/bin/env bash
# Stops the servers, builds the browser scripts and starts the servers again.
set -euo pipefail

./server-stop-linux.sh
(cd lib && npm run build)
./server-start-linux.sh
