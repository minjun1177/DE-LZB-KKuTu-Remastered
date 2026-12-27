#!/usr/bin/env bash
# Pulls the current branch, rebuilds the browser scripts and restarts the servers.
source "$(dirname "$0")/common.sh"
need_installed
[ "$(id -un)" = "${RUN_USER}" ] || { echo "Run this as ${RUN_USER}, without sudo." >&2; exit 1; }
cd "${SERVER_DIR}/lib"
PATH="$(dirname "${NODE:-$(find_node)}"):${PATH}"

before=$(git rev-parse HEAD)
git pull --ff-only
if ! git diff --quiet "${before}" HEAD -- package-lock.json; then npm ci; fi
npm run build
"${DEPLOY_DIR}/restart.sh"
