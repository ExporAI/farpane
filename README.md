# Farpane

Remote fingerprint browsers, open source: persistent profiles run
on your server, AI agents operate them over MCP/CDP, humans watch
(view-only) or take control with an explicit lease.

One profile = one container = one fingerprint identity. Login
state lives in a volume and survives restarts, upgrades, and
snapshot rollback.

## Quick start

```bash
cd deploy && ./install.sh
# UI on http://127.0.0.1:8080 (loopback only by design)
```

Front the agent with Cloudflare Tunnel, Tailscale Serve, or an SSH
tunnel. **Never expose port 8080 directly**: the agent holds Docker
socket access, which is host-root equivalent.

## Highlights

- Management UI, REST API, MCP server (snapshot/click/type/wait/
  tabs/downloads/upload + profile management)
- Watch/control lease: watching never disturbs automation;
  taking control pauses the AI explicitly
- Authenticated proxies (SOCKS5/HTTP) with exit-IP timezone/language
  auto-calibration through the proxy
- Snapshot/rollback, encrypted backup/restore, scheduled backups
- Multi-user roles, audit log, health watchdog, idle auto-stop
- Extensions, fingerprint self-check, disk/cache management

## Architecture

Go single-binary agent + fingerprint-chromium profile image.
See DESIGN.md and docs/adr/.

## License

AGPL-3.0 with commercial dual licensing. See LICENSE and NOTICE.
The hosted cloud edition is a separate proprietary product.
