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

import _Escape from 'pg-escape';
import * as JLog from './jjlog.js';

/** Fills in the placeholders %% %s %I %L %Q %k %K %V. */
function Escape(str, ...args){
	let i = 0;
	
	return str.replace(/%([%sILQkKV])/g, (_, type) => {
		if(type == '%') return '%';
		
		const arg = args[i++];
		switch(type){
			case 's': return _Escape.string(arg);
			case 'I': return _Escape.ident(arg);
			case 'L': return _Escape.literal(arg);
			case 'Q': return _Escape.dollarQuotedString(arg);
			case 'k': return _Escape.asSKey(arg);
			case 'K': return _Escape.asKey(arg);
			case 'V': return _Escape.asValue(arg);
		}
	});
}

// (JSON ENDPOINT) KEY
_Escape.asSKey = function(val){
	if(val.indexOf(".") == -1) return _Escape.asKey(val);
	const c = val.split('.').map((item, x) => x ? _Escape.literal(item) : _Escape.ident(item));
	
	return `${c.slice(0, c.length - 1).join('->')}->>${c[c.length - 1]}`;
};
// KEY
_Escape.asKey = function(val){
	if(val.indexOf(".") == -1){
		const v = _Escape.ident(val);
		
		if(v.charAt(0) == "\"") return v;
		else return `"${v}"`;
	}
	const ar = val.split('.'), aEnd = ar.pop();
	
	return `${ar.map((item, x) => x ? `'${_Escape.literal(item)}'` : _Escape.ident(item)).join('->')  }->>'${aEnd}'`;
};
// VALUE
_Escape.asValue = function(val){
	const type = typeof val;
	
	// Converting null to JSON stores the string 'null', making cleared ban reasons appear populated.
	if(val === null || val === undefined) return "NULL";
	if(val instanceof Array) return _Escape.literal(`{${val.join(',')}}`);
	if(type == 'number') return val;
	if(type == 'string') return _Escape.literal(val);
	return _Escape.literal(JSON.stringify(val));
};

/** Rejection reason of a failed query. The failure has already been logged. */
export class DatabaseError extends Error {
	constructor(cause){
		super(String(cause), { cause });
		this.name = "DatabaseError";
	}
}
export function ignoreDatabaseError(err){
	if(!(err instanceof DatabaseError)) throw err;
}
/**
 * For work nobody waits for. A failed query must not take the process down; any other error still does.
 * Returns the same promise, so that a caller may wait for it after all.
 */
export function background(promise){
	promise.catch(ignoreDatabaseError);
	return promise;
}
// Queries take either pairs ([ key, value ], ...) or one object. Empty pairs are skipped.
function toPairs(args){
	if(Array.isArray(args[0])) return args.filter(Boolean);
	return Object.entries(args[0] ?? {}).filter(([ , value ]) => value);
}
function uQuery(q, id){
	const res = [];
	let noId = true;
	
	for(const i in q){
		let c = q[i][0];
		
		if(q[i][0] == "_id"){
			noId = false;
		}else if(c.split) if((c = c.split('.')).length > 1){
			const jo = {};
			let j = jo;
			
			q[i][0] = c.shift();
			while(c.length > 1){
				j = j[c.shift()] = {};
			}
			j[c.shift()] = q[i][1];
			q[i][1] = JSON.stringify(jo);
		}
		res.push([ q[i][0], q[i][1] ]);
	}
	if(noId) res.push([ '_id', id ]);
	return res;
}
function sqlSelect(q){
	if(!Object.keys(q).length) return "*";
	
	return q.map((item) => {
		if(!item[1]) throw new Error(item[0]);
		return Escape("%K", item[0]);
	}).join(', ');
}
function sqlWhere(q){
	if(!Object.keys(q).length) return "TRUE";

	function whereKey(key){
		// Support SQL function expressions such as length(_id) in query keys.
		if(typeof key == 'string' && key.indexOf('(') !== -1 && key.indexOf(')') !== -1) return key;
		return Escape("%K", key);
	}
	
	function wSearch(item){
		let c;
		const k = whereKey(item[0]);
		
		if(item[1] === null) return Escape("%s IS NULL", k);
		if((c = item[1]['$not']) !== undefined) return Escape("NOT (%s)", wSearch([ item[0], c ]));
		if((c = item[1]['$ne']) !== undefined){
			if(c === null) return Escape("%s IS NOT NULL", k);
			return Escape("%s IS DISTINCT FROM %V", k, c);
		}
		if((c = item[1]['$nand']) !== undefined) return Escape("%s & %V = 0", k, c);
		if((c = item[1]['$lte']) !== undefined) return Escape("%s<=%V", k, c);
		if((c = item[1]['$gte']) !== undefined) return Escape("%s>=%V", k, c);
		if((c = item[1]['$in']) !== undefined){
			if(!c.length) return "FALSE";
			return Escape("%s IN (%s)", k, c.map((i) => Escape("%V", i)).join(','));
		}
		if((c = item[1]['$nin']) !== undefined){
			if(!c.length) return "TRUE";
			return Escape("%s NOT IN (%s)", k, c.map((i) => Escape("%V", i)).join(','));
		}
		if(item[1] instanceof RegExp) return Escape("%s ~ %L", k, item[1].source);
		return Escape("%s=%V", k, item[1]);
	}
	return q.map(wSearch).join(' AND ');
}
function sqlSet(q, inc){
	if(!q){
		JLog.warn("[sqlSet] Invalid query.");
		return null;
	}
	function doN(k, v){
		return inc ? Escape("%K=%K+%V", k, k, v) : Escape("%K=%V", k, v);
	}
	function doJ(k, p, v){
		if(!inc) return Escape("%K=jsonb_set(%K,%V,%V,true)", k, k, p, v);
		JLog.warn("[sqlSet] Cannot increase a value in JSON object.");
		return null;
	}
	return q.map((item) => {
		const c = item[0].split('.');
		
		if(c.length == 1){
			return doN(item[0], item[1]);
		}
		/* JSON 값 내부를 수정하기
			1. UPSERT 할 수 없다.
			2. 한 쿼리에 여러 값을 수정할 수 없다.
		*/
		if(typeof item[1] == 'number') item[1] = item[1].toString();
		return doJ(c[0], c.slice(1), item[1]);
	}).join(', ');
}
function sqlIK(q){
	return q.map((item) => Escape("%K", item[0])).join(', ');
}
function sqlIV(q){
	return q.map((item) => Escape("%V", item[1])).join(', ');
}

class Query {
	#origin;
	#table;
	#mode;
	#where;
	#fields = [];
	#count;
	#order;
	#set;
	#inc;
	
	constructor(origin, table, mode, where){
		this.#origin = origin;
		this.#table = table;
		this.#mode = mode;
		this.#where = where;
	}
	/** Either the number of rows or the fields to read: `limit(20)`, `limit([ 'money', true ], [ 'box', true ])` */
	limit(...args){
		if(typeof args[0] == 'number') this.#count = args[0];
		else this.#fields = [ ...args.filter(Boolean), [ '_id', true ] ];
		return this;
	}
	/** `sort([ 'hit', -1 ])`: 1 for ascending, -1 for descending */
	sort(...args){
		this.#order = toPairs(args);
		return this;
	}
	/** Values for update and upsert */
	set(...args){
		this.#set = toPairs(args);
		return this;
	}
	/** Amounts to add in an update */
	inc(...args){
		this.#inc = toPairs(args);
		return this;
	}
	toString(){
		const where = () => Escape(" WHERE %s", sqlWhere(this.#where));
		
		switch(this.#mode){
			case "findOne":
			case "find": {
				const count = (this.#mode == "findOne") ? 1 : this.#count;
				let sql = Escape("SELECT %s FROM %I", sqlSelect(this.#fields), this.#table) + where();
				
				if(this.#order) sql += Escape(" ORDER BY %s", this.#order.map(([ key, direction ]) => key + ((direction == 1) ? ' ASC' : ' DESC')).join(','));
				if(count) sql += Escape(" LIMIT %V", count);
				return sql;
			}
			case "insert":
				return Escape("INSERT INTO %I (%s) VALUES (%s)", this.#table, sqlIK(this.#where), sqlIV(this.#where));
			case "update":
				return Escape("UPDATE %I SET %s", this.#table, this.#inc ? sqlSet(this.#inc, true) : sqlSet(this.#set)) + where();
			case "upsert": {
				// 업데이트 대상을 항상 _id(q의 가장 앞 값)로 가리키는 것으로 가정한다.
				const values = uQuery(this.#set, this.#where[0][1]);
				
				return Escape("INSERT INTO %I (%s) VALUES (%s)", this.#table, sqlIK(values), sqlIV(values))
					+ Escape(" ON CONFLICT (_id) DO UPDATE SET %s", sqlSet(this.#set));
			}
			case "remove":
				return Escape("DELETE FROM %I", this.#table) + where();
			default:
				throw new Error(`Unhandled mode: ${this.#mode}`);
		}
	}
	/**
	 * Runs the query. Resolves the row (or undefined) for findOne, otherwise the rows
	 * with the number of affected rows as `rowCount`. Rejects with a DatabaseError.
	 */
	async run(){
		const res = await execute(this.#origin, this.toString());
		
		if(this.#mode == "findOne") return res.rows[0];
		// for...in 으로 결과를 도는 코드가 많으므로 열거되지 않는 속성으로 붙인다.
		return Object.defineProperty(res.rows, 'rowCount', { value: res.rowCount, enumerable: false });
	}
	/** Runs the query without waiting for it. A failure is only logged. */
	send(){
		background(this.run());
	}
}
async function execute(origin, sql){
	try{
		return await origin.query(sql);
	}catch(err){
		JLog.error(`Error when querying: ${sql}`);
		JLog.error(`Context: ${err}`);
		throw new DatabaseError(err);
	}
}

/** A table: `table.findOne([ '_id', id ]).limit([ 'money', true ]).run()` */
export class PostgresTable {
	#origin;
	#name;
	
	constructor(origin, name){
		this.#origin = origin;
		this.#name = name;
	}
	#query(mode, where){
		return new Query(this.#origin, this.#name, mode, where.filter(Boolean));
	}
	findOne(...where){ return this.#query("findOne", where); }
	find(...where){ return this.#query("find", where); }
	insert(...values){ return this.#query("insert", values); }
	update(...where){ return this.#query("update", where); }
	upsert(...where){ return this.#query("upsert", where); }
	remove(...where){ return this.#query("remove", where); }
	async createColumn(name, type){
		await execute(this.#origin, Escape("ALTER TABLE %I ADD COLUMN %K %I", this.#name, name, type));
	}
	/** Runs plain SQL and resolves the rows. */
	async direct(sql){
		JLog.warn(`Direct query: ${sql}`);
		return (await execute(this.#origin, sql)).rows;
	}
}

/** The score ranking, a sorted set. A Redis failure must not stop a game, so it is logged and treated as "no data". */
export class RankingTable {
	#origin;
	#key;
	
	constructor(origin, key){
		this.#origin = origin;
		this.#key = key;
	}
	async #try(command){
		try{
			return await command();
		}catch(err){
			JLog.error(`Error from Redis: ${err}`);
			return null;
		}
	}
	async #range(from, count){
		const items = await this.#try(() => this.#origin.zRangeWithScores(this.#key, from, from + count - 1, { REV: true }));
		
		// Scores have always been sent to the client as strings.
		return (items || []).map(({ value, score }, i) => ({ id: value, rank: from + i, score: String(score) }));
	}
	async putGlobal(id, score){
		await this.#try(() => this.#origin.zAdd(this.#key, { score, value: id }));
		return id;
	}
	getGlobal(id){
		return this.#try(() => this.#origin.zRevRank(this.#key, id));
	}
	async getPage(page, size){
		return { page, data: await this.#range(page * size, size) };
	}
	async getSurround(id, size = 8){
		const rank = Number(await this.getGlobal(id)) || 0;
		
		return { target: id, data: await this.#range(Math.max(0, rank - Math.round(size / 2 + 1)), size) };
	}
}
