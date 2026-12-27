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

import MainDB from '../db.js';
import * as JLog from '../../sub/jjlog.js';
import GLOBAL from '../../sub/global.json' with { type: 'json' };
import * as Const from '../../const.js';
import * as UserLock from '../../sub/userlock.js';
import { ignoreDatabaseError } from '../../sub/collection.js';

const ENHANCE_COST = 160; // 강화할때 드는 돈
const ENHANCE_SUCCESS_RATE = 0.06; // 6% 누군가가 0.6%를 제안했는데 그렇게 낮출 필요는 없어 보인다, 하지만 어느 게임에서는 서서히 낮아지고 심지어는 파괴가 된다고는 하는데 일단 고정
const ENHANCE_STEP_G = 0.2; // gEXP, gMNY는 30씩 올라간다 너무 크거나 작지 않을까
const ENHANCE_STEP_H = 150; // hEXP, gEXP는 150씩 올라간다 

function obtain($user, key, value, term, addValue){
	const now = (new Date()).getTime();
	
	if(term){
		if($user.box[key]){
			if(addValue) $user.box[key].value += value;
			else $user.box[key].expire += term;
		}else $user.box[key] = { value, expire: Math.round(now * 0.001 + term) }
	}else{
		$user.box[key] = ($user.box[key] || 0) + value;
	}
}
/** An equipped timed item stays in the box with the value 0 to remember its expiry. */
export function hasItem($user, key){
	const bd = $user.box[key];
	
	return ((bd && typeof bd == 'object') ? bd.value : bd) > 0;
}
function consume($user, key, value, force){
	const bd = $user.box[key];
	
	if(bd.value){
		// 기한이 끝날 때까지 box 자체에서 사라지지는 않는다. 기한 만료 여부 확인 시점: 1. 로그인 2. box 조회 3. 게임 결과 반영 직전 4. 해당 항목 사용 직전
		if((bd.value -= value) <= 0){
			if(force || !bd.expire) delete $user.box[key];
		}
	}else{
		if(($user.box[key] -= value) <= 0) delete $user.box[key];
	}
}
function getNicknameFilter(){
	const r = GLOBAL.NICKNAME_LIMIT && GLOBAL.NICKNAME_LIMIT.REGEX;
	
	if(!Array.isArray(r) || !r[0]) return null;
	try{
		return new RegExp(r[0], r[1] || "");
	}catch(e){
		JLog.warn(`Invalid NICKNAME_LIMIT.REGEX: ${e}`);
		return null;
	}
}
function shuffle(arr){
	const r = arr.slice();
	
	for(let i=r.length-1; i>0; i--){
		const j = Math.floor(Math.random() * (i + 1));
		const t = r[i]; r[i] = r[j]; r[j] = t;
	}
	return r;
}
// 돈이 바뀌는 요청은 읽었을 때의 돈이 그대로일 때만 저장한다. (동시 요청으로 돈/아이템이 복사되는 것을 막는다)
// 저장했는지를 돌려준다.
async function updateUserMoney(uid, prevMoney, sets){
	try{
		const { rowCount } = await MainDB.users.update([ '_id', uid ], [ 'money', prevMoney ]).set(...sets).run();
		
		return rowCount > 0;
	}catch(err){
		ignoreDatabaseError(err);
		return false;
	}
}
function getEnhanceableOptions(options){
	const list = [];
	
	if(!options) return list;
	for(const key in options){
		if(key == "gif") continue;
		if(key == "gEXP" || key == "hEXP" || key == "gMNY" || key == "hMNY") list.push(key);
	}
	return list;
}

export function run(Server, page){

Server.get("/cf-notice", (req, res) => {
	page(req, res, "cf-notice", {
		'KO_INJEONG': Const.KO_INJEONG
	});
});

Server.get("/search", (req, res) => { // LZB - Added for word search
	page(req, res, "search", {
		'KO_INJEONG': Const.KO_INJEONG
	});
});
Server.get("/search/words", async (req, res) => {
	const theme = (req.query.theme || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
	
	if(!theme) return res.send({ error: 400, message: "theme is required" });
	const $docs = await MainDB.kkutu['ko'].find([ 'theme', new RegExp(`(^|,)${theme}(,|$)`) ]).limit([ '_id', true ]).run();
	
	res.send({ words: $docs.map((v) => v._id) });
});
Server.get("/box", async (req, res) => {
	if(!req.session.profile) return res.send({ error: 400 });
	const $body = await MainDB.users.findOne([ '_id', req.session.profile.id ]).limit([ 'box', true ]).run();
	
	res.send($body ? $body.box : { error: 400 });
});
Server.get("/help", (req, res) => {
	page(req, res, "help", {
		'KO_INJEONG': Const.KO_INJEONG
	});
});
Server.get("/ranking", async (req, res) => {
	const id = req.query.id;
	
	if(id) res.send(await MainDB.redis.getSurround(id, 15));
	else res.send(await MainDB.redis.getPage(Number(req.query.p) || 0, 15));
});
Server.get("/injeong/:word", async (req, res) => {
	if(!req.session.profile) return res.send({ error: 402 });
	const word = req.params.word;
	const theme = req.query.theme;
	const now = Date.now();
	
	if(now - req.session.injBefore < 2000) return res.send({ error: 429 });
	req.session.injBefore = now;
	
	if(await MainDB.kkutu['ko'].findOne([ '_id', word.replace(/[^가-힣0-9]/g, "") ]).run()) return res.send({ error: 409 });
	const $ij = await MainDB.kkutu_injeong.findOne([ '_id', word ]).run();
	
	if($ij) return res.send({ error: ($ij.theme == '~') ? 406 : 403 });
	let status;
	
	try{
		const _res = await fetch(`https://namu.moe/w/${encodeURI(word)}`);
		
		if(_res.body) _res.body.cancel().catch(() => {});
		status = _res.status;
	}catch(err){
		JLog.warn(`Failed to look up '${word}' for injeong: ${err}`);
		return res.send({ error: 400 });
	}
	if(status != 200) return res.send({ error: 405 });
	await MainDB.kkutu_injeong.insert([ '_id', word ], [ 'theme', theme ], [ 'createdAt', now ], [ 'writer', req.session.profile.id ]).run();
	res.send({ message: "OK" });
});
Server.get("/cf/:word", (req, res) => {
	res.send(getCFRewards(req.params.word, Number(req.query.l || 0), req.query.b == "1"));
});
Server.get("/shop", async (req, res) => {
	res.json({ goods: await MainDB.kkutu_shop.find().limit([ 'cost', true ], [ 'term', true ], [ 'group', true ], [ 'options', true ], [ 'updatedAt', true ]).run() });
});

// POST
Server.post("/profile", async (req, res) => {
	let nickname = req.body.nickname;
	const exordial = req.body.exordial;
	const filter = getNicknameFilter();

	if(!req.session.profile) return res.send({ error: 400 });
	// body-parser(extended)는 배열/객체도 만들 수 있으므로 문자열만 받는다.
	if(exordial !== undefined && typeof exordial !== 'string') return res.send({ error: 400 });
	if(nickname !== undefined && typeof nickname !== 'string') return res.send({ error: 400 });
	
	if(exordial !== undefined) MainDB.users.update([ '_id', req.session.profile.id ]).set([ 'exordial', exordial.slice(0, 100) ]).send();
	if(!nickname) return res.send({ result: 200 });

	// 클라이언트에서만 하던 닉네임 규칙 검사를 서버에서도 한다. (HTML 특수문자 등이 닉네임에 들어가지 않도록)
	if(filter) nickname = nickname.replace(filter, "");
	nickname = nickname.replace(/\s+/g, " ").trim();
	if(nickname.length > 12) nickname = nickname.slice(0, 12).trim();
	if(!nickname) return res.send({ error: 400 });
	if(await MainDB.users.findOne([ 'nickname', nickname ]).run()) return res.send({ error: 456 });
	const requester = await MainDB.users.findOne([ '_id', req.session.profile.id ]).run();
	const now = Date.now();
	
	if(!requester) return res.send({ error: 400 });
	if(GLOBAL.NICKNAME_LIMIT.TERM > 0){
		const changedDate = new Date(Number(requester.nickChanged));
		
		changedDate.setDate(changedDate.getDate() + GLOBAL.NICKNAME_LIMIT.TERM);
		if(now < Number(changedDate)) return res.send({ error: 457 });
	}
	
	MainDB.users.update([ '_id', req.session.profile.id ]).set([ 'nickname', nickname ], [ 'nickChanged', now ]).send();
	req.session.profile = { ...req.session.profile, name: nickname, title: nickname, nickname };
	MainDB.session.update([ '_id', req.session.id ]).set([ 'profile', req.session.profile ]).send();
	res.send({ result: 200 });
});
Server.post("/buy/:id", UserLock.exclusive(async (req, res) => {
	if(!req.session.profile) return res.json({ error: 423 });
	const uid = req.session.profile.id;
	const gid = req.params.id;
	
	const $item = await MainDB.kkutu_shop.findOne([ '_id', gid ]).run();
	
	if(!$item) return res.json({ error: 400 });
	if($item.cost < 0) return res.json({ error: 400 });
	const $user = await MainDB.users.findOne([ '_id', uid ]).limit([ 'money', true ], [ 'box', true ]).run();
	
	if(!$user) return res.json({ error: 400 });
	if(!$user.box) $user.box = {};
	const postM = $user.money - $item.cost;
	
	if(postM < 0) return res.send({ result: 400 });
	
	obtain($user, gid, 1, $item.term);
	if(!(await updateUserMoney(uid, $user.money, [ [ 'money', postM ], [ 'box', $user.box ] ]))) return res.json({ error: 400 });
	res.send({ result: 200, money: postM, box: $user.box });
	JLog.log(`[PURCHASED] ${gid} by ${uid}`);
	// HIT를 올리는 데에 동시성 문제가 발생한다. 조심하자.
	MainDB.kkutu_shop.update([ '_id', gid ]).set([ 'hit', $item.hit + 1 ]).send();
}));
Server.post("/equip/:id", UserLock.exclusive(async (req, res) => {
	if(!req.session.profile) return res.json({ error: 400 });
	const uid = req.session.profile.id;
	const gid = req.params.id;
	const isLeft = req.body.isLeft == "true";
	
	const $user = await MainDB.users.findOne([ '_id', uid ]).limit([ 'box', true ], [ 'equip', true ]).run();
	
	if(!$user) return res.json({ error: 400 });
	if(!$user.box) $user.box = {};
	if(!$user.equip) $user.equip = {};
	const $item = await MainDB.kkutu_shop.findOne([ '_id', gid ]).limit([ 'group', true ]).run();
	
	if(!$item) return res.json({ error: 430 });
	if(!Const.AVAIL_EQUIP.includes($item.group)) return res.json({ error: 400 });
	
	let part = $item.group;
	if(part.startsWith("BDG")) part = "BDG";
	if(part == "Mhand") part = isLeft ? "Mlhand" : "Mrhand";
	const qid = $user.equip[part];
	
	if(qid){
		const r = $user.box[qid];
		
		if(r && r.expire){
			obtain($user, qid, 1, r.expire, true);
		}else{
			const $worn = r ? null : await MainDB.kkutu_shop.findOne([ '_id', qid ]).limit([ 'term', true ]).run();
			
			obtain($user, qid, 1, $worn?.term);
		}
	}
	if(qid == $item._id){
		delete $user.equip[part];
	}else{
		if(!hasItem($user, gid)) return res.json({ error: 430 });
		consume($user, gid, 1);
		$user.equip[part] = $item._id;
	}
	await MainDB.users.update([ '_id', uid ]).set([ 'box', $user.box ], [ 'equip', $user.equip ]).run();
	res.send({ result: 200, box: $user.box, equip: $user.equip });
}));
Server.post("/payback/:id", UserLock.exclusive(async (req, res) => {
	if(!req.session.profile) return res.json({ error: 400 });
	const uid = req.session.profile.id;
	const gid = req.params.id;
	const isDyn = gid.charAt() == '$';
	
	const $user = await MainDB.users.findOne([ '_id', uid ]).limit([ 'money', true ], [ 'box', true ]).run();
	
	if(!$user) return res.json({ error: 400 });
	if(!$user.box) $user.box = {};
	const prevMoney = $user.money;
	
	if(!$user.box[gid]) return res.json({ error: 430 });
	if(!hasItem($user, gid)) return res.json({ error: 426 });
	const $item = await MainDB.kkutu_shop.findOne([ '_id', isDyn ? gid.slice(0, 4) : gid ]).limit([ 'cost', true ]).run();
	
	if(!$item) return res.json({ error: 430 });
	consume($user, gid, 1, true);
	$user.money = Number($user.money) + Math.round(0.2 * Number($item.cost));
	if(!(await updateUserMoney(uid, prevMoney, [ [ 'money', $user.money ], [ 'box', $user.box ] ]))) return res.json({ error: 400 });
	res.send({ result: 200, box: $user.box, money: $user.money });
}));
Server.post("/enhance/:id", UserLock.exclusive(async (req, res) => {
	if(!req.session.profile) return res.json({ error: 400 });
	const uid = req.session.profile.id;
	const gid = req.params.id;
	const isDyn = gid.charAt() == '$';
	
	const $user = await MainDB.users.findOne([ '_id', uid ]).limit([ 'money', true ], [ 'box', true ], [ 'equip', true ], [ 'kkutu', true ]).run();
	
	if(!$user) return res.json({ error: 400 });
	const prevMoney = $user.money;
	if(!$user.box) $user.box = {};
	if(!$user.equip) $user.equip = {};
	if(!$user.kkutu) $user.kkutu = {};
	if(!$user.kkutu.enhance) $user.kkutu.enhance = {};
	const enhance = $user.kkutu.enhance;
	
	if(!$user.box[gid]) return res.json({ error: 430 });
	const $item = await MainDB.kkutu_shop.findOne([ '_id', isDyn ? gid.slice(0, 4) : gid ]).limit([ 'group', true ], [ 'options', true ]).run();
	
	if(!$item) return res.json({ error: 430 });
	const part = $item.group.startsWith("BDG") ? "BDG" : $item.group;
	const slots = (part == "Mhand") ? [ "Mlhand", "Mrhand" ] : [ part ];
	
	if(slots.some((slot) => $user.equip[slot] == gid)) return res.json({ error: 426 });
	const opts = getEnhanceableOptions($item.options);
	
	if(!opts.length) return res.json({ error: 400 });
	if(Number($user.money) < ENHANCE_COST) return res.json({ error: 407 });
	
	$user.money = Number($user.money) - ENHANCE_COST;
	const success = Math.random() < ENHANCE_SUCCESS_RATE;
	let picked = null;
	
	if(success){
		picked = opts[Math.floor(Math.random() * opts.length)];
		if(!enhance[gid]) enhance[gid] = {};
		enhance[gid][picked] = Number(enhance[gid][picked] || 0) + ((picked.charAt(0) == 'g') ? ENHANCE_STEP_G : ENHANCE_STEP_H);
	}
	if(!(await updateUserMoney(uid, prevMoney, [ [ 'money', $user.money ], [ 'kkutu', $user.kkutu ] ]))) return res.json({ error: 400 });
	res.send({
		result: 200,
		success,
		option: picked,
		optionType: picked ? picked.charAt(0) : null,
		total: picked ? Number(enhance[gid][picked] || 0) : 0,
		cost: ENHANCE_COST,
		chance: ENHANCE_SUCCESS_RATE,
		box: $user.box,
		money: $user.money,
		enhance
	});
}));
function blendWord(word){
	const lang = parseLanguage(word);
	const kl = [];
	const kr = [];
	
	if(lang == "en") return String.fromCharCode(97 + Math.floor(Math.random() * 26));
	if(lang == "ko"){
		for(let i=word.length-1; i>=0; i--){
			const k = word.charCodeAt(i) - 0xAC00;
			
			kl.push([ Math.floor(k/28/21), Math.floor(k/28)%21, k%28 ]);
		}
		shuffle([0,1,2]).forEach((v, i) => {
			kr.push(kl[v][i]);
		});
		return String.fromCharCode(((kr[0] * 21) + kr[1]) * 28 + kr[2] + 0xAC00);
	}
}
function parseLanguage(word){
	return word.match(/[a-zA-Z]/) ? "en" : "ko";
}
Server.post("/cf", UserLock.exclusive(async (req, res) => {
	if(!req.session.profile) return res.json({ error: 400 });
	const uid = req.session.profile.id;
	const tray = String(req.body.tray || "").split('|');
	
	if(tray.length < 1 || tray.length > 6) return res.json({ error: 400 });
	// 글자 조각($WPA/B/C + 글자 한 개)만 재료로 쓸 수 있다.
	// (다른 아이템 키를 넣으면 level이 음수가 되어 비용이 음수 = 돈이 늘어나는 문제가 있었다)
	if(!tray.every((item) => /^\$WP[ABC][a-z가-힣]$/.test(item))) return res.json({ error: 400 });
	const $user = await MainDB.users.findOne([ '_id', uid ]).limit([ 'money', true ], [ 'box', true ]).run();
	
	if(!$user) return res.json({ error: 400 });
	if(!$user.box) $user.box = {};
	const prevMoney = $user.money;
	const needs = {};
	const gain = [];
	let word = "", level = 0;
	
	for(const item of tray){
		word += item.slice(4);
		level += 68 - item.charCodeAt(3);
		needs[item] = (needs[item] || 0) + 1;
		if(($user.box[item] || 0) < needs[item]) return res.json({ error: 434 });
	}
	const $dic = await MainDB.kkutu[parseLanguage(word)].findOne([ '_id', word ]).run();
	const blend = !$dic && word.length == 3;
	
	if(!$dic && !blend) return res.json({ error: 404 });
	const cfr = getCFRewards(word, level, blend);
	
	if($user.money < cfr.cost) return res.json({ error: 407 });
	for(const item in needs) consume($user, item, needs[item]);
	for(const o of cfr.data){
		if(Math.random() >= o.rate) continue;
		if(o.key.charAt(4) == "?"){
			o.key = o.key.slice(0, 4) + (blend ? blendWord(word) : word.charAt(Math.floor(Math.random() * word.length)));
		}
		obtain($user, o.key, o.value, o.term);
		gain.push(o);
	}
	$user.money -= cfr.cost;
	if(!(await updateUserMoney(uid, prevMoney, [ [ 'money', $user.money ], [ 'box', $user.box ] ]))) return res.json({ error: 400 });
	res.send({ result: 200, box: $user.box, money: $user.money, gain });
}));
Server.get("/dict/:word", async (req, res) => {
	const DB = MainDB.kkutu[req.query.lang];
	
	if(!DB || !DB.findOne) return res.send({ error: 400 });
	const $word = await DB.findOne([ '_id', req.params.word ]).run();
	
	if(!$word) return res.send({ error: 404 });
	res.send({
		word: $word._id,
		mean: $word.mean,
		theme: $word.theme,
		type: $word.type
	});
});

}
function getCFRewards(word, level, blend){
	const R = [];
	const f = {
		len: word.length, // 최대 6
		lev: level // 최대 18
	};
	let cost = 20 * f.lev;
	let wur = f.len / 36; // 최대 2.867
	
	if(blend){
		if(wur >= 0.5){
			R.push({ key: "$WPA?", value: 1, rate: 1 });
		}else if(wur >= 0.35){
			R.push({ key: "$WPB?", value: 1, rate: 1 });
		}else if(wur >= 0.05){
			R.push({ key: "$WPC?", value: 1, rate: 1 });
		}
		cost = Math.round(cost * 0.2);
	}else{
		R.push({ key: "dictPage", value: Math.round(f.len * 0.6), rate: 1 });
		R.push({ key: "boxB4", value: 1, rate: Math.min(1, f.lev / 7) });
		if(f.lev >= 5){
			R.push({ key: "boxB3", value: 1, rate: Math.min(1, f.lev / 15) });
			cost += 10 * f.lev;
			wur += f.lev / 20;
		}
		if(f.lev >= 10){
			R.push({ key: "boxB2", value: 1, rate: Math.min(1, f.lev / 30) });
			cost += 20 * f.lev;
			wur += f.lev / 10;
		}
		if(wur >= 0.05){
			if(wur > 1) R.push({ key: "$WPC?", value: Math.floor(wur), rate: 1 });
			R.push({ key: "$WPC?", value: 1, rate: wur % 1 });
		}
		if(wur >= 0.35){
			if(wur > 2) R.push({ key: "$WPB?", value: Math.floor(wur / 2), rate: 1 });
			R.push({ key: "$WPB?", value: 1, rate: (wur / 2) % 1 });
		}
		if(wur >= 0.5){
			R.push({ key: "$WPA?", value: 1, rate: wur / 3 });
		}
	}
	return { data: R, cost };
}