// A game server in test mode. Run: npm run test:e2e
import assert from 'node:assert/strict';
import net from 'node:net';
import { after, before, test } from 'node:test';
import { Player, connect, sleep, startStack, until } from './harness.js';

let stack;
before(async () => { stack = await startStack({ config: { TEST_SERVERS: [ 0 ], TESTER: [ 'tester' ] } }); });
after(() => stack?.stop());

const session = (id) => stack.newSession({ id, title: id, name: id });
async function assertRefused(sid){
	const player = new Player(stack, sid);
	assert.equal((await player.waitFor('error')).code, 503);
	await until(() => player.lobby.closed, 'the socket to close');
	assert.ok(!player.messages.some(({ type }) => type == 'welcome'));
}

test('admins and testers can enter and play, and are told that it is a test server', async () => {
	for(const id of [ 'admin', 'tester' ]){
		const player = await connect(stack, session(id));
		assert.equal(player.info.test, true);
		await player.createRoom();
		await player.close();
	}
});
test('members and guests are refused', async () => {
	await assertRefused(session('member'));
	await assertRefused(stack.newSession());
	assert.equal(stack.sql(`SELECT count(*) FROM users WHERE _id = 'member'`), '0');
});
test('solving a recaptcha does not let a refused client in', async () => {
	const strict = await startStack({
		config: { TEST_SERVERS: [ 0 ], GOOGLE_RECAPTCHA_TO_GUEST: true, GOOGLE_RECAPTCHA_TO_USER: true },
		files: { 'sub/recaptcha.js': 'export const verifyRecaptcha = async () => true;' }
	});
	try{
		const admin = new Player(strict, strict.newSession({ id: 'admin', title: 'admin', name: 'admin' }));
		await admin.waitFor('recaptcha');
		admin.lobby.send('recaptcha', { token: 'x' });
		await admin.welcome();

		// Unlike a browser, this client answers the refusal in the same moment and ignores the close frame.
		const socket = net.connect(strict.lobbyPort, '127.0.0.1');
		const received = [];
		socket.on('data', (data) => received.push(data.toString('latin1')));
		socket.write(`GET /${strict.newSession()} HTTP/1.1\r\nHost: 127.0.0.1:${strict.lobbyPort}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: ${Buffer.alloc(16).toString('base64')}\r\n\r\n`);
		await until(() => received.join('').includes('503'), 'the refusal');
		socket.write(frame({ type: 'recaptcha', token: 'x' }));
		await sleep(200);
		socket.write(frame({ type: 'talk', value: 'intruder' }));
		await sleep(300);
		assert.ok(!received.join('').includes('welcome'));
		assert.ok(!admin.messages.some(({ type, value }) => type == 'chat' && value == 'intruder'));
		socket.destroy();
	}finally{
		await strict.stop();
	}
});
/** A masked WebSocket text frame; the zero mask leaves the text as it is. */
function frame(message){
	const text = Buffer.from(JSON.stringify(message));
	return Buffer.concat([ Buffer.from([ 0x81, 0x80 | text.length, 0, 0, 0, 0 ]), text ]);
}
