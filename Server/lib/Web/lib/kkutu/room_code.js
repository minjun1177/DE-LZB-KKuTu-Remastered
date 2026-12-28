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

// The room settings code, such as KSH-8P-5R-60S-MAN-MIS or KDA-8P-5R-60S-MIS+LOL+30:
// mode, players, rounds and round seconds, then the special rules and the chosen themes.

const ROOM_TIMES = [ 10, 30, 60, 90, 120, 150 ];

function encodeRoomCode({ mode, limit, round, time, opts, injpick }){
	const rule = RULE[MODE[mode]];
	const rules = rule.opts.filter((key) => OPTIONS[key] && opts[OPTIONS[key].name.toLowerCase()]);
	const themes = rule.opts.includes("ijp") ? injpick : [];

	return [ [ MODE[mode], `${limit}P`, `${round}R`, `${time * rule.time}S`, ...rules ].join('-'), ...themes ].join('+').toUpperCase();
}
/** Returns null for a code that the server would refuse. `themes` lists the selectable themes by language. */
function decodeRoomCode(code, themes){
	const parts = /^([A-Z]+)-(\d+)P-(\d+)R-(\d+)S((?:-\w+)*)((?:\+\w+)*)$/.exec(code.trim().toUpperCase());
	if(!parts) return null;
	const mode = MODE.indexOf(parts[1]);
	if(mode == -1) return null;
	const rule = RULE[MODE[mode]];
	const [ limit, round, seconds ] = parts.slice(2, 5).map(Number);
	const time = seconds / rule.time;
	const keys = parts[5].toLowerCase().split('-').slice(1);
	const available = rule.opts.includes("ijp") ? themes[rule.lang] : [];
	const injpick = parts[6].split('+').slice(1).map((name) => available.find((theme) => theme.toUpperCase() == name));

	if(limit < 2 || limit > 8 || round < 1 || round > 10 || !ROOM_TIMES.includes(time)) return null;
	if(!keys.every((key) => rule.opts.includes(key) && OPTIONS[key]) || injpick.includes(undefined)) return null;
	return { mode, limit, round, time, opts: Object.fromEntries(keys.map((key) => [ OPTIONS[key].name.toLowerCase(), true ])), injpick };
}
