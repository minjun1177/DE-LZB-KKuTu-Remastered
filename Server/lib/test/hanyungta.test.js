// 한영타(HanYungTa) 특수규칙 테스트
// 실행: cd Server/lib && node --test test/
import test from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import * as Const from '../const.js';
import * as Classic from '../Game/games/classic.js';

// submit()이 사전에서 조회한 단어를 반환한다. 조회 없이 끝났다면 null.
function submitted(text, { mode = 'KSH', char, opts = { hanyungta: true }, robot = false }){
	let looked = null;
	const table = { findOne: (q) => { looked = q[1]; return { run: () => new Promise(() => {}) }; } };
	Classic.init({ kkutu: { ko: table, en: table } }, {});
	const client = { id: 'u1', robot, chat(){}, publish(){} };
	const room = {
		mode: Const.GAME_TYPE.indexOf(mode),
		rule: Const.RULE[mode],
		opts,
		game: { seq: [ robot ? client : 'u1' ], turn: 0, char, chain: [] }
	};
	Classic.submit.call(room, client, text);
	return looked;
}

test('option key matches the one submit() reads', () => {
	assert.strictEqual(Const.OPTIONS.hyt.name.toLowerCase(), 'hanyungta');
});

test('english keystrokes become hangul in korean mode', () => {
	const cases = {
		'rksk': '가나', 'rkrrkr': '각각', 'rkRk': '가까', 'dlTek': '있다',
		'rhkwk': '과자', 'ekfrrhrl': '닭고기', 'rkqtdl': '값이',
		'dOrl': '얘기', 'tprP': '세계'
	};
	for(const [ typed, word ] of Object.entries(cases))
		assert.strictEqual(submitted(typed, { char: word[0] }), word);
});

test('shifted keys without a shifted jamo fall back to the plain key', () => {
	assert.strictEqual(submitted('RKSK', { char: '까' }), '까나');
});

test('hangul input is left as is in korean mode', () => {
	assert.strictEqual(submitted('가나다', { char: '가' }), '가나다');
});

test('hangul keystrokes become english in english mode', () => {
	const cases = { 'ㅁㅔㅔㅣㄷ': 'apple', '메ㅔㅣㄷ': 'apple', 'ㅗㅐㅕㄴㄷ': 'house', 'ㅙㅕㄴㄷ': 'house', '새ㅡ무': 'toman', '화': 'ghk', '닭': 'ekfr', 'apple': 'apple' };
	for(const [ typed, word ] of Object.entries(cases))
		assert.strictEqual(submitted(typed, { mode: 'ESH', char: word[0] }), word);
});

test('nothing is converted when the option is off or for robots', () => {
	assert.strictEqual(submitted('rksk', { char: '가', opts: {} }), null);
	assert.strictEqual(submitted('가... T.T', { char: '가', robot: true }), '가... T.T');
});

test('conversion runs before the Muuu swap', () => {
	assert.strictEqual(submitted('ajfl', { char: '대', opts: { hanyungta: true, muuu: true } }), '대리');
});

test('both languages describe the option', () => {
	for(const lang of [ 'ko_KR', 'en_US' ]){
		const L = JSON.parse(readFileSync(new URL(`../Web/lang/${lang}.json`, import.meta.url), 'utf8'));
		assert.ok(L.kkutu.optHanYungTa && L.kkutu.explHanYungTa, lang);
	}
});

test('only modes that run the conversion offer the option', () => {
	const offered = Object.keys(Const.RULE).filter((mode) => Const.RULE[mode].opts.includes('hyt'));
	assert.deepStrictEqual(offered.sort(), [ 'CSQ', 'EDA', 'EKT', 'ESH', 'ESS', 'HUN', 'KAP', 'KCW', 'KDA', 'KKT', 'KSH', 'KSS' ]);
});

test('conversion works in the other classic modes', () => {
	assert.strictEqual(submitted('rksk', { mode: 'KAP', char: '나' }), '가나');
	assert.strictEqual(submitted('rksk', { mode: 'KKT', char: '가' }), '가나');
	assert.strictEqual(submitted('ㄴ밋', { mode: 'EKT', char: 'sal' }), 'salt');
});
