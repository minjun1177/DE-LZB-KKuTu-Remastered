# Modernization design

## Intent

The code base was written for Node 12. Bring it to current practice so that it
receives security fixes and is easier to maintain, **without changing what it
does**: game rules, pages, database, configuration and wire protocol stay as
they are.

## Goals

1. **Pin behavior first.** Characterization tests for web responses, login,
   joining a room and playing a round, run against a throwaway PostgreSQL and
   Redis, never the configured ones.
2. **Dependencies.** Move to current majors. Drop packages that the platform or
   Express replaces (`body-parser`, `colors`). Every login provider keeps
   working; unmaintained OAuth modules are kept or replaced, not removed.
3. **Server.** Node 24, ES modules, `const`/`let`, `async`/`await`. Replace the
   homemade promise in `sub/lizard.js`.
4. **Browser code.** esbuild instead of Grunt/UglifyJS 2, modern syntax.
5. **Tooling.** ESLint, npm scripts, GitHub Actions, updated documentation.

## Non-goals

- TypeScript, a front-end framework, or removing jQuery.
- Gameplay, layout, or schema changes; fixing unrelated bugs.

## Constraints

- Same commands: `node lib/Game/cluster.js 0 1`, `node lib/Web/cluster.js 1`,
  the shell scripts, and Docker.
- Same `global.json` / `auth.json` format, public URLs, and `*.min.js` paths.
- Same order of the `RULE` keys in `const.js`.
- Stored data stays readable: Redis `sess:` sessions, scores, and all tables.
- Browsers without ES2020 support (for example Internet Explorer) are dropped.

## Known traps

- `Tail.then` calls back synchronously; a native promise does not. Each
  conversion must preserve the observable order of game messages.
- Passport 0.6+ regenerates the session id at login, while `login.js` stores
  the profile under the id from before it. Save after regeneration.
- `ws` 8 delivers messages as `Buffer`; the installed 3.3.3 delivers strings.
- ES modules are strict: implicit globals throw at run time.
- `/language/flush` relies on `require.cache` to reload the language files.

## Approaches

| Approach | Trade-off |
| --- | --- |
| **Modern JavaScript (chosen)** | No server build step, small behavioral risk |
| TypeScript | Type safety, but rooms passed as `this` need a redesign |

## Left to the builder

Module boundaries, test harness layout, lint rule selection, and which
unmaintained OAuth modules to keep.
