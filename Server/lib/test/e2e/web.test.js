// The web server end to end. Run: npm run test:e2e
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import pg from 'pg';
import { ADMIN_PASSWORD, Browser, connect, sleep, startStack, until } from './harness.js';

describe('public mode', () => {
	let stack;
	before(async () => { stack = await startStack({ isPublic: true }); });
	after(() => stack?.stop());

	const PAGES = [ '/', '/?server=0', '/?mob=1', '/?server=0&mob=1', '/help', '/search', '/cf-notice', '/login', '/loginfail', '/legal/terms', '/legal/privacy' ];
	for(const url of PAGES) test(`GET ${url} renders`, async () => {
		const res = await new Browser(stack.webUrl).get(url);
		assert.equal(res.status, 200);
		assert.match(res.headers.get('content-type'), /text\/html/);
		assert.match(res.text, /<\/html>/);
		assert.doesNotMatch(res.text, /Error:/);
	});
	test('unknown pages answer 404', async () => {
		const browser = new Browser(stack.webUrl);
		assert.equal((await browser.get('/no-such-page')).status, 404);
		assert.equal((await browser.get('/legal/..%2Fkkutu')).status, 404);
	});
	test('/servers reports the player count of the lobby', async () => {
		const browser = new Browser(stack.webUrl);
		const res = await until(async () => {
			const data = (await browser.get('/servers')).json();
			return typeof data.list[0] == 'number' && data;
		}, 'the player count', 10000);
		assert.deepEqual(res.ports, [ stack.lobbyPort ]);
		assert.equal(res.max, 400);
	});
	test('/servers counts the waiting rooms, the games and their players', async () => {
		const browser = new Browser(stack.webUrl);
		const rooms = (expected) => until(async () => {
			const { rooms: [ actual ] = [] } = (await browser.get('/servers')).json();
			return JSON.stringify(actual) == JSON.stringify(expected);
		}, `the rooms ${JSON.stringify(expected)}`, 10000);
		const [ host, spectator, idle ] = [ await connect(stack), await connect(stack), await connect(stack) ];
		await rooms({ waiting: 0, gaming: 0, players: 0 });
		await host.createRoom();
		await idle.createRoom();
		await rooms({ waiting: 2, gaming: 0, players: 0 });
		// Neither the robot nor the spectator is a person playing.
		host.room.send('invite', { target: 'AI' });
		await host.waitFor('room', ({ room }) => room.players.length == 2);
		host.room.send('start');
		await host.waitFor('roundReady');
		await spectator.enter({ id: host.roomId, spectate: true });
		await rooms({ waiting: 1, gaming: 1, players: 1 });
		for(const player of [ spectator, host, idle ]) await player.close();
		await rooms({ waiting: 0, gaming: 0, players: 0 });
	});
	test('language scripts and the locale cookie', async () => {
		const browser = new Browser(stack.webUrl);
		const ko = await browser.get('/language/kkutu/ko_KR');
		const en = await browser.get('/language/m_portal/en_US');
		assert.match(ko.text, /^window\.L = \{.*\};$/s);
		assert.equal(JSON.parse(ko.text.slice(11, -1)).test_hat[0], '시험 모자');
		assert.match(en.text, /^window\.L = \{/);
		const res = await browser.get('/locale/en_US?next=%2Fhelp%3Fa%3D1');
		assert.equal(res.location, '/help?a=1');
		assert.equal(browser.cookies.get('kkt_locale'), 'en_US');
		assert.equal((await browser.get('/locale/en_US?next=//evil.example')).location, '/');
	});
	test('dictionary, theme search, word craft and shop answer JSON', async () => {
		const browser = new Browser(stack.webUrl);
		assert.equal((await browser.get(`/dict/${encodeURIComponent('가나다')}?lang=ko`)).json().word, '가나다');
		assert.deepEqual((await browser.get('/dict/nope?lang=en')).json(), { error: 404 });
		assert.deepEqual((await browser.get('/dict/nope?lang=xx')).json(), { error: 400 });
		assert.ok((await browser.get('/search/words?theme=30')).json().words.includes('나비'));
		assert.deepEqual((await browser.get('/search/words')).json(), { error: 400, message: 'theme is required' });
		assert.deepEqual((await browser.get('/cf/abc?l=3')).json().data[0], { key: 'dictPage', value: 2, rate: 1 });
		assert.equal((await browser.get('/shop')).json().goods.find((item) => item._id == 'test_hat').cost, '100');
	});
	test('repeated and nested query parameters do not break pages', async () => {
		const browser = new Browser(stack.webUrl);
		for(const url of [ '/?server[a]=1', '/?server=0&server=1', '/?locale=en_US&locale=ko_KR', '/?locale[x]=1', '/ranking?p=abc', '/ranking?p[a]=1' ]){
			assert.equal((await browser.get(url)).status, 200, url);
		}
	});
	test('guests cannot use member features', async () => {
		const browser = new Browser(stack.webUrl);
		assert.deepEqual((await browser.get('/box')).json(), { error: 400 });
		assert.deepEqual((await browser.post('/profile', { nickname: 'x' })).json(), { error: 400 });
		assert.deepEqual((await browser.post('/buy/test_hat')).json(), { error: 423 });
		assert.deepEqual((await browser.get('/gwalli')).json(), { error: 400 });
		assert.equal((await browser.get('/language/flush')).status, 200, 'internal addresses may flush');
	});
	test('OAuth login is effective right after the redirect', async () => {
		const browser = new Browser(stack.webUrl);
		const start = await browser.get('/login/fake');
		assert.equal(start.status, 302);
		const callback = await browser.get(start.location);
		assert.equal(callback.location, '/');
		const home = await browser.get('/?server=0');
		assert.match(home.text, /fake-tester/);
		assert.equal(stack.sql(`SELECT profile->>'id' FROM session WHERE _id = '${browser.sid}'`), 'fake-tester');

		const player = await connect(stack, browser.sid);
		assert.equal(player.id, 'fake-tester');
		assert.equal(player.info.guest, undefined);
		await player.close();

		assert.equal((await browser.get('/logout')).location, '/');
		assert.doesNotMatch((await browser.get('/?server=0')).text, /fake-tester/);
	});
	test('the Google strategy redirects to the provider', async () => {
		const res = await new Browser(stack.webUrl).get('/login/google');
		assert.equal(res.status, 302);
		assert.match(res.location, /^https:\/\/accounts\.google\.com\//);
	});
	test('sessions survive a Redis and a PostgreSQL restart of the servers\' connections', async () => {
		const browser = new Browser(stack.webUrl);
		await browser.get((await browser.get('/login/fake')).location);
		await stack.restartPostgres();
		await until(async () => {
			const res = await browser.get(`/dict/${encodeURIComponent('나비')}?lang=ko`).catch(() => null);
			return res?.status == 200 && res.json().word == '나비';
		}, 'the database connection to recover');
		await stack.restartRedis();
		await until(async () => (await browser.get('/ranking').catch(() => null))?.status == 200, 'the Redis connection to recover');
		const player = await connect(stack);
		await player.close();
	});
});

describe('private mode', () => {
	let stack, browser;
	before(async () => {
		stack = await startStack();
		browser = new Browser(stack.webUrl);
		await browser.get('/login?id=admin');
		stack.sql(`INSERT INTO users (_id, nickname, money, kkutu, box, equip, friends) VALUES ('admin', 'boss', 1000, '{"score": 100}', '{"dictPage": 2, "$WPCa": 1, "$WPCn": 1, "$WPCt": 1, "boxB3": 1}', '{}', '{}')`);
	});
	after(() => stack?.stop());

	test('local login keeps the member logged in', async () => {
		assert.match((await browser.get('/?server=0')).text, /LOCAL #admin/);
	});
	test('buying, equipping, enhancing and refunding an item', async () => {
		assert.deepEqual((await browser.post('/buy/test_hat')).json(), { result: 200, money: 900, box: { dictPage: 2, $WPCa: 1, $WPCn: 1, $WPCt: 1, boxB3: 1, test_hat: 1 } });
		const equipped = (await browser.post('/equip/test_hat')).json();
		assert.equal(equipped.equip.Mhead, 'test_hat');
		assert.equal(equipped.box.test_hat, undefined);
		const removed = (await browser.post('/equip/test_hat')).json();
		assert.deepEqual(removed.equip, {});
		const enhanced = (await browser.post('/enhance/test_hat')).json();
		assert.equal(enhanced.result, 200);
		assert.equal(enhanced.money, 740);
		const refund = (await browser.post('/payback/test_hat')).json();
		assert.equal(refund.money, 760);
		assert.equal(refund.box.test_hat, undefined);
		assert.deepEqual((await browser.post('/buy/none')).json(), { error: 400 });
		assert.equal((await browser.get('/box')).json().dictPage, 2);
	});
	test('two simultaneous purchases are both charged', async () => {
		const before = Number(stack.sql(`SELECT money FROM users WHERE _id = 'admin'`));
		const results = await Promise.all([ browser.post('/buy/test_hat'), browser.post('/buy/test_hat') ]);
		assert.deepEqual(results.map((res) => res.json().result), [ 200, 200 ]);
		assert.equal(Number(stack.sql(`SELECT money FROM users WHERE _id = 'admin'`)), before - 200);
	});
	test('an equipped timed item cannot be refunded and keeps its expiry', async () => {
		stack.sql(`INSERT INTO kkutu_shop (_id, cost, hit, term, "group", "updatedAt", options) VALUES ('timed_hat', 100, 0, 1000, 'Mhead', 0, '{}')`);
		const { box: { timed_hat: bought } } = (await browser.post('/buy/timed_hat')).json();
		assert.equal((await browser.post('/equip/timed_hat')).json().equip.Mhead, 'timed_hat');
		assert.deepEqual((await browser.post('/payback/timed_hat')).json(), { error: 426 });
		const removed = (await browser.post('/equip/timed_hat')).json();
		assert.deepEqual([ removed.equip, removed.box.timed_hat ], [ {}, bought ]);
		assert.equal((await browser.post('/payback/timed_hat')).json().box.timed_hat, undefined);
		// Rows left by the old bug: the item is equipped but its expiry is gone.
		stack.sql(`UPDATE users SET equip = '{"Mhead": "timed_hat"}' WHERE _id = 'admin'`);
		const { timed_hat: restored } = (await browser.post('/equip/timed_hat')).json().box;
		assert.equal(restored.value, 1);
		assert.ok(Math.abs(restored.expire - (Date.now() / 1000 + 1000)) < 60);
		await browser.post('/payback/timed_hat');
		stack.sql(`DELETE FROM kkutu_shop WHERE _id = 'timed_hat'`);
	});
	test('an aborted request keeps its turn until it is done', async () => {
		stack.sql(`UPDATE users SET box = '{"dictPage": 2, "$WPCa": 1, "$WPCn": 1, "$WPCt": 1, "boxB3": 1, "test_hat": 1}', equip = '{}' WHERE _id = 'admin'`);
		const db = new pg.Client({ host: '127.0.0.1', port: stack.pgPort, user: 'postgres', database: 'postgres' });
		await db.connect();
		try{
			await db.query('BEGIN; LOCK TABLE users');
			const abort = new AbortController();
			const equip = fetch(`${stack.webUrl}/equip/test_hat`, { method: 'POST', signal: abort.signal, headers: { cookie: [ ...browser.cookies ].map((pair) => pair.join('=')).join('; ') } }).catch(() => null);
			await sleep(200);
			abort.abort();
			await equip;
			await sleep(100);
			const refund = browser.post('/payback/test_hat');
			await sleep(200);
			await db.query('COMMIT');
			assert.deepEqual((await refund).json(), { error: 430 });
		}finally{
			await db.end();
		}
		assert.equal(stack.sql(`SELECT equip->>'Mhead' FROM users WHERE _id = 'admin'`), 'test_hat');
		assert.equal((await browser.post('/equip/test_hat')).json().box.test_hat, 1);
	});
	test('consuming items and crafting words', async () => {
		const page = (await browser.post('/consume/dictPage')).json();
		assert.equal(page.result, 200);
		assert.equal(page.exp, 14);
		assert.equal((await browser.post('/consume/boxB3')).json().gain.length, 1);
		assert.deepEqual((await browser.post('/consume/none')).json(), { error: 430 });
		assert.deepEqual((await browser.post('/cf', { tray: 'boxB2' })).json(), { error: 400 });
		const crafted = (await browser.post('/cf', { tray: '$WPCa|$WPCn|$WPCt' })).json();
		assert.equal(crafted.result, 200);
		assert.equal(crafted.box.$WPCa === undefined || crafted.gain.length > 0, true);
	});
	test('profile changes are filtered, unique and stored', async () => {
		assert.deepEqual((await browser.post('/profile', { nickname: '<new> boss', exordial: 'hi' })).json(), { result: 200 });
		assert.equal(stack.sql(`SELECT nickname || '/' || exordial FROM users WHERE _id = 'admin'`), 'new boss/hi');
		assert.deepEqual((await browser.post('/profile', { nickname: 'new boss' })).json(), { error: 456 });
		assert.deepEqual((await browser.post('/profile', { 'nickname[a]': 'x' })).json(), { error: 400 });
	});
	test('admin pages', async () => {
		assert.equal((await browser.get('/gwalli')).status, 200);
		assert.deepEqual((await browser.get('/gwalli/gamsi?id=admin')).json(), { _id: 'admin', server: null, title: 'new boss' });
		assert.equal((await browser.get('/gwalli/gamsi?id=none')).status, 404);
		assert.equal((await browser.get('/gwalli/users?id=admin')).json().list[0].nickname, 'new boss');
		assert.equal((await browser.get('/gwalli/users?name=new%20boss')).json().list[0]._id, 'admin');
		assert.ok((await browser.get('/gwalli/kkututheme?lang=ko&theme=30')).json().list.length > 10);
		assert.equal((await browser.get('/gwalli/kkututheme?lang=ko&theme=(')).status, 400);
		assert.equal((await browser.get('/gwalli/shop/~ALL')).json().goods.length, 9);
		assert.deepEqual((await browser.get('/gwalli/injeong')).json(), { list: [] });
		const hot = (await browser.get('/gwalli/kkutuhot')).json();
		assert.deepEqual(hot.prev, {});
		assert.deepEqual(hot.data.map((list) => list.length > 0), [ true, true, false, true ]);
	});
	test('admin edits', async () => {
		const pw = ADMIN_PASSWORD;
		assert.equal((await browser.post('/gwalli/kkutudb', { pw: 'wrong', lang: 'ko', list: '새낱말', theme: '30' })).status, 400);
		assert.equal((await browser.post('/gwalli/kkutudb', { pw, lang: 'ko', list: '새낱말\n나비', theme: 'BUS' })).status, 200);
		await until(() => stack.sql(`SELECT theme FROM kkutu_ko WHERE _id = '나비'`) == '30,BUS', 'the new theme');
		assert.equal(stack.sql(`SELECT type FROM kkutu_ko WHERE _id = '새낱말'`), 'INJEONG');
		assert.equal((await browser.get(`/gwalli/kkutudb/${encodeURIComponent('새낱말')}?lang=ko`)).json().flag, 2);
		const word = { _id: '새낱말', flag: 0, type: '1', theme: '30', mean: '뜻' };
		assert.equal((await browser.post(`/gwalli/kkutudb/x`, { pw, lang: 'ko', data: JSON.stringify(word) })).status, 200);
		assert.equal(stack.sql(`SELECT mean FROM kkutu_ko WHERE _id = '새낱말'`), '뜻');
		assert.equal((await browser.post(`/gwalli/kkutudb/x`, { pw, lang: 'ko', data: JSON.stringify({ ...word, mean: '' }) })).status, 200);
		assert.equal(stack.sql(`SELECT count(*) FROM kkutu_ko WHERE _id = '새낱말'`), '0');
		assert.equal((await browser.post('/gwalli/users', { pw, list: JSON.stringify({ list: [ { _id: 'admin', money: 5 } ] }) })).status, 200);
		await until(() => stack.sql(`SELECT money FROM users WHERE _id = 'admin'`) == '5', 'the new balance');
		assert.equal((await browser.post('/gwalli/kkutuhot', { pw })).status, 200);
		assert.ok(Object.values((await browser.get('/gwalli/kkutuhot')).json().prev).includes(5));
	});
});
