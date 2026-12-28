// Chain games between members and robots end to end. Run: npm run test:e2e
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { connect, startStack, until } from './harness.js';

const MODES = [ 'EKT', 'ESH', 'KKT', 'KSH', 'CSQ', 'KCW', 'KTY', 'ETY', 'KAP', 'HUN', 'KDA', 'EDA', 'KSS', 'ESS', 'KDG', 'EDG' ];
const mode = (code) => MODES.indexOf(code);

let stack;
before(async () => { stack = await startStack(); });
after(() => stack?.stop());

const member = (id) => connect(stack, stack.newSession({ id, title: id, name: id }));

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
test('robots of every level take their turns in a chain game', async () => {
	const host = await connect(stack);
	await host.createRoom({ mode: mode('KSH'), limit: 8, time: 30, opts: { unknown: true, manner: false } });
	for(let count = 2; count <= 6; count++){
		host.room.send('invite', { target: 'AI' });
		await host.waitFor('room', ({ room }) => room.players.length == count);
	}
	const { room: { players } } = host.messages.findLast(({ type }) => type == 'room');
	for(const [ level, { id } ] of players.filter(({ robot }) => robot).entries()) host.room.send('setAI', { target: id, level, team: 0 });
	host.room.send('start');
	const { room } = await host.waitFor('room', ({ room }) => room.gaming && room.game.title, 20000);
	await host.waitFor('turnStart');
	// The first turns up to the member's own one belong to robots.
	const first = room.game.seq.findIndex((member) => member == host.id);
	// A weak robot may run out of time, which ends the round.
	for(let i = 0; i < first; i++) if(!(await host.waitFor('turnEnd', undefined, 20000)).ok) break;
	await host.close();
	assert.equal(stack.errorLog(), '');
});
test('losing the database during a game is logged and the room survives', async () => {
	const host = await connect(stack);
	await host.createRoom({ mode: mode('KSH'), time: 30 });
	host.room.send('invite', { target: 'AI' });
	await host.waitFor('room', ({ room }) => room.players.length == 2);
	host.room.send('start');
	await host.waitFor('turnStart');
	await stack.restartPostgres();
	host.room.send('talk', { value: 'still here' });
	assert.equal((await host.waitFor('chat', ({ value }) => value == 'still here')).value, 'still here');
	await until(() => connect(stack).then((player) => player.close()).then(() => true, () => false), 'the lobby to accept players again');
	assert.equal(stack.errorLog(), '');
	assert.equal(host.room.closed, false);
	await host.close();
});
test('a word whose lookup failed does not block the next game', async () => {
	const host = await connect(stack);
	const start = async () => {
		const guest = await connect(stack);
		await guest.joinRoom(host.roomId);
		guest.room.send('ready');
		await host.waitFor('user', ({ id, game }) => id == guest.id && game.ready);
		host.room.send('start');
		const { room } = await host.waitFor('room', ({ room }) => room.gaming && room.game.title, 20000);
		const { turn, char } = await host.waitFor('turnStart');
		const current = room.game.seq[turn] == host.id ? host : guest;
		return { guest, answer: () => current.room.send('talk', { relay: true, value: `${char}힣힣` }) };
	};
	await host.createRoom({ mode: mode('KSH'), time: 60 });
	const first = await start();
	stack.sql('ALTER TABLE kkutu_ko RENAME TO kkutu_ko_away');
	try{
		const logged = stack.output.game.length;
		first.answer();
		await until(() => stack.output.game.slice(logged).includes('kkutu_ko'), 'the failed lookup');
	}finally{
		stack.sql('ALTER TABLE kkutu_ko_away RENAME TO kkutu_ko');
	}
	await first.guest.close();
	await host.waitFor('roundEnd');
	const second = await start();
	second.answer();
	assert.equal((await host.waitFor('turnError')).code, 404);
	await second.guest.close();
	await host.close();
});
