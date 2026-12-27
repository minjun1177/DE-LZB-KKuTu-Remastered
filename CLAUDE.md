# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

KKuTu is a Korean/English online word game (word chain, consonant quiz, crossword, ...), a modified fork of JJoriping's KKuTu. Plain CommonJS JavaScript, no TypeScript, no linter. Longer references: `docs/ARCHITECTURE.md`, `docs/CONFIGURATION.md`, `docs/DOCKER.md`, and `Server/README.md` (DB schema).

## Commands

The npm root is `Server/lib`, not the repository root. `package.json` has no scripts.

```bash
cd Server/lib
npm ci --omit=optional                 # install
npx grunt default pack                 # build client JS into Web/public/js/*.min.js

node --test test/                      # all tests (node:test, no DB or Redis needed)
node --test test/special_rules.test.js # one file
node --test --test-name-pattern="column names" test/manner_maker.test.js  # one test
```

Always run `default` and `pack` together: `pack` wraps the game bundle in an IIFE, and running it alone wraps an already wrapped file.

```bash
cd Server                              # run the servers from here
node lib/Game/cluster.js 0 1           # game server: <server index> <worker count>
node lib/Web/cluster.js 1              # web server: <worker count>
./server-start-linux.sh                # 2 game clusters + web in background, logs in Server/*.log
./server-stop-linux.sh                 # kills every KKuTu cluster process on the machine

./docker-setup.sh up                   # from the repo root: full stack (also: logs, down)
```

Running needs PostgreSQL, Redis, and `Server/lib/sub/global.json` + `auth.json` (git-ignored; copy from `*.inc.json`). Tests also need `global.json` to exist, because `const.js` requires it. Uncaught exceptions are appended to `KKUTU_ERROR.log` in the repo root.

Data tools (both read `global.json` and touch the real database):

```bash
node lib/sub/manner_maker.js           # from Server/: preview the manner cache rebuild; --yes saves
node lib/Game/games/cw_maker.js --help # crossword board generator / checker
```

## Architecture

Two independent programs share PostgreSQL, Redis, `const.js` and `sub/`:

- **Web server** (`Web/main.js`): Express 4 + Pug pages, OAuth login (`Web/auth/`), JSON routes (`Web/routes/`). It keeps a WebSocket to each game master for player counts and friend events, authenticated by a key derived from `global.json`, so both servers must read the same file.
- **Game server** (`Game/cluster.js`): the primary runs `master.js` (the lobby, on `MAIN_PORTS[index]`); each forked worker runs `slave.js` (the rooms of one channel, on `ROOM_PORTS[index] + channel - 1`). `slave.js` also requires `master.js` for shared constants.

**Joining a room** crosses processes. The browser asks the master over the lobby socket, the master sends the worker a `room-reserve` IPC message, and the browser then opens a second socket to that worker, which rejects connections without a reservation. Workers report back through `process.send({ type: "room-..." })`, handled in the `Cluster.on('message')` switch in `master.js`. `Game/kkutu.js` (`Client`, `Room`, `Robot`) runs in both, branching on `Cluster.isWorker` / `isMaster`, so room state exists in both processes and changes must be kept in sync.

**Game modes.** `const.js` `RULE` maps a mode code (`KSH`, `KKT`, `HUN`, ...) to a `rule`, its allowed option keys, and flags. `Room.route()` calls the matching function in `Game/games/<rule>.js` with `this` set to the room, so those files use `var my = this` and export `init`, `getTitle`, `roundReady`, `turnStart`, `turnEnd`, `submit`, `getScore`, plus `readyRobot` for modes with `ai: true`. The browser mirrors this in `Web/lib/kkutu/rule_<rule>.js`. Rooms send `mode` as an index into `GAME_TYPE` (the key order of `RULE`), so do not reorder `RULE`.

**Client script.** `Web/lib/kkutu/*.js` are not modules: Grunt concatenates them in the order of `KKUTU_LIST` in `Gruntfile.js` into one shared scope. Edit these sources, never the ignored `*.min.js`.

**Database layer.** `sub/collection.js` is a Mongo-like builder over `pg`: `DB.users.findOne([ '_id', id ]).limit([ 'profile', true ]).on(callback, null, onFail)`. Nothing runs until `.on()` is called. `sub/lizard.js` `Tail` is a homemade promise (`R.go(value)` resolves, `.then(cb)` listens once); it is not a native Promise and cannot be awaited.

## Changing things that span several files

- **Special option** (e.g. `hyt` / `HanYungTa`): add it to `OPTIONS` and to the `opts` of each mode in `const.js`, and add `opt<Name>` and `expl<Name>` to the `kkutu` section of both `Web/lang/ko_KR.json` and `en_US.json`. Game code reads it as `my.opts.<lowercased name>` (`my.opts.hanyungta`), not by its three-letter key. The room dialogs render it automatically.
- **Input-converting options**: `Game/games/_input.js` holds the shared conversions, but the Morse, phonetic and most Hangul composition helpers are copied into each rule file, so a fix there usually has to be repeated.
- **Injeong theme** (e.g. `BUS`): add the code to `KO_INJEONG` / `EN_INJEONG` in `const.js` and `theme_<code>` to both language files.
- **Game mode**: `RULE`, `Game/games/<rule>.js`, `Web/lib/kkutu/rule_<rule>.js`, and `KKUTU_LIST` in `Gruntfile.js`.
- **Page layout**: desktop and mobile are separate templates (`views/kkutu.pug` and `views/m_kkutu.pug`, likewise portal and layout).

## Gotchas

- Client sources must be ES5 plus `const`: the minifier is UglifyJS 2, which fails on `let`, `for(const ...)`, arrow functions, template literals and other ES6 syntax. Server code can use modern syntax.
- `kkutu_manner_*` caches whether any word can follow a character. The game computes a value only while it is `NULL`, so after bulk changes to `kkutu_ko` / `kkutu_en`, rebuild it with `manner_maker.js`.
- `db.sql` in the current tree is an empty file, although the docs describe it as a ~40 MB seed. A new database, including the Docker one, gets no tables from it. The last full dump in history is `git show e883a32:db.sql`.
- `sub/pub.txt` existing (it is tracked) turns on public mode (`global.isPublic`).
- Restart both servers after changing server code or `const.js`. Language files are cached too; `GET /language/flush` reloads them (admin or internal network only).
