// Checks how the changes of a game are merged into the stored account. Run: npm test
import assert from 'node:assert/strict';
import test from 'node:test';
import { mergeChanges, mergeRecord } from '../Game/progress.js';

test('only the differences are applied', () => {
	assert.equal(mergeChanges(400, 1000, 1030), 430);
	assert.equal(mergeChanges(400, 1000, 1000), 400);
	assert.equal(mergeChanges(400, 1000, NaN), 400);
	assert.deepEqual(mergeChanges([ 5, 0 ], [ 1, 0 ], [ 2, 3 ]), [ 6, 3 ]);
});
test('items won in a game join a box that the shop changed', () => {
	const loaded = { $WPCa: 1, sold: 1, timed: { value: 1, expire: 10 } };
	const stored = { $WPCa: 3, bought: 1, timed: { value: 0, expire: 10 } };

	assert.deepEqual(mergeChanges(stored, loaded, { ...loaded, $WPCa: 2, $WPCb: 1 }), { ...stored, $WPCa: 4, $WPCb: 1 });
	assert.deepEqual(stored.$WPCa, 3);
});
test('an expired item is removed unless it was renewed', () => {
	const loaded = { hat: { value: 1, expire: 10 } };

	assert.deepEqual(mergeChanges({ hat: { value: 1, expire: 10 }, cap: 1 }, loaded, {}), { cap: 1 });
	assert.deepEqual(mergeChanges({ hat: { value: 1, expire: 99 } }, loaded, {}), { hat: { value: 1, expire: 99 } });
});
test('enhancements stay as stored and the play time of the day is replaced', () => {
	const loaded = { score: 10, playTime: 900, connectDate: 26, enhance: {}, record: { KSH: [ 1, 0, 10, 5 ] } };
	const current = { score: 15, playTime: 20, connectDate: 27, enhance: {}, record: { KSH: [ 2, 1, 15, 9 ] } };

	assert.deepEqual(mergeRecord({ ...loaded, score: 40, enhance: { hat: { gEXP: 0.2 } } }, loaded, current),
		{ ...current, score: 45, enhance: { hat: { gEXP: 0.2 } } });
});
