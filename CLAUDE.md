# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

KKuTu is a Korean/English online word game (word chain, consonant quiz, crossword, ...), a modified fork of JJoriping's KKuTu. Plain JavaScript (ES modules, Node 24+), no TypeScript. Longer references: `docs/ARCHITECTURE.md`, `docs/CONFIGURATION.md`, `docs/DOCKER.md`, and `Server/README.md` (DB schema). What players see is described in `docs/GAME_MODES.md`, `docs/SPECIAL_RULES.md` and `docs/REWARDS.md`.

## Commands

The npm root is `Server/lib`, not the repository root.

```bash
cd Server/lib
npm ci                                 # install
npm run build                          # build client JS into Web/public/js/*.min.js
npm run lint                           # ESLint; add -- --fix for the mechanical ones

npm test                               # unit tests (node:test, no DB or Redis needed); also lints the game client
node --test --test-name-pattern="column names" test/manner_maker.test.js  # one test

npm run test:e2e                       # end-to-end tests, about 30 s
node --test test/e2e/rooms.test.js     # one end-to-end file
```

`test/e2e/harness.js` copies the tree to a temporary directory with its own `global.json` and starts a temporary PostgreSQL, Redis, game and web server, so it never touches the configured database. It needs the PostgreSQL server binaries (`/usr/lib/postgresql/*/bin` or `PG_BIN_DIR`) and `redis-server`. `KKUTU_LIB_DIR=<other checkout>/Server/lib` runs the same tests against another version, which is how to check that a refactoring keeps the behavior.

If the end-to-end tests time out waiting for Redis, the shell's `LC_ALL` names a locale that is not installed, and `redis-server` refuses to start. Run them with `LC_ALL=C.UTF-8`.

```bash
cd Server                              # run the servers from here
node lib/Game/cluster.js 0 1           # game server: <server index> <worker count>
node lib/Web/cluster.js 1              # web server: <worker count>
./server-start-linux.sh                # 2 game clusters + web in background, logs in Server/*.log
./server-stop-linux.sh                 # kills every KKuTu cluster process on the machine

./docker-setup.sh up                   # from the repo root: full stack (also: logs, down)
```

Running needs PostgreSQL, Redis, and `Server/lib/sub/global.json` + `auth.json` (git-ignored; copy from `*.inc.json`). Tests also need `global.json` to exist, because `const.js` imports it. Uncaught exceptions are appended to `KKUTU_ERROR.log` in the repo root.

Data tools (both read `global.json` and touch the real database):

```bash
node lib/sub/manner_maker.js           # from Server/: preview the manner cache rebuild; --yes saves
node lib/Game/games/cw_maker.js --help # crossword board generator / checker
```

## Architecture

Two independent programs share PostgreSQL, Redis, `const.js` and `sub/`:

- **Web server** (`Web/main.js`): Express 5 + Pug pages, OAuth login (`Web/auth/`), JSON routes (`Web/routes/`). It keeps a WebSocket to each game master for player counts and friend events, authenticated by a key derived from `global.json`, so both servers must read the same file.
- **Game server** (`Game/cluster.js`): the primary runs `master.js` (the lobby, on `MAIN_PORTS[index]`); each forked worker runs `slave.js` (the rooms of one channel, on `ROOM_PORTS[index] + channel - 1`). `slave.js` also imports `master.js` for shared constants.

**Joining a room** crosses processes. The browser asks the master over the lobby socket, the master sends the worker a `room-reserve` IPC message, and the browser then opens a second socket to that worker, which rejects connections without a reservation. Workers report back through `process.send({ type: "room-..." })`, handled in the `Cluster.on('message')` switch in `master.js`. `Game/kkutu.js` (`Client`, `Room`, `Robot`) runs in both, branching on `Cluster.isWorker` / `isPrimary`, so room state exists in both processes and changes must be kept in sync.

**Game modes.** `const.js` `RULE` maps a mode code (`KSH`, `KKT`, `HUN`, ...) to a `rule`, its allowed option keys, and flags. `Room.route()` calls the matching function in `Game/games/<rule>.js` with `this` set to the room, so those files use `const my = this` and export `init`, `getTitle`, `roundReady`, `turnStart`, `turnEnd`, `submit`, `getScore`, plus `readyRobot` for modes with `ai: true`. The browser mirrors this in `Web/lib/kkutu/rule_<rule>.js`. Rooms send `mode` as an index into `GAME_TYPE` (the key order of `RULE`), so do not reorder `RULE`.

**Client script.** `Web/lib/kkutu/*.js` are not modules: `build.js` joins them in the order of `GAME_FILES` into one shared scope, wraps that in a function and minifies it with esbuild. A single file therefore uses names that others declare; `test/client.test.js` lints the joined result. Edit these sources, never the ignored `*.min.js`.

**Database layer.** `sub/collection.js` is a Mongo-like builder over `pg`: `await DB.users.findOne([ '_id', id ]).limit([ 'profile', true ]).run()`. Nothing runs until `run()` (returns a promise) or `send()` (a write nobody waits for) is called. The tables exist only after `DB.ready` was called. A failed query is logged and rejects with `DatabaseError`.

**Promises nobody awaits.** An unhandled rejection reaches the `uncaughtException` handler, and a room worker exits 10 seconds later, closing every room on its channel. Wrap work started from timers and messages in `background()` from `sub/collection.js`: it ignores `DatabaseError` but lets real bugs surface. `Room.route()` already does this for the rule functions.

**Saving progress.** The web server changes money, items and enhancements while the same player is in a room, so a process never stores its copy of an account as a whole. `flush()` in `Game/kkutu.js` merges only what changed since the last load (`Game/progress.js`). Web routes that read, compute and store run inside `UserLock.exclusive()`.

**Mutable modules.** `Web/db.js` and `Game/kkutu.js` export one object by default because other modules assign to it (`DB.ready`, `KKuTu.onClientMessage`). Everything else uses named exports, usually imported as a namespace (`import * as Const`).

## Changing things that span several files

- **Special option** (e.g. `hyt` / `HanYungTa`): add it to `OPTIONS` and to the `opts` of each mode in `const.js`, and add `opt<Name>` and `expl<Name>` to the `kkutu` section of both `Web/lang/ko_KR.json` and `en_US.json`. Game code reads it as `my.opts.<lowercased name>` (`my.opts.hanyungta`), not by its three-letter key. The room dialogs render it automatically.
- **Input-converting options**: `Game/games/_input.js` holds the shared conversions, but the Morse, phonetic and most Hangul composition helpers are copied into each rule file, so a fix there usually has to be repeated.
- **Injeong theme** (e.g. `BUS`): add the code to `KO_INJEONG` / `EN_INJEONG` in `const.js` and `theme_<code>` to both language files.
- **Game mode**: `RULE` in `const.js`, `Game/games/<rule>.js`, `Rule` in `Game/kkutu.js`, `Web/lib/kkutu/rule_<rule>.js`, and `GAME_FILES` in `build.js`.
- **Any mode, special rule, topic, score or reward**: `docs/GAME_MODES.md`, `docs/SPECIAL_RULES.md` and `docs/REWARDS.md` repeat the lists and numbers from the code. Update them and their `.ko.md` versions.
- **Page layout**: desktop and mobile are separate templates (`views/kkutu.pug` and `views/m_kkutu.pug`, likewise portal and layout).

## Gotchas

- Client sources target ES2020 browsers: esbuild rewrites newer syntax, but newer built-ins (such as `Object.hasOwn`) are not polyfilled.
- Passport issues a new session id during login. Anything keyed by the session id must be stored in `finishLogin` (`Web/routes/login.js`), not in the strategy callback.
- The npm `overrides` pin patched versions below unmaintained OAuth strategies. Do not swap a strategy for another package: user ids come from its `profile.id`.
- `kkutu_manner_*` caches whether any word can follow a character. The game computes a value only while it is `NULL`, so after bulk changes to `kkutu_ko` / `kkutu_en`, rebuild it with `manner_maker.js`.
- `db.sql` in the current tree is an empty file, although the docs describe it as a ~40 MB seed. A new database, including the Docker one, gets no tables from it. The last full dump in history is `git show e883a32:db.sql`.
- `sub/pub.txt` existing (it is tracked) turns on public mode (`global.isPublic`).
- Under the systemd services (`deploy/`), the web server serves `Web/public` from this checkout, so `npm run build` publishes the client at once while the game servers keep running the old code. When a change touches the messages between them, build only as part of the deployment (`deploy/update.sh`).
- Restart both servers after changing server code or `const.js`. Language files are cached too; `GET /language/flush` reloads them (admin or internal network only).
