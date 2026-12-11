# AGENTS.md — Working agreement

Production-grade open-source software, not a demo. AGPL-3.0 with
commercial dual licensing.

## Rules

1. Every session ends with commit + push.
2. Go style: gofmt, small packages named by domain noun, no
   `utils`/`core`/`common`/`helpers` packages. Errors wrapped with
   context; no panics in request paths.
3. Third-party first where a maintained library exists; stdlib
   where Go idiom prefers it. Justify new dependencies.
4. APIs follow Google AIP resource style where practical.
5. Decisions get an ADR in docs/adr; specs in docs/specs; plans
   in docs/plans; standards in docs/standard.
6. Security boundaries: profile containers publish no ports;
   tenant/user input never reaches the Docker API unvalidated;
   secrets never logged.
7. Tests for lease, auth, store, and geo parsing are mandatory.
