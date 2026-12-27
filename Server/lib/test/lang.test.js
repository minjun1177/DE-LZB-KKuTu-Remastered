// Checks that the English texts cover the Korean ones. Run: npm test
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { OPTIONS } from '../const.js';

const read = async (lang) => JSON.parse(await readFile(new URL(`../Web/lang/${lang}.json`, import.meta.url), 'utf8'));
const [ ko, en ] = await Promise.all([ read('ko_KR'), read('en_US') ]);

test('every Korean text has an English one', () => {
	const missing = Object.keys(ko).flatMap((section) => Object.keys(ko[section])
		.filter((key) => !(key in (en[section] ?? {})))
		.map((key) => `${section}.${key}`));

	assert.deepEqual(missing, []);
});

test('every special rule has a name and an explanation', () => {
	const keys = Object.values(OPTIONS).flatMap(({ name }) => [ `opt${name}`, `expl${name}` ]);

	for(const lang of [ ko, en ]) assert.deepEqual(keys.filter((key) => !(key in lang.kkutu)), []);
});
