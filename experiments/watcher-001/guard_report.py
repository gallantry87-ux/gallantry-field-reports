#!/usr/bin/env python3
"""WATCHER-001 guard ledger report. Run with `python3 -I`.

  verify   check the hash chain and head file; print intact or the first break
  tail     verify, then print the last 12 rows in short form
  export   verify, then write runs/guard_worksheet_<UTC>/worksheet.{csv,json,md}

Worksheet columns follow Matt's AI_Operator_Worksheet:
session, call_id, tool, reason, start_utc, end_utc, duration_s, status, detail
"""
import csv
import importlib.util
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

HERE = Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location("watcher_guard", HERE / "guard.py")
g = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(g)

LIMITS = ("Limits: the hash chain and head file catch an edited, inserted, removed or cut-off row. "
          "They do not catch someone who rewrites the ledger, the head and every hash together; "
          "an outside anchor (a git commit of the ledger) closes that. Reasons are the agent's own "
          "declarations, not verified intent. Durations are wall time between the hook before and "
          "the hook after a call, measured on the monotonic clock. Only watcher-001 calls are logged; "
          "the main session's calls are not. A call with no end row is UNRESOLVED, never guessed.")


def summarize(rows):
    ends = {r["call_id"]: r for r in rows if r["kind"] in ("FINISHED", "FAILED")}
    calls = []
    for r in rows:
        if r["kind"] == "BLOCKED":
            calls.append(dict(session=r["agent_id"], call_id=r["call_id"], tool=r["tool"], reason=r["reason"],
                              start_utc=r["written_utc"], end_utc=None, duration_s=None, status="BLOCKED",
                              detail=r["decision"]))
        elif r["kind"] == "START":
            e = ends.get(r["call_id"])
            changed = bool(e) and e.get("files_after") != r.get("files_before")
            calls.append(dict(session=r["agent_id"], call_id=r["call_id"], tool=r["tool"], reason=r["reason"],
                              start_utc=r["written_utc"], end_utc=e["written_utc"] if e else None,
                              duration_s=e.get("duration_s") if e else None,
                              status=e["kind"] if e else "UNRESOLVED",
                              detail=("files changed during call" if changed else "no file change")
                              if e else "no end record; duration unknown"))
    return calls


def short(r):
    inp = r.get("input", {})
    what = inp.get("command") or inp.get("file_path") or ""
    extra = r.get("decision") or (f"{r.get('duration_s')} s" if r.get("duration_s") is not None else "")
    return f"#{r['seq']} {r['written_utc'][11:23]} {r['kind']:<9} {r['tool']:<16} {what[:90]} | reason: {r['reason'][:60]} | {extra}"


def safe_cell(v):
    if isinstance(v, str) and v.lstrip().startswith(("=", "+", "-", "@")):
        return "'" + v
    return v


def main():
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    try:
        rows = g.read_ledger()
    except g.IntegrityError as e:
        print(json.dumps({"intact": False, "error": str(e)}))
        return 1
    tip = rows[-1]["hash"] if rows else "GENESIS"
    if cmd == "verify":
        print(json.dumps({"intact": True, "rows": len(rows), "tip": tip}))
        return 0
    if cmd == "tail":
        print(json.dumps({"intact": True, "rows": len(rows), "tip": tip}))
        for r in rows[-12:]:
            print(short(r))
        return 0
    if cmd == "export":
        calls = summarize(rows)
        stem = "guard_worksheet_" + datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
        out, n = g.RUNS / stem, 1
        while out.exists():  # never overwrite an earlier export
            n += 1
            out = g.RUNS / f"{stem}-{n}"
        out.mkdir(parents=True)
        (out / "worksheet.json").write_text(json.dumps({"calls": calls, "tip": tip, "limits": LIMITS}, indent=2))
        fields = ["session", "call_id", "tool", "reason", "start_utc", "end_utc", "duration_s", "status", "detail"]
        with (out / "worksheet.csv").open("w", newline="") as f:
            w = csv.DictWriter(f, fieldnames=fields)
            w.writeheader()
            for c in calls:
                w.writerow({k: safe_cell(c[k]) for k in fields})
        md = ["# WATCHER-001 guard worksheet", "", LIMITS, "", f"Rows: {len(rows)}. Chain tip: {tip}", "",
              "| start | tool | status | duration s | reason | detail |", "|---|---|---|---|---|---|"]
        for c in calls:
            md.append(f"| {c['start_utc']} | {c['tool']} | {c['status']} | {c['duration_s']} | "
                      f"{str(c['reason']).replace('|', '/')} | {str(c['detail']).replace('|', '/')} |")
        (out / "worksheet.md").write_text("\n".join(md) + "\n")
        print(json.dumps({"written": str(out.relative_to(g.REPO)), "calls": len(calls), "tip": tip}))
        return 0
    print(__doc__)
    return 2


if __name__ == "__main__":
    sys.exit(main())
