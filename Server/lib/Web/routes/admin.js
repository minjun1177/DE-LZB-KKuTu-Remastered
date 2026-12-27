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

import { readFile, writeFile } from 'node:fs/promises';
import MainDB from '../db.js';
import { background } from '../../sub/collection.js';
import GLOBAL from '../../sub/global.json' with { type: 'json' };
import * as JLog from '../../sub/jjlog.js';
import { isInternalIp } from '../../sub/webinit.js';

export function run(Server, page){

Server.get("/gwalli", (req, res) => {
	if(!checkAdmin(req, res)) return;
	
	req.session.admin = true;
	page(req, res, "gwalli");
});
Server.get("/gwalli/injeong", async (req, res) => {
	if(!checkAdmin(req, res)) return;
	
	res.send({ list: await MainDB.kkutu_injeong.find([ 'theme', { $not: "~" } ]).limit(100).run() });
});
Server.get("/gwalli/gamsi", async (req, res) => {
	if(!checkAdmin(req, res)) return;
	
	const $u = await MainDB.users.findOne([ '_id', req.query.id ]).limit([ 'server', true ]).run();
	
	if(!$u) return res.sendStatus(404);
	const data = { _id: $u._id, server: $u.server };
	const $s = await MainDB.session.findOne([ 'profile.id', $u._id ]).limit([ 'profile', true ]).run();
	
	if($s) data.title = $s.profile.title || $s.profile.name;
	res.send(data);
});
Server.get("/gwalli/users", async (req, res) => {
	if(!checkAdmin(req, res)) return;
	
	if(req.query.name){
		const $sessions = await MainDB.session.find([ 'profile.title', req.query.name ]).run();
		// 한 사람이 여러 번 접속했어도 한 번만 조회한다. (목록의 자리는 null로 남긴다)
		const seen = new Set();
		
		res.send({ list: await Promise.all($sessions.map(({ profile: { id } }) => {
			if(!id || seen.has(id)) return null;
			seen.add(id);
			return MainDB.users.findOne([ '_id', id ]).run();
		})) });
	}else{
		const $u = await MainDB.users.findOne([ '_id', req.query.id ]).run();
		
		if($u) res.send({ list: [ $u ] });
		else res.sendStatus(404);
	}
});
Server.get("/gwalli/kkutudb/:word", async (req, res) => {
	if(!checkAdmin(req, res)) return;
	
	const TABLE = MainDB.kkutu[req.query.lang];
	
	if(!TABLE || !TABLE.findOne) return res.sendStatus(400);
	res.send(await TABLE.findOne([ '_id', req.params.word ]).run());
});
Server.get("/gwalli/kkututheme", async (req, res) => {
	if(!checkAdmin(req, res)) return;
	
	const TABLE = MainDB.kkutu[req.query.lang];
	let themeReg;
	
	if(!TABLE || !TABLE.find) return res.sendStatus(400);
	try{
		themeReg = new RegExp(req.query.theme);
	}catch{
		return res.sendStatus(400);
	}
	const $docs = await TABLE.find([ 'theme', themeReg ]).limit([ '_id', true ]).run();
	
	res.send({ list: $docs.map((v) => v._id) });
});
Server.get("/gwalli/kkutuhot", async (req, res) => {
	if(!checkAdmin(req, res)) return;
	
	let prev = {};
	
	try{
		prev = JSON.parse(await readFile(GLOBAL.KKUTUHOT_PATH, 'utf8'));
	}catch{
		// 아직 저장한 적이 없다.
	}
	res.send({ prev, data: await parseKKuTuHot() });
});
Server.get("/gwalli/shop/:key", async (req, res) => {
	if(!checkAdmin(req, res)) return;
	
	const q = (req.params.key == "~ALL") ? undefined : [ '_id', req.params.key ];
	
	res.send({ goods: await MainDB.kkutu_shop.find(q).run(), desc: await MainDB.kkutu_shop_desc.find(q).run() });
});
Server.post("/gwalli/injeong", (req, res) => {
	if(!checkAdmin(req, res)) return;
	if(req.body.pw != GLOBAL.PASS) return res.sendStatus(400);
	
	const list = parseList(req.body.list);
	
	
	if(!list) return res.sendStatus(400);
	
	list.forEach((v) => {
		if(v.ok){
			req.body.nof = true;
			req.body.lang = "ko";
			v.theme.split(',').forEach((w, i) => {
				setTimeout((lid, x) => {
					req.body.list = lid;
					req.body.theme = x;
					onKKuTuDB(req, res);
				}, i * 1000, v._id.replace(/[^가-힣0-9]/g, ""), w);
			});
		}else{
			MainDB.kkutu_injeong.update([ '_id', v._origin ]).set([ 'theme', "~" ]).send();
		}
	});
	res.sendStatus(200);
});
Server.post("/gwalli/kkutudb", onKKuTuDB);
function onKKuTuDB(req, res){
	if(!checkAdmin(req, res)) return;
	if(req.body.pw != GLOBAL.PASS) return res.sendStatus(400);
	
	const theme = req.body.theme;
	let list = req.body.list;
	const TABLE = MainDB.kkutu[req.body.lang];
	
	if(list) list = list.split(/[,\r\n]+/);
	else return res.sendStatus(400);
	if(!TABLE) return res.sendStatus(400);
	if(!TABLE.insert) return res.sendStatus(400);
	
	noticeAdmin(req, theme, list.length);
	for(const item of list){
		const word = item.trim();
		
		if(word) background(addTheme(TABLE, word, theme));
	}
	if(!req.body.nof) res.sendStatus(200);
}
Server.post("/gwalli/kkutudb/:word", async (req, res) => {
	if(!checkAdmin(req, res)) return;
	if(req.body.pw != GLOBAL.PASS) return res.sendStatus(400);
	const TABLE = MainDB.kkutu[req.body.lang];
	let data;
	
	try{
		data = JSON.parse(req.body.data);
	}catch(e){
		return res.sendStatus(400);
	}
	if(!data || !data._id) return res.sendStatus(400);
	if(!TABLE) return res.sendStatus(400);
	if(!TABLE.upsert) return res.sendStatus(400);
	
	noticeAdmin(req, data._id);
	if(data.mean == "") await TABLE.remove([ '_id', data._id ]).run();
	else await TABLE.upsert([ '_id', data._id ]).set([ 'flag', data.flag ], [ 'type', data.type ], [ 'theme', data.theme ], [ 'mean', data.mean ]).run();
	res.send("");
});
Server.post("/gwalli/kkutuhot", async (req, res) => {
	if(!checkAdmin(req, res)) return;
	if(req.body.pw != GLOBAL.PASS) return res.sendStatus(400);
	
	noticeAdmin(req);
	const hits = (await parseKKuTuHot()).flat().map(({ _id, hit }) => [ _id, hit ]);
	
	try{
		await writeFile(GLOBAL.KKUTUHOT_PATH, JSON.stringify(Object.fromEntries(hits)));
		res.send(null);
	}catch(err){
		res.send(err);
	}
});
Server.post("/gwalli/users", (req, res) => {
	if(!checkAdmin(req, res)) return;
	if(req.body.pw != GLOBAL.PASS) return res.sendStatus(400);
	
	const list = parseList(req.body.list);
	
	if(!list) return res.sendStatus(400);
	list.forEach((item) => {
		MainDB.users.upsert([ '_id', item._id ]).set(item).send();
	});
	res.sendStatus(200);
});
Server.post("/gwalli/shop", (req, res) => {
	if(!checkAdmin(req, res)) return;
	if(req.body.pw != GLOBAL.PASS) return res.sendStatus(400);
	
	const list = parseList(req.body.list);
	
	if(!list) return res.sendStatus(400);
	try{
		list.forEach((item) => {
			item.core.options = JSON.parse(item.core.options);
		});
	}catch(e){
		return res.sendStatus(400);
	}
	list.forEach((item) => {
		MainDB.kkutu_shop.upsert([ '_id', item._id ]).set(item.core).send();
		MainDB.kkutu_shop_desc.upsert([ '_id', item._id ]).set(item.text).send();
	});
	res.sendStatus(200);
});

}
async function addTheme(TABLE, word, theme){
	const $doc = await TABLE.findOne([ '_id', word ]).run();
	
	if(!$doc) return TABLE.insert([ '_id', word ], [ 'type', "INJEONG" ], [ 'theme', theme ], [ 'mean', "＂1＂" ], [ 'flag', 2 ]).run();
	if($doc.theme.includes(theme)) return JLog.warn(`Word '${word}' already has the theme '${theme}'!`);
	const count = $doc.mean.split(/＂[0-9]+＂/g).length;
	
	await TABLE.update([ '_id', word ]).set(
		[ 'type', `${$doc.type},INJEONG` ],
		[ 'theme', `${$doc.theme},${theme}` ],
		[ 'mean', `${$doc.mean}＂${count}＂` ]
	).run();
}
function parseList(text){
	let list;
	
	try{
		list = JSON.parse(text).list;
	}catch(e){
		return null;
	}
	return Array.isArray(list) ? list : null;
}
function noticeAdmin(req, ...args){
	JLog.info(`[ADMIN] ${req.originalUrl} ${req.ip} | ${args.join(' | ')}`);
}
function checkAdmin(req, res){
	if(global.isPublic){
		if(req.session.profile){
			if(GLOBAL.ADMIN.indexOf(req.session.profile.id) == -1){
				req.session.admin = false;
				return res.send({ error: 400 }), false;
			}
		}else{
			req.session.admin = false;
			return res.send({ error: 400 }), false;
		}
	}else if(!isInternalIp(req.ip)){
		// In private (dev) mode without login, restrict admin features to internal networks to prevent exposure if deployed without pub.txt.
		return res.status(403).send("The admin page is only allowed from the internal network."), false;
	}
	return true;
}
/** The most used words: all, three letters, injeong only, English */
function parseKKuTuHot(){
	return Promise.all([
		`SELECT * FROM kkutu_ko WHERE hit > 0 ORDER BY hit DESC LIMIT 50`,
		`SELECT * FROM kkutu_ko WHERE _id ~ '^...$' AND hit > 0 ORDER BY hit DESC LIMIT 50`,
		`SELECT * FROM kkutu_ko WHERE type = 'INJEONG' AND hit > 0 ORDER BY hit DESC LIMIT 50`,
		`SELECT * FROM kkutu_en WHERE hit > 0 ORDER BY hit DESC LIMIT 50`
	].map((sql) => MainDB.kkutu['ko'].direct(sql)));
}
