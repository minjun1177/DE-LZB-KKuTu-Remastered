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

import DB from '../Web/db.js';
const len = Number(process.argv[2] || 10);

DB.ready = async function(){
	let rank = 0;
	let phit = 0;
	
	const $res = await DB.kkutu['ko'].find([ 'hit', { $gte: 1 } ]).sort([ 'hit', -1 ]).limit(len).run();
	
	$res.forEach(({ _id, hit }, i) => {
		// 히트 수가 같으면 순위도 같다.
		if(phit != hit){
			rank = i + 1;
			phit = hit;
		}
		console.log(`${rank}위. ${_id} (${hit})`);
	});
	process.exit();
};
