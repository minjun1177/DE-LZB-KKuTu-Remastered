// Rooms and games between players end to end. Run: npm run test:e2e
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { connect, sleep, startStack, until } from './harness.js';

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
	painter.room.send('drawingStroke', { phase: 'start', points: [ [ 1, 2 ] ], color: '#123456', width: 3 });
	const stroke = await viewer.waitFor('drawStroke');
	assert.deepEqual([ stroke.points, stroke.color, stroke.width ], [ [ [ 1, 2 ] ], '#123456', 3 ]);
	// A slow connection delivers messages in bursts, and every point still has to arrive.
	const line = Array.from({ length: 300 }, (_, i) => [ i, i / 2 ]);
	for(let i = 0; i < line.length; i += 2) painter.room.send('drawingStroke', { phase: 'move', points: line.slice(i, i + 2) });
	painter.room.send('drawingStroke', { phase: 'end', points: [ [ 1, null ], 'x', [ 5, 6 ] ] });
	await viewer.waitFor('drawStroke', ({ phase }) => phase == 'end');
	const drawn = viewer.messages.filter(({ type, phase }) => type == 'drawStroke' && phase != 'start');
	assert.deepEqual(drawn.flatMap(({ points }) => points), [ ...line, [ 5, 6 ] ]);
	painter.room.send('drawingStroke', { phase: 'start', points: [ [ 1, 2 ] ], color: { toString: 1 }, width: { valueOf: 1, toString: 1 } });
	const repaired = await viewer.waitFor('drawStroke', ({ phase, color }) => phase == 'start' && color != '#123456');
	assert.deepEqual([ repaired.color, repaired.width ], [ '#000000', 1 ]);
	painter.room.send('drawingCanvas', { diffed: false, data: 'abc' });
	assert.deepEqual((({ diffed, data }) => ({ diffed, data }))(await viewer.waitFor('drawCanvas')), { diffed: false, data: 'abc' });
	painter.room.send('drawingCanvas', { diffed: true, data: 'broken' });
	await viewer.waitFor('diffNotValid');
	await alice.close();
	await bob.close();
});
test('a malformed crossword answer does not stop the room server', async () => {
	const player = await connect(stack);
	await player.createRoom({ mode: mode('KCW') });
	player.room.send('practice', { level: -1 });
	await player.waitFor('turnStart');
	player.room.send('talk', { relay: true, value: '없는말', data: { 0: { toString: 1 } } });
	player.room.send('talk', { relay: true, value: '없는말', data: [ 0, 0, 0, 0 ] });
	await sleep(300);
	assert.equal(stack.errorLog(), '');
	assert.ok(!player.messages.some(({ type }) => type == 'dying'));
	await player.close();
});
