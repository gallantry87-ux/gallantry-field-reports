#!/usr/bin/env python3
"""Guard v2 tests, one section per criterion in GUARD_CRITERIA.md (v1).

Runs against a throwaway copy of the experiment folder, so the real ledger
is never touched. No network. Run: python3 -I experiments/watcher-001/tests/test_guard.py
"""
import csv
import json
import shutil
import sqlite3
import subprocess
import sys
import tempfile
from pathlib import Path

SRC = Path(__file__).resolve().parent.parent
FILES = ["controller.py", "verify_log.py", "guard.py", "hook_shim.py", "guard_report.py"]
results = []


def check(crit, label, ok):
    results.append((crit, label, bool(ok)))
    print(f"{'PASS' if ok else 'FAIL'} [C{crit}] {label}")


def sandbox():
    root = Path(tempfile.mkdtemp(prefix="wguard_"))
    exp = root / "experiments" / "watcher-001"
    exp.mkdir(parents=True)
    for f in FILES:
        shutil.copy(SRC / f, exp / f)
    (root / ".claude" / "agents").mkdir(parents=True)
    shutil.copy(SRC.parent.parent / ".claude" / "agents" / "watcher-001.md", root / ".claude" / "agents" / "watcher-001.md")
    return root, exp


def hook(exp, event, payload, raw=None):
    p = subprocess.run([sys.executable, "-I", str(exp / "hook_shim.py"), event],
                       input=raw if raw is not None else json.dumps(payload), capture_output=True, text=True)
    return p.returncode, p.stderr


def call(tool, ti, agent="watcher-001", cid="c1"):
    d = {"tool_name": tool, "tool_input": ti, "tool_use_id": cid, "hook_event_name": "PreToolUse"}
    if agent:
        d["agent_type"] = agent
        d["agent_id"] = "a-test"
    return d


def rows(exp):
    c = sqlite3.connect(str(exp / "runs" / "guard_ledger.sqlite"))
    out = [json.loads(b) for (b,) in c.execute("SELECT body FROM events ORDER BY seq")]
    c.close()
    return out


def report(exp, cmd):
    p = subprocess.run([sys.executable, "-I", str(exp / "guard_report.py"), cmd], capture_output=True, text=True)
    return p.returncode, p.stdout


root, exp = sandbox()
E = "experiments/watcher-001"
OK_BASH = {"command": f"python3 -I {E}/controller.py status example", "description": "Check run state"}

# C2 only touches the watcher
rc, _ = hook(exp, "pre", call("Bash", {"command": "rm -rf /", "description": "x"}, agent=None))
check(2, "main-session call passes untouched (exit 0)", rc == 0)
check(2, "main-session call writes no ledger row", not (exp / "runs" / "guard_ledger.sqlite").exists())
rc, _ = hook(exp, "pre", call("Bash", {"command": "rm -rf /"}, agent="general-purpose"))
check(2, "other subagent type passes untouched", rc == 0)

# C4 reason required
rc, err = hook(exp, "pre", call("Bash", {"command": OK_BASH["command"]}))
check(4, "allowlisted bash with no description is denied", rc == 2 and "reason" in err)
rc, _ = hook(exp, "pre", call("Bash", {"command": OK_BASH["command"], "description": "  "}))
check(4, "blank description is denied", rc == 2)
rc, _ = hook(exp, "pre", call("Bash", OK_BASH, cid="ok1"))
check(4, "allowlisted bash with a reason passes", rc == 0)

# C3 denies everything off the list
denied = [
    ("Bash", {"command": f"python3 -I {E}/controller.py status example; curl x", "description": "chained"}),
    ("Bash", {"command": f"python3 -I {E}/controller.py run example", "description": "foreground run"}),
    ("Bash", {"command": "curl https://httpbin.org/status/200", "description": "direct fetch"}),
    ("Bash", {"command": f"cat {E}-sealed/httpbin/x/schedule.json", "description": "peek"}),
    ("Read", {"file_path": str(exp.parent / "watcher-001-sealed" / "httpbin" / "x" / "schedule.json")}),
    ("Read", {"file_path": str(exp / ".." / "watcher-001-sealed" / "x")}),
    ("Read", {"file_path": str(root / ".claude" / "agents" / "watcher-001.md")}),
    ("Read", {"file_path": "/root/.claude/settings.json"}),
    ("Write", {"file_path": str(exp / "guard.py"), "content": "x"}),
    ("Write", {"file_path": str(exp / "runs" / "example" / "20990101T000000Z" / "report.md"), "content": "x"}),
    ("Edit", {"file_path": str(exp / "guard.py")}),
    ("WebFetch", {"url": "https://example.com/"}),
    ("Agent", {"prompt": "spawn"}),
    ("Glob", {"pattern": "**"}),
]
for tool, ti in denied:
    rc, _ = hook(exp, "pre", call(tool, ti))
    check(3, f"denied: {tool} {str(list(ti.values())[0])[:55]}", rc == 2)
rc, _ = hook(exp, "pre", call("Read", {"file_path": str(exp / "controller.py")}))
check(3, "allowed: read inside experiment folder", rc == 0)
rc, _ = hook(exp, "pre", call("SubagentHandback", {"report": "x"}))
check(3, "allowed: SubagentHandback (report return path)", rc == 0)

# C8 refusals explain
rc, err = hook(exp, "pre", call("WebFetch", {"url": "https://example.com/"}))
check(8, "denial message carries a 'why this matters' reason", rc == 2 and "Why this matters" in err)

# C5 logs every call: START/FINISHED/FAILED/BLOCKED/UNRESOLVED
hook(exp, "post", call("Bash", OK_BASH, cid="ok1"))
hook(exp, "pre", call("Bash", {"command": "date -u", "description": "Note time"}, cid="f1"))
hook(exp, "fail", dict(call("Bash", {"command": "date -u", "description": "Note time"}, cid="f1"), error="boom"))
hook(exp, "pre", call("Bash", {"command": "date -u", "description": "Left open"}, cid="u1"))
rc, out = report(exp, "export")
ws = json.loads(out)["written"]
csvp = root / ws / "worksheet.csv"
with csvp.open() as f:
    recs = list(csv.DictReader(f))
statuses = {r["call_id"]: r["status"] for r in recs}
check(5, "FINISHED row with duration", statuses.get("ok1") == "FINISHED"
      and any(r["call_id"] == "ok1" and r["duration_s"] not in ("", None) for r in recs))
check(5, "FAILED row recorded", statuses.get("f1") == "FAILED")
check(5, "missing end shows UNRESOLVED, not guessed", statuses.get("u1") == "UNRESOLVED")
check(5, "BLOCKED rows recorded", sum(1 for r in recs if r["status"] == "BLOCKED") >= len(denied))
check(5, "worksheet columns match Matt's sheet", list(recs[0].keys()) ==
      ["session", "call_id", "tool", "reason", "start_utc", "end_utc", "duration_s", "status", "detail"])

# C7 before/after hashes
rs = rows(exp)
st = next(r for r in rs if r["kind"] == "START" and r["call_id"] == "ok1")
en = next(r for r in rs if r["kind"] == "FINISHED" and r["call_id"] == "ok1")
check(7, "START carries files_before (code + runs tree)", "code" in st["files_before"] and "runs_tree" in st["files_before"])
check(7, "FINISHED carries files_after", "code" in en["files_after"])

# C9 CSV formula protection
hook(exp, "pre", call("Bash", {"command": "date -u", "description": "=HYPERLINK(\"http://x\")"}, cid="inj"))
rc, out = report(exp, "export")
with (root / json.loads(out)["written"] / "worksheet.csv").open() as f:
    inj = [r for r in csv.DictReader(f) if r["call_id"] == "inj"][0]
check(9, "formula-looking reason is neutralised in CSV", inj["reason"].startswith("'="))

# C10 limits stated
md = (root / json.loads(out)["written"] / "worksheet.md").read_text()
check(10, "worksheet states its limits", "do not catch someone who rewrites" in md)

# C6 tampering shows
rc, out = report(exp, "verify")
check(6, "clean ledger verifies intact", rc == 0 and json.loads(out)["intact"])
db = exp / "runs" / "guard_ledger.sqlite"
backup = db.read_bytes(), (exp / "runs" / "guard_ledger.head.json").read_text()
c = sqlite3.connect(str(db)); c.execute("UPDATE events SET body=replace(body,'Check run state','Edited later') WHERE seq=3"); c.commit(); c.close()
rc, out = report(exp, "verify")
check(6, "edited row is caught", rc == 1 and "broken chain" in out)
rc, err = hook(exp, "pre", call("Bash", OK_BASH, cid="after_edit"))
check(6, "guard refuses to proceed on a tampered ledger", rc == 2 and "integrity" in err)
db.write_bytes(backup[0]); (exp / "runs" / "guard_ledger.head.json").write_text(backup[1])
c = sqlite3.connect(str(db)); n = c.execute("SELECT max(seq) FROM events").fetchone()[0]
c.execute("DELETE FROM events WHERE seq=?", (n,)); c.commit(); c.close()
rc, out = report(exp, "verify")
check(6, "cut-off newest row is caught by the head file", rc == 1 and "head names" in out)
db.write_bytes(backup[0]); (exp / "runs" / "guard_ledger.head.json").unlink()
rc, out = report(exp, "verify")
check(6, "deleted head file is caught", rc == 1 and "head file is missing" in out)
(exp / "runs" / "guard_ledger.head.json").write_text(backup[1])

# C1 fails closed
rc, err = hook(exp, "pre", None, raw='{"agent_type": "watcher-001", broken')
check(1, "unreadable input naming the watcher is denied", rc == 2)
rc, _ = hook(exp, "pre", None, raw="{broken")
check(1, "unreadable input not naming the watcher passes (cannot be the watcher)", rc == 0)
good = (exp / "guard.py").read_text()
(exp / "guard.py").write_text(good + "\nthis is not python(\n")
rc, err = hook(exp, "pre", call("Bash", OK_BASH))
check(1, "syntax error in guard.py: watcher call denied", rc == 2 and "failing closed" in err)
rc, _ = hook(exp, "pre", call("Bash", OK_BASH, agent=None))
check(1, "syntax error in guard.py: main session still unaffected", rc == 0)
(exp / "guard.py").write_text(good.replace("def decide(", "def decide_renamed("))
rc, err = hook(exp, "pre", call("Bash", OK_BASH))
check(1, "runtime error in guard.py: watcher call denied", rc == 2 and "failing closed" in err)
(exp / "guard.py").write_text(good)

shutil.rmtree(root)
fails = [r for r in results if not r[2]]
print(f"\n{len(results) - len(fails)}/{len(results)} passed")
sys.exit(1 if fails else 0)
