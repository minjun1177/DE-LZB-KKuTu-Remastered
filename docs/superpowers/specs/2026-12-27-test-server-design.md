# Test server mode

**Goal:** bring back the test server mode that commit 3ad9444 removed, so that
operators can check a new version, or do maintenance, while players stay out.

**Behavior**

- `global.json` lists the game servers in test mode in `TEST_SERVERS` (indexes
  into `MAIN_PORTS`). It is read at startup, so only that game server restarts.
- Only accounts in `ADMIN` and `TESTER` may enter. Everybody else, guests
  included, gets error 503 and is disconnected.
- Testers see the test server notice after joining the lobby.
- Both keys are optional. Without them nothing changes.

**Approaches**

1. Put an existing server in test mode (chosen): it reuses ports that are
   already public. Players cannot use that server in the meantime.
2. A separate server on its own ports, as before: it needs two ports, and only
   8443 is left of the HTTPS ports that Cloudflare proxies.
3. A separate checkout with its own database: isolates the data, but has to be
   installed and maintained separately.

**Non-goals:** a separate database (experience and money earned in test mode are
real), a different client script per server, and a mark in the server list.
