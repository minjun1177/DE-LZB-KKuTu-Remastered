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

let GUEST_PERMISSION;
import Cluster from 'node:cluster';
import * as Const from '../const.js';
import { background } from '../sub/collection.js';
import * as JLog from '../sub/jjlog.js';
import DiffMatchPatch from 'diff-match-patch';
import { isDeepStrictEqual } from 'node:util';
import { mergeChanges, mergeRecord } from './progress.js';
// Discord Webhook [S]
import GLOBAL from '../sub/global.json' with { type: 'json' };
import * as DCWH from '../sub/dcwh.js';
import * as Classic from './games/classic.js';
import * as Crossword from './games/crossword.js';
import * as Daneo from './games/daneo.js';
import * as Drawing from './games/drawing.js';
import * as Hunmin from './games/hunmin.js';
import * as Jaqwi from './games/jaqwi.js';
import * as Sock from './games/sock.js';
import * as Typing from './games/typing.js';

const KKuTu = {};
export default KKuTu;
const UseDiscordWebhook = GLOBAL.USE_DISCORD_WEBHOOK && GLOBAL.DISCORD_WEBHOOK_URL && GLOBAL.DISCORD_WEBHOOK_URL.startsWith("https://discord.com/api/webhooks/");
// Discord Webhook [E]
let DB;
let SHOP;
let DIC;
let ROOM;
let _rid;
// `RULE[...].rule` in const.js names one of these.
const Rule = { Classic, Crossword, Daneo, Drawing, Hunmin, Jaqwi, Sock, Typing };
let CHAN;
const channel = process.env['CHANNEL'] || 0;

const differ = new DiffMatchPatch();
const GUEST_IMAGE = "/img/kkutu/guest.png";
const MAX_OKG = 18;
const PER_OKG = 600000;
const STROKE_WINDOW = 10000; // ms
const MAX_STROKES_PER_WINDOW = 1200;
const MAX_STROKE_POINTS = 500; // per message
const SAVE_ATTEMPTS = 5;

KKuTu.init = function(_DB, _DIC, _ROOM, _GUEST_PERMISSION, _CHAN){
	DB = _DB;
	DIC = _DIC;
	ROOM = _ROOM;
	GUEST_PERMISSION = _GUEST_PERMISSION;
	CHAN = _CHAN;
	_rid = 100;
	background(loadShop());
	for(const k in Rule) Rule[k].init(DB, DIC);
};
async function loadShop(){
	const $shop = await DB.kkutu_shop.find().run();
	
	SHOP = Object.fromEntries($shop.map((item) => [ item._id, item ]));
}
KKuTu.getUserList = function(){
	const res = {};
	
	for(const i in DIC){
		res[i] = DIC[i].getData();
	}
	
	return res;
};
KKuTu.getRoomList = function(){
	const res = {};
	
	for(const i in ROOM){
		res[i] = ROOM[i].getData();
	}
	
	return res;
};
/** Counts for the portal. `players` are the people playing, without robots and spectators. */
KKuTu.getRoomStats = function(){
	const stats = { waiting: 0, gaming: 0, players: 0 };
	
	for(const i in ROOM){
		const { gaming, game, players } = ROOM[i];
		
		if(!gaming){
			stats.waiting++;
			continue;
		}
		stats.gaming++;
		stats.players += (game.seq || []).filter((id) => typeof id == 'string' && players.includes(id)).length;
	}
	return stats;
};
KKuTu.narrate = function(list, type, data){
	list.forEach((v) => {
		if(DIC[v]) DIC[v].send(type, data);
	});
};
KKuTu.publish = function(type, data, _room){
	if(Cluster.isPrimary){
		for(const i in DIC){
			DIC[i].send(type, data);
		}
	}else if(Cluster.isWorker){
		if(type == "room") process.send({ type: "room-publish", data, password: _room });
		else for(const i in DIC){
			DIC[i].send(type, data);
		}
	}
};
KKuTu.Robot = function(target, place, level){
	const my = this;
	
	my.id = target + place + Math.floor(Math.random() * 1000000000);
	my.robot = true;
	my.game = {};
	my.data = {};
	my.place = place;
	my.target = target;
	my.equip = { robot: true };
	
	my.getData = function(){
		return {
			id: my.id,
			robot: true,
			game: my.game,
			data: my.data,
			place: my.place,
			target,
			equip: my.equip,
			level: my.level,
			ready: true
		};
	};
	my.setLevel = function(level){
		my.level = level;
		my.data.score = Math.pow(10, level + 2);
	};
	my.setTeam = function(team){
		my.game.team = team;
	};
	my.send = function(){};
	my.obtain = function(){};
	my.invokeWordPiece = function(text, coef){};
	my.publish = function(type, data, noBlock){
		if(my.target == null){
			for(const i in DIC){
				if(DIC[i].place == place) DIC[i].send(type, data);
			}
		}else if(DIC[my.target]){
			DIC[my.target].send(type, data);
		}
	};
	my.chat = function(msg, code){
		my.publish('chat', { value: msg });
	};
	my.setLevel(level);
	my.setTeam(0);
};
KKuTu.Data = function(data){
	let j;
	
	if(!data) data = {};
	
	this.score = data.score || 0;
	this.playTime = data.playTime || 0;
	this.connectDate = data.connectDate || 0;
	this.enhance = data.enhance || {};
	this.record = {};
	for(const i in Const.GAME_TYPE){
		this.record[j = Const.GAME_TYPE[i]] = data.record ? (data.record[Const.GAME_TYPE[i]] || [0, 0, 0, 0]) : [0, 0, 0, 0];
		if(!this.record[j][3]) this.record[j][3] = 0;
	}
	// 전, 승, 점수
};
KKuTu.WebServer = function(socket){
	const my = this;
	
	my.socket = socket;
	
	my.send = function(type, data){
		const r = data || {};
		
		r.type = type;
		
		if(socket.readyState == 1) socket.send(JSON.stringify(r));
	};
	my.onWebServerMessage = function(msg){
		try{ msg = JSON.parse(msg); }catch(e){ return; }
		
		switch(msg.type){
			case 'seek':
				my.send('seek', { value: Object.keys(DIC).length, rooms: KKuTu.getRoomStats() });
				break;
			case 'narrate-friend':
				KKuTu.narrate(msg.list, 'friend', { id: msg.id, s: msg.s, stat: msg.stat });
				break;
			default:
		}
	};
	socket.on('message', my.onWebServerMessage);
};
KKuTu.Client = function(socket, profile, sid){
	const my = this;
	
	if(profile){
		my.id = profile.id;
		my.profile = profile;
		delete my.profile.token;
		delete my.profile.sid;
	}else{
		my.id = `guest__${sid}`;
		my.guest = true;
		my.profile = {
			id: sid,
			title: getGuestName(sid),
			image: GUEST_IMAGE
		};
	}
	my.nickname = my.profile.title || my.profile.name;
	my.socket = socket;
	my.place = 0;
	my.team = 0;
	my.ready = false;
	my.game = {};
	
	my.subPlace = 0;
	my.error = false;
	my.blocked = false;
	my.spam = 0;
	my._pub = new Date();
	
	if(Cluster.isPrimary){
		my.onOKG = function(time){
			// ?? 이럴 일이 없어야 한다.
		};
	}else{
		my.onOKG = function(time){
			const d = (new Date()).getDate();
			
			if(my.guest) return;
			if(d != my.data.connectDate){
				my.data.connectDate = d;
				my.data.playTime = 0;
				my.okgCount = 0;
			}
			my.data.playTime += time;
			
			while(my.data.playTime >= PER_OKG * (my.okgCount + 1)){
				if(my.okgCount >= MAX_OKG) return;
				my.okgCount++;
			}
			my.send('okg', { time: my.data.playTime, count: my.okgCount });
			// process.send({ type: 'okg', id: my.id, time: time });
		};
	}
	my._lastHeartbeat = Date.now(); // TNX to https://github.com/kitt3n69420/KKuTu
	function sendHeartbeatReq(){
		if (socket.readyState === 1) {
			socket.send(JSON.stringify({ type: 'heartbeat', req: 1, t: Date.now(), rtt: my._pingLatency }));
		}
	}
	sendHeartbeatReq();
	// _lastHeartbeat(마지막 응답 시각)과 타이머 핸들을 분리해야 연결이 끊겼을 때 타이머를 해제할 수 있다.
	my._heartbeatTimer = setInterval(sendHeartbeatReq, 30000); // 30초마다 하트비트 전송
	socket.on('close', (code) => {
		clearInterval(my._heartbeatTimer);
		if(ROOM[my.place]) ROOM[my.place].go(my);
		if(my.subPlace) my.pracRoom.go(my);
		KKuTu.onClientClosed(my, code);
	});
	socket.on('message', (msg) => {
		let data;
		if(!my) return;
		if(!msg) return;
		if(typeof msg !== "string") msg = String(msg);
		try{ data = JSON.parse(msg); }catch(e){ data = { error: 400 }; }
		if(!data || typeof data !== "object" || Array.isArray(data)) data = { error: 400 };
		if(data.type == "heartbeat"){
			KKuTu.onClientMessage(my, data);
			return;
		}
		// JLog.log(`Chan @${channel} Msg #${my.id}: ${msg}`);
		JLog.log(`Chan @${channel} Msg #${my.id}: ${
			data.type == 'drawingCanvas'
				? JSON.stringify({ type: data.type, diffed: data.diffed })
				: (data.type == 'drawingStroke'
					? JSON.stringify({ type: data.type, phase: data.phase })
					: msg)
		}`);
		if(data.type == "talk" && !data.relay && UseDiscordWebhook && !my.admin){ // dcwh
			try{
				DCWH.SendWebhookOnTalk(my.profile, data.value, my.place, my.robot);
			}catch(error){
				JLog.warn(`Failed to send Discord webhook on talk: ${error}`);
			}
		}
		if(Cluster.isWorker) process.send({ type: "tail-report", id: my.id, chan: channel, place: my.place, msg: data.error ? msg : data });
		
		// An uncaught error ends the room server and every room on it, so one bad message must not cause it.
		try{
			KKuTu.onClientMessage(my, data);
		}catch(err){
			JLog.error(`Error on the message '${data.type}' from #${my.id}: ${err.stack}`);
		}
	});
	my.drawingCanvas = function(msg) {
		const $room = ROOM[my.place];

		if(!$room) return;
		if(!$room.gaming) return;
		if($room.rule.rule != 'Drawing') return;

		$room.drawingCanvas(msg, my.id);
	};
	my.drawingStroke = function(msg) {
		const $room = ROOM[my.place];

		if(!$room) return;
		if(!$room.gaming) return;
		if($room.rule.rule != 'Drawing') return;

		$room.drawingStroke(msg, my.id);
	};
	my.canvasNotValid = function(msg) {
		const $room = ROOM[my.place];

		if(!$room) return;
		if(!$room.gaming) return;
		if($room.rule.rule != 'Drawing') return;

		my.send('drawCanvas', { diffed: false, data: $room.fullImageString })
	};
	my.getData = function(gaming){
		const o = {
			id: my.id,
			guest: my.guest,
			game: {
				ready: my.ready,
				form: my.form,
				team: my.team,
				practice: my.subPlace,
				score: my.game.score,
				item: my.game.item
			}
		};
		if(!gaming){
			o.profile = my.profile;
			o.nickname = my.nickname;
			o.exordial = my.exordial;
			o.place = my.place;
			o.data = my.data;
			o.money = my.money;
			o.equip = my.equip;
		}
		return o;
	};
	my.updateProfile = function(data){
		if(data.nickname) my.nickname = my.profile.title = my.profile.name = DIC[data.id].nickname = DIC[data.id].profile.title = DIC[data.id].profile.name = data.nickname;
		if(data.exordial) my.exordial = DIC[data.id].exordial = data.exordial;
	};
	my.send = function(type, data){
		const r = data || {};
		
		r.type = type;
		
		if(socket.readyState == 1) socket.send(JSON.stringify(r));
	};
	my.sendError = function(code, msg){
		my.send('error', { code, message: msg });
	};
	my.publish = function(type, data, noBlock){
		const now = new Date(), st = now - my._pub;
		
		if(st <= Const.SPAM_ADD_DELAY) my.spam++;
		else if(st >= Const.SPAM_CLEAR_DELAY) my.spam = 0;
		if(my.spam >= Const.SPAM_LIMIT){
			if(!my.blocked) my.numSpam = 0;
			my.blocked = true;
		}
		if(!noBlock){
			my._pub = now;
			if(my.blocked){
				if(st < Const.BLOCKED_LENGTH){
					if(++my.numSpam >= Const.KICK_BY_SPAM){
						if(Cluster.isWorker) process.send({ type: "kick", target: my.id });
						return my.socket.close();
					}
					return my.send('blocked');
				}else my.blocked = false;
			}
		}
		data.profile = my.profile;
		if(my.subPlace && type != 'chat') my.send(type, data);
		else for(const i in DIC){
			if(DIC[i].place == my.place) DIC[i].send(type, data);
		}
		if(Cluster.isWorker && type == 'user') process.send({ type: "user-publish", data });
	};
	my.chat = function(msg, code){
		if(my.noChat) return my.send('chat', { notice: true, code: 443 });
		my.publish('chat', { value: msg, notice: code ? true : false, code });
	};
	my.checkExpire = function(){
		let now = new Date();
		const d = now.getDate();
		const expired = [];
		
		now = now.getTime() * 0.001;
		if(d != my.data.connectDate){
			my.data.connectDate = d;
			my.data.playTime = 0;
		}
		for(const i in my.box){
			if(!my.box[i]){
				delete my.box[i];
				continue;
			}
			if(!my.box[i].expire) continue;
			if(my.box[i].expire < now){
				let gr = SHOP[i].group;
				
				if(gr.substr(0, 3) == "BDG") gr = "BDG";
				if(my.equip[gr] == i) delete my.equip[gr];
				delete my.box[i];
				expired.push(i);
			}
		}
		if(expired.length){
			my.send('expired', { list: expired });
			my.flush();
		}
	};
	/** Loads the stored data and resolves whether the client may join: `{ result, black, blockedUntil }` */
	my.refresh = () => background(refresh());
	async function refresh(){
		if(my.guest){
			my.equip = {};
			my.enhance = {};
			my.data = new KKuTu.Data();
			my.data.enhance = {};
			my.money = 0;
			my.friends = {};
			
			return { result: 200 };
		}
		let $user = await DB.users.findOne([ '_id', my.id ]).run();
		const first = !$user;
		let black = first ? "" : $user.black;
		/* Enhanced User Block System [S] */
		const blockedUntil = (first || !$user.blockedUntil) ? null : $user.blockedUntil;
		/* Enhanced User Block System [E] */
		
		if(first) $user = { nickname: my.nickname, money: 0 };
		if(black == "null") black = false;
		if(black == "chat"){
			black = false;
			my.noChat = true;
		}
		my.nickname = $user.nickname;
		my.exordial = $user.exordial || "";
		my.equip = $user.equip || {};
		my.box = $user.box || {};
		my.data = new KKuTu.Data($user.kkutu);
		my.enhance = my.data.enhance || {};
		my.money = Number($user.money);
		my.friends = $user.friends || {};
		loaded = getProgress();
		if(first){
			DB.users.upsert([ '_id', my.id ]).set([ 'money', my.money ], [ 'kkutu', my.data ]).send();
			background(DB.redis.putGlobal(my.id, my.data.score));
			DB.users.update([ '_id', my.id ]).set([ 'nickname', my.nickname || "별명 미지정" ]).send();
			// TODO: 처리
			if(!my.nickname) JLog.warn(`OAuth로부터 별명을 받아오지 못한 유저가 있습니다. #${my.id}`);
		}else{
			my.checkExpire();
			my.okgCount = Math.floor((my.data.playTime || 0) / PER_OKG);
		}
		/* Enhanced User Block System [S] */
		if(black) return blockedUntil ? { result: 444, black, blockedUntil } : { result: 444, black };
		/* Enhanced User Block System [E] */
		if(Cluster.isPrimary && $user.server) return { result: 409, black: $user.server };
		return { result: 200 };
	}
	// The stored progress that the current one is based on, and the last save, which the next one waits for.
	let loaded;
	let saving = Promise.resolve();
	const getProgress = () => structuredClone({ money: my.money, kkutu: { ...my.data }, box: my.box, equip: my.equip });
	/** Stores what changed since the data was loaded and resolves `{ id, prev, money }`; `prev` is the ranking before the change. */
	my.flush = () => {
		if(my.guest) return Promise.resolve({ id: my.id, prev: 0, money: my.money });
		const from = loaded;
		const to = loaded = getProgress();
		const saved = saving.then(() => save(from, to));
		
		saving = saved.catch(() => {
			// Keep the changes for the next save.
			if(loaded === to) loaded = from;
		});
		return background(saved);
	};
	async function save(from, to){
		const { money, score } = await saveChanges(from, to);
		const prev = await DB.redis.getGlobal(my.id);
		
		// Show what was bought or refunded in the meantime.
		if(loaded === to){
			my.money += money - to.money;
			loaded.money = money;
		}
		await DB.redis.putGlobal(my.id, score);
		JLog.log(`FLUSHED [${my.id}] PTS=${score} MNY=${money}`);
		return { id: my.id, prev, money };
	}
	async function saveChanges(from, to){
		for(let i=0; i<SAVE_ATTEMPTS; i++){
			const $user = await DB.users.findOne([ '_id', my.id ]).limit([ 'money', true ], [ 'kkutu', true ], [ 'box', true ], [ 'equip', true ]).run();
			if(!$user) break;
			const money = mergeChanges(Number($user.money), from.money, to.money);
			const kkutu = mergeRecord(new KKuTu.Data($user.kkutu), from.kkutu, to.kkutu);
			// Like the web server, store only if nobody changed the money since it was read.
			const { rowCount } = await DB.users.update([ '_id', my.id ], [ 'money', $user.money ]).set(
				[ 'money', money ],
				[ 'kkutu', kkutu ],
				...[ 'box', 'equip' ].map((key) => !isDeepStrictEqual(from[key], to[key]) && [ key, mergeChanges($user[key] ?? {}, from[key], to[key]) ])
			).run();
			
			if(rowCount) return { money, score: kkutu.score };
		}
		JLog.error(`Failed to store the progress of #${my.id}`);
		return { money: to.money, score: to.kkutu.score };
	}
	my.saveFriends = () => DB.users.update([ '_id', my.id ]).set([ 'friends', my.friends ]).send();
	my.invokeWordPiece = function(text, coef){
		if(!my.game.wpc) return;
		
		if(Math.random() <= 0.04 * coef){
			const v = text.charAt(Math.floor(Math.random() * text.length));
			if(!v.match(/[a-z가-힣]/)) return;
			my.game.wpc.push(v);
		}
	};
	my.enter = function(room, spec, pass){
		let $room;
		
		if(my.place){
			my.send('roomStuck');
			JLog.warn(`Enter the room ${room.id} in the place ${my.place} by ${my.id}!`);
			return;
		}else if(room.id){
			// 이미 있는 방에 들어가기... 여기서 유효성을 검사한다.
			$room = ROOM[room.id];
			
			if(!$room){
				if(Cluster.isPrimary){
					for(const i in CHAN) CHAN[i].send({ type: "room-invalid", room });
				}else{
					process.send({ type: "room-invalid", room });
				}
				return my.sendError(430, room.id);
			}
			if(!spec){
				if($room.gaming){
					return my.send('error', { code: 416, target: $room.id });
				}else if(my.guest) if(!GUEST_PERMISSION.enter){
					return my.sendError(401);
				}
			}
			if($room.players.length >= $room.limit + (spec ? Const.MAX_OBSERVER : 0)){
				return my.sendError(429);
			}
			if($room.players.indexOf(my.id) != -1){
				return my.sendError(409);
			}
			if(Cluster.isPrimary){
				if(!CHAN[$room.channel]) return my.sendError(430, room.id);
				my.send('preRoom', { id: $room.id, pw: room.password, channel: $room.channel });
				CHAN[$room.channel].send({ type: "room-reserve", session: sid, room, spec, pass });
				
				$room = undefined;
			}else{
				if(!pass && $room){
					if($room.kicked.indexOf(my.id) != -1){
						return my.sendError(406);
					}
					if($room.password != room.password && $room.password){
						return my.sendError(403);
					}
				}
			}
		}else if(my.guest && !GUEST_PERMISSION.enter){
			my.sendError(401);
		}else{
			// 새 방 만들어 들어가기
			/*
				1. 마스터가 ID와 채널을 클라이언트로 보낸다.
				2. 클라이언트가 그 채널 일꾼으로 접속한다.
				3. 일꾼이 만든다.
				4. 일꾼이 만들었다고 마스터에게 알린다.
				5. 마스터가 방 정보를 반영한다.
			*/
			if(Cluster.isPrimary){
				const av = getFreeChannel();
				
				if(!CHAN[av]) return my.sendError(430);
				room.id = _rid;
				room._create = true;
				my.send('preRoom', { id: _rid, channel: av });
				CHAN[av].send({ type: "room-reserve", create: true, session: sid, room });
				
				do{
					if(++_rid > 999) _rid = 100;
				}while(ROOM[_rid]);
			}else{
				if(room._id){
					room.id = room._id;
					delete room._id;
				}
				if(my.place != 0){
					my.sendError(409);
				}
				$room = new KKuTu.Room(room, getFreeChannel());
				
				process.send({ type: "room-new", target: my.id, room: $room.getData() });
				ROOM[$room.id] = $room;
				spec = false;
			}
		}
		if($room){
			if(spec) $room.spectate(my, room.password);
			else $room.come(my, room.password, pass);
		}
	};
	my.leave = function(kickVote){
		const $room = ROOM[my.place];
		
		if(my.subPlace){
			my.pracRoom.go(my);
			if($room) my.send('room', { target: my.id, room: $room.getData() });
			my.publish('user', my.getData());
			if(!kickVote) return;
		}
		if($room) $room.go(my, kickVote);
	};
	my.setForm = function(mode){
		const $room = ROOM[my.place];
		
		if(!$room) return;
		
		my.form = mode;
		my.ready = false;
		my.publish('user', my.getData());
	};
	my.setTeam = function(team){
		my.team = team;
		my.publish('user', my.getData());
	};
	my.kick = function(target, kickVote){
		const $room = ROOM[my.place];
		
		if(!$room) return;
		let len = $room.players.length;
		
		if(target == null){ // 로봇 (이 경우 kickVote는 로봇의 식별자)
			$room.removeAI(kickVote);
			return;
		}
		for(const i in $room.players){
			if($room.players[i].robot) len--;
		}
		if(len < 4) kickVote = { target, Y: 1, N: 0 };
		if(kickVote){
			$room.kicked.push(target);
			$room.kickVote = null;
			if(DIC[target]) DIC[target].leave(kickVote);
		}else{
			$room.kickVote = { target, Y: 1, N: 0, list: [] };
			for(const i in $room.players){
				const $c = DIC[$room.players[i]];
				if(!$c) continue;
				if($c.id == $room.master) continue;
				
				$c.kickTimer = setTimeout($c.kickVote, 10000, $c, true);
			}
			my.publish('kickVote', $room.kickVote, true);
		}
	};
	my.kickVote = function(client, agree){
		const $room = ROOM[client.place];
		
		if(!$room) return;
		
		const $m = DIC[$room.master];
		if($room.kickVote){
			$room.kickVote[agree ? 'Y' : 'N']++;
			if($room.kickVote.list.push(client.id) >= $room.players.length - 2){
				if($room.gaming) return;
				
				if($m){
					if($room.kickVote.Y >= $room.kickVote.N) $m.kick($room.kickVote.target, $room.kickVote);
					else $m.publish('kickDeny', { target: $room.kickVote.target, Y: $room.kickVote.Y, N: $room.kickVote.N }, true);
				}
				
				$room.kickVote = null;
			}
		}
		clearTimeout(client.kickTimer);
	};
	my.toggle = function(){
		const $room = ROOM[my.place];
		
		if(!$room) return;
		if($room.master == my.id) return;
		if(my.form != "J") return;
		
		my.ready = !my.ready;
		my.publish('user', my.getData());
	};
	my.start = function(){
		const $room = ROOM[my.place];
		
		if(!$room) return;
		if($room.master != my.id) return;
		if($room.players.length < 2) return my.sendError(411);
		
		$room.ready();
	};
	my.practice = function(level){
		const $room = ROOM[my.place];
		let pr;
		
		if(!$room) return;
		if(my.subPlace) return;
		if(my.form != "J") return;
		
		my.team = 0;
		my.ready = false;
		const ud = my.getData();
		my.pracRoom = new KKuTu.Room($room.getData());
		my.pracRoom.id = $room.id + 1000;
		ud.game.practice = my.pracRoom.id;
		if((pr = $room.preReady())) return my.sendError(pr);
		my.publish('user', ud);
		my.pracRoom.time /= my.pracRoom.rule.time;
		my.pracRoom.limit = 1;
		my.pracRoom.password = "";
		my.pracRoom.practice = true;
		my.subPlace = my.pracRoom.id;
		my.pracRoom.come(my);
		my.pracRoom.start(level);
		my.pracRoom.game.hum = 1;
	};
	my.setRoom = function(room){
		const $room = ROOM[my.place];
		
		if($room){
			if(!$room.gaming){
				if($room.master == my.id){
					$room.set(room);
					KKuTu.publish('room', { target: my.id, room: $room.getData(), modify: true }, room.password);
					// if(Cluster.isWorker) process.send({
					// 	type: "room-setting",
					// 	data: { target: my.id, room: $room.getData(), modify: true }
					// });
					if(UseDiscordWebhook && !my.admin){ // dcwh
						try{
							DCWH.SendWebhookOnRoomsetting($room.id, $room.password, $room.mode, $room.opts);
						}catch(error){
							JLog.warn(`Failed to send Discord webhook on room-setting: ${error}`);
						}
					} // 현재 모드, 특수규칙 JSON확인 안됨 - 해결
				}else{
					my.sendError(400);
				}
			}
		}else{
			my.sendError(400);
		}
	};
	my.applyEquipOptions = function(rw){
		const pm = rw.playTime / 60000;
		
		rw._score = Math.round(rw.score);
		rw._money = Math.round(rw.money);
		rw._blog = [];
		my.checkExpire();
		for(const i in my.equip){
			const $obj = SHOP[my.equip[i]];
			const exOpt = ((my.enhance || {})[my.equip[i]]) || {};
			if(!$obj) continue;
			if(!$obj.options) continue;
			for(const j in $obj.options){
				if(j == "gif") continue;
				const optValue = Number($obj.options[j] || 0) + Number(exOpt[j] || 0);
				if(j == "gEXP") rw.score += rw._score * optValue;
				else if(j == "hEXP") rw.score += optValue * pm;
				else if(j == "gMNY") rw.money += rw._money * optValue;
				else if(j == "hMNY") rw.money += optValue * pm;
				else continue;
				rw._blog.push(`q${j}${optValue}`);
			}
		}
		if(rw.together && my.okgCount > 0){
			const i = 0.05 * my.okgCount;
			const j = 0.05 * my.okgCount;
			
			rw.score += rw._score * i;
			rw.money += rw._money * j;
			rw._blog.push(`kgEXP${i}`);
			rw._blog.push(`kgMNY${j}`);
		}
		rw.score = Math.round(rw.score);
		rw.money = Math.round(rw.money);
	};
	my.obtain = function(k, q, flush){
		if(my.guest) return;
		if(my.box[k]) my.box[k] += q;
		else my.box[k] = q;
		
		my.send('obtain', { key: k, q });
		if(flush) my.flush();
	};
	my.addFriend = function(id){
		const fd = DIC[id];
		
		if(!fd) return;
		my.friends[id] = fd.profile.title || fd.profile.name;
		my.saveFriends();
		my.send('friendEdit', { friends: my.friends });
	};
	async function removeMeFrom(id){
		const $doc = await DB.users.findOne([ '_id', id ]).limit([ 'friends', true ]).run();
		
		if(!$doc) return;
		delete $doc.friends[my.id];
		await DB.users.update([ '_id', id ]).set([ 'friends', $doc.friends ]).run();
	}
	my.removeFriend = function(id){
		background(removeMeFrom(id));
		delete my.friends[id];
		my.saveFriends();
		my.send('friendEdit', { friends: my.friends });
	};
};
KKuTu.Room = function(room, channel){
	const my = this;
	
	my.id = room.id || _rid;
	my.channel = channel;
	my.opts = {};
	my.master = null;
	my.tail = [];
	my.players = [];
	my.kicked = [];
	my.kickVote = null;
	
	my.gaming = false;
	my.game = {};
	
	my.getData = function(){
		const readies = {};
		const pls = [];
		const seq = my.game.seq ? my.game.seq.map(filterRobot) : [];
		let o;
		
		for(const i in my.players){
			if((o = DIC[my.players[i]])){
				readies[my.players[i]] = {
					r: o.ready || o.game.ready,
					f: o.form || o.game.form,
					t: o.team || o.game.team
				};
			}
			pls.push(filterRobot(my.players[i]));
		}
		return {
			id: my.id,
			channel: my.channel,
			title: my.title,
			password: my.password ? true : false,
			limit: my.limit,
			mode: my.mode,
			round: my.round,
			time: my.time,
			master: my.master,
			players: pls,
			readies,
			gaming: my.gaming,
			game: {
				round: my.game.round,
				turn: my.game.turn,
				seq,
				title: my.game.title,
				mission: my.game.mission
			},
			practice: my.practice ? true : false,
			opts: my.opts
		};
	};
	my.addAI = function(caller){
		if(my.players.length >= my.limit){
			return caller.sendError(429);
		}
		if(my.gaming){
			return caller.send('error', { code: 416, target: my.id });
		}
		if(!my.rule.ai){
			return caller.sendError(415);
		}
		my.players.push(new KKuTu.Robot(null, my.id, 2));
		my.export();
	};
	my.setAI = function(target, level, team){
		for(const i in my.players){
			if(!my.players[i]) continue;
			if(!my.players[i].robot) continue;
			if(my.players[i].id == target){
				my.players[i].setLevel(level);
				my.players[i].setTeam(team);
				my.export();
				return true;
			}
		}
		return false;
	};
	my.removeAI = function(target, noEx){
		for(const i in my.players){
			if(!my.players[i]) continue;
			if(!my.players[i].robot) continue;
			if(!target || my.players[i].id == target){
				if(my.gaming){
					const j = my.game.seq.indexOf(my.players[i]);
					if(j != -1) my.game.seq.splice(j, 1);
				}
				my.players.splice(i, 1);
				if(!noEx) my.export();
				return true;
			}
		}
		return false;
	};
	my.come = function(client){
		if(!my.practice) client.place = my.id;
		
		if(my.players.push(client.id) == 1){
			my.master = client.id;
		}
		if(Cluster.isWorker){
			client.ready = false;
			client.team = 0;
			client.cameWhenGaming = false;
			client.form = "J";
			
			if(!my.practice){
				process.send({ type: "room-come", target: client.id, id: my.id });
				// process.send({ type: "room-join", data: { id: my.id, target: client.id, spectate: false } });
				if(UseDiscordWebhook && !client.admin){ // dcwh
					try{
						DCWH.SendWebhookOnRoomJoin(my.id, client.id, my.password);
					}catch(error){
						JLog.warn(`Failed to send Discord webhook on room-join: ${error}`);
					}
				}
			} 
			my.export(client.id);
		}
	};
	my.spectate = function(client, password){
		if(!my.practice) client.place = my.id;
		const len = my.players.push(client.id);
		
		if(Cluster.isWorker){
			client.ready = false;
			client.team = 0;
			client.cameWhenGaming = true;
			client.form = (len > my.limit) ? "O" : "S";
			
			process.send({ type: "room-spectate", target: client.id, id: my.id, pw: password });
			process.send({ type: "room-join", data: { id: my.id, target: client.id, spectate: true } });
			if(UseDiscordWebhook && !client.admin){ // dcwh
				try{
					DCWH.SendWebhookOnRoomJoin(my.id, client.id, my.password);
				}catch(error){
					JLog.warn(`Failed to send Discord webhook on room-join (spectate): ${error}`);
				}
			}
			my.export(client.id, false, true);
		}
	};
	my.go = function(client, kickVote){
		let x = my.players.indexOf(client.id);
		const prevPlace = client.place;
		
		if(x == -1){
			client.place = 0;
			if(my.players.length < 1) delete ROOM[my.id];
			return client.sendError(409);
		}
		my.players.splice(x, 1);
		client.game = {};
		if(client.id == my.master){
			while(my.removeAI(false, true));
			my.master = my.players[0];
		}
		if(DIC[my.master]){
			DIC[my.master].ready = false;
			if(my.gaming){
				x = my.game.seq.indexOf(client.id);
				if(x != -1){
					if(my.game.seq.length <= 2){
						my.game.seq.splice(x, 1);
						my.roundEnd();
					}else{
						const me = my.game.turn == x;
						if(me && my.rule.ewq){
							clearTimeout(my.game._rrt);
							my.game.loading = false;
							if(Cluster.isWorker) my.turnEnd();
						}
						my.game.seq.splice(x, 1);
						if(my.game.turn > x){
							my.game.turn--;
							if(my.game.turn < 0) my.game.turn = my.game.seq.length - 1;
						}
						if(my.game.turn >= my.game.seq.length) my.game.turn = 0;
					}
				}
			}
		}else{
			if(my.gaming){
				my.interrupt();
				my.game.late = true;
				my.gaming = false;
				my.game = {};
			}
			delete ROOM[my.id];
		}
		if(my.practice){
			clearTimeout(my.game.turnTimer);
			client.subPlace = 0;
		}else client.place = 0;
		
		if(Cluster.isWorker){
			if(!my.practice){
				const isRoomRemoved = !Object.hasOwn(ROOM, my.id);
				client.socket.close();
				process.send({ type: "room-go", target: client.id, id: my.id, removed: isRoomRemoved });
				// process.send({ type: "room-leave", data: { id: my.id, target: client.id, removed: isRoomRemoved } });
				if(UseDiscordWebhook && !client.admin){ // dcwh
					try{
						DCWH.SendWebhookOnRoomLeave(my.id, client.id, isRoomRemoved);
					}catch(error){
						JLog.warn(`Failed to send Discord webhook on room-leave: ${error}`);
					}
				}
				if(isRoomRemoved && UseDiscordWebhook && !client.admin){
					try{
						DCWH.SendWebhookOnDeleteRoom(my.id, prevPlace);
					}catch(error){
						JLog.warn(`Failed to send Discord webhook on delete room: ${error}`);
					}
				}
			}
			my.export(client.id, kickVote);
		}
	};
	my.set = function(room){
		my.title = room.title;
		my.password = room.password;
		my.limit = Math.max(Math.min(8, my.players.length), Math.round(room.limit));
		my.mode = room.mode;
		my.rule = Const.getRule(room.mode);
		my.round = Math.round(room.round);
		my.time = room.time * my.rule.time;
		if(room.opts && my.opts){
			for(const i in Const.OPTIONS){
				const k = Const.OPTIONS[i].name.toLowerCase();
				my.opts[k] = room.opts[k] && my.rule.opts.includes(i);
			}
			if(my.rule.opts.includes("ijp")){
				const ij = Const[`${my.rule.lang.toUpperCase()}_IJP`];
				my.opts.injpick = (Array.isArray(room.opts.injpick) ? room.opts.injpick : []).filter((item) => ij.includes(item));
			}else my.opts.injpick = [];
		}
		if(!my.rule.ai){
			while(my.removeAI(false, true));
		}
		for(const i in my.players){
			if(DIC[my.players[i]]) DIC[my.players[i]].ready = false;
		}
	};
	my.preReady = function(teams){
		let j;
		let t = 0;
		let l = 0;
		const avTeam = [];
		
		// 팀 검사
		if(teams){
			if(teams[0].length){
				if(teams[1].length > 1 || teams[2].length > 1 || teams[3].length > 1 || teams[4].length > 1) return 418;
			}else{
				for(let i=1; i<5; i++){
					if((j = teams[i].length)){
						if(t){
							if(t != j) return 418;
						}else t = j;
						l++;
						avTeam.push(i);
					}
				}
				if(l < 2) return 418;
				my._avTeam = shuffle(avTeam);
			}
		}
		// 인정픽 검사
		if(!my.rule) return 400;
		if(my.rule.opts.includes("ijp")){
			if(!my.opts.injpick) return 400;
			if(!my.opts.injpick.length) return 413;
			if(!my.opts.injpick.every((item) => !Const.IJP_EXCEPT.includes(item))) return 414;
		}
		return false;
	};
	my.drawingCanvas = function(msg, userid) { //msg -> Message, userid -> sender ID
		if(my.game.painter == userid) { // verify this data sended by painter
			let diffed = true;

			// { type: "drawingCanvas", diffed: Boolean, data: String }
			if (msg.diffed) {
				try {
					const diff = differ.patch_fromText(msg.data);
					const diffResult = differ.patch_apply(diff, my.game.fullImageString);

					if(Array.isArray(diffResult[1]) && diffResult[1].every((v) => v === true)) {
						my.game.fullImageString = diffResult[0];
					} else {
						my.byMaster('diffNotValid', {}, true);
						return;
					}
				} catch (e) {
					my.byMaster('diffNotValid', {}, true);
					return;
				}
			} else {
				my.game.fullImageString = msg.data;
				diffed = false;
			}

			my.byMaster('drawCanvas', { diffed, data: msg.data }, true);
		}
	};
	my.drawingStroke = function(msg, userid) { //msg -> Message, userid -> sender ID
		if(my.game.painter != userid) return;
		if(!msg) return;

		const phase = msg.phase;
		if([ 'start', 'move', 'end', 'clear' ].indexOf(phase) == -1) return;

		// A slow connection delivers many messages at once. Dropping one of them would
		// change the picture, so only a long flood is limited, not a short burst.
		const sender = DIC[userid];
		if(sender){
			const now = Date.now();
			if(!sender._strokeWindowAt || now - sender._strokeWindowAt >= STROKE_WINDOW){
				sender._strokeWindowAt = now;
				sender._strokeWindowCount = 0;
			}
			if(++sender._strokeWindowCount > MAX_STROKES_PER_WINDOW) return;
		}

		if(phase == 'clear'){
			my.game.fullImageString = "";
			my.byMaster('drawStroke', { phase: 'clear' }, true);
			return;
		}
		if(!Array.isArray(msg.points)) return;

		const payload = {
			phase,
			points: msg.points.slice(0, MAX_STROKE_POINTS)
				.filter((point) => Array.isArray(point) && Number.isFinite(point[0]) && Number.isFinite(point[1]))
				.map(([ x, y ]) => [ x, y ])
		};
		if(phase == 'start'){
			if(!payload.points.length) return;
			payload.color = (typeof msg.color == 'string' && msg.color) ? msg.color.slice(0, 24) : "#000000";
			payload.width = Number.isFinite(msg.width) ? Math.max(1, Math.min(60, msg.width)) : 1;
		}

		for(const i in DIC){
			if(DIC[i].place == my.id && i != userid) DIC[i].send('drawStroke', payload);
		}
	};
	my.ready = function(){
		let i;
		let all = true;
		let len = 0;
		const teams = [ [], [], [], [], [] ];
		
		for(i in my.players){
			if(my.players[i].robot){
				len++;
				teams[my.players[i].game.team].push(my.players[i]);
				continue;
			}
			if(!DIC[my.players[i]]) continue;
			if(DIC[my.players[i]].form == "S") continue;
			
			len++;
			teams[DIC[my.players[i]].team].push(my.players[i]);
			
			if(my.players[i] == my.master) continue;
			if(!DIC[my.players[i]].ready){
				all = false;
				break;
			}
		}
		if(!DIC[my.master]) return;
		if(len < 2) return DIC[my.master].sendError(411);
		if((i = my.preReady(teams))) return DIC[my.master].sendError(i);
		if(all){
			my._teams = teams;
			my.start();
		}else DIC[my.master].sendError(412);
	};
	async function prepareGame(){
		my.game.title = await my.getTitle();
		my.export();
		setTimeout(my.roundReady, 2000);
	}
	my.start = function(pracLevel){
		let o;
		let hum = 0;
		const now = (new Date()).getTime();
		
		my.gaming = true;
		my.game.late = true;
		my.game.loading = false;
		my.game.round = 0;
		my.game.turn = 0;
		my.game.seq = [];
		my.game.robots = [];
		if(my.practice){
			my.game.robots.push(o = new KKuTu.Robot(my.master, my.id, pracLevel));
			my.game.seq.push(o, my.master);
		}else{
			for(const i in my.players){
				if(my.players[i].robot){
					my.game.robots.push(my.players[i]);
				}else{
					if(!(o = DIC[my.players[i]])) continue;
					if(o.form != "J") continue;
					hum++;
				}
				if(my.players[i]) my.game.seq.push(my.players[i]);
			}
			if(my._avTeam){
				o = my.game.seq.length;
				const j = my._avTeam.length;
				my.game.seq = [];
				for(let i=0; i<o; i++){
					const v = my._teams[my._avTeam[i % j]].shift();
					
					if(!v) continue;
					my.game.seq[i] = v;
				}
			}else{
				my.game.seq = shuffle(my.game.seq);
			}
		}
		my.game.mission = null;
		for(const i in my.game.seq){
			o = DIC[my.game.seq[i]] || my.game.seq[i];
			if(!o) continue;
			if(!o.game) continue;
			
			o.playAt = now;
			o.ready = false;
			o.game.score = 0;
			o.game.bonus = 0;
			o.game.item = [/*0, 0, 0, 0, 0, 0*/];
			o.game.wpc = [];
		}
		my.game.hum = hum;
		background(prepareGame());
		my.byMaster('starting', { target: my.id });
		// if(Cluster.isWorker) process.send({ type: "game-start", data: { id: my.id, room: my.getData() } });
		if(UseDiscordWebhook){ // dcwh
			try{
				// roomid, round, gamespecialrule_rawjson
				DCWH.SendWebhookOnGameStart(my.id, my.round, JSON.stringify({
					mode: my.mode,
					opts: my.opts
				}));
			}catch(error){
				JLog.warn(`Failed to send Discord webhook on game-start: ${error}`);
			}
		}
		delete my._avTeam;
		delete my._teams;
	};
	my.roundReady = function(){
		if(!my.gaming) return;
		if(Cluster.isWorker && my.game.round > 0){
			// process.send({ type: "round-end", data: { id: my.id, round: my.game.round, room: my.getData() } });
			if(UseDiscordWebhook){ // dcwh
				try{
					DCWH.SendWebhookOnRoundEnd(my.id, my.game.round); // TODO - my.id -> 1100고치기 - ...? 간헐적으로 된다?
				}catch(error){
					JLog.warn(`Failed to send Discord webhook on round-end: ${error}`);
				}
			}
		}
		
		return my.route("roundReady");
	};
	my.interrupt = function(){
		clearTimeout(my.game._rrt);
		clearTimeout(my.game.turnTimer);
		clearTimeout(my.game.hintTimer);
		clearTimeout(my.game.hintTimer2);
		clearTimeout(my.game.qTimer);
	};
	my.roundEnd = function(data){
		// The lobby only mirrors the room; the room server counts the result and publishes it.
		if(Cluster.isPrimary) return;
		let i, o;
		const res = [];
		const users = {};
		let pv = -1;
		const flushes = [];
		const teams = [ null, [], [], [], [] ];
		let sumScore = 0;
		const now = (new Date()).getTime();	
		
		my.interrupt();
		for(i in my.players){
			o = DIC[my.players[i]];
			if(!o) continue;
			if(o.cameWhenGaming){
				o.cameWhenGaming = false;
				if(o.form == "O"){
					o.sendError(428);
					o.leave();
					continue;
				}
				o.setForm("J");
			}
		}
		for(i in my.game.seq){
			o = DIC[my.game.seq[i]] || my.game.seq[i];
			if(!o) continue;
			if(o.robot){
				if(o.game.team) teams[o.game.team].push(o.game.score);
			}else if(o.team) teams[o.team].push(o.game.score);
		}
		for(i=1; i<5; i++) if((o = teams[i].length)) teams[i] = [ o, teams[i].reduce((p, item) => p + item, 0) ];
		for(i in my.game.seq){
			o = DIC[my.game.seq[i]];
			if(!o) continue;
			sumScore += o.game.score;
			res.push({ id: o.id, score: o.team ? teams[o.team][1] : o.game.score, dim: o.team ? teams[o.team][0] : 1 });
		}
		res.sort((a, b) => b.score - a.score);
		const rl = res.length;
		
		for(i in res){
			o = DIC[res[i].id];
			if(pv == res[i].score){
				res[i].rank = res[Number(i) - 1].rank;
			}else{
				res[i].rank = Number(i);
			}
			pv = res[i].score;
			const rw = getRewards(my.mode, o.game.score / res[i].dim, o.game.bonus, res[i].rank, rl, sumScore);
			rw.playTime = now - o.playAt;
			o.applyEquipOptions(rw); // 착용 아이템 보너스 적용
			if(rw.together){
				if(o.game.wpc) o.game.wpc.forEach((item) => { o.obtain(`$WPC${item}`, 1); }); // 글자 조각 획득 처리
				o.onOKG(rw.playTime);
			}
			res[i].reward = rw;
			o.data.score += rw.score || 0;
			o.money += rw.money || 0;
			o.data.record[Const.GAME_TYPE[my.mode]][2] += rw.score || 0;
			o.data.record[Const.GAME_TYPE[my.mode]][3] += rw.playTime;
			if(!my.practice && rw.together){
				o.data.record[Const.GAME_TYPE[my.mode]][0]++;
				if(res[i].rank == 0) o.data.record[Const.GAME_TYPE[my.mode]][1]++;
			}
			users[o.id] = o.getData();
			
			flushes.push(o.flush());
		}
		background(announceResult());
		my.gaming = false;
		my.export();
		delete my.game.seq;
		delete my.game.wordLength;
		delete my.game.dic;
		
		async function announceResult(){
			const saved = await Promise.all(flushes);
			const ranks = {};
			
			for(const { id, prev, money } of saved){
				ranks[id] = { prev };
				users[id].money = money;
			}
			for(const { target, data: list } of await Promise.all(saved.map(({ id }) => DB.redis.getSurround(id)))) ranks[target].list = list;
			my.byMaster('roundEnd', { result: res, users, ranks, data }, true);
			if(Cluster.isWorker && UseDiscordWebhook){ // dcwh
				try{
					// roomid, 순위, player count
					DCWH.SendWebhookOnGameEnd(my.id, res.map((item) => item.id), res.length); // TODO - my.id -> 1100고치기 - ...? 간헐적으로 된다?
				}catch(error){
					JLog.warn(`Failed to send Discord webhook on game-end: ${error}`);
				}
			}
		}
	};
	my.byMaster = function(type, data, nob){
		if(DIC[my.master]) DIC[my.master].publish(type, data, nob);
	};
	my.export = function(target, kickVote, spec){
		const obj = { room: my.getData() };
		let o;
		
		if(!my.rule) return;
		if(target) obj.target = target;
		if(kickVote) obj.kickVote = kickVote;
		if(spec && my.gaming){
			if(my.rule.rule == "Classic"){
				if(my.game.chain) obj.chain = my.game.chain.length;
			}else if(my.rule.rule == "Jaqwi"){
				obj.theme = my.game.theme;
				obj.conso = my.game.conso;
			}else if(my.rule.rule == "Crossword"){
				obj.prisoners = my.game.prisoners;
				obj.boards = my.game.boards;
				obj.means = my.game.means;
			}
			obj.spec = {};
			for(const i in my.game.seq){
				if((o = DIC[my.game.seq[i]])) obj.spec[o.id] = o.game.score;
			}
		}
		if(my.practice){
			if(DIC[my.master || target]) DIC[my.master || target].send('room', obj);
		}else{
			KKuTu.publish('room', obj, my.password);
		}
	};
	my.turnStart = function(force){
		if(!my.gaming) return;
		
		return my.route("turnStart", force);
	};
	my.readyRobot = function(robot){
		if(!my.gaming) return;
		
		return my.route("readyRobot", robot);
	};
	my.turnRobot = function(robot, text, data){
		if(!my.gaming) return;
		
		my.submit(robot, text, data);
		//return my.route("turnRobot", robot, text);
	};
	my.turnNext = function(force){
		if(!my.gaming) return;
		if(!my.game.seq) return;
		
		my.game.turn = (my.game.turn + 1) % my.game.seq.length;
		my.turnStart(force);
	};
	my.turnEnd = function(){
		return my.route("turnEnd");
	};
	my.submit = function(client, text, data){
		return my.route("submit", client, text, data);
	};
	my.getScore = function(text, delay, ignoreMission){
		return my.routeSync("getScore", text, delay, ignoreMission);
	};
	my.getTurnSpeed = function(rt){
		if(rt < 5000) return 10;
		else if(rt < 11000) return 9;
		else if(rt < 18000) return 8;
		else if(rt < 26000) return 7;
		else if(rt < 35000) return 6;
		else if(rt < 45000) return 5;
		else if(rt < 56000) return 4;
		else if(rt < 68000) return 3;
		else if(rt < 81000) return 2;
		else if(rt < 95000) return 1;
		else return 0;
	};
	my.getTitle = function(){
		return my.route("getTitle");
	};
	my.route = my.routeSync = function(func, ...args){
		const cf = my.checkRoute(func);
		
		if(!cf) return;
		const result = cf.apply(my, args);
		
		// Most callers are timers and messages that do not wait for asynchronous rules.
		return (result instanceof Promise) ? background(result) : result;
	};
	my.checkRoute = function(func){
		let c;
		
		if(!my.rule) return JLog.warn(`Unknown mode: ${my.mode}`), false;
		if(!(c = Rule[my.rule.rule])) return JLog.warn(`Unknown rule: ${my.rule.rule}`), false;
		if(!c[func]) return JLog.warn(`Unknown function: ${func}`), false;
		return c[func];
	};
	my.set(room);
};
function getFreeChannel(){
	const list = {};
	
	if(Cluster.isPrimary){
		let mk = null;
		
		for(const i in CHAN){
			// if(CHAN[i].isDead()) continue;
			list[i] = 0;
		}
		for(const i in ROOM){
			const c = ROOM[i].channel;
			if(Object.hasOwn(list, c)) list[c]++;
		}
		// 방이 가장 적은 채널을 고른다.
		for(const i in list){
			if(mk === null || list[i] < list[mk]) mk = i;
		}
		return Number(mk === null ? 1 : mk);
	}else{
		return channel || 0;
	}
}
function getGuestName(sid){
	const len = sid.length;
	let res = 0;
	
	for(let i=0; i<len; i++){
		res += sid.charCodeAt(i) * (i+1);
	}
	return `GUEST${1000 + (res % 9000)}`;
}
function shuffle(arr){
	const r = [];
	
	for(const i in arr) r.push(arr[i]);
	r.sort((a, b) => Math.random() - 0.5);
	
	return r;
}
function getRewards(mode, score, bonus, rank, all, ss){
	const rw = { score: 0, money: 0 };
	const sr = score / ss;
	
	// all은 1~8
	// rank는 0~7
	switch(Const.GAME_TYPE[mode]){
		case "EKT":
			rw.score += score * 1.4;
			break;
		case "ESH":
			rw.score += score * 0.5;
			break;
		case "KKT":
			rw.score += score * 1.42;
			break;
		case "KSH":
			rw.score += score * 0.55;
			break;
		case "CSQ":
			rw.score += score * 0.4;
			break;
		case 'KCW':
			rw.score += score * 1.0;
			break;
		case 'KTY':
			rw.score += score * 0.3;
			break;
		case 'ETY':
			rw.score += score * 0.37;
			break;
		case 'KAP':
			rw.score += score * 0.8;
			break;
		case 'HUN':
			rw.score += score * 0.5;
			break;
		case 'KDA':
			rw.score += score * 0.57;
			break;
		case 'EDA':
			rw.score += score * 0.65;
			break;
		case 'KSS':
			rw.score += score * 0.5;
			break;
		case 'ESS':
			rw.score += score * 0.22;
			break;
		case 'KDG':
			rw.score += score * 0.57;
			break;
		case 'EDG':
			rw.score += score * 0.57;
			break;
		default:
			break;
	}
	rw.score = rw.score
		* (0.77 + 0.05 * (all - rank) * (all - rank)) // 순위
		* 1.25 / (1 + 1.25 * sr * sr) // 점차비(양학했을 수록 ↓)
	;
	rw.money = 1 + rw.score * 0.01;
	if(all < 2){
		rw.score = rw.score * 0.05;
		rw.money = rw.money * 0.05;
	}else{
		rw.together = true;
	}
	rw.score += bonus;
	rw.score = rw.score || 0;
	rw.money = rw.money || 0;
	
	// applyEquipOptions에서 반올림한다.
	return rw;
}
function filterRobot(item){
	if(!item) return {};
	return (item.robot && item.getData) ? item.getData() : item;
}
