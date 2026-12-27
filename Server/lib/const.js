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

import Crypto from 'node:crypto';
import GLOBAL from './sub/global.json' with { type: 'json' };

export const KKUTU_MAX = 400; // 서버 최대 동시접속자 수
export const MAIN_PORTS = GLOBAL.MAIN_PORTS; // 운영 서버 포트
export const TEST_SERVERS = GLOBAL.TEST_SERVERS ?? []; // Indexes of the game servers in test mode
export const TESTERS = [ ...GLOBAL.ADMIN, ...(GLOBAL.TESTER ?? []) ]; // Accounts that may enter a server in test mode
export const SPAM_CLEAR_DELAY = 1600; // 스팸 기록 삭제 시간 간격 (밀리초)
export const SPAM_ADD_DELAY = 750; // 스팸 기록 추가 시간 간격 (밀리초)
export const SPAM_LIMIT = 7; // 스팸으로 간주하는 입력 횟수
export const BLOCKED_LENGTH = 10000; // 차단 단어 길이 제한
export const KICK_BY_SPAM = 9; // 스팸으로 간주하여 강제퇴장 입력 횟수
export const MAX_OBSERVER = 4; // 관전자 최대 인원
// Key presented when the web server connects to the game server. Only processes reading the same global.json can generate it.
export const WEB_SERVER_KEY = Crypto.createHmac('sha256', String(GLOBAL.PASS) + String(GLOBAL.PG_PASSWORD)).update("kkutu-web-server").digest('hex');
export const WAF = GLOBAL.WAF; // 웹 방화벽 사용 여부
export const ROOM_PORTS = GLOBAL.ROOM_PORTS; // 게임 방 서버 포트
export const IS_SECURED = GLOBAL.IS_SECURED; // SSL 사용 여부
export const SSL_OPTIONS = GLOBAL.SSL_OPTIONS; // SSL 옵션
export const OPTIONS = {
	'man': { name: "Manner" },
	'ext': { name: "Injeong" },
	'mis': { name: "Mission" },
	'loa': { name: "Loanword" },
	'prv': { name: "Proverb" },
	'str': { name: "Strict" },
	'k32': { name: "Sami" },
	'no2': { name: "No2" },
	'unk': { name: "Unknown" },
	'ezm': { name: "EasyMission" },
	'low': { name: "LongWord" },
	'hrd': { name: "Hard" },
	'wcw': { name: "Morse" },
	'wpn': { name: "Phonetic" },
	'onl': { name: "Onlylong" },
	'ons': { name: "Onlyshort" },
	'nni': { name: "NoNoInjeong"},
	'ulm': { name: "Unlimited" },
	'sht': { name: "Short" },
	'ggu': { name: "GganGganunknown" },
	'nam': { name: "Nicknam"},
	'muu': { name: "Muuu" },
	'hyt': { name: "HanYungTa"}
}; // 특수규칙 옵션
export const MOREMI_PART = [ 'back', 'eye', 'mouth', 'shoes', 'clothes', 'head', 'lhand', 'rhand', 'front' ];
export const CATEGORIES = [ "all", "spec", "skin", "badge", "head", "eye", "mouth", "clothes", "hs", "back" ];
export const AVAIL_EQUIP = [
	"NIK", "BDG1", "BDG2", "BDG3", "BDG4",
	"Mhead", "Meye", "Mmouth", "Mhand", "Mclothes", "Mshoes", "Mback"
];
export const GROUPS = {
	'spec': [ "PIX", "PIY", "PIZ", "CNS" ],
	'skin': [ "NIK" ],
	'badge': [ "BDG1", "BDG2", "BDG3", "BDG4" ],
	'head': [ "Mhead" ],
	'eye': [ "Meye" ],
	'mouth': [ "Mmouth" ],
	'clothes': [ "Mclothes" ],
	'hs': [ "Mhand", "Mshoes" ],
	'back': [ "Mback", "Mfront" ]
};
/**
 * @TODO 비사전의 무언가 제한
 */
export const RULE = { // 규칙
/*
	유형: { lang: 언어,
		rule: 이름,
		opts: [ 추가 규칙 ],
		time: 시간 상수,
		ai: AI 가능?,
		big: 큰 화면?,
		ewq: 현재 턴 나가면 라운드 종료?
	}
*/
	'EKT': { lang: "en",
		rule: "Classic",
		opts: [ "man", "ext", "mis", "unk", "wcw", "wpn", "onl", "ons", "nni", "hyt" ],
		time: 1,
		ai: true,
		big: false,
		ewq: true
	},
	'ESH': { lang: "en",
		rule: "Classic",
		opts: [ "ext", "mis", "unk", "wcw", "wpn", "onl", "ons", "nni", "hyt" ],
		time: 1,
		ai: true,
		big: false,
		ewq: true
	},
	'KKT': { lang: "ko",
		rule: "Classic",
		opts: [ "man", "ext", "mis", "loa", "str", "k32", "unk", "ezm", "wcw", "wpn", "nni", "ggu", "nam", "muu", "hyt" ],
		time: 1,
		ai: true,
		big: false,
		ewq: true
	},
	'KSH': { lang: "ko",
		rule: "Classic",
		opts: [ "man", "ext", "mis", "loa", "str", "unk", "ezm", "wcw", "wpn", "onl", "ons", "nni", "ggu", "nam", "muu", "hyt" ],
		time: 1,
		ai: true,
		big: false,
		ewq: true
	},
	'CSQ': { lang: "ko",
		rule: "Jaqwi",
		opts: [ "ijp", "wcw", "wpn", "muu", "hyt" ],
		time: 1,
		ai: true,
		big: false,
		ewq: false
	},
	'KCW': { lang: "ko",
		rule: "Crossword",
		opts: [ "wcw", "wpn", "muu", "hyt" ],
		time: 2,
		ai: false,
		big: true,
		ewq: false
	},
	'KTY': { lang: "ko",
		rule: "Typing",
		opts: [ "prv", "low", "hrd" ],
		time: 1,
		ai: false,
		big: false,
		ewq: false
	},
	'ETY': { lang: "en",
		rule: "Typing",
		opts: [ "prv", "low" ],
		time: 1,
		ai: false,
		big: false,
		ewq: false
	},
	'KAP': { lang: "ko",
		rule: "Classic",
		opts: [ "man", "ext", "mis", "loa", "str", "unk", "ezm", "wcw", "wpn", "onl", "ons", "nni", "ggu", "nam", "muu", "hyt" ],
		time: 1,
		ai: true,
		big: false,
		_back: true, // ?
		ewq: true
	},
	'HUN': { lang: "ko",
		rule: "Hunmin",
		opts: [ "ext", "mis", "loa", "str", "wcw", "wpn", "nni", "ggu", "nam", "muu", "hyt" ],
		time: 1,
		ai: true,
		big: false,
		ewq: true
	},
	'KDA': { lang: "ko",
		rule: "Daneo",
		opts: [ "ijp", "mis", "ezm", "wcw", "wpn", "onl", "ons", "muu", "hyt" ],
		time: 1,
		ai: true,
		big: false,
		ewq: true
	},
	'EDA': { lang: "en",
		rule: "Daneo",
		opts: [ "ijp", "mis", "wcw", "wpn", "onl", "ons", "hyt" ],
		time: 1,
		ai: true,
		big: false,
		ewq: true
	},
	'KSS': { lang: "ko",
		rule: "Sock",
		opts: [ "no2", "wcw", "wpn", "onl", "ons", "nni", "nam", "muu", "hyt" ],
		time: 1,
		ai: false,
		big: true,
		ewq: false
	},
	'ESS': { lang: "en",
		rule: "Sock",
		opts: [ "no2", "wcw", "wpn", "onl", "ons", "nni", "hyt" ],
		time: 1,
		ai: false,
		big: true,
		ewq: false
	},
	'KDG': { lang: "ko",
		rule: "Drawing",
		opts: [ "ijp", "sht", "ulm" ],
		time: 1,
		ai: false,
		big: true,
		ewq: true
	},
	'EDG': { lang: "en",
		rule: "Drawing",
		opts: [ "ijp", "sht", "ulm" ],
		time: 1,
		ai: false,
		big: true,
		ewq: true
	}
};
export function getPreScore(text, chain, tr){
	return 2 * (Math.pow(5 + 7 * (text || "").length, 0.74) + 0.88 * (chain || []).length) * ( 0.5 + 0.5 * tr );
}
export function getPenalty(chain, score){
	return -1 * Math.round(Math.min(10 + (chain || []).length * 2.1 + score * 0.15, score));
}
export const GAME_TYPE = Object.keys(RULE);
export const EXAMPLE_TITLE = {
	'ko': "가나다라마바사아자차",
	'en': "abcdefghij"
};
export const INIT_SOUNDS = [ "ㄱ", "ㄲ", "ㄴ", "ㄷ", "ㄸ", "ㄹ", "ㅁ", "ㅂ", "ㅃ", "ㅅ", "ㅆ", "ㅇ", "ㅈ", "ㅉ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ", "○" ];
export const MISSION_ko = [ "가", "나", "다", "라", "마", "바", "사", "아", "자", "차", "카", "타", "파", "하" ];
export const EZ_MISSION_ko = [ "이", "기", "자", "도", "지", "사", "리", "스", "트", "법" ]; // TODO - Add easy missions - OK
export const MISSION_en = [ "a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l", "m", "n", "o", "p", "q", "r", "s", "t", "u", "v", "w", "x", "y", "z" ];

export const KO_INJEONG = [ // 한국어 어인정 주제
	"IMS", "VOC", "KRR", "KTV",
	"NSK", "KOT", "DOT", "DRR", "DGM", "RAG", "LVL",
	"LOL", "MRN", "MMM", "MAP", "MKK", "MNG",
	"MOB", "HYK", "CYP", "HRH", "STA", "OIJ",
	"KGR", "ESB", "ELW", "OIM", "OVW", "NEX", /*"WOW",*/ // 왜 주석임
	"YRY", "KPO", "JLN", "JAN", "ZEL", "POK", "HAI",
	"HSS", "KMV", "HDC", "HOS", "BMK", "SCO", "RMJ", "MAN", "HGS", "SSH", "UNU", "HHG", "MCJ", "GBD", "GSI", "HRP", "BUS"
];
export const EN_INJEONG = [
	"LOL"
];
export const KO_THEME = [ // 한국어 테마인데 어인정 아닌 주제
	"30", "40", "60", "80", "90",
	"140", "150", "160", "170", "190",
	"220", "230", "240", "270", "310",
	"320", "350", "360", "420", "430",
	"450", "490", "530", "1001"
];
export const EN_THEME = [
	"e05", "e08", "e12", "e13", "e15",
	"e18", "e20", "e43"
];
export const IJP_EXCEPT = [
	"OIJ"
];
export const KO_IJP = KO_INJEONG.concat(KO_THEME).filter((item) => !IJP_EXCEPT.includes(item));
export const EN_IJP = EN_INJEONG.concat(EN_THEME).filter((item) => !IJP_EXCEPT.includes(item));
export const KOR_STRICT = /(^|,)(1|INJEONG)($|,)/;
export const KOR_GROUP = new RegExp(`(,|^)(${[
	"0", "1", "3", "7", "8", "11", "9",
	"16", "15", "17", "2", "18", "20", "26", "19",
	"INJEONG"
].join('|')})(,|$)`);
export const ENG_ID = /^[a-z]+$/i;
export const KOR_FLAG = {
	LOANWORD: 1, // 외래어
	INJEONG: 2,	// 어인정
	SPACED: 4, // 띄어쓰기를 해야 하는 어휘
	SATURI: 8, // 방언
	OLD: 16, // 옛말
	MUNHWA: 32 // 문화어
};
export function getRule(mode){
	return RULE[GAME_TYPE[mode]];
}
