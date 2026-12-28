/**
 * Rule the words! KKuTu Online
 * Copyright (C) 2017 JJoriping(op@jjo.kr)
 * 
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 * 
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 * 
 * You should have received a copy of the GNU General Public License
 * along with this program. If not, see <http://www.gnu.org/licenses/>.
 */

/**
 * 볕뉘 수정사항:
 * Login 을 Passport 로 수행하기 위한 수정
 */

import Crypto from 'node:crypto';
import https from 'node:https';
import Path from 'node:path';
import { RedisStore } from 'connect-redis';
import Express from 'express';
import Session from 'express-session';
import passport from 'passport';
import { createClient } from 'redis';
import WS from 'ws';
import GLOBAL from '../sub/global.json' with { type: 'json' };
import * as Const from '../const.js';
import * as JLog from '../sub/jjlog.js';
import * as WebInit from '../sub/webinit.js';
import Secure from '../sub/secure.js';
import { background } from '../sub/collection.js';
import DB from './db.js';
import * as Major from './routes/major.js';
import * as Consume from './routes/consume.js';
import * as Admin from './routes/admin.js';
import * as Login from './routes/login.js';

// Well-known values (legacy defaults, placeholder strings) are treated as unset.
const PUBLIC_SESSION_SECRETS = [ "kkutu", "Your long random session secret Here", "kkutu-test-session-secret-change-me" ];
const SESSION_SECRET_KEY = "KKuTu_SessionSecret";
const SESSION_TTL = 3600 * 12;
const GAME_RECONNECT_DELAY = 5000;

const { page } = WebInit;
const Server = Express();
const RedisClient = createClient({ url: process.env.REDIS_URL });
const gameServers = [];
const dbReady = new Promise((resolve) => { DB.ready = resolve; });

JLog.info("<< KKuTu Web >>");
RedisClient.on('error', (err) => {
	JLog.error(`Error from Redis: ${err}`);
});
Const.MAIN_PORTS.forEach((v, i) => {
	const KEY = process.env['WS_KEY'];
	const protocol = Const.IS_SECURED || Const.WAF ? 'wss' : 'ws';
	
	gameServers[i] = new GameClient(KEY, `${protocol}://${GLOBAL.GAME_SERVER_HOST}:${v}/${KEY}`);
});
dbReady.then(onDBReady);

Server.set('views', Path.join(import.meta.dirname, "views"));
Server.set('view engine', "pug");
// Express 5 no longer parses nested parameters by default.
Server.set('query parser', "extended");
// Behind a local reverse proxy (e.g., nginx), trust X-Forwarded-* headers from loopback.
// This prevents https redirect loops and restores correct client IP/protocol.
Server.set('trust proxy', 'loopback');
Server.use(Express.static(Path.join(import.meta.dirname, "public")));
Server.use(Express.urlencoded({ extended: true }));
Server.use((req, res, next) => {
	// Express 5 leaves the body undefined when there is nothing to parse.
	req.body ??= {};
	next();
});
await RedisClient.connect();
Server.use(Session({
	store: new RedisStore({ client: RedisClient, ttl: SESSION_TTL }),
	secret: await getSessionSecret(),
	resave: false,
	saveUninitialized: true
}));
//볕뉘 수정
Server.use(passport.initialize());
Server.use(passport.session());
Server.use((req, res, next) => {
	if(req.session.passport) {
		delete req.session.passport;
	}
	next();
});
Server.use((req, res, next) => {
	if((Const.IS_SECURED || Const.WAF) && !req.secure) {
		res.redirect(302, `https://${req.hostname}${req.originalUrl}`);
	} else {
		next();
	}
});
//볕뉘 수정 끝
WebInit.init(Server, true);
Major.run(Server, page);
Consume.run(Server, page);
Admin.run(Server, page);
await Login.run(Server, page);

// Show the game screen if a server is selected, otherwise show the portal.
Server.get("/", async (req, res) => {
	const server = req.query.server;

	const $ses = await DB.session.findOne([ '_id', req.session.id ]).run();
	let id = req.session.id;

	if($ses && $ses.profile){
		if(!global.isPublic) $ses.profile.sid = $ses._id;
		req.session.profile = $ses.profile;
		id = $ses.profile.sid;
	}else{
		delete req.session.profile;
	}
	page(req, res, Const.MAIN_PORTS[server] ? "kkutu" : "portal", {
		_page: "kkutu",
		_id: id,
		PORT: Const.MAIN_PORTS[server],
		ROOM_PORT: Const.ROOM_PORTS[server],
		HOST: req.hostname,
		PROTOCOL: Const.IS_SECURED || Const.WAF ? "wss" : "ws",
		MOREMI_PART: Const.MOREMI_PART,
		AVAIL_EQUIP: Const.AVAIL_EQUIP,
		CATEGORIES: Const.CATEGORIES,
		GROUPS: Const.GROUPS,
		MODE: Const.GAME_TYPE,
		RULE: Const.RULE,
		OPTIONS: Const.OPTIONS,
		NICKNAME_LIMIT: GLOBAL.NICKNAME_LIMIT,
		KO_INJEONG: Const.KO_INJEONG,
		EN_INJEONG: Const.EN_INJEONG,
		KO_THEME: Const.KO_THEME,
		EN_THEME: Const.EN_THEME,
		IJP_EXCEPT: Const.IJP_EXCEPT,
		ogImage: "https://kkutu.delzb.app/img/kkutu/logo.png",
		ogURL: "https://kkutu.delzb.app/",
		ogTitle: "글자로 놀자! 끄투 온라인",
		ogDescription: "끝말잇기가 이렇게 박진감 넘치는 게임이었다니!"
	});
});

Server.get("/servers", (req, res) => {
	const list = [];
	const rooms = [];

	gameServers.forEach((v, i) => {
		// list[i] = v.seek + 400; // lol
		list[i] = v.seek;
		rooms[i] = v.rooms;
	});
	res.send({ list, rooms, max: Const.KKUTU_MAX, ports: Const.MAIN_PORTS });
});

Server.get("/legal/:page", (req, res) => {
	// req.params는 URL 디코딩되므로(%2F → /) 다른 경로의 템플릿을 렌더링하지 못하도록 이름을 제한한다.
	if(!/^[\w\- ]+$/.test(req.params.page)) return res.sendStatus(404);
	page(req, res, `legal/${req.params.page}`);
});

// Accept connections only after the DB is ready too.
await dbReady;
Server.listen(Number(GLOBAL.KKT_PORTAL_HTTP_PORT) || 80); // reverse-proxy friendly
if((Const.IS_SECURED || Const.WAF) && !GLOBAL.KKT_PORTAL_BEHIND_PROXY) {
	https.createServer(Secure(), Server).listen(Number(GLOBAL.KKT_PORTAL_HTTPS_PORT) || 443);
}

function onDBReady(){
	setInterval(() => {
		DB.session.remove([ 'createdAt', { $lte: Date.now() - 1000 * SESSION_TTL } ]).send();
	}, 600000);
	setInterval(() => {
		for(const server of gameServers){
			// 연결 중(CONNECTING)인 소켓에 send하면 예외가 발생해 웹 서버가 죽는다.
			if(server.socket && server.socket.readyState == WS.OPEN) server.send('seek');
			else server.seek = server.rooms = undefined;
		}
	}, 4000);
	JLog.success("DB is ready.");
	background(DB.kkutu_shop_desc.find().run().then(WebInit.setShopItems));
}
// Session cookie signing key. Uses KKT_SESSION_SECRET or global.json's SESSION_SECRET.
// If unset, generates a random secret in Redis so all web workers share it and logins persist across restarts.
async function getSessionSecret(){
	const secret = process.env['KKT_SESSION_SECRET'] || GLOBAL.SESSION_SECRET;
	
	if(secret && !PUBLIC_SESSION_SECRETS.includes(secret)) return secret;
	JLog.warn("SESSION_SECRET is not set. Using a random secret kept in Redis.");
	try{
		// Use SETNX followed by GET so that even if multiple workers start concurrently, only the first generated value is used.
		await RedisClient.setNX(SESSION_SECRET_KEY, Crypto.randomBytes(48).toString('hex'));
		const saved = await RedisClient.get(SESSION_SECRET_KEY);
		
		if(!saved) throw new Error("The secret is empty.");
		return saved;
	}catch(err){
		JLog.error(`Failed to load the session secret from Redis: ${err}`);
		return process.exit(1);
	}
}
function GameClient(id, url){
	const my = this;

	my.id = id;
	my.send = function(type, data){
		if(!data) data = {};
		data.type = type;

		if(!my.socket || my.socket.readyState != WS.OPEN) return false;
		try{
			my.socket.send(JSON.stringify(data));
		}catch(e){
			return false;
		}
		return true;
	};
	function connect(){
		const socket = my.socket = new WS(url, {
			perMessageDeflate: false,
			rejectUnauthorized: false,
			headers: { 'x-kkutu-web-key': Const.WEB_SERVER_KEY }
		});

		socket.on('open', () => {
			JLog.info(`Game server #${my.id} connected`);
		});
		socket.on('error', (err) => {
			JLog.warn(`Game server #${my.id} has an error: ${err.toString()}`);
		});
		socket.on('close', (code) => {
			JLog.error(`Game server #${my.id} closed: ${code}`);
			socket.removeAllListeners();
			socket.on('error', () => {});
			if(my.socket === socket) delete my.socket;
			my.seek = my.rooms = undefined;
			// 게임 서버가 재시작되어도 웹 서버를 다시 켜지 않아도 되도록 다시 연결한다.
			setTimeout(connect, GAME_RECONNECT_DELAY);
		});
		socket.on('message', (data) => {
			try{
				data = JSON.parse(data);
			}catch(e){
				return JLog.warn(`Invalid message from game server #${my.id}`);
			}
			switch(data.type){
				case "seek":
					my.seek = data.value;
					my.rooms = data.rooms;
					break;
				case "narrate-friend":
					for(const i in data.list){
						if(gameServers[i]) gameServers[i].send('narrate-friend', { id: data.id, s: data.s, stat: data.stat, list: data.list[i] });
					}
					break;
				default:
			}
		});
	}
	connect();
}
