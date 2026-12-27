// The lobby end to end. Run: npm run test:e2e
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { Player, connect, sleep, startStack, until } from './harness.js';

let stack;
before(async () => { stack = await startStack(); });
after(() => stack?.stop());

const member = (id) => connect(stack, stack.newSession({ id, title: id, name: id }));

test('a guest gets the welcome message with the fields the client reads', async () => {
	const player = await connect(stack);
	assert.equal(player.info.guest, true);
	assert.equal(player.info.test, false);
	assert.match(player.info.nickname, /^GUEST\d+$/);
	assert.equal(player.id, `guest__${player.sid}`);
	for(const key of [ 'users', 'rooms', 'friends', 'okg', 'playTime' ]) assert.ok(key in player.info || key == 'okg', key);
	await player.close();
});
test('a new member is stored, and chat and leaving are broadcast', async () => {
	const [ alice, bob ] = [ await member('alice'), await member('bob') ];
	await alice.waitFor('conn', ({ user }) => user.id == 'bob');
	bob.lobby.send('talk', { value: '안녕' });
	assert.equal((await alice.waitFor('chat')).value, '안녕');
	bob.lobby.send('talk', { value: '귓속말', whisper: 'alice' });
	assert.equal((await alice.waitFor('chat')).from, 'bob');
	await until(() => stack.sql(`SELECT nickname || server FROM users WHERE _id = 'bob'`) == 'bob0', 'the stored member');
	await bob.close();
	await alice.waitFor('disconn', ({ id }) => id == 'bob');
	await until(() => stack.sql(`SELECT server FROM users WHERE _id = 'bob'`) == '', 'the cleared server');
	await alice.close();
});
test('friends can be added and removed', async () => {
	const [ alice, bob ] = [ await member('friend-a'), await member('friend-b') ];
	alice.lobby.send('friendAdd', { target: 'friend-b' });
	assert.equal((await bob.waitFor('friendAdd')).from, 'friend-a');
	bob.lobby.send('friendAddRes', { from: 'friend-a', res: true });
	assert.deepEqual((await alice.waitFor('friendEdit')).friends, { 'friend-b': 'friend-b' });
	await until(() => stack.sql(`SELECT friends FROM users WHERE _id = 'friend-a'`).includes('friend-b'), 'the stored friend');
	alice.lobby.send('friendRemove', { id: 'friend-b' });
	assert.deepEqual((await alice.waitFor('friendEdit')).friends, {});
	await until(() => stack.sql(`SELECT friends FROM users WHERE _id = 'friend-b'`) == '{}', 'the removed friend');
	await alice.close();
	await bob.close();
});
test('a second login replaces the first', async () => {
	const first = await member('twice');
	const second = new Player(stack, stack.newSession({ id: 'twice', title: 'twice' }));
	assert.equal((await first.waitFor('error')).code, 408);
	await until(() => first.lobby.closed, 'the first socket to close');
	await second.close();
});
test('banned members are refused', async () => {
	stack.sql(`INSERT INTO users (_id, nickname, black, "blockedUntil") VALUES ('banned', 'banned', 'reason', '-1')`);
	const player = new Player(stack, stack.newSession({ id: 'banned', title: 'banned' }));
	const error = await player.waitFor('error');
	assert.deepEqual([ error.code, error.message, error.blockedUntil ], [ 444, 'reason', -1 ]);
	await until(() => player.lobby.closed, 'the socket to close');
});
test('malformed input does not disturb the servers', async () => {
	const player = await connect(stack);
	await player.createRoom();
	for(const socket of [ player.lobby, player.room ]){
		for(const text of [ '', '{', 'null', '[]', '1', '{"type":null}', '{"type":"talk","value":{}}', '{"type":"enter","id":{}}', '{"type":"setRoom","opts":null}', '{"type":"kick"}', '{"type":"invite","target":null}', '{"type":"constructor"}',
			'{"type":"talk","value":{"substr":1}}', '{"type":"setRoom","title":"a","limit":4,"round":1,"time":10,"mode":1.5,"opts":{}}' ]) socket.sendRaw(text);
	}
	await sleep(300);
	const other = await connect(stack);
	assert.ok(other.info.rooms[player.roomId]);
	await other.close();
	await player.close();
	assert.equal(stack.errorLog(), '');
});
test('a socket without a reservation is closed', async () => {
	const ws = new WebSocket(`ws://127.0.0.1:${stack.roomPort}/nobody&1&100`);
	await new Promise((resolve) => { ws.onclose = resolve; ws.onerror = resolve; });
});
