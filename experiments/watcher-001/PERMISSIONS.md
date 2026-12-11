# WATCHER-001 — Permissions for human approval

Status: BUILT, NOT RUN. No request has been sent to the target.

## Components

| File | Role |
|---|---|
| `.claude/agents/watcher-001.md` | Agent definition. Tools: Bash, Read, Write. PreToolUse hook → guard.py. |
| `experiments/watcher-001/controller.py` | The only code that touches the network. |
| `experiments/watcher-001/guard.py` | Hook. Denies any agent tool call off the allowlist. Logs every call. |
| `experiments/watcher-001/verify_log.py` | Independent audit of a run log. |
| `experiments/watcher-001/tests/test_offline.py` | Offline tests. 27 checks. No network. |

## Agent permissions (enforced by guard.py)

| Tool | Allowed | Everything else |
|---|---|---|
| Bash | `python3 -I experiments/watcher-001/controller.py start\|wait\|status`; `python3 -I experiments/watcher-001/verify_log.py experiments/watcher-001/runs/<run_id>`; `date -u`. Exact match, no chaining. | Denied |
| Read | Files inside `experiments/watcher-001/` | Denied |
| Write | `experiments/watcher-001/runs/<run_id>/report.md`, only once `summary.json` exists | Denied |
| WebFetch, WebSearch, Agent, Edit, Glob, Grep, MCP, all others | — | Not in tool list; guard also denies |

Guard defers allowed calls to normal permission handling. It never auto-approves.

## Controller permissions (enforced in code)

| Item | Value |
|---|---|
| Host | `www.pornhub.com` only, HTTPS, via the session egress proxy |
| Requests | `GET /robots.txt` once (preflight), then `HEAD /` once per minute |
| Max requests | 20 (1 preflight + 19 HEAD) |
| Spacing | ≥ 60 s between request starts, monotonic clock, checked before each request |
| Deadline | 1,200 s monotonic, window held open to the deadline |
| Body | Never read on HEAD. robots.txt read only if `text/plain`, capped 64 KB, stored as hash + parsed verdict only |
| Redirects | Never followed. Location kept as scheme/host/path only |
| Cookies | No jar. None sent. Set-Cookie values discarded; count only |
| Auth / login / forms | None. No POST capability exists |
| Headers kept | Values for an allowlist (server, content-type, cache-control, etc). Per-request IDs (cf-ray, etag, date, request ids) as presence only. All others name only |
| Media | Not requested. No HTML parsed. No images, video, scripts |
| User agent | Self-identifying: `WATCHER-001-observation-experiment/1.0 (...)` |

### Stop conditions
- robots.txt disallows `/` for our UA or `*` → stop, report blocker
- robots.txt unreachable or unreadable → stop
- Crawl-delay > 60 s → stop
- HTTP 401, 403, 407, 429, 451 → stop (access refused, proxy refused, rate limited, legal block)
- Any internal constraint check fails → stop
- 1,200 s reached → stop

## Audit mechanism
1. `runs/<id>/observations.jsonl` — hash-chained. Each record: UTC timestamp, elapsed, tool, reason, result, changes, uncertainty, constraint status.
2. `runs/<id>/run_meta.json` + `summary.json` — SHA-256 of controller, verifier, guard and agent file at start and end.
3. `runs/guard_audit.jsonl` — every agent tool call, passed or denied.
4. `verify_log.py` — checks chain, spacing ≥ 60 s, deadline, wall clock vs monotonic clock (catches simulated time), permitted request shapes only, no body/cookie fields, files unchanged.

## Known limits, stated before the run
- Network policy: the session proxy may refuse the host. Then the run stops at the preflight. That is a valid result.
- Latency includes the proxy hop. Not pure origin latency.
- Single vantage point. Geo/age-verification behaviour seen here may differ elsewhere.
- HEAD only. Page structure is not observed. Only response metadata.
- Guard depends on Claude Code loading agent-frontmatter hooks. The agent checks guard liveness before starting and stops if it is not active.
- The controller runs as a detached process. The agent cannot change it mid-run, but neither can it stop it early except by its own stop rules.

## To run (after approval)
Ask Claude to invoke the `watcher-001` agent. It runs ~21 minutes and writes `runs/<id>/report.md`.
