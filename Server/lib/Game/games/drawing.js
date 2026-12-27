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

import * as Const from '../../const.js';
import * as Lizard from '../../sub/lizard.js';

let DB;
let DIC;

export function init(_DB, _DIC){
	DB = _DB;
	DIC = _DIC;
}
export function getTitle(){
	const R = new Lizard.Tail();
	const my = this;

	my.game.done = [];
	setTimeout(() => {
		R.go("①②③④⑤⑥⑦⑧⑨⑩");
	}, 500);
	return R;
}
export function roundReady(){
	const my = this;
	const ijl = my.opts.injpick.length;

	function getRandomIntInclusive(min, max) {
		return Math.floor(Math.random() * (max - min + 1)) + min;
	}

	clearTimeout(my.game.qTimer);
	clearTimeout(my.game.hintTimer);
	clearTimeout(my.game.hintTimer2);
	clearTimeout(my.game.hintTimer3);
	clearTimeout(my.game.hintTimer4);
	my.game.themeBonus = 0.3 * Math.log(0.6 * ijl + 1);
	my.game.winner = [];
	my.game.giveup = [];
	my.game.round++;
	my.game.roundTime = my.time * 1000;
	my.game.fullImageString = ""
	if(my.game.round <= my.round){
		my.game.theme = my.opts.injpick[Math.floor(Math.random() * ijl)];
		getAnswer.call(my, my.game.theme).then(($ans) => {
			if(!my.game.done) return;
			if(!my.gaming) return;

			// 주제에 맞는 문제가 더 없으면(모두 출제됨 등) 게임을 끝낸다. (null 접근으로 서버가 죽던 문제)
			if(!$ans || !$ans._id){
				my.game.round = my.round;
				my.roundEnd();
				return;
			}
			my.game.late = false;
			my.game.answer = $ans;
			my.game.done.push($ans._id);
			$ans.mean = ($ans.mean.length > 20) ? $ans.mean : getConsonants($ans._id, Math.round($ans._id.length / 2));
			my.game.hint = getHint($ans, my.game.theme);
			my.game.painter = (my.game.firstWinner ? my.game.firstWinner  : my.game.seq[getRandomIntInclusive(0, my.game.seq.length - 1)]);
			my.game.firstWinner = null;
			my.byMaster('roundReady', {
				round: my.game.round,
				theme: my.game.theme,
				painter: my.game.painter
			}, true);
			setTimeout(my.turnStart, 2400);
		});
	}else{
		my.roundEnd();
	}
}
export function turnStart(){
	const my = this;
	

	if(!my.game.answer) return;

	my.game.conso = getConsonants(my.game.answer._id, 1);
	my.game.roundAt = (new Date()).getTime();
	my.game.meaned = 0;
	my.game.primary = 0;
	my.game.qTimer = setTimeout(my.turnEnd, my.game.roundTime);
	my.game.hintTimer = setTimeout(() => { turnHint.call(my); }, my.game.roundTime * 0.2)
	my.game.hintTimer2 = setTimeout(() => { turnHint.call(my); }, my.game.roundTime * 0.4)
	my.game.hintTimer3 = setTimeout(() => { turnHint.call(my); }, my.game.roundTime * 0.6);
	my.game.hintTimer4 = setTimeout(() => { turnHint.call(my); }, my.game.roundTime * 0.8);

	// 정답은 그림을 그리는 사람에게만 보낸다. (모두에게 보내면 개발자 도구로 정답을 볼 수 있다)
	sendTurnStart.call(my, {
		roundTime: my.game.roundTime,
		theme: my.game.theme
	});
}
function sendTurnStart(data){
	const my = this;
	let $c;

	if(my.practice){
		if(($c = DIC[my.master])) $c.send('turnStart', Object.assign({}, data, { word: my.game.answer._id }));
		return;
	}
	for(const i in DIC){
		$c = DIC[i];
		if($c.place != my.id) continue;
		$c.send('turnStart', (i == my.game.painter) ? Object.assign({}, data, { word: my.game.answer._id }) : data);
	}
}
function turnHint(){
	const my = this;
	if(my.game.hint){
		my.byMaster('turnHint', {
			hint: my.game.hint[my.game.meaned++]
		}, true);
	}
}
export function turnEnd(){
	const my = this;

	if(my.game.answer){
		my.game.late = true;
		my.byMaster('turnEnd', {
			answer: my.game.answer ? my.game.answer._id : ""
		});
	}
	my.game._rrt = setTimeout(my.roundReady, 2500);
}
export function submit(client, text){
	const my = this;
	
	const $ans = my.game.answer;
	const now = (new Date()).getTime();
	const play = (my.game.seq ? my.game.seq.includes(client.id) : false) || client.robot;
	const gu = my.game.giveup ? my.game.giveup.includes(client.id) : true;

	if(!my.game.winner) return;
	// 그림을 그리는 사람은 정답을 알고 있으므로 정답을 입력해도 점수를 얻지 못하고, 채팅으로도 보내지 않는다.
	if(client.id == my.game.painter && $ans && text == $ans._id) return;
	if(my.game.winner.indexOf(client.id) == -1
		&& text == $ans._id
		&& play && !gu
	){
		const t = now - my.game.roundAt;
		if(my.game.primary == 0) if(my.game.roundTime - t > 10000){ // 가장 먼저 맞힌 시점에서 10초 이내에 맞히면 점수 약간 획득
			clearTimeout(my.game.qTimer);
			my.game.qTimer = setTimeout(my.turnEnd, 10000);
		}
		clearTimeout(my.game.hintTimer);
		const score = my.getScore(text, t);
		my.game.primary++;
		my.game.winner.push(client.id);
		if(!my.game.firstWinner) {
			my.game.firstWinner = client.id;
		}
		client.game.score += score;
		client.publish('turnEnd', {
			target: client.id,
			ok: true,
			value: text,
			score,
			bonus: 0
		}, true);
		client.invokeWordPiece(text, 0.9);
		while(my.game.meaned < my.game.hint.length){
			turnHint.call(my);
		}
	}else if(play && !gu && (text == "gg" || text == "ㅈㅈ")){
		my.game.giveup.push(client.id);
		client.publish('turnEnd', {
			target: client.id,
			giveup: true
		}, true);
	}else{
		client.chat(text);
	}
	if(play) if(my.game.primary + my.game.giveup.length + 1 >= my.game.seq.length){
		clearTimeout(my.game.hintTimer);
		clearTimeout(my.game.hintTimer2);
		clearTimeout(my.game.hintTimer3);
		clearTimeout(my.game.hintTimer4);
		clearTimeout(my.game.qTimer);
		my.game.fullImageString = ""
		my.turnEnd();
	}
}
export function getScore(text, delay){
	const my = this;
	const rank = my.game.hum - my.game.primary + 3;
	const tr = 1 - delay / my.game.roundTime;
	const score = 60 * Math.pow(rank, 1.4) * ( 0.5 + 0.5 * tr );

	return Math.round(score * my.game.themeBonus);
}
function getConsonants(word, lucky){
	let R = "";
	
	const len = word.length;
	const rv = [];

	lucky = lucky || 0;
	while(lucky > 0){
		const c = Math.floor(Math.random() * len);
		if(rv.includes(c)) continue;
		rv.push(c);
		lucky--;
	}
	for(let i=0; i<len; i++){
		let c = /[가-힣a-zA-Z]/.test(word.charAt(i));

		if(!c || rv.includes(i)){
			R += word.charAt(i);
			continue;
		} else {
			if(/[가-힣]/.test(word.charAt(i))) {
				c = Math.floor((word.charCodeAt(i)  - 44032) / 588);
			} else {
				c = Const.INIT_SOUNDS.length - 1
			}
		}
		R += Const.INIT_SOUNDS[c];
	}
	return R;
}
function getHint($ans, theme){
	const R = [];
	const h1 = $ans.mean.split($ans._id).join("★");
	let h2;
	let tries = 0;

	R.push([theme]);
	R.push(getConsonants($ans._id, Math.ceil($ans._id.length / 2)));

	R.push(h1);
	// 항상 같은 결과가 나오는 단어에서 무한 반복을 막는다.
	do{
		h2 = getConsonants($ans._id, Math.ceil($ans._id.length / 2));
	}while(h1 == h2 && ++tries < 20);
	R.push(h2);

	return R;
}
function getAnswer(theme, nomean){
	const my = this;
	const R = new Lizard.Tail();
	if(my.rule.lang == 'ko') {
		const args = [ [ '_id', { $nin: my.game.done } ] ];

		args.push([ 'theme', new RegExp(`(,|^)(${theme  })(,|$)`) ]);
		args.push([ 'type', Const.KOR_GROUP ]);
		args.push([ 'flag', { $lte: 7 } ]);
		if (!my.opts.unlimited) {
			if (my.opts.short) {
				args.push([ 'length(_id)', { $gte: 1}]);
				args.push([ 'length(_id)', { $lte: 4}]);
			} else {
				args.push([ 'length(_id)', { $gte: 2}]);
				args.push([ 'length(_id)', { $lte: 10}]);
			}
		}
		DB.kkutu['ko'].find.apply(my, args).on(($res) => {
			if(!$res) return R.go(null);
			let len = $res.length;

			if (!len) return R.go(null);
			do{
				const pick = Math.floor(Math.random() * len);
				if($res[pick]._id.length >= 2) if($res[pick].type == "INJEONG" || $res[pick].mean.length >= 0){
					return R.go($res[pick]);
				}
				$res.splice(pick, 1);
				len--;
			}while(len > 0);
			R.go(null);
		});
		return R;
	} else if(my.rule.lang == 'en') {
		const args = [ [ '_id', { $nin: my.game.done } ] ];

		args.push([ 'theme', new RegExp(`(,|^)(${theme  })(,|$)`) ]);
		if (!my.opts.unlimited) {
			if (!my.opts.short) {
				args.push([ 'length(_id)', { $gte: 4}]);
				args.push([ 'length(_id)', { $lte: 16}]);
			} else {
				args.push([ 'length(_id)', { $gte: 2}]);
				args.push([ 'length(_id)', { $lte: 8}]);
			}
		}
		DB.kkutu['en'].find.apply(my, args).on(($res) => {
			if(!$res) return R.go(null);
			let len = $res.length;

			if(!len) return R.go(null);
			do{
				const pick = Math.floor(Math.random() * len);
				if($res[pick]._id.length >= 2) if($res[pick].type == "INJEONG" || $res[pick].mean.length >= 0){
					return R.go($res[pick]);
				}
				$res.splice(pick, 1);
				len--;
			}while(len > 0);
			R.go(null);
		});
		return R;
	}
}