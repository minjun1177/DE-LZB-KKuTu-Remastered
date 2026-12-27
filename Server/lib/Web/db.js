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

import { Pool } from 'pg';
import { createClient } from 'redis';
import GLOBAL from '../sub/global.json' with { type: 'json' };
import * as JLog from '../sub/jjlog.js';
import { PostgresTable, RankingTable } from '../sub/collection.js';
import '../sub/checkpub.js';

const LANG = [ "ko", "en" ];
const PG_RETRY_DELAY = 5000;

/**
 * The tables, available once `ready` has been called.
 * Whoever imports this module assigns `DB.ready = (Redis, Pg) => { ... }`.
 */
const DB = {};
export default DB;

const Redis = createClient({ url: process.env.REDIS_URL });
const Pg = new Pool({
	user: GLOBAL.PG_USER,
	password: GLOBAL.PG_PASSWORD,
	port: GLOBAL.PG_PORT,
	database: GLOBAL.PG_DATABASE,
	host: GLOBAL.PG_HOST,
	// Use a single connection so queries execute in order. Disconnections are recovered on the next query via the pool.
	max: 1,
	idleTimeoutMillis: 0
});

Redis.on('error', (err) => {
	JLog.error(`Error from Redis: ${err}`);
});
// The pool emits an error when an idle connection drops (e.g., DB restart). Handling this prevents the process from crashing.
Pg.on('error', (err) => {
	JLog.error(`Error from PostgreSQL: ${err}`);
});
// Redis is required (also serves as the web server session store). The client auto-retries until connected before startup.
Redis.connect().then(connectPg);

async function connectPg(){
	try{
		await Pg.query("SELECT 1");
	}catch(err){
		JLog.error(`Error when connect to PostgreSQL server: ${err} (retrying in 5 seconds)`);
		setTimeout(connectPg, PG_RETRY_DELAY);
		return;
	}
	createTables();
	if(DB.ready) DB.ready(Redis, Pg);
	else JLog.warn("DB.onReady was not defined yet.");
}
function createTables(){
	const table = (name) => new PostgresTable(Pg, name);
	
	DB.kkutu = {};
	DB.kkutu_cw = {};
	DB.kkutu_manner = {};
	
	DB.redis = new RankingTable(Redis, "KKuTu_Score");
	for(const lang of LANG){
		DB.kkutu[lang] = table(`kkutu_${lang}`);
		DB.kkutu_cw[lang] = table(`kkutu_cw_${lang}`);
		DB.kkutu_manner[lang] = table(`kkutu_manner_${lang}`);
	}
	DB.kkutu_injeong = table("kkutu_injeong");
	DB.kkutu_shop = table("kkutu_shop");
	DB.kkutu_shop_desc = table("kkutu_shop_desc");
	
	DB.session = table("session");
	DB.users = table("users");
	/* Enhanced User Block System [S] */
	DB.ip_block = table("ip_block");
	/* Enhanced User Block System [E] */
}
