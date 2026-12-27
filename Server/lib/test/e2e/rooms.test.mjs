// Rooms and games between players end to end. Run: npm run test:e2e
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { connect, startStack, until } from './harness.mjs';

const MODES = [ 'EKT', 'ESH', 'KKT', 'KSH', 'CSQ', 'KCW', 'KTY', 'ETY', 'KAP', 'HUN', 'KDA', 'EDA', 'KSS', 'ESS', 'KDG', 'EDG' ];
const mode = (code) => MODES.indexOf(code);

let stack;
before(async () => { stack = await startStack(); });
after(() => stack?.stop());

const member = (id) => connect(stack, stack.newSession({ id, title: id, name: id }));

test('password, ready, kick, team, options and handover', async () => {
	const [ host, guest ] = [ await member('host'), await connect(stack) ];
	await host.createRoom({ password: 'pw', opts: { manner: true, injpick: [ 'nope' ] } });
	const created = await guest.waitFor('room', ({ room }) => room.id == host.roomId && room.players.length == 1);
	assert.equal(created.room.password, true);
	assert.equal(created.room.opts.manner, true);
	assert.deepEqual(created.room.opts.injpick, []);

	await guest.reserve({ id: host.roomId, password: 'wrong' });
	assert.equal((await guest.waitFor('error')).code, 403);
	await until(() => guest.room.closed, 'the refused socket to close');
	await guest.joinRoom(host.roomId, 'pw');

	host.room.send('start');
	assert.equal((await host.waitFor('error')).code, 412);
	guest.room.send('team', { value: 2 });
	await host.waitFor('user', ({ game }) => game.team == 2);
	host.room.send('setRoom', { title: 'changed', limit: 3, round: 2, time: 30, mode: mode('CSQ'), password: '', opts: { injpick: [ 'LOL', '30' ] } });
	const changed = await guest.waitFor('room', ({ modify }) => modify);
	assert.equal(changed.room.title, 'changed');
	assert.deepEqual(changed.room.opts.injpick, [ 'LOL', '30' ]);
	host.room.send('handover', { target: guest.id });
	await host.waitFor('room', ({ room }) => room.master == guest.id);
	guest.room.send('kick', { target: 'host' });
	await until(() => host.room.closed, 'the kicked player to leave');
	await guest.waitFor('room', ({ room }) => room.id == guest.roomId && room.players.length == 1);
	await host.lobby.close();
	await guest.close();
});
test('spectators and invitations', async () => {
	const [ host, friend ] = [ await connect(stack), await connect(stack) ];
	await host.createRoom();
	host.room.send('invite', { target: friend.id });
	assert.equal((await friend.waitFor('invited')).from, host.roomId);
	friend.lobby.send('inviteRes', { from: host.roomId, res: false });
	await host.waitFor('inviteNo');
	host.room.send('invite', { target: 'AI' });
	await host.waitFor('room', ({ room }) => room.players.length == 2);
	await friend.enter({ id: host.roomId, spectate: true });
	await friend.close();
	await host.close();
});
test('two members play a chain game and the result is stored', async () => {
	const [ alice, bob ] = [ await member('chain-a'), await member('chain-b') ];
	await alice.createRoom({ mode: mode('KSH'), time: 10 });
	await bob.joinRoom(alice.roomId);
	bob.room.send('ready');
	await alice.waitFor('user', ({ id, game }) => id == bob.id && game.ready);
	alice.room.send('start');
	await alice.waitFor('starting');
	await alice.waitFor('roundReady');
	const turn = await alice.waitFor('turnStart');
	const state = alice.messages.findLast(({ type }) => type == 'room').room;
	const current = state.game.seq[turn.turn] == alice.id ? alice : bob;
	const other = current == alice ? bob : alice;

	current.room.send('talk', { relay: true, value: `${turn.char}힣힣` });
	assert.equal((await other.waitFor('turnError')).code, 404);
	const word = stack.sql(`SELECT _id FROM kkutu_ko WHERE _id LIKE '${turn.char}%' AND EXISTS (SELECT 1 FROM kkutu_ko n WHERE n._id LIKE right(kkutu_ko._id, 1) || '_%') LIMIT 1`);
	if(word){
		current.room.send('talk', { relay: true, value: word });
		const end = await other.waitFor('turnEnd');
		assert.equal(end.ok, true);
		assert.equal(end.value, word);
		assert.ok(end.score > 0);
		await until(() => stack.sql(`SELECT hit FROM kkutu_ko WHERE _id = '${word}'`) == '6', 'the hit count');
	}
	const result = await alice.waitFor('roundEnd', () => true, 40000);
	assert.deepEqual(Object.keys(result.users).sort(), [ 'chain-a', 'chain-b' ]);
	assert.deepEqual(Object.keys(result.ranks).sort(), [ 'chain-a', 'chain-b' ]);
	assert.ok(result.result.every(({ reward }) => reward.money > 0));
	assert.ok(Array.isArray(result.ranks['chain-a'].list));
	assert.ok(JSON.parse(stack.sql(`SELECT kkutu FROM users WHERE _id = 'chain-a'`)).record.KSH[0] == 1);
	await alice.close();
	await bob.close();
});
test('drawing strokes reach the other players', async () => {
	const [ alice, bob ] = [ await connect(stack), await connect(stack) ];
	await alice.createRoom({ mode: mode('KDG'), opts: { injpick: [ '30' ] } });
	await bob.joinRoom(alice.roomId);
	bob.room.send('ready');
	await alice.waitFor('user', ({ id, game }) => id == bob.id && game.ready);
	alice.room.send('start');
	const [ first ] = await Promise.all([ alice.waitFor('roundReady'), bob.waitFor('roundReady') ]);
	await Promise.all([ alice.waitFor('turnStart'), bob.waitFor('turnStart') ]);
	const painter = first.painter == alice.id ? alice : bob;
	const viewer = painter == alice ? bob : alice;
	painter.room.send('drawingStroke', { phase: 'start', x: 1, y: 2, color: '#123456', width: 3 });
	const stroke = await viewer.waitFor('drawStroke');
	assert.deepEqual([ stroke.x, stroke.y, stroke.color, stroke.width ], [ 1, 2, '#123456', 3 ]);
	painter.room.send('drawingCanvas', { diffed: false, data: 'abc' });
	assert.deepEqual((({ diffed, data }) => ({ diffed, data }))(await viewer.waitFor('drawCanvas')), { diffed: false, data: 'abc' });
	painter.room.send('drawingCanvas', { diffed: true, data: 'broken' });
	await viewer.waitFor('diffNotValid');
	await alice.close();
	await bob.close();
});
