// A game server in test mode. Run: npm run test:e2e
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { Player, connect, startStack, until } from './harness.js';

let stack;
before(async () => { stack = await startStack({ config: { TEST_SERVERS: [ 0 ], TESTER: [ 'tester' ] } }); });
after(() => stack?.stop());

const session = (id) => stack.newSession({ id, title: id, name: id });
async function assertRefused(sid){
	const player = new Player(stack, sid);
	assert.equal((await player.waitFor('error')).code, 503);
	await until(() => player.lobby.closed, 'the socket to close');
	assert.ok(!player.messages.some(({ type }) => type == 'welcome'));
}

test('admins and testers can enter and play, and are told that it is a test server', async () => {
	for(const id of [ 'admin', 'tester' ]){
		const player = await connect(stack, session(id));
		assert.equal(player.info.test, true);
		await player.createRoom();
		await player.close();
	}
});
test('members and guests are refused', async () => {
	await assertRefused(session('member'));
	await assertRefused(stack.newSession());
	assert.equal(stack.sql(`SELECT count(*) FROM users WHERE _id = 'member'`), '0');
});
