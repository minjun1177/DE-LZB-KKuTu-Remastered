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

$lib.Sock.roundReady = function(data, spec){
	clearBoard();
	$data._relay = true;
	$(".jjoriping,.rounds,.game-body").addClass("cw");
	$data._va = [];
	$data._lang = RULE[MODE[$data.room.mode]].lang;
	$data._board = data.board;
	$data._maps = [];
	$data._roundTime = $data.room.time * 1000;
	$data._fastTime = 10000;
	$stage.game.items.hide();
	$stage.game.bb.show();
	$lib.Sock.drawDisplay();
	drawRound(data.round);
	if(!spec) playSound('round_start');
	clearInterval($data._tTime);
};
$lib.Sock.turnEnd = function(id, data){
	const $sc = $("<div>").addClass("deltaScore").html(`+${data.score}`);
	const $uc = $(`#game-user-${id}`);
	
	
	if(data.score){
		const key = data.value;
		const l = key.length;
		$data._maps.push(key);
		for(let i=0; i<l; i++){
			$data._board = $data._board.replace(key.charAt(i), "　");
		}
		if(id == $data.id){
			playSound('success');
		}else{
			playSound('mission');
		}
		$lib.Sock.drawDisplay();
		addScore(id, data.score);
		updateScore(id, getScore(id));
		drawObtainedScore($uc, $sc);
	}else{
		stopBGM();
		$data._relay = false;
		playSound('horr');
	}
};
$lib.Sock.drawMaps = function(){
	$stage.game.bb.empty();
	$data._maps.sort((a, b) => b.length - a.length).forEach((item) => {
		$stage.game.bb.append($word(item));
	});
	function $word(text){
		const $R = $("<div>").addClass("bb-word");
		const len = text.length;
		
		for(let i=0; i<len; i++){
			$R.append($("<div>").addClass("bb-char").html(text.charAt(i)));
			// if(text.charAt(i) != "？") $c.css('color', "#EEEEEE");
		}
		return $R;
	}
};
$lib.Sock.drawDisplay = function(){
	const $a = $("<div>").css('height', "100%");
	let $c;
	const va = $data._board.split("");
	const size = ($data._lang == "ko") ? "12.5%" : "10%";
	
	va.forEach((item, index) => {
		$a.append($c = $("<div>").addClass(`sock-char sock-${item}`).css({ width: size, height: size }).html(item));
		if($data._va[index] && $data._va[index] != item){
			$c.html($data._va[index]).addClass("sock-picked").animate({ 'opacity': 0 }, 500);
		}
	});
	$data._va = va;
	$stage.game.display.empty().append($a);
	$lib.Sock.drawMaps();
};
$lib.Sock.turnStart = function(data, spec){
	clearInterval($data._tTime);
	$data._tTime = addInterval(turnGoing, TICK);
	playBGM('jaqwi');
};
$lib.Sock.turnGoing = $lib.Jaqwi.turnGoing;
$lib.Sock.turnHint = function(data){
	playSound('fail');
};
