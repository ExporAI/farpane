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
  internal/mcp         MCP server (Streamable HTTP)
apps/web/              management UI source (Vite + React + shadcn/ui)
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

## Visual design (Stitch)

Design authority: Stitch project "Farpane Console"
(projects/13977723468045011699), screens: console + login.
Deep ink-blue canvas (#0A0F1C), sky azure accent (#38BDF8),
soft rounded cards with hairline borders, translucent status
pills with pulsing dot for AI activity, greeting header with
status filter chips, friendly Chinese copy throughout.
