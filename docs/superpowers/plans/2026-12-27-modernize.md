# Modernization Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move the Node 12 era code base to Node 24, ES modules, async/await and current dependencies without changing behavior.

**Architecture:** An end-to-end harness copies `Server/lib` to a temporary directory with its own `global.json`, PostgreSQL and Redis, so the same scenarios run against the old and the new tree. Syntax is converted by ESLint autofixes, which refuse unsafe rewrites; module wiring and asynchronous code are converted by hand.

**Tech Stack:** Node 24, Express 5, Pug 3, Passport 0.7, node-redis, connect-redis, pg, ws 8, esbuild, ESLint, node:test.

**Spec:** `docs/superpowers/specs/2026-12-27-modernize-design.md`

## Global Constraints

- Start commands stay `node lib/Game/cluster.js 0 1` and `node lib/Web/cluster.js 1`.
- `global.json` / `auth.json` format, public URLs, and `Web/public/js/*.min.js` paths stay.
- The key order of `RULE` in `const.js` stays.
- No schema change. Redis `sess:` sessions and the `KKuTu_Score` key stay readable.
- jQuery stays. Browser target: ES2020.
- Tests never connect to the configured database.

## Review Focus

- A database error while a game runs: it is logged and the worker survives.
- A restarted Redis or PostgreSQL: both servers reconnect by themselves.
- Logging in with OAuth: the user is logged in right after the redirect.
- Malformed WebSocket input: no crash.
- Query strings with nested or repeated keys: pages still answer.

---

### Task 1: End-to-end harness and baseline

**Files:**
- Create: `Server/lib/test/e2e/harness.js`, `Server/lib/test/e2e/schema.sql`, `Server/lib/test/e2e/web.test.js`, `Server/lib/test/e2e/game.test.js`

**Interfaces:**
- Produces: `startStack({ libDir, isPublic, config }) -> Promise<Stack>` with `Stack = { webUrl, lobbyPort, sql(text), logs(), restartRedis(), stop() }` and `connect(stack, sid) -> Promise<Player>` with `Player = { messages, send(type, data), waitFor(type, predicate), createRoom(options), joinRoom(id), close() }`.
- `KKUTU_LIB_DIR` selects the tree under test; the default is this one.

- [ ] Write the harness: temporary PostgreSQL cluster, Redis, and a copy of the tree with generated configuration.
- [ ] Web tests: every public page answers 200; `/servers` lists the game server; `/language/kkutu/ko_KR` returns `window.L = `; local login, profile edit, shop purchase, logout; OAuth login through a fake strategy.
- [ ] Game tests: lobby `welcome`, create, join, chat, start, a Classic turn, robot practice in each mode, malformed input, disconnect.
- [ ] Run them against an untouched checkout of `main`. Expected: PASS.
- [ ] Commit.

### Task 2: Dependencies

**Files:** Modify `Server/lib/package.json`, `package-lock.json`, `Web/main.js`, `Web/db.js`, `Web/routes/login.js`, `sub/collection.js`, `sub/jjlog.js`

- [ ] Upgrade majors, drop `body-parser` and `colors`, set `engines.node` to `>=24`.
- [ ] Port node-redis calls and `connect-redis`; save the login profile after Passport regenerates the session.
- [ ] Run unit and end-to-end tests and `npm audit`. Expected: PASS, no unexplained high or critical finding.
- [ ] Commit.

### Task 3: ES modules and modern syntax on the server

**Files:** Modify every server file; create `Server/lib/eslint.config.js`

**Interfaces:**
- Modules whose exports are assigned from outside (`Web/db.js`, `Game/kkutu.js`, `sub/checkpub.js`) have one mutable object as their default export. Every other module uses named exports.

- [ ] Convert `require`/`exports` to `import`/`export`, and the tests with them.
- [ ] Apply `no-var`, `prefer-const`, `prefer-arrow-callback`, `object-shorthand`, `prefer-template`; fix by hand what the autofix refuses. `no-undef` must be clean, because modules are strict.
- [ ] Run all tests. Expected: PASS.
- [ ] Commit.

### Task 4: Native promises

**Files:** Modify `sub/collection.js`, `Game/**`, `Web/routes/*`, `Web/main.js`; delete `sub/lizard.js`; create `Server/lib/test/collection.test.js`

**Interfaces:**
- Produces: `query.run() -> Promise<rows | row>`; rejects on a database error after logging it. `.on(callback, check, onFail)` stays for fire-and-forget writes.

- [ ] Test `run()`: resolves rows, resolves one row for `findOne`, rejects on error; `.on()` without `onFail` swallows the error.
- [ ] Replace `Lizard.Tail` / `Lizard.all`, keeping the order of game messages.
- [ ] Convert web routes to `async` handlers.
- [ ] Run all tests and compare message sequences with the baseline. Expected: same.
- [ ] Commit.

### Task 5: Browser code

**Files:** Create `Server/lib/build.js`; delete `Gruntfile.js`; modify `Web/lib/**`, `Server/server-grunt-linux.sh`, `Dockerfile`

- [ ] `npm run build` writes the same `*.min.js` files with esbuild, wrapping the game bundle once.
- [ ] Modernize the sources with the same lint rules.
- [ ] Load the pages in a real browser: no console error, and a practice game runs.
- [ ] Commit.

### Task 6: Tooling and documentation

**Files:** Create `.github/workflows/ci.yml`; modify `README.md`, `CLAUDE.md`, `docs/*`, `Server/README.md`

- [ ] Scripts `build`, `lint`, `test`, `test:e2e`; a workflow running all four on Node 24.
- [ ] Update every mention of Grunt, Node versions, and `lizard.js`.
- [ ] Commit.
