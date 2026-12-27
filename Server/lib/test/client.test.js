// Lints the game client as it is built: joined into one scope. Run: npm test
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { ESLint } from 'eslint';
import { GAME_FILES, readGame } from '../build.js';
import { browserConfig } from '../eslint.config.js';

// Loaded by separate script tags.
const LIBRARIES = { diff_match_patch: 'readonly', fabric: 'readonly', grecaptcha: 'readonly' };

test('the joined game client has no lint errors', async () => {
	const eslint = new ESLint({ overrideConfigFile: true, overrideConfig: [ ...browserConfig, { languageOptions: { globals: LIBRARIES } } ] });
	const [ { messages } ] = await eslint.lintText(`(function(){${await readGame()}\n})();`, { filePath: 'in_game_kkutu.js' });
	const lengths = await Promise.all(GAME_FILES.map(async (file) => (await readFile(file, 'utf8')).split('\n').length));

	assert.deepEqual(messages.map(({ line, ruleId, message }) => {
		let file = 0;
		while(line > lengths[file]) line -= lengths[file++];
		return `${path.basename(GAME_FILES[file])}:${line} ${ruleId}: ${message}`;
	}), []);
});
