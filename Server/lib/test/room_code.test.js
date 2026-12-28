// The room settings code of the room dialog. Run: npm test
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import * as Const from '../const.js';

const source = await readFile(new URL('../Web/lib/kkutu/room_code.js', import.meta.url), 'utf8').catch(() => '');
// The client files share one scope, so this one gets the names that the others declare.
const { encodeRoomCode, decodeRoomCode } = new Function('MODE', 'RULE', 'OPTIONS', `${source}
	return {
		encodeRoomCode: typeof encodeRoomCode == 'function' ? encodeRoomCode : () => {},
		decodeRoomCode: typeof decodeRoomCode == 'function' ? decodeRoomCode : () => {}
	};
`)(Object.keys(Const.RULE), Const.RULE, Const.OPTIONS);
const THEMES = { ko: Const.KO_IJP, en: Const.EN_IJP };
const decode = (code) => decodeRoomCode(code, THEMES);
const mode = (code) => Object.keys(Const.RULE).indexOf(code);
const SETTINGS = { mode: mode('KSH'), limit: 8, round: 5, time: 60, opts: { manner: true, mission: true }, injpick: [] };

test('a code names the mode, players, rounds, seconds and rules', () => {
	assert.equal(encodeRoomCode(SETTINGS), 'KSH-8P-5R-60S-MAN-MIS');
	assert.deepEqual(decode('KSH-8P-5R-60S-MAN-MIS'), SETTINGS);
});
test('the seconds are those the dialog shows', () => {
	const settings = { ...SETTINGS, mode: mode('KCW'), time: 30, opts: {} };
	assert.equal(encodeRoomCode(settings), 'KCW-8P-5R-60S');
	assert.deepEqual(decode('KCW-8P-5R-60S'), settings);
});
test('the chosen themes follow the rules', () => {
	const settings = { ...SETTINGS, mode: mode('EDA'), opts: { mission: true }, injpick: [ 'e05', 'LOL' ] };
	assert.equal(encodeRoomCode(settings), 'EDA-8P-5R-60S-MIS+E05+LOL');
	assert.deepEqual(decode('EDA-8P-5R-60S-MIS+E05+LOL'), settings);
});
test('rules and themes that the mode lacks are left out', () => {
	assert.equal(encodeRoomCode({ ...SETTINGS, mode: mode('KTY'), injpick: [ 'LOL' ] }), 'KTY-8P-5R-60S');
});
test('case and surrounding spaces do not matter', () => {
	assert.deepEqual(decode('  ksh-8p-5r-60s-man-mis\n'), SETTINGS);
});
test('every mode survives with all its rules and themes', () => {
	for(const [ index, { lang, opts } ] of Object.values(Const.RULE).entries()){
		const settings = {
			mode: index, limit: 2, round: 10, time: 150,
			opts: Object.fromEntries(opts.filter((key) => key != 'ijp').map((key) => [ Const.OPTIONS[key].name.toLowerCase(), true ])),
			injpick: opts.includes('ijp') ? THEMES[lang] : []
		};
		assert.deepEqual(decode(encodeRoomCode(settings)), settings);
	}
});
test('a code the server would refuse is not accepted', () => {
	const codes = [
		'', 'KSH', 'hello', 'XXX-8P-5R-60S', 'constructor-8P-5R-60S', 'KSH-1P-5R-60S', 'KSH-9P-5R-60S', 'KSH-8P-0R-60S', 'KSH-8P-11R-60S',
		'KSH-8P-5R-61S', 'KCW-8P-5R-30S', 'KSH-8P-5R-60S-', 'KSH-8P-5R-60S-ZZZ', 'KSH-8P-5R-60S-constructor',
		'KTY-8P-5R-60S-MAN', 'KDA-8P-5R-60S-IJP', 'KSH-8P-5R-60S+LOL', 'EDA-8P-5R-60S+BUS', 'KDA-8P-5R-60S+OIJ'
	];
	for(const code of codes) assert.equal(decode(code), null, code);
});
