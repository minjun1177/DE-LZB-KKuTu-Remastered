// Builds the browser scripts: Web/lib -> Web/public/js/*.min.js. Run: npm run build
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { transform } from 'esbuild';

const SOURCE_DIR = path.join(import.meta.dirname, 'Web/lib');
const OUTPUT_DIR = path.join(import.meta.dirname, 'Web/public/js');
const BANNER = `/**
Rule the words! KKuTu Online
Copyright (C) 2017 JJoriping(op@jjo.kr)

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program. If not, see <http://www.gnu.org/licenses/>.
*/
`;
const PAGES = [ 'global', 'in_login', 'in_game_kkutu_help', 'in_admin', 'in_portal', 'in_loginfail' ];
/** The game client. These files share one scope, so their order matters. */
export const GAME_FILES = [
	'head', 'room_code', 'ready',
	'rule_classic', 'rule_jaqwi', 'rule_crossword', 'rule_typing', 'rule_hunmin', 'rule_daneo', 'rule_drawing', 'rule_sock',
	'body', 'tail'
].map((name) => path.join(SOURCE_DIR, 'kkutu', `${name}.js`));

export async function readGame(){
	const sources = await Promise.all(GAME_FILES.map((file) => readFile(file, 'utf8')));
	
	return sources.join('\n');
}
async function build(name, source){
	const { code } = await transform(source, { minify: true, target: 'es2020', charset: 'utf8', legalComments: 'none', banner: BANNER, sourcefile: `${name}.js` });
	
	await writeFile(path.join(OUTPUT_DIR, `${name}.min.js`), code);
}

if(import.meta.main){
	await mkdir(OUTPUT_DIR, { recursive: true });
	await Promise.all([
		...PAGES.map(async (name) => build(name, await readFile(path.join(SOURCE_DIR, `${name}.js`), 'utf8'))),
		// The function keeps the game state out of reach of the browser console.
		readGame().then((source) => build('in_game_kkutu', `(function(){${source}\n})();`))
	]);
	console.log(`Built ${PAGES.length + 1} files in ${path.relative(process.cwd(), OUTPUT_DIR) || '.'}`);
}
