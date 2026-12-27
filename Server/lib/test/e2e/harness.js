// Starts a disposable copy of the game: PostgreSQL, Redis, one lobby with one
// channel, and the web server. The tree under test is copied to a temporary
// directory with its own configuration, so the configured database and the
// running servers are never touched.
import { spawn, execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { stripVTControlCharacters } from 'node:util';

const DEFAULT_LIB_DIR = path.resolve(import.meta.dirname, '../..');
const SCHEMA_PATH = path.join(import.meta.dirname, 'schema.sql');
const START_TIMEOUT = 15000;
export const ADMIN_PASSWORD = 'e2e-admin-password';

function findPostgresBin(){
	const root = '/usr/lib/postgresql';
	if(process.env.PG_BIN_DIR) return process.env.PG_BIN_DIR;
	const versions = fs.readdirSync(root).sort((a, b) => Number(b) - Number(a));
	return path.join(root, versions[0], 'bin');
}
async function getFreePorts(count){
	const servers = await Promise.all(Array.from({ length: count }, () => new Promise((resolve, reject) => {
		const server = net.createServer();
		server.once('error', reject);
		server.listen(0, '127.0.0.1', () => resolve(server));
	})));
	const ports = servers.map((server) => server.address().port);
	await Promise.all(servers.map((server) => new Promise((resolve) => server.close(resolve))));
	return ports;
}
export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
export async function until(check, what, timeout = START_TIMEOUT){
	const limit = Date.now() + timeout;
	for(;;){
		const value = await check();
		if(value) return value;
		if(Date.now() > limit) throw new Error(`Timed out waiting for ${typeof what == 'function' ? what() : what}`);
		await sleep(50);
	}
}
for(const signal of [ 'SIGINT', 'SIGTERM' ]) process.once(signal, () => process.exit(1));
const isListening = (port) => new Promise((resolve) => {
	const socket = net.connect(port, '127.0.0.1');
	socket.once('connect', () => { socket.destroy(); resolve(true); });
	socket.once('error', () => resolve(false));
});
function copyTree(libDir, target){
	fs.cpSync(libDir, target, {
		recursive: true,
		filter: (source) => {
			const relative = path.relative(libDir, source);
			return relative != 'node_modules' && relative != 'test' && !/^sub\/(global|auth)\.json$/.test(relative) && relative != path.join('sub', 'pub.txt');
		}
	});
	fs.symlinkSync(path.join(libDir, 'node_modules'), path.join(target, 'node_modules'));
}
// An OAuth provider that authenticates whoever `?user=` names.
const FAKE_PROVIDER = {
	esm: `import { Strategy as Base } from 'passport-strategy';
class Strategy extends Base {
	constructor(options, verify){ super(); this.name = 'fake'; this.verify = verify; }
	authenticate(req){
		if(!req.query.user) return this.redirect('/login/fake/callback?user=tester');
		this.verify(req, 'token', 'refresh', { id: req.query.user }, (err, user) => err ? this.error(err) : this.success(user));
	}
}
export const config = { strategy: Strategy, color: '#000', fontColor: '#FFF', vendor: 'fake', displayName: 'withFake' };
export const strategyConfig = {};
export const strategy = (process, MainDB) => (req, accessToken, refreshToken, profile, done) => {
	process(req, accessToken, MainDB, { authType: 'fake', id: 'fake-' + profile.id, name: profile.id, title: profile.id }, done);
};
`
};
FAKE_PROVIDER.cjs = `${FAKE_PROVIDER.esm
	.replace(/^import .*$/m, `const { Strategy: Base } = require('passport-strategy');`)
	.replace(/^export const (\w+) =/gm, 'module.exports.$1 =')}`;

/**
 * @param {object} [options]
 * @param {string} [options.libDir] tree under test
 * @param {boolean} [options.isPublic] create `pub.txt`
 * @param {object} [options.config] overrides for `global.json`
 * @param {Record<string, string>} [options.files] files to replace, by path under `Server/lib`
 */
export async function startStack({ libDir = process.env.KKUTU_LIB_DIR || DEFAULT_LIB_DIR, isPublic = false, config = {}, files = {} } = {}){
	const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kkutu-e2e-'));
	const lib = path.join(root, 'Server/lib');
	const pgBin = findPostgresBin();
	const pgData = path.join(root, 'pg');
	const children = [];
	const output = { game: '', web: '', redis: '' };
	const [ pgPort, redisPort, lobbyPort, roomPort, webPort ] = await getFreePorts(5);

	const pgCtl = (...args) => execFileSync(path.join(pgBin, 'pg_ctl'), [ '-D', pgData, '-w', ...args ], { stdio: 'ignore' });
	const sql = (text) => {
		const result = execFileSync(path.join(pgBin, 'psql'), [ '-h', '127.0.0.1', '-p', pgPort, '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-qAt', '-c', text ], { encoding: 'utf8' });
		return result.trim();
	};
	// Fails at once when a cluster worker crashes instead of waiting for the timeout.
	function assertAlive(name){
		if(/\bdied$/m.test(stripVTControlCharacters(output[name]))) throw new Error(`The ${name} server crashed\n${output[name]}`);
	}
	function launch(name, command, args, env = {}){
		const child = spawn(command, args, { cwd: path.join(root, 'Server'), env: { ...process.env, NODE_OPTIONS: '', ...env }, stdio: [ 'ignore', 'pipe', 'pipe' ] });
		child.stdout.on('data', (data) => { output[name] += data; });
		child.stderr.on('data', (data) => { output[name] += data; });
		children.push(child);
		return child;
	}
	const startPostgres = () => pgCtl('-l', path.join(root, 'pg.log'), '-o', `-p ${pgPort} -k ${root} -c listen_addresses=127.0.0.1 -c fsync=off`, 'start');
	const startRedis = () => launch('redis', 'redis-server', [ '--port', String(redisPort), '--bind', '127.0.0.1', '--save', '', '--dir', root ]);
	async function kill(child){
		if(child.exitCode !== null || child.signalCode !== null) return;
		const exited = new Promise((resolve) => child.once('exit', resolve));
		child.kill();
		const timer = setTimeout(() => child.kill('SIGKILL'), 3000);
		await exited;
		clearTimeout(timer);
	}
	let redis;
	async function stop(){
		process.off('exit', stopNow);
		await Promise.all(children.map(kill));
		try{ pgCtl('-m', 'immediate', 'stop'); }catch{ /* never started */ }
		fs.rmSync(root, { recursive: true, force: true });
	}
	// An interrupted run must not leave servers behind.
	function stopNow(){
		for(const child of children) child.kill('SIGKILL');
		try{ pgCtl('-m', 'immediate', 'stop'); }catch{ /* not running */ }
		fs.rmSync(root, { recursive: true, force: true });
	}
	process.once('exit', stopNow);
	const stack = {
		webUrl: `http://127.0.0.1:${webPort}`,
		redisUrl: `redis://127.0.0.1:${redisPort}`,
		lobbyPort, roomPort, webPort, pgPort, root, lib, sql, output, stop,
		errorLog: () => { try{ return fs.readFileSync(path.join(root, 'KKUTU_ERROR.log'), 'utf8'); }catch{ return ''; } },
		async restartRedis(){
			await kill(redis);
			await sleep(500);
			redis = startRedis();
			await until(() => isListening(redisPort), 'Redis');
		},
		async restartPostgres(){
			pgCtl('-m', 'immediate', 'stop');
			await sleep(500);
			startPostgres();
		},
		newSession(profile){
			const sid = crypto.randomBytes(16).toString('hex');
			if(profile) sql(`INSERT INTO session (_id, profile, "createdAt") VALUES ('${sid}', '${JSON.stringify(profile)}', ${Date.now()})`);
			return sid;
		}
	};
	try{
		copyTree(libDir, lib);
		const isModule = JSON.parse(fs.readFileSync(path.join(lib, 'package.json'), 'utf8')).type == 'module';
		fs.writeFileSync(path.join(lib, 'Web/auth/auth_fake.js'), isModule ? FAKE_PROVIDER.esm : FAKE_PROVIDER.cjs);
		fs.writeFileSync(path.join(lib, 'sub/auth.json'), JSON.stringify({ fake: { clientID: 'fake' }, google: { clientID: 'g', clientSecret: 's', callbackURL: 'http://localhost/login/google/callback' } }));
		for(const [ name, text ] of Object.entries(files)) fs.writeFileSync(path.join(lib, name), text);
		if(isPublic) fs.writeFileSync(path.join(lib, 'sub/pub.txt'), '1');
		fs.writeFileSync(path.join(lib, 'sub/global.json'), JSON.stringify({
			...JSON.parse(fs.readFileSync(path.join(lib, 'sub/global.inc.json'), 'utf8')),
			ADMIN: [ 'admin' ], PASS: ADMIN_PASSWORD, SESSION_SECRET: '',
			MAIN_PORTS: [ lobbyPort ], ROOM_PORTS: [ roomPort ], KKT_PORTAL_HTTP_PORT: String(webPort),
			// The lobby treats sockets addressed to this host name as the web server, so players use 127.0.0.1.
			GAME_SERVER_HOST: 'localhost',
			KKUTUHOT_PATH: path.join(root, 'kkutuhot.json'),
			PG_HOST: '127.0.0.1', PG_PORT: pgPort, PG_USER: 'postgres', PG_PASSWORD: 'unused', PG_DATABASE: 'postgres',
			...config
		}));
		execFileSync(path.join(pgBin, 'initdb'), [ '-D', pgData, '-U', 'postgres', '-A', 'trust', '-E', 'UTF8', '--locale=C.UTF-8', '--no-sync' ], { stdio: 'ignore' });
		startPostgres();
		sql(fs.readFileSync(SCHEMA_PATH, 'utf8'));
		redis = startRedis();
		await until(() => isListening(redisPort), 'Redis');
		const env = { REDIS_URL: `redis://127.0.0.1:${redisPort}` };
		launch('game', process.execPath, [ 'lib/Game/cluster.js', '0', '1' ], env);
		await until(async () => assertAlive('game') || (await isListening(lobbyPort) && await isListening(roomPort)), () => `the game server\n${output.game}`);
		launch('web', process.execPath, [ 'lib/Web/cluster.js', '1' ], env);
		await until(() => assertAlive('web') || isListening(webPort), () => `the web server\n${output.web}`);
	}catch(error){
		await stop();
		throw error;
	}
	return stack;
}

class Socket {
	constructor(url, onMessage){
		this.closed = false;
		this.ws = new WebSocket(url);
		this.ws.onmessage = ({ data }) => {
			const message = JSON.parse(data);
			if(message.type != 'heartbeat') onMessage(message);
		};
		this.ws.onclose = () => { this.closed = true; };
		this.ws.onerror = () => { this.closed = true; };
	}
	send(type, data = {}){ this.ws.send(JSON.stringify({ type, ...data })); }
	sendRaw(text){ this.ws.send(text); }
	async close(){
		this.ws.close();
		await until(() => this.closed, 'a socket to close', 5000);
	}
}

export const ROOM_DEFAULTS = { title: 'e2e', password: '', limit: 4, mode: 3, round: 1, time: 10, opts: {} };

/**
 * A player in the lobby; `room` is the second socket once the player is in a room.
 * Like the browser, it handles the messages of both sockets in one place.
 */
export class Player {
	constructor(stack, sid){
		this.stack = stack;
		this.sid = sid;
		this.messages = [];
		this.cursors = new Map();
		this.lobby = this.open(stack.lobbyPort, sid);
		this.room = null;
	}
	open(port, target){
		return new Socket(`ws://127.0.0.1:${port}/${target}`, (message) => this.messages.push(message));
	}
	/** Resolves the next message of the type that no earlier call returned. */
	waitFor(type, predicate = () => true, timeout = 8000){
		return until(() => {
			const from = this.cursors.get(type) ?? 0;
			const index = this.messages.findIndex((message, i) => i >= from && message.type == type && predicate(message));
			if(index == -1) return null;
			this.cursors.set(type, index + 1);
			return this.messages[index];
		}, () => `'${type}', got ${JSON.stringify(this.messages.map((message) => message.type))}`, timeout);
	}
	async welcome(){
		this.info = await this.waitFor('welcome');
		this.id = this.info.id;
		return this;
	}
	/** Reserves a place and opens the room socket; does not wait for the room to accept. */
	async reserve(request){
		this.lobby.send('enter', request);
		const reservation = await this.waitFor('preRoom');
		this.roomId = reservation.id;
		this.room = this.open(this.stack.roomPort + Number(reservation.channel) - 1, `${this.sid}&${reservation.channel}&${reservation.id}`);
	}
	async enter(request){
		await this.reserve(request);
		await this.waitFor('connRoom', ({ user }) => user.id == this.id);
		await this.waitFor('room', ({ target }) => target == this.id);
		return this;
	}
	createRoom(options = {}){ return this.enter({ ...ROOM_DEFAULTS, ...options }); }
	joinRoom(id, password = ''){ return this.enter({ id, password }); }
	async close(){
		if(this.room) await this.room.close();
		await this.lobby.close();
	}
}
export function connect(stack, sid = stack.newSession()){
	return new Player(stack, sid).welcome();
}

/** A tiny browser: keeps cookies and does not follow redirects. */
export class Browser {
	constructor(baseUrl){
		this.baseUrl = baseUrl;
		this.cookies = new Map();
	}
	async request(url, { method = 'GET', form, headers = {} } = {}){
		const response = await fetch(this.baseUrl + url, {
			method, redirect: 'manual',
			headers: { ...headers, cookie: [ ...this.cookies ].map((pair) => pair.join('=')).join('; ') },
			body: form && new URLSearchParams(form)
		});
		for(const cookie of response.headers.getSetCookie()){
			const [ , name, value ] = cookie.match(/^([^=]+)=([^;]*)/);
			this.cookies.set(name, value);
		}
		const text = await response.text();
		return { status: response.status, headers: response.headers, location: response.headers.get('location'), text, json: () => JSON.parse(text) };
	}
	get(url, options){ return this.request(url, options); }
	post(url, form = {}){ return this.request(url, { method: 'POST', form }); }
	get sid(){
		const cookie = decodeURIComponent(this.cookies.get('connect.sid') || '');
		return cookie.slice(2).split('.')[0];
	}
}
