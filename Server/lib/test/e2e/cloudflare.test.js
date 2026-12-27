// The servers behind Cloudflare's proxy: TLS on every public port, and the
// player's address taken from CF-Connecting-IP. Run: npm run test:e2e
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import https from 'node:https';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import WebSocket from 'ws';
import { ROOM_DEFAULTS, startStack, until } from './harness.js';

const PLAYER_IP = '203.0.113.7';
const BLOCKED_IP = '203.0.113.8';
let certDir;
let stack;
let httpsPort;

const getFreePort = () => new Promise((resolve) => {
	const server = net.createServer().listen(0, '127.0.0.1', () => {
		const { port } = server.address();
		server.close(() => resolve(port));
	});
});
before(async () => {
	certDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kkutu-cert-'));
	const [ PRIVKEY, CERT ] = [ 'private.key', 'certificate.crt' ].map((name) => path.join(certDir, name));
	execFileSync('openssl', [ 'req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-nodes', '-days', '1', '-subj', '/CN=localhost', '-keyout', PRIVKEY, '-out', CERT ], { stdio: 'ignore' });
	httpsPort = await getFreePort();
	stack = await startStack({ config: {
		IS_SECURED: true, WAF: true, SSL_OPTIONS: { PRIVKEY, CERT, isPFX: false, isCA: false },
		KKT_PORTAL_HTTPS_PORT: String(httpsPort),
		USER_BLOCK_OPTIONS: { USE_MODULE: true, USE_X_FORWARDED_FOR: false, BLOCK_IP_ONLY_FOR_GUEST: false }
	} });
	await until(() => new Promise((resolve) => {
		const socket = net.connect(httpsPort, '127.0.0.1', () => { socket.destroy(); resolve(true); });
		socket.on('error', () => resolve(false));
	}), 'the HTTPS port');
});
after(async () => {
	await stack?.stop();
	fs.rmSync(certDir, { recursive: true, force: true });
});

const get = (url, headers) => new Promise((resolve, reject) => {
	https.get(`https://127.0.0.1:${httpsPort}${url}`, { headers, rejectUnauthorized: false }, (response) => {
		let text = '';
		response.on('data', (data) => { text += data; });
		response.on('end', () => resolve({ status: response.statusCode, text }));
	}).on('error', reject);
});
function open(port, target, ip = PLAYER_IP){
	const messages = [];
	const socket = new WebSocket(`wss://127.0.0.1:${port}/${target}`, { rejectUnauthorized: false, headers: { 'CF-Connecting-IP': ip } });
	socket.on('message', (data) => messages.push(JSON.parse(data)));
	socket.on('error', () => {});
	return {
		socket,
		send: (type, data) => socket.send(JSON.stringify({ type, ...data })),
		waitFor: (type) => until(() => messages.find((message) => message.type == type), `'${type}'`)
	};
}

test('the page sends the browser to the secure game ports', async () => {
	const { status, text } = await get('/?server=0', { host: 'kkutu.example.com', 'CF-Connecting-IP': PLAYER_IP, 'X-Forwarded-For': PLAYER_IP, 'X-Forwarded-Proto': 'https' });
	assert.equal(status, 200);
	assert.match(text, new RegExp(`wss://kkutu\\.example\\.com:${stack.lobbyPort}/`));
	assert.match(text, new RegExp(`id="ROOM_PORT">${stack.roomPort}<`));
});
test('a page request that did not pass through Cloudflare is refused', async () => {
	assert.equal((await get('/', { 'X-Forwarded-For': PLAYER_IP })).status, 403);
});
test('a page request over Tailscale is accepted without Cloudflare', async () => {
	assert.equal((await get('/', { 'X-Forwarded-For': '100.67.1.2' })).status, 200);
	// Just outside 100.64.0.0/10
	assert.equal((await get('/', { 'X-Forwarded-For': '100.63.255.255' })).status, 403);
	assert.equal((await get('/', { 'X-Forwarded-For': '100.128.0.1' })).status, 403);
});
test('Tailscale devices do not count as the internal network', async () => {
	assert.equal((await get('/login', { 'X-Forwarded-For': '100.67.1.2' })).status, 403);
});
test('the web server reaches the lobby over TLS', async () => {
	await until(async () => JSON.parse((await get('/servers')).text).list[0] === 0, 'the player count');
});
test('a player can create a room through the secure lobby and room ports', async () => {
	const sid = stack.newSession({ id: 'cf', title: 'cf', name: 'cf' });
	const lobby = open(stack.lobbyPort, sid);
	await lobby.waitFor('welcome');
	lobby.send('enter', ROOM_DEFAULTS);
	const { id, channel } = await lobby.waitFor('preRoom');
	assert.equal(Number(channel), 1);
	const room = open(stack.roomPort, `${sid}&${channel}&${id}`);
	await Promise.any([ lobby.waitFor('connRoom'), room.waitFor('connRoom') ]);
	room.socket.close();
	lobby.socket.close();
	assert.equal(stack.errorLog(), '');
});
test('an IP block applies to the address Cloudflare reports', async () => {
	stack.sql(`INSERT INTO ip_block (_id, "reasonBlocked", "ipBlockedUntil") VALUES ('${BLOCKED_IP}', 'reason', -1)`);
	const lobby = open(stack.lobbyPort, stack.newSession(), BLOCKED_IP);
	assert.equal((await lobby.waitFor('error')).code, 446);
	await until(() => lobby.socket.readyState == WebSocket.CLOSED, 'the socket to close');
});
