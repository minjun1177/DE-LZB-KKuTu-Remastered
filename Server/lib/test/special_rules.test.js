// 여러 규칙의 특수규칙(머, 한영타, 닉네임, 깐깐한 비사전) 테스트
// 실행: cd Server/lib && npm test
import test from 'node:test';
import assert from 'node:assert';
import * as Const from '../const.js';

const MODULES = { KSH: 'classic', KKT: 'classic', KAP: 'classic', HUN: 'hunmin', KDA: 'daneo', EDA: 'daneo', KSS: 'sock', ESS: 'sock', CSQ: 'jaqwi', KCW: 'crossword' };
const RULES = Object.fromEntries(await Promise.all([ ...new Set(Object.values(MODULES)) ].map(async (name) => [ name, await import(`../Game/games/${name}.js`) ])));
const INJEONG = Const.KOR_FLAG.INJEONG;

// submit()을 실제로 실행하고 조회한 단어, 발행된 메시지, 채팅을 돌려준다.
async function play(mode, text, { opts = {}, game = {}, words = {}, users = [], robot = false, data, playing = true } = {}){
	const Rule = RULES[MODULES[mode]];
	const out = { looked: [], sent: [], chats: [] };
	const query = (find) => {
		const q = { limit: () => q, set: () => q, run: async () => find(), send(){} };
		return q;
	};
	const table = {
		findOne: (cond) => query(() => {
			out.looked.push(cond[1]);
			return words[cond[1]] && Object.assign({ _id: cond[1], mean: "", theme: "", type: "1", flag: 0, hit: 0 }, words[cond[1]]);
		}),
		update: () => query(() => null)
	};
	const userTable = { findOne: (cond) => query(() => users.includes(cond[1]) ? { nickname: cond[1] } : undefined) };
	Rule.init({ kkutu: { ko: table, en: table }, users: userTable }, {});
	const client = {
		id: 'u1', robot, game: { score: 0 },
		chat: (v) => out.chats.push(v),
		publish: (type, d) => out.sent.push(Object.assign({ type }, d)),
		send: (type, d) => out.sent.push(Object.assign({ type }, d)),
		invokeWordPiece(){}
	};
	const room = {
		mode: Const.GAME_TYPE.indexOf(mode), rule: Const.RULE[mode], opts,
		turnNext(){}, turnEnd(){}, byMaster(){},
		getScore: () => 1,
		game: Object.assign({
			seq: playing ? [ robot ? client : 'u1', 'u2' ] : [ 'u2', 'u3' ], turn: 0, chain: [], turnAt: Date.now(), turnTime: 0
		}, game)
	};
	await Rule.submit.call(room, client, text, data);
	out.room = room;
	out.ok = out.sent.find((m) => m.type == 'turnEnd' && m.score !== undefined);
	out.error = (out.sent.find((m) => m.type == 'turnError') || {}).code;
	return out;
}
const hun = (theme) => ({ theme: theme || "\u1100\u1102" }); // ㄱㄴ
const sock = (board) => ({ words: [], board });
const jaqwi = (answer) => ({ answer: { _id: answer }, winner: [], giveup: [], robots: [], hint: [], meaned: 0, primary: 0, roundAt: Date.now(), roundTime: 0 });
const cross = (answer) => ({ boards: [ [] ], answers: { '0,0,0,0': answer }, mdb: [ {} ], prisoners: {}, numQ: 5 });
const POS = [ 0, '0', '0', '0' ];

test('each mode offers exactly the options it implements', async () => {
	const offered = (key) => Object.keys(Const.RULE).filter((mode) => Const.RULE[mode].opts.includes(key)).sort();
	const classicKo = [ 'KAP', 'KKT', 'KSH' ];
	assert.deepStrictEqual(offered('muu'), [ ...classicKo, 'CSQ', 'HUN', 'KCW', 'KDA', 'KSS' ].sort());
	assert.deepStrictEqual(offered('hyt'), [ ...classicKo, 'EKT', 'ESH', 'CSQ', 'EDA', 'ESS', 'HUN', 'KCW', 'KDA', 'KSS' ].sort());
	assert.deepStrictEqual(offered('nam'), [ ...classicKo, 'HUN', 'KSS' ].sort());
	assert.deepStrictEqual(offered('ggu'), [ ...classicKo, 'HUN' ].sort());
});

test('hunmin: keystrokes and the Muuu swap are applied in order', async () => {
	const words = { '가나': {}, '대리': {} };
	assert.strictEqual((await play('HUN', 'rksk', { opts: { hanyungta: true }, game: hun(), words })).ok.value, '가나');
	assert.strictEqual((await play('HUN', '머리', { opts: { muuu: true }, game: hun("\u1103\u1105"), words })).ok.value, '대리');
	assert.strictEqual((await play('HUN', 'ajfl', { opts: { hanyungta: true, muuu: true }, game: hun("\u1103\u1105"), words })).ok.value, '대리');
});

test('hunmin: text that does not fit is chatted as typed', async () => {
	assert.deepStrictEqual((await play('HUN', 'hello', { opts: { hanyungta: true }, game: hun() })).chats, [ 'hello' ]);
	assert.deepStrictEqual((await play('HUN', '대박이다', { opts: { muuu: true }, game: hun() })).chats, [ '대박이다' ]);
});

test('hunmin: nicknames', async () => {
	const users = [ '곰님' ];
	const r = await play('HUN', '곰님', { opts: { nicknam: true }, game: hun(), users });
	assert.strictEqual(r.ok.wc, 'nickname');
	assert.strictEqual((await play('HUN', '곰님', { game: hun(), users })).error, 404);
	assert.strictEqual((await play('HUN', '강남', { opts: { nicknam: true }, game: hun(), users })).error, 404);
});

test('hunmin: strict non-dictionary', async () => {
	assert.strictEqual((await play('HUN', '갉늙', { opts: { ggangganunknown: true }, game: hun() })).ok.wc, 'unknown');
	assert.strictEqual((await play('HUN', '갉늙', { game: hun() })).error, 404);
	assert.strictEqual((await play('HUN', '갉늙', { opts: { ggangganunknown: true, nonoinjeong: true }, game: hun() })).error, 412);
	const used = await play('HUN', '갉늙', { opts: { ggangganunknown: true }, game: Object.assign(hun(), { chain: [ '갉늙' ] }) });
	assert.strictEqual(used.error, 409);
	assert.deepStrictEqual((await play('HUN', '가ㄴ', { opts: { ggangganunknown: true }, game: hun() })).chats, [ '가ㄴ' ]);
});

test('hunmin: dictionary words keep their own checks', async () => {
	const words = { '가나': { flag: INJEONG } };
	assert.strictEqual((await play('HUN', '가나', { opts: { nicknam: true, ggangganunknown: true }, game: hun(), words })).error, 404);
	assert.ok((await play('HUN', '가나', { opts: { injeong: true }, game: hun(), words })).ok);
});

test('daneo: conversion in both languages', async () => {
	const words = { '대리': { theme: '30' }, 'apple': { theme: '30' } };
	assert.strictEqual((await play('KDA', 'eofl', { opts: { hanyungta: true }, game: { theme: '30' }, words })).ok.value, '대리');
	assert.strictEqual((await play('KDA', '머리', { opts: { muuu: true }, game: { theme: '30' }, words })).ok.value, '대리');
	assert.strictEqual((await play('EDA', '메ㅔㅣㄷ', { opts: { hanyungta: true }, game: { theme: '30' }, words })).ok.value, 'apple');
});

test('daneo: length rules see the converted word', async () => {
	const words = { '가나다': { theme: '30' } };
	assert.ok((await play('KDA', 'rkskek', { opts: { hanyungta: true, onlyshort: true }, game: { theme: '30' }, words })).ok);
});

test('sock: conversion in both languages', async () => {
	assert.strictEqual((await play('KSS', 'eofl', { opts: { hanyungta: true }, game: sock('리가대'), words: { '대리': {} } })).ok.value, '대리');
	assert.strictEqual((await play('KSS', '머리', { opts: { muuu: true }, game: sock('리가대'), words: { '대리': {} } })).ok.value, '대리');
	assert.strictEqual((await play('ESS', '애', { opts: { hanyungta: true }, game: sock('odx'), words: { 'do': {} } })).ok.value, 'do');
});

test('sock: minimum length applies to the converted word', async () => {
	const words = { '가': {}, '가나': {} };
	assert.ok(!(await play('KSS', 'rk', { opts: { hanyungta: true }, game: sock('가나'), words })).ok);
	assert.ok((await play('KSS', 'rksk', { opts: { hanyungta: true }, game: sock('가나'), words })).ok);
	const no2 = await play('KSS', 'rksk', { opts: { hanyungta: true, no2: true }, game: sock('가나'), words });
	assert.ok(!no2.ok);
	assert.deepStrictEqual(no2.chats, [ 'rksk' ]);
});

test('sock: nicknames still need letters from the board', async () => {
	const users = [ '곰돌이' ];
	const r = await play('KSS', '곰돌이', { opts: { nicknam: true }, game: sock('이가곰돌'), users });
	assert.strictEqual(r.ok.value, '곰돌이');
	assert.strictEqual(r.room.game.board, '가');
	assert.deepStrictEqual((await play('KSS', '곰돌이', { opts: { nicknam: true }, game: sock('가곰돌'), users })).chats, [ '곰돌이' ]);
	assert.deepStrictEqual((await play('KSS', '곰돌이', { game: sock('이가곰돌'), users })).chats, [ '곰돌이' ]);
});

test('sock: misses and spectators are chatted as typed', async () => {
	assert.deepStrictEqual((await play('KSS', 'hello', { opts: { hanyungta: true }, game: sock('가나') })).chats, [ 'hello' ]);
	assert.deepStrictEqual((await play('KSS', 'hello', { opts: { hanyungta: true }, game: sock('가나'), playing: false })).chats, [ 'hello' ]);
});

test('jaqwi: conversion, chat and giving up', async () => {
	assert.strictEqual((await play('CSQ', 'eofl', { opts: { hanyungta: true }, game: jaqwi('대리') })).ok.value, '대리');
	assert.strictEqual((await play('CSQ', '머리', { opts: { muuu: true }, game: jaqwi('대리') })).ok.value, '대리');
	assert.deepStrictEqual((await play('CSQ', '대박', { opts: { muuu: true }, game: jaqwi('대리') })).chats, [ '대박' ]);
	for(const opts of [ {}, { hanyungta: true } ]) for(const text of [ 'gg', 'ㅈㅈ' ])
		assert.deepStrictEqual((await play('CSQ', text, { opts, game: jaqwi('대리') })).room.game.giveup, [ 'u1' ], text);
});

test('crossword: conversion and chat', async () => {
	assert.strictEqual((await play('KCW', 'eofl', { opts: { hanyungta: true }, game: cross('대리'), data: POS })).ok.value, '대리');
	assert.strictEqual((await play('KCW', '머리', { opts: { muuu: true }, game: cross('대리'), data: POS })).ok.value, '대리');
	assert.deepStrictEqual((await play('KCW', 'hello', { opts: { hanyungta: true }, game: cross('대리') })).chats, [ 'hello' ]);
});

test('nothing is converted when the options are off or for robots', async () => {
	assert.ok(!(await play('HUN', 'rksk', { game: hun(), words: { '가나': {} } })).ok);
	assert.strictEqual((await play('CSQ', '대리', { opts: { hanyungta: true, muuu: true }, game: jaqwi('대리'), robot: true })).ok.value, '대리');
	assert.strictEqual((await play('KDA', '대리', { opts: { muuu: true }, game: { theme: '30' }, words: { '대리': { theme: '30' } }, robot: true })).ok.value, '대리');
});

test('classic: strict non-dictionary only accepts complete syllables', async () => {
	const ksh = (text, opts, mode = 'KSH', char = '가') => play(mode, text, { opts, game: { char, chain: [ '아가' ], dic: {} } });
	const ggu = { ggangganunknown: true };
	assert.strictEqual((await ksh('가뷁뷁', ggu)).ok.wc, 'unknown');
	for(const text of [ '가ㅏㅏㅋ', '가123', '가abc', '가나ㅋ', '가 나' ]) assert.strictEqual((await ksh(text, ggu)).error, 413, text);
	assert.strictEqual((await ksh('가ㅏㅋ', ggu, 'KKT')).error, 413);
	assert.strictEqual((await ksh('ㅋㅋ가', ggu, 'KAP')).error, 413);
	assert.ok((await ksh('뷁뷁가', ggu, 'KAP')).ok);
	// 비사전을 함께 켜면 더 느슨한 비사전을 따르고, 어인정만은 그대로 우선한다.
	assert.ok((await ksh('가ㅏㅏㅋ', { ggangganunknown: true, unknown: true })).ok);
	assert.ok((await ksh('가ㅏㅏㅋ', { unknown: true })).ok);
	assert.strictEqual((await ksh('가뷁뷁', { ggangganunknown: true, nonoinjeong: true })).error, 412);
});

test('a robot word that comes after the turn is ignored', async () => {
	const words = { '가나': { theme: '30' } };
	const games = { KSH: { char: '가', chain: [ '아가' ], dic: {} }, HUN: hun(), KDA: { theme: '30' } };
	for(const [ mode, game ] of Object.entries(games)){
		const late = await play(mode, '가나', { game: { ...game, late: true }, words, robot: true });
		assert.ok(!late.room.game.loading, mode);
		assert.deepStrictEqual(late.sent, [], mode);
		assert.ok((await play(mode, '가나', { game: { ...game, late: false }, words, robot: true })).ok, mode);
	}
});
