# Cloudflare ports design

**Goal:** serve the game through Cloudflare's free proxy without Origin Rules.
Fewer servers or workers are acceptable; changing the game protocol is not needed.

## Approaches

| Approach | Trade-off |
|----------|-----------|
| **Supported ports only (chosen)** | Settings only, but one worker per game server |
| One port 443, web server relays sockets by path | Keeps the workers, needs new relay code |
| `cloudflared` instead of minitunnel | No open ports, but replaces the tunnel and changes the socket URLs |

## Design

- Web 443 (local 4430), server 0 on 2053/2083, server 1 on 2087/2096. 8443 is spare.
- `IS_SECURED` and `WAF` are on: Node ends TLS with an Origin CA certificate and
  reads the player's address from `CF-Connecting-IP`.
- minitunnel forwards the five ports as TCP and admits only Cloudflare's IPv4 ranges.
- `global.json`, `tunnel.sh` and the certificate stay out of the repository.

## Switching over

1. Set the SSL/TLS mode and install the certificate.
2. Stop the old servers and tunnel, then start the new ones with Node 24.
3. Check the page, both lobbies and a room on each server through the domain.

To go back, stop these and start the old servers and tunnel again.
