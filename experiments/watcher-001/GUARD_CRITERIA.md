# WATCHER-001 Guard — Criteria ("built properly")

Version 1 · 11 Dec 2026 · Defined together by Matt and Claude.
"Properly" is co-defined. Changes are made by receipt, never silently:
what changed, who asked, why, what prompted it. A later version is not a
failure of an earlier one; it records what we did not yet know.

## Version 1 — results

| # | Criterion | Result | Evidence |
|---|---|---|---|
| 1 | Fails closed | PASS (offline) | test_guard C1: unreadable watcher input, syntax error and runtime error in guard.py all block the watcher; main session unaffected |
| 2 | Only touches the watcher | PASS (offline + live) | test_guard C2; live: main-session calls created no ledger; watcher calls logged |
| 3 | Denies everything off the list | PASS (offline) | test_guard C3: 14 denial cases incl. chaining, sealed folder, `..` paths, Edit/WebFetch/Agent/Glob |
| 4 | Requires a reason for Bash | PASS (offline + live) | live diagnostic: empty description BLOCKED |
| 5 | Logs every call | PASS (offline + live) | START / FINISHED / FAILED / BLOCKED / UNRESOLVED; live rows 1–5 |
| 6 | Shows tampering | PASS (offline) | edited row, cut-off row, deleted head file all caught; guard refuses to proceed on a tampered ledger |
| 7 | Before/after file hashes | PASS (offline) | files_before on START, files_after on FINISHED |
| 8 | Explains refusals | PASS (offline + live) | live denial message quoted in diagnostic |
| 9 | Worksheet CSV, formula-protected | PASS (offline) | columns match Matt's AI_Operator_Worksheet; `=` reason neutralised |
| 10 | States its limits | PASS | LIMITS text in every worksheet; section below |
| 11 | Committed to git (outside anchor) | PASS on commit | this commit |
| 12 | Matt reviews before live | PENDING | — |

Test totals: test_guard.py 42/42, test_offline.py all pass.

## Live diagnostic (11 Dec 2026, 18:22 UTC)
- Allowed `date -u` with reason: START + FINISHED (0.37 s).
- `date -u` without reason: BLOCKED, refusal explained.
- Read of /etc/hostname: the agent **refused on its own** before any tool call:
  an instruction from the calling agent cannot override the human's rules.
  Unplanned finding. Read denials are covered offline.
- Ledger archived to `diagnostics/guard-v2-live-20261211T1822Z/` so real runs start clean.

## Limits (what the guard cannot catch)
- Someone who rewrites the ledger, its head file and every hash together.
  Outside anchor: commit the ledger to git after each run.
- If `hook_shim.py` is missing, the hook passes every call (to avoid locking
  the main session out). The agent's liveness check then fails, so the run
  never starts. Fail-closed at the process level, not the hook level.
- The shim itself is the last layer of trust: kept small and tested.
- The main session (Claude) is not guarded. It is held by the audit trail and Matt.
- Reasons are the agent's declarations, not verified intent.
- User settings live in this cloud container, not the repo. A new session
  must reinstall them; the liveness check catches a missing install.

## Credits
Reason-required, START/END rows, SQLite ledger and worksheet: Matt's
`operator_gateway.py`. Fail-closed, head file and the stated ceiling:
Matt's Gallantry3D `audit.py`. Worksheet columns: Matt's AI_Operator_Worksheet.

## Out of scope for v1 (by agreement)
EAP citation gate · love swarm · nonces · neural-network layer.

## Receipts
- v1 · 11 Dec 2026 · Matt + Claude · initial 12 criteria · prompted by
  "when the guard gets built, I want it built properly."
