// A practice round in every game mode end to end. Run: npm run test:e2e
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { connect, sleep, startStack } from './harness.mjs';

const MODES = [ 'EKT', 'ESH', 'KKT', 'KSH', 'CSQ', 'KCW', 'KTY', 'ETY', 'KAP', 'HUN', 'KDA', 'EDA', 'KSS', 'ESS', 'KDG', 'EDG' ];
const mode = (code) => MODES.indexOf(code);

let stack;
before(async () => { stack = await startStack(); });
after(() => stack?.stop());

describe('practice in every mode', { concurrency: true }, () => {
	const WITH_AI = [ 'EKT', 'ESH', 'KKT', 'KSH', 'CSQ', 'KAP', 'HUN', 'KDA', 'EDA' ];
	const PICK = { CSQ: '30', KDA: '30', EDA: 'e05', KDG: '30', EDG: 'e05' };

	for(const code of MODES) test(code, async () => {
		const player = await connect(stack);
		await player.createRoom({ mode: mode(code), opts: { injpick: PICK[code] ? [ PICK[code] ] : [] } });
		player.room.send('practice', { level: WITH_AI.includes(code) ? 2 : -1 });
		await player.waitFor('starting');
		await player.waitFor('roundReady');
		await player.waitFor('turnStart');
		player.room.send('talk', { relay: true, value: '없는말' });
		await player.waitFor('turnEnd', () => true, 60000);
		player.room.send('leave');
		await sleep(200);
		await player.close();
	});
	test('leaves no uncaught error', () => assert.equal(stack.errorLog(), ''));
});
