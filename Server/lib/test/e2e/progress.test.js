// What a game stores in an account while the web server changes the same account. Run: npm run test:e2e
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { connect, sleep, startStack, until } from './harness.js';

const KSH = 3;
let stack;
before(async () => { stack = await startStack(); });
after(() => stack?.stop());

async function member(id){
	stack.sql(`INSERT INTO users (_id, nickname, money, kkutu, box, equip, friends) VALUES ('${id}', '${id}', 1000, '{"score": 100}', '{}', '{}', '{"pal": "pal"}')`);
	return connect(stack, stack.newSession({ id, title: id, name: id }));
}
/** What the web server does for a purchase and for an enhancement. */
const change = (id) => stack.sql(`UPDATE users SET money = 400, box = '{"test_hat": 1}', kkutu = '{"score": 150, "enhance": {"test_hat": {"gEXP": 0.2}}}' WHERE _id = '${id}'`);
const stored = (id) => {
	const { money, kkutu, box, friends } = JSON.parse(stack.sql(`SELECT row_to_json(users) FROM users WHERE _id = '${id}'`));
	return { money: Number(money), score: kkutu.score, enhance: kkutu.enhance, record: kkutu.record?.KSH, box, friends };
};
async function startGame(host, guest){
	await host.createRoom({ mode: KSH });
	await guest.joinRoom(host.roomId);
	guest.room.send('ready');
	await host.waitFor('user', ({ id, game }) => id == guest.id && game.ready);
	host.room.send('start');
	await Promise.all([ host.waitFor('starting'), guest.waitFor('starting') ]);
}

test('editing friends leaves everything else alone', async () => {
	const player = await member('social');
	change('social');
	const before = stored('social');
	player.lobby.send('friendEdit', { id: 'pal', memo: 'memo' });
	await player.waitFor('friendEdit');
	await until(() => stored('social').friends.pal == 'memo', 'the stored memo');
	player.lobby.send('friendRemove', { id: 'pal' });
	await until(() => !stored('social').friends.pal, 'the removed friend');
	assert.deepEqual(stored('social'), { ...before, friends: {} });
	await player.close();
});
test('the end of a game adds to what was bought meanwhile', async () => {
	const [ host, guest ] = [ await member('host'), await member('guest') ];
	await startGame(host, guest);
	// Without any score there is no reward, so whoever has the first turn answers.
	const { char } = await host.waitFor('turnStart');
	stack.sql(`INSERT INTO kkutu_ko (_id, type, mean, hit, flag, theme) VALUES ('${char}힣${char}', '1', '뜻', 0, 0, '')`);
	for(const player of [ host, guest ]) player.room.send('talk', { relay: true, value: `${char}힣${char}` });
	await host.waitFor('turnEnd', ({ ok }) => ok);
	change('host');
	const { result, users } = await host.waitFor('roundEnd', () => true, 40000);
	const { reward } = result.find(({ id }) => id == 'host');
	assert.ok(reward.money > 0);
	await until(() => stored('host').record?.[0] == 1, 'the stored result');
	const after = stored('host');
	// An accepted word sometimes drops a piece with one of its letters.
	for(const letter of [ char, '힣' ]) delete after.box[`$WPC${letter}`];
	assert.deepEqual([ after.money, after.score, after.box, after.enhance ], [ 400 + reward.money, 150 + reward.score, { test_hat: 1 }, { test_hat: { gEXP: 0.2 } } ]);
	assert.equal(users.host.money, after.money);
	await host.close();
	await guest.close();
});
test('a player who closes the page does not reset the result of the other', async () => {
	const [ host, guest ] = [ await member('stays'), await member('closes') ];
	await startGame(host, guest);
	await guest.lobby.close();
	await sleep(300);
	await guest.room.close();
	// Such a game does not count as played, but its time does.
	await until(() => stored('stays').record?.[3] > 0, 'the stored result');
	await sleep(300);
	assert.ok(stored('stays').record[3] > 0);
	assert.equal(host.messages.filter(({ type }) => type == 'roundEnd').length, 1);
	await host.close();
	assert.equal(stack.errorLog(), '');
});
