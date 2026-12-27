-- Table definitions and a small word list for the end-to-end tests.

CREATE TABLE kkutu_cw_ko (
    _id integer NOT NULL PRIMARY KEY,
    map text,
    data text
);

CREATE TABLE kkutu_en (
    _id character varying(256) NOT NULL PRIMARY KEY,
    type text,
    mean text NOT NULL,
    hit integer DEFAULT 0 NOT NULL,
    theme text,
    flag integer
);

CREATE TABLE kkutu_injeong (
    _id character varying(256) NOT NULL PRIMARY KEY,
    theme text,
    "createdAt" bigint,
    writer text
);

CREATE TABLE kkutu_ko (
    _id character varying(256) NOT NULL PRIMARY KEY,
    type text,
    mean text NOT NULL,
    hit integer DEFAULT 0 NOT NULL,
    flag integer,
    theme text
);

CREATE TABLE kkutu_manner_en (
    _id character varying(256) NOT NULL PRIMARY KEY,
    "ESH_" boolean,
    "EKT_" boolean,
    "ESH_X" boolean,
    "EKT_X" boolean,
    "KAP_X" boolean,
    "KSH_X" boolean,
    "CSQ_" boolean,
    "KKT_X" boolean,
    "KSH_" boolean
);

CREATE TABLE kkutu_manner_ko (
    _id character varying(256) NOT NULL PRIMARY KEY,
    "KSH_" boolean,
    "KSH_XL" boolean,
    "KSH_L" boolean,
    "KKT_" boolean,
    "KKT_X" boolean,
    "KSH_X" boolean,
    "KKT_L" boolean,
    "KKT_XL" boolean,
    "KAP_" boolean,
    "KAP_X" boolean,
    "KSH_XLS" boolean,
    "KSH_S" boolean,
    "KAP_XL" boolean,
    "KSH_LS" boolean,
    "KKT_S" boolean,
    "KAP_XLS" boolean,
    "KKT_XLS" boolean,
    "KSH_XS" boolean,
    "KAP_LS" boolean,
    "KAP_L" boolean,
    "KAP_S" boolean,
    "KKT_XS" boolean,
    "KAP_XS" boolean,
    "ESH_X" boolean,
    "KDA_" boolean,
    "CSQ_" boolean,
    "KCW_" boolean,
    "KSS_" boolean,
    "KTY_" boolean,
    "HUN_X" boolean,
    "ESS_" boolean,
    "ETY_" boolean,
    "ESH_" boolean,
    "EKT_" boolean,
    "KKT_LS" boolean
);

CREATE TABLE kkutu_shop (
    _id character varying(64) NOT NULL PRIMARY KEY,
    cost bigint,
    hit integer DEFAULT 0 NOT NULL,
    term integer DEFAULT 0 NOT NULL,
    "group" text,
    "updatedAt" bigint,
    options json
);

CREATE TABLE kkutu_shop_desc (
    _id character varying(64) NOT NULL PRIMARY KEY,
    "name_ko_KR" text,
    "desc_ko_KR" text,
    "name_en_US" text,
    "desc_en_US" text
);

CREATE TABLE session (
    profile json,
    _id character varying(64) NOT NULL PRIMARY KEY,
    "createdAt" bigint
);

CREATE TABLE users (
    _id character varying(64) NOT NULL PRIMARY KEY,
    money bigint DEFAULT 0 NOT NULL,
    kkutu json,
    "lastLogin" bigint,
    box json,
    equip json,
    nickname text,
    "nickChanged" bigint DEFAULT 0 NOT NULL,
    exordial text,
    black text,
    "blockedUntil" text,
    server character varying(16),
    password text,
    friends json
);

CREATE TABLE ip_block (
    _id character varying(64) NOT NULL PRIMARY KEY,
    "reasonBlocked" text,
    "ipBlockedUntil" text
);

INSERT INTO kkutu_ko (_id, type, mean, hit, flag, theme) VALUES
	('반주단', '1', '＂1＂［1］（1）반주단 뜻풀이', 5, 0, '30'),
	('복와상', '1', '＂1＂［1］（1）복와상 뜻풀이', 5, 0, '30'),
	('어깨동무', '1', '＂1＂［1］（1）어깨동무 뜻풀이', 5, 0, '30'),
	('주주', '1', '＂1＂［1］（1）주주 뜻풀이', 5, 0, '30'),
	('복창', '1', '＂1＂［1］（1）복창 뜻풀이', 5, 0, '30'),
	('식객', '1', '＂1＂［1］（1）식객 뜻풀이', 5, 0, '30'),
	('음식', '1', '＂1＂［1］（1）음식 뜻풀이', 5, 0, '30'),
	('개석', '1', '＂1＂［1］（1）개석 뜻풀이', 5, 0, '30'),
	('수구', '1', '＂1＂［1］（1）수구 뜻풀이', 5, 0, '30'),
	('자객간인', '1', '＂1＂［1］（1）자객간인 뜻풀이', 5, 0, '30'),
	('반우주', '1', '＂1＂［1］（1）반우주 뜻풀이', 5, 0, '30'),
	('소주', '1', '＂1＂［1］（1）소주 뜻풀이', 5, 0, '30'),
	('주식공개', '1', '＂1＂［1］（1）주식공개 뜻풀이', 5, 0, '30'),
	('단어', '1', '＂1＂［1］（1）단어 뜻풀이', 5, 0, '30'),
	('석자', '1', '＂1＂［1］（1）석자 뜻풀이', 5, 0, '30'),
	('복무', '1', '＂1＂［1］（1）복무 뜻풀이', 5, 0, '30'),
	('수인', '1', '＂1＂［1］（1）수인 뜻풀이', 5, 0, '30'),
	('운와', '1', '＂1＂［1］（1）운와 뜻풀이', 5, 0, '30'),
	('복식탁구', '1', '＂1＂［1］（1）복식탁구 뜻풀이', 5, 0, '30'),
	('상수창', '1', '＂1＂［1］（1）상수창 뜻풀이', 5, 0, '30'),
	('가나다', '1', '＂1＂［1］（1）가나다 뜻풀이', 5, 0, '30'),
	('나비', '1', '＂1＂［1］（1）나비 뜻풀이', 5, 0, '30'),
	('다리', '1', '＂1＂［1］（1）다리 뜻풀이', 5, 0, '30'),
	('라디오', '1', '＂1＂［1］（1）라디오 뜻풀이', 5, 0, '30'),
	('마을', '1', '＂1＂［1］（1）마을 뜻풀이', 5, 0, '30'),
	('바다', '1', '＂1＂［1］（1）바다 뜻풀이', 5, 0, '30'),
	('사과', '1', '＂1＂［1］（1）사과 뜻풀이', 5, 0, '30'),
	('아기', '1', '＂1＂［1］（1）아기 뜻풀이', 5, 0, '30'),
	('자동차', '1', '＂1＂［1］（1）자동차 뜻풀이', 5, 0, '30'),
	('차례', '1', '＂1＂［1］（1）차례 뜻풀이', 5, 0, '30'),
	('카메라', '1', '＂1＂［1］（1）카메라 뜻풀이', 5, 0, '30'),
	('타자기', '1', '＂1＂［1］（1）타자기 뜻풀이', 5, 0, '30'),
	('파도', '1', '＂1＂［1］（1）파도 뜻풀이', 5, 0, '30'),
	('하늘', '1', '＂1＂［1］（1）하늘 뜻풀이', 5, 0, '30'),
	('가수', '1', '＂1＂［1］（1）가수 뜻풀이', 5, 0, '30'),
	('가방', '1', '＂1＂［1］（1）가방 뜻풀이', 5, 0, '30'),
	('나무', '1', '＂1＂［1］（1）나무 뜻풀이', 5, 0, '30'),
	('다람쥐', '1', '＂1＂［1］（1）다람쥐 뜻풀이', 5, 0, '30'),
	('라면', '1', '＂1＂［1］（1）라면 뜻풀이', 5, 0, '30'),
	('마음', '1', '＂1＂［1］（1）마음 뜻풀이', 5, 0, '30'),
	('바람', '1', '＂1＂［1］（1）바람 뜻풀이', 5, 0, '30'),
	('사랑', '1', '＂1＂［1］（1）사랑 뜻풀이', 5, 0, '30'),
	('아버지', '1', '＂1＂［1］（1）아버지 뜻풀이', 5, 0, '30'),
	('자전거', '1', '＂1＂［1］（1）자전거 뜻풀이', 5, 0, '30'),
	('차표', '1', '＂1＂［1］（1）차표 뜻풀이', 5, 0, '30'),
	('카드', '1', '＂1＂［1］（1）카드 뜻풀이', 5, 0, '30'),
	('타조', '1', '＂1＂［1］（1）타조 뜻풀이', 5, 0, '30'),
	('파랑', '1', '＂1＂［1］（1）파랑 뜻풀이', 5, 0, '30'),
	('하마', '1', '＂1＂［1］（1）하마 뜻풀이', 5, 0, '30'),
	('가로수', '1', '＂1＂［1］（1）가로수 뜻풀이', 5, 0, '30'),
	('나침반', '1', '＂1＂［1］（1）나침반 뜻풀이', 5, 0, '30'),
	('다시마', '1', '＂1＂［1］（1）다시마 뜻풀이', 5, 0, '30'),
	('마라톤', '1', '＂1＂［1］（1）마라톤 뜻풀이', 5, 0, '30'),
	('바구니', '1', '＂1＂［1］（1）바구니 뜻풀이', 5, 0, '30'),
	('사다리', '1', '＂1＂［1］（1）사다리 뜻풀이', 5, 0, '30'),
	('아이스크림', '1', '＂1＂［1］（1）아이스크림 뜻풀이', 5, 0, '30'),
	('자물쇠', '1', '＂1＂［1］（1）자물쇠 뜻풀이', 5, 0, '30'),
	('하모니카', '1', '＂1＂［1］（1）하모니카 뜻풀이', 5, 0, '30'),
	('기차', '1', '＂1＂［1］（1）기차 뜻풀이', 5, 0, '30'),
	('기러기', '1', '＂1＂［1］（1）기러기 뜻풀이', 5, 0, '30'),
	('비행기', '1', '＂1＂［1］（1）비행기 뜻풀이', 5, 0, '30'),
	('리본', '1', '＂1＂［1］（1）리본 뜻풀이', 5, 0, '30'),
	('디자인', '1', '＂1＂［1］（1）디자인 뜻풀이', 5, 0, '30'),
	('을지로', '1', '＂1＂［1］（1）을지로 뜻풀이', 5, 0, '30'),
	('음악', '1', '＂1＂［1］（1）음악 뜻풀이', 5, 0, '30'),
	('수박', '1', '＂1＂［1］（1）수박 뜻풀이', 5, 0, '30'),
	('방송', '1', '＂1＂［1］（1）방송 뜻풀이', 5, 0, '30'),
	('무지개', '1', '＂1＂［1］（1）무지개 뜻풀이', 5, 0, '30'),
	('개나리', '1', '＂1＂［1］（1）개나리 뜻풀이', 5, 0, '30'),
	('쥐구멍', '1', '＂1＂［1］（1）쥐구멍 뜻풀이', 5, 0, '30'),
	('오징어', '1', '＂1＂［1］（1）오징어 뜻풀이', 5, 0, '30'),
	('연못', '1', '＂1＂［1］（1）연못 뜻풀이', 5, 0, '30'),
	('람보', '1', '＂1＂［1］（1）람보 뜻풀이', 5, 0, '30'),
	('랑데부', '1', '＂1＂［1］（1）랑데부 뜻풀이', 5, 0, '30'),
	('도시', '1', '＂1＂［1］（1）도시 뜻풀이', 5, 0, '30'),
	('시장', '1', '＂1＂［1］（1）시장 뜻풀이', 5, 0, '30'),
	('장미', '1', '＂1＂［1］（1）장미 뜻풀이', 5, 0, '30'),
	('미술', '1', '＂1＂［1］（1）미술 뜻풀이', 5, 0, '30'),
	('술래', '1', '＂1＂［1］（1）술래 뜻풀이', 5, 0, '30'),
	('래퍼', '1', '＂1＂［1］（1）래퍼 뜻풀이', 5, 0, '30'),
	('표범', '1', '＂1＂［1］（1）표범 뜻풀이', 5, 0, '30'),
	('범인', '1', '＂1＂［1］（1）범인 뜻풀이', 5, 0, '30'),
	('인사', '1', '＂1＂［1］（1）인사 뜻풀이', 5, 0, '30'),
	('조개', '1', '＂1＂［1］（1）조개 뜻풀이', 5, 0, '30'),
	('본부', '1', '＂1＂［1］（1）본부 뜻풀이', 5, 0, '30'),
	('부자', '1', '＂1＂［1］（1）부자 뜻풀이', 5, 0, '30'),
	('늘보', '1', '＂1＂［1］（1）늘보 뜻풀이', 5, 0, '30');

INSERT INTO kkutu_en (_id, type, mean, hit, flag, theme) VALUES
	('apple', '0', '＂1＂apple', 5, 0, 'e05'),
	('about', '0', '＂1＂about', 5, 0, 'e05'),
	('above', '0', '＂1＂above', 5, 0, 'e05'),
	('bread', '0', '＂1＂bread', 5, 0, 'e05'),
	('break', '0', '＂1＂break', 5, 0, 'e05'),
	('candy', '0', '＂1＂candy', 5, 0, 'e05'),
	('dance', '0', '＂1＂dance', 5, 0, 'e05'),
	('eagle', '0', '＂1＂eagle', 5, 0, 'e05'),
	('early', '0', '＂1＂early', 5, 0, 'e05'),
	('earth', '0', '＂1＂earth', 5, 0, 'e05'),
	('fable', '0', '＂1＂fable', 5, 0, 'e05'),
	('giant', '0', '＂1＂giant', 5, 0, 'e05'),
	('green', '0', '＂1＂green', 5, 0, 'e05'),
	('heart', '0', '＂1＂heart', 5, 0, 'e05'),
	('house', '0', '＂1＂house', 5, 0, 'e05'),
	('island', '0', '＂1＂island', 5, 0, 'e05'),
	('jungle', '0', '＂1＂jungle', 5, 0, 'e05'),
	('kitchen', '0', '＂1＂kitchen', 5, 0, 'e05'),
	('lemon', '0', '＂1＂lemon', 5, 0, 'e05'),
	('light', '0', '＂1＂light', 5, 0, 'e05'),
	('magic', '0', '＂1＂magic', 5, 0, 'e05'),
	('night', '0', '＂1＂night', 5, 0, 'e05'),
	('ocean', '0', '＂1＂ocean', 5, 0, 'e05'),
	('paper', '0', '＂1＂paper', 5, 0, 'e05'),
	('queen', '0', '＂1＂queen', 5, 0, 'e05'),
	('river', '0', '＂1＂river', 5, 0, 'e05'),
	('stone', '0', '＂1＂stone', 5, 0, 'e05'),
	('table', '0', '＂1＂table', 5, 0, 'e05'),
	('uncle', '0', '＂1＂uncle', 5, 0, 'e05'),
	('valley', '0', '＂1＂valley', 5, 0, 'e05'),
	('water', '0', '＂1＂water', 5, 0, 'e05'),
	('window', '0', '＂1＂window', 5, 0, 'e05'),
	('yellow', '0', '＂1＂yellow', 5, 0, 'e05'),
	('zebra', '0', '＂1＂zebra', 5, 0, 'e05'),
	('elephant', '0', '＂1＂elephant', 5, 0, 'e05'),
	('engine', '0', '＂1＂engine', 5, 0, 'e05'),
	('orange', '0', '＂1＂orange', 5, 0, 'e05'),
	('garden', '0', '＂1＂garden', 5, 0, 'e05'),
	('doctor', '0', '＂1＂doctor', 5, 0, 'e05'),
	('teacher', '0', '＂1＂teacher', 5, 0, 'e05'),
	('summer', '0', '＂1＂summer', 5, 0, 'e05'),
	('winter', '0', '＂1＂winter', 5, 0, 'e05'),
	('animal', '0', '＂1＂animal', 5, 0, 'e05'),
	('number', '0', '＂1＂number', 5, 0, 'e05'),
	('letter', '0', '＂1＂letter', 5, 0, 'e05'),
	('answer', '0', '＂1＂answer', 5, 0, 'e05');

INSERT INTO kkutu_cw_ko (_id, map, data) VALUES (1, '쥐', '0,1,0,3,반주단|5,1,0,3,복와상|2,2,0,4,어깨동무|0,3,0,2,주주|6,3,0,2,복창|1,4,0,2,식객|5,4,0,2,음식|1,6,0,2,개석|5,6,0,2,수구|2,7,0,4,자객간인|0,1,1,3,반우주|1,0,1,2,소주|1,3,1,4,주식공개|2,1,1,2,단어|2,6,1,2,석자|5,1,1,2,복무|5,6,1,2,수인|6,0,1,2,운와|6,3,1,4,복식탁구|7,1,1,3,상수창');

INSERT INTO kkutu_shop (_id, cost, hit, term, "group", "updatedAt", options) VALUES
	('b3_do', -1, 0, 604800, 'BDG3', 1474817198996, '{ "gEXP": 0.05 }'),
	('b3_hwa', -1, 0, 604800, 'BDG3', 1474817198996, '{ "gEXP": 0.05 }'),
	('b3_pok', -1, 0, 604800, 'BDG3', 1474817198996, '{ "gEXP": 0.05 }'),
	('b2_fire', -1, 0, 604800, 'BDG2', 1474817198996, '{ "gEXP": 0.25 }'),
	('b2_metal', -1, 0, 604800, 'BDG2', 1474817198996, '{ "gMNY": 0.5 }'),
	('boxB3', -1, 0, 0, 'CNS', 1474817198996, '{}'),
	('dictPage', -1, 0, 0, 'CNS', 1474817198996, '{}'),
	('$WPC', -1, 0, 0, 'PIX', 1474817198996, '{}'),
	('test_hat', 100, 0, 0, 'Mhead', 1474817198996, '{ "gEXP": 0.1 }');

INSERT INTO kkutu_shop_desc (_id, "name_ko_KR", "desc_ko_KR", "name_en_US", "desc_en_US") VALUES
	('b3_do', 'b3_do 이름', 'b3_do 설명', 'b3_do name', 'b3_do description'),
	('b3_hwa', 'b3_hwa 이름', 'b3_hwa 설명', 'b3_hwa name', 'b3_hwa description'),
	('b3_pok', 'b3_pok 이름', 'b3_pok 설명', 'b3_pok name', 'b3_pok description'),
	('b2_fire', 'b2_fire 이름', 'b2_fire 설명', 'b2_fire name', 'b2_fire description'),
	('b2_metal', 'b2_metal 이름', 'b2_metal 설명', 'b2_metal name', 'b2_metal description'),
	('boxB3', 'boxB3 이름', 'boxB3 설명', 'boxB3 name', 'boxB3 description'),
	('dictPage', 'dictPage 이름', 'dictPage 설명', 'dictPage name', 'dictPage description'),
	('$WPC', '$WPC 이름', '$WPC 설명', '$WPC name', '$WPC description'),
	('test_hat', '시험 모자', '시험용 모자입니다.', 'Test hat', 'A hat for tests.');
