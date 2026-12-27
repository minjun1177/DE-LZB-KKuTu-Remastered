// Runs deploy/update.sh in a temporary repository with a fake npm. Run: npm test
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

const UPDATE = path.resolve(import.meta.dirname, '../../../deploy/update.sh');
const COMMON = `set -euo pipefail
DEPLOY_DIR=$(cd "$(dirname "\${BASH_SOURCE[0]}")" && pwd)
SERVER_DIR="$DEPLOY_DIR/../Server"
RUN_USER=$(id -un)
NODE="$DEPLOY_DIR/../../bin/node"
need_installed() { :; }
`;
// Like the real one, it empties node_modules first, so a failure leaves nothing behind.
const NPM = `#!/usr/bin/env bash
echo "npm $*" >> "$LOG"
[ "$1" = ci ] || exit 0
rm -rf node_modules
[ -z "\${FAIL:-}" ] || exit 1
mkdir node_modules
`;

test('update.sh installs the packages again after a failed attempt', { skip: process.platform == 'win32' }, (t) => {
	const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kkutu-update-'));
	t.after(() => fs.rmSync(root, { recursive: true, force: true }));
	const log = path.join(root, 'log');
	const write = (name, text) => {
		const file = path.join(root, name);
		fs.mkdirSync(path.dirname(file), { recursive: true });
		fs.writeFileSync(file, text, { mode: 0o755 });
	};
	const git = (dir, ...args) => execFileSync('git', [ '-C', path.join(root, dir), '-c', 'user.name=test', '-c', 'user.email=test@localhost', ...args ], { stdio: 'pipe' });
	const commit = () => { git('origin', 'add', '-A'); git('origin', 'commit', '-qm', 'x'); };
	const update = (env = {}) => {
		fs.writeFileSync(log, '');
		const { status } = spawnSync('bash', [ path.join(root, 'site/deploy/update.sh') ], { env: { ...process.env, LOG: log, NODE: '', ...env }, stdio: 'ignore' });
		return [ status, ...fs.readFileSync(log, 'utf8').split('\n').filter(Boolean) ];
	};
	write('bin/npm', NPM);
	write('origin/deploy/common.sh', COMMON);
	write('origin/deploy/update.sh', fs.readFileSync(UPDATE, 'utf8'));
	write('origin/deploy/restart.sh', '#!/usr/bin/env bash\necho restart >> "$LOG"\n');
	write('origin/.gitignore', 'node_modules\n');
	write('origin/Server/lib/package-lock.json', '1');
	git('origin', 'init', '-q');
	commit();
	git('.', 'clone', '-q', 'origin', 'site');

	const complete = [ 0, 'npm ci', 'npm run build', 'restart' ];
	assert.deepEqual(update(), complete, 'the first run');
	assert.deepEqual(update(), [ 0, 'npm run build', 'restart' ], 'nothing new');
	write('origin/Server/lib/package-lock.json', '2');
	commit();
	assert.deepEqual(update({ FAIL: '1' }), [ 1, 'npm ci' ], 'a failed install');
	assert.deepEqual(update(), complete, 'the next attempt');
	assert.deepEqual(update(), [ 0, 'npm run build', 'restart' ], 'nothing new again');
});
