// Checks how classic.js uses the kkutu_manner_* cache. Run: npm test
import assert from 'node:assert/strict';
import test from 'node:test';
import * as Const from '../const.js';
import * as Classic from '../Game/games/classic.js';

const INJEONG = Const.KOR_FLAG.INJEONG;

// Opens a chain with 가나 and returns the error code, if any, and what was cached for 나.
async function openChain(opts, { cache, follower }){
	const row = { _id: '나', KSH_: null, KSH_X: null, ...cache };
	const saved = {};
	const errors = [];
	const query = (value, onSet = () => {}) => {
		const q = { limit: () => q, set: ([ key, stored ]) => { onSet(key, stored); return q; }, run: async () => value, send(){} };
		return q;
	};
	const words = {
		findOne: () => query({ _id: '가나', mean: '', theme: '', type: '1', flag: opts.nonoinjeong ? INJEONG : 0, hit: 0 }),
		find: () => query(follower ? [ { _id: '나비', hit: 0 } ] : []),
		update: () => query()
	};
	Classic.init({ kkutu: { ko: words }, kkutu_manner: { ko: { findOne: () => query(row), upsert: () => query(undefined, (key, value) => { saved[key] = value; }) } } }, {});
	const client = { id: 'u1', game: { score: 0 }, chat(){}, invokeWordPiece(){}, publish: (type, { code }) => { if(type == 'turnError') errors.push(code); } };
	const room = {
		mode: Const.GAME_TYPE.indexOf('KSH'), rule: Const.RULE.KSH, opts, getScore: () => 1, turnNext(){},
		game: { seq: [ 'u1', 'u2' ], turn: 0, char: '가', chain: [], dic: {}, turnAt: Date.now(), turnTime: 0 }
	};
	await Classic.submit.call(room, client, '가나');
	return { error: errors[0], saved };
}

test('a normal game stores what it found and reads it back', async () => {
	assert.deepEqual(await openChain({}, { follower: true }), { error: undefined, saved: { KSH_: true } });
	assert.deepEqual(await openChain({}, { cache: { KSH_: false }, follower: true }), { error: 402, saved: {} });
});
test('a game with only injeong words neither stores nor reads the answers of normal games', async () => {
	const opts = { injeong: true, nonoinjeong: true };

	assert.deepEqual(await openChain(opts, { follower: false }), { error: 402, saved: {} });
	assert.deepEqual(await openChain(opts, { cache: { KSH_X: true }, follower: false }), { error: 402, saved: {} });
	assert.deepEqual(await openChain(opts, { cache: { KSH_X: false }, follower: true }), { error: undefined, saved: {} });
});
