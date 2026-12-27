// Run: npm test
import assert from 'node:assert/strict';
import test from 'node:test';
import { DatabaseError, PostgresTable, RankingTable, background } from '../sub/collection.js';

const table = new PostgresTable(null, 'ta"ble');

// The SQL these calls have always produced.
const QUERIES = [
	[ 'findOne by id', (t) => t.findOne([ '_id', "it's" ]), `SELECT * FROM "ta""ble" WHERE "_id"='it''s' LIMIT 1` ],
	[ 'findOne with fields', (t) => t.findOne([ '_id', 'x' ]).limit([ 'profile', true ], [ 'a.b.c', true ]), `SELECT "profile", a->''b''->>'c', "_id" FROM "ta""ble" WHERE "_id"='x' LIMIT 1` ],
	[ 'find everything', (t) => t.find(), `SELECT * FROM "ta""ble" WHERE TRUE` ],
	[ 'find ignores an undefined condition', (t) => t.find(undefined), `SELECT * FROM "ta""ble" WHERE TRUE` ],
	[ 'find with operators', (t) => t.find([ 'a', null ], [ 'b', { $ne: null } ], [ 'c', { $ne: 'v' } ], [ 'd', { $nand: 2 } ], [ 'e', { $not: { $nand: 2 } } ], [ 'f', { $lte: 3 } ], [ 'g', { $gte: 1 } ], [ 'h', { $gte: 0 } ]), `SELECT * FROM "ta""ble" WHERE "a" IS NULL AND "b" IS NOT NULL AND "c" IS DISTINCT FROM 'v' AND "d" & 2 = 0 AND NOT ("e" & 2 = 0) AND "f"<=3 AND "g">=1 AND "h">=0` ],
	[ 'find with lists', (t) => t.find([ '_id', { $in: [ 'a', 2 ] } ], [ '_id', { $nin: [ 'b' ] } ], [ 'x', { $in: [] } ], [ 'y', { $nin: [] } ]), `SELECT * FROM "ta""ble" WHERE "_id" IN ('a',2) AND "_id" NOT IN ('b') AND FALSE AND TRUE` ],
	[ 'find with a pattern, sorting and a limit', (t) => t.find([ '_id', /^[a-z]+$/i ], [ 'length(_id)', { $gte: 4 } ]).sort([ 'hit', -1 ], [ '_id', 1 ]).limit(20), `SELECT * FROM "ta""ble" WHERE "_id" ~ '^[a-z]+$' AND length(_id)>=4 ORDER BY hit DESC,_id ASC LIMIT 20` ],
	[ 'insert', (t) => t.insert([ '_id', 'w' ], [ 'theme', undefined ], [ 'n', 5 ], [ 'list', [ 1, 'b' ] ], [ 'obj', { k: "v'" } ]), `INSERT INTO "ta""ble" ("_id", "theme", "n", "list", "obj") VALUES ('w', NULL, 5, '{1,b}', '{"k":"v''"}')` ],
	[ 'update with pairs', (t) => t.update([ '_id', 'u' ], [ 'money', '10' ]).set([ 'money', 5 ], [ 'black', null ], [ 'box', { a: 1 } ]), `UPDATE "ta""ble" SET "money"=5, "black"=NULL, "box"='{"a":1}' WHERE "_id"='u' AND "money"='10'` ],
	[ 'update without a condition list', (t) => t.update().set([ 'server', "" ]), `UPDATE "ta""ble" SET "server"='' WHERE TRUE` ],
	[ 'update skips undefined pairs', (t) => t.update([ '_id', 'u' ]).set([ 'a', 1 ], undefined, [ 'b', 2 ]), `UPDATE "ta""ble" SET "a"=1, "b"=2 WHERE "_id"='u'` ],
	[ 'update with an object skips falsy values', (t) => t.update([ '_id', 'u' ]).set({ a: 1, b: 0, c: '' }), `UPDATE "ta""ble" SET "a"=1 WHERE "_id"='u'` ],
	[ 'update inside JSON', (t) => t.update([ '_id', 'u' ]).set([ 'kkutu.score', 5 ]), `UPDATE "ta""ble" SET "kkutu"=jsonb_set("kkutu",'{score}','5',true) WHERE "_id"='u'` ],
	[ 'increase', (t) => t.update([ '_id', 'u' ]).inc([ 'hit', 1 ]), `UPDATE "ta""ble" SET "hit"="hit"+1 WHERE "_id"='u'` ],
	[ 'upsert with an object that holds the id', (t) => t.upsert([ '_id', 'u' ]).set({ _id: 'u', nickname: 'n' }), `INSERT INTO "ta""ble" ("_id", "nickname") VALUES ('u', 'n') ON CONFLICT (_id) DO UPDATE SET "_id"='u', "nickname"='n'` ],
	[ 'upsert with a JSON path', (t) => t.upsert([ '_id', 'u' ]).set([ 'kkutu.a.b', 1 ]), `INSERT INTO "ta""ble" ("kkutu", "_id") VALUES ('{"a":{"b":1}}', 'u') ON CONFLICT (_id) DO UPDATE SET "kkutu"='{"a":{"b":1}}'` ],
	[ 'remove', (t) => t.remove([ 'createdAt', { $lte: 5 } ]), `DELETE FROM "ta""ble" WHERE "createdAt"<=5` ],
];
for(const [ name, build, sql ] of QUERIES) test(`SQL: ${name}`, () => {
	assert.equal(String(build(table)), sql);
});

function tableAnswering(answer){
	const asked = [];
	const origin = { async query(sql){ asked.push(sql); return answer(sql); } };
	
	return { asked, table: new PostgresTable(origin, 't') };
}
const failing = () => { throw new Error('connection lost'); };

test('run() resolves one row for findOne and all rows with their count otherwise', async () => {
	const { table } = tableAnswering(() => ({ rows: [ { _id: 1 }, { _id: 2 } ], rowCount: 2 }));
	assert.deepEqual(await table.findOne([ '_id', 1 ]).run(), { _id: 1 });
	const rows = await table.find().run();
	assert.equal(rows.length, 2);
	assert.equal(rows.rowCount, 2);
	assert.deepEqual(Object.keys(rows), [ '0', '1' ]);
	assert.equal(await tableAnswering(() => ({ rows: [], rowCount: 0 })).table.findOne([ '_id', 1 ]).run(), undefined);
});
test('queries are sent in the order they are written', async () => {
	const { table, asked } = tableAnswering(() => ({ rows: [], rowCount: 0 }));
	table.update([ '_id', 1 ]).set([ 'a', 1 ]).send();
	table.remove([ '_id', 2 ]).send();
	assert.equal(asked.length, 2);
	assert.match(asked[0], /^UPDATE/);
});
test('run() rejects with a DatabaseError, send() and background() only log it', async () => {
	const { table } = tableAnswering(failing);
	await assert.rejects(table.find().run(), DatabaseError);
	table.find().send();
	await background(table.find().run()).catch(() => {});
	await new Promise(setImmediate);
});
test('a Redis failure counts as no data', async () => {
	const ranking = new RankingTable({ zAdd: failing, zRevRank: failing, zRangeWithScores: failing }, 'k');
	assert.equal(await ranking.putGlobal('u', 1), 'u');
	assert.equal(await ranking.getGlobal('u'), null);
	assert.deepEqual(await ranking.getPage(1, 15), { page: 1, data: [] });
	assert.deepEqual(await ranking.getSurround('u'), { target: 'u', data: [] });
});
test('the ranking around a user', async () => {
	const ranges = [];
	const ranking = new RankingTable({
		zRevRank: async () => 20,
		zRangeWithScores: async (key, from, to, options) => { ranges.push([ from, to, options ]); return [ { value: 'a', score: 9 } ]; }
	}, 'k');
	assert.deepEqual(await ranking.getSurround('u'), { target: 'u', data: [ { id: 'a', rank: 15, score: '9' } ] });
	assert.deepEqual(ranges, [ [ 15, 22, { REV: true } ] ]);
});
