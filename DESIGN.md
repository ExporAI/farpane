# Farpane — Design

## Components

```
farpane (Go binary, this repo)
  cmd/farpane          entrypoint: serve | version
  internal/config      environment configuration
  internal/store       profile/user registry (atomic JSON, interface
                       boundary for a future SQLite/Postgres store)
  internal/dockerapi   Docker Engine API client over unix socket
  internal/profile     profile lifecycle service
  internal/lease       watch/control lease + presence
  internal/geo         exit-IP geo detection (direct or via proxy)
  internal/auth        sessions, API keys, roles
  internal/audit       append-only audit log
  internal/httpapi     REST API (AIP-style), takeover/CDP proxy,
                       embedded web UI
  internal/httpapi/mcp.go  MCP server (Streamable HTTP)
apps/web/              management UI source (Vite + React + Material UI)
internal/webui/        built UI assets, embedded via go:embed
image/browser/         fingerprint-chromium profile image
deploy/                compose + install assets
```

## Invariants

- Profile containers publish no host ports; all access is proxied
  through the agent with authentication.
- The agent is the only component holding Docker socket access.
- Snapshot tar format is the contract with Farpane Cloud.
- Watch mode is server-enforced view-only VNC; control mode holds
  a lease that drops CDP and pauses MCP page operations.

## Visual design (Material)

Material UI (MUI) component system, Roboto typeface.
Navigation drawer + app bar shell; profile cards (default) or
table list; right detail drawer with snapshots/logs/self-check
tabs. Dark ink-blue canvas, sky accent, status chips
(AI working = green, human control = amber, idle = blue,
stopped = grey). Copy is short and plain in both zh-CN and en;
locale follows the browser on first visit, then local storage.
View mode (grid/list) and theme also persist locally.
