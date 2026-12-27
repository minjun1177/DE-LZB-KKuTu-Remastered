// Admin commands, bans and automatic bans end to end. Run: npm run test:e2e
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { Player, connect, startStack, until } from './harness.js';

let stack, admin;
const session = (id) => stack.newSession({ id, title: id, name: id });
const command = (value) => admin.lobby.send('talk', { value });

before(async () => {
	stack = await startStack({ config: {
		USER_BLOCK_OPTIONS: { USE_MODULE: true, USE_X_FORWARDED_FOR: false, BLOCK_IP_ONLY_FOR_GUEST: true },
		USE_AUTOBAN: true,
		AUTOBAN: { MAX_BAD_COUNT_ON_CHAT: 2, BAD_CLEAR_SECOND: 60, IS_AUTOBAN_FOREVER: false, AUTOBAN_DAYS: 5, AUTOBAN_MESSAGE: 'auto: ', AUTOBAN_REASON: { BAD_CHAT: 'chat' } }
	} });
	admin = await connect(stack, session('admin'));
});
after(() => stack?.stop());

test('banning, listing and unbanning a member', async () => {
	const target = await connect(stack, session('target'));
	command('#ban target, spam, 3');
	assert.equal((await admin.waitFor('yell')).value, 'OK');
	assert.equal((await target.waitFor('error')).code, 410);
	await until(() => stack.sql(`SELECT black FROM users WHERE _id = 'target'`) == 'spam', 'the stored ban');
	command('#banlist');
	const [ ban ] = JSON.parse((await admin.waitFor('yell')).value);
	assert.deepEqual([ ban.id, ban.reason ], [ 'target', 'spam' ]);
	assert.ok(Number(ban.blockedUntil) > Date.now());

	const refused = new Player(stack, session('target'));
	assert.equal((await refused.waitFor('error')).code, 444);
	command('#unban target');
	await until(() => stack.sql(`SELECT "blockedUntil" FROM users WHERE _id = 'target'`) == '0', 'the lifted ban');
	await (await connect(stack, session('target'))).close();
	command('#ban target');
	assert.equal((await admin.waitFor('yell')).value, 'Invalid arguments.');
});
test('members cannot use admin commands', async () => {
	const member = await connect(stack, session('member'));
	member.lobby.send('talk', { value: '#ban admin, x' });
	assert.equal((await admin.waitFor('chat')).value, '#ban admin, x');
	await member.close();
	assert.equal(stack.sql(`SELECT count(*) FROM users WHERE _id = 'admin' AND black IS NOT NULL`), '0');
});
test('an expired ban is lifted at the next login', async () => {
	stack.sql(`INSERT INTO users (_id, nickname, black, "blockedUntil") VALUES ('expired', 'expired', 'old', '1000')`);
	await (await connect(stack, session('expired'))).close();
	await until(() => stack.sql(`SELECT coalesce(black, 'none') FROM users WHERE _id = 'expired'`) == 'none', 'the lifted ban');
});
test('abusive chat bans the address, and an address can be unbanned', async () => {
	const guest = await connect(stack);
	guest.lobby.send('talk', { value: 'fuck' });
	guest.lobby.send('talk', { value: 'fuck' });
	const error = await guest.waitFor('error');
	assert.deepEqual([ error.code, error.reasonBlocked ], [ 446, 'auto: chat' ]);
	await until(() => stack.sql('SELECT count(*) FROM ip_block') == '1', 'the stored address');
	const address = stack.sql('SELECT _id FROM ip_block');

	assert.equal((await new Player(stack, stack.newSession()).waitFor('error')).code, 446);
	command('#ipbanlist');
	assert.deepEqual(JSON.parse((await admin.waitFor('yell')).value).map(({ id, reason }) => [ id, reason ]), [ [ address, 'auto: chat' ] ]);
	command(`#ipunban ${address}`);
	await until(() => stack.sql('SELECT "ipBlockedUntil" FROM ip_block') == '0', 'the lifted block');
	await (await connect(stack)).close();
	command(`#ipban ${address}, manual`);
	assert.equal((await admin.waitFor('yell')).value, 'OK');
	await until(() => stack.sql('SELECT "reasonBlocked" || "ipBlockedUntil" FROM ip_block') == 'manual-1', 'the manual block');
	assert.equal((await new Player(stack, stack.newSession()).waitFor('error')).code, 446);
	assert.equal(stack.errorLog(), '');
});
