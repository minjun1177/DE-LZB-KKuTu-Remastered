#!/usr/bin/env bash
# Pulls the current branch, rebuilds the browser scripts and restarts the servers.
source "$(dirname "$0")/common.sh"
need_installed
[ "$(id -un)" = "${RUN_USER}" ] || { echo "Run this as ${RUN_USER}, without sudo." >&2; exit 1; }
cd "${SERVER_DIR}/lib"
PATH="$(dirname "${NODE:-$(find_node)}"):${PATH}"

git pull --ff-only
# npm ci empties node_modules first, so the copy exists only after a complete installation.
installed=node_modules/.installed-package-lock.json
if ! cmp -s package-lock.json "${installed}"; then
	npm ci
	cp package-lock.json "${installed}"
fi
npm run build
"${DEPLOY_DIR}/restart.sh"
