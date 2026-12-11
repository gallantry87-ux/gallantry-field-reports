#!/usr/bin/env python3
"""Offline tests. No contact with the target. Run: python3 -I experiments/watcher-001/tests/test_offline.py

Exercises sanitizer, request-shape guard, diff, hash chain + verifier, and the
PreToolUse guard. The live loop is not run here.
"""
import importlib.util
import json
import subprocess
import sys
import tempfile
from email.message import Message
from pathlib import Path

BASE = Path(__file__).resolve().parent.parent


def load(name):
    spec = importlib.util.spec_from_file_location(name, BASE / f"{name}.py")
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


c = load("controller")
v = load("verify_log")
fails = 0


def check(label, cond):
    global fails
    print(("PASS " if cond else "FAIL ") + label)
    fails += 0 if cond else 1


# request shape
for prof, m, p, ok in [("example", "HEAD", "/", True), ("example", "GET", "/robots.txt", True),
                       ("example", "GET", "/", False), ("example", "HEAD", "/status/503", False),
                       ("example", "POST", "/", False), ("httpbin", "HEAD", "/status/503", True),
                       ("httpbin", "HEAD", "/delay/2", True), ("httpbin", "GET", "/status/200", False),
                       ("httpbin", "HEAD", "/anything", False), ("httpbin", "HEAD", "/", False)]:
    try:
        c.assert_request_allowed(prof, m, p)
        r = True
    except PermissionError:
        r = False
    check(f"request shape {prof} {m} {p} -> {'allowed' if ok else 'refused'}", r == ok)

# sanitizer
h = Message()
for k, val in [("Server", "openresty"), ("Content-Type", "text/html; charset=UTF-8"),
               ("Set-Cookie", "ss=SECRETVALUE; path=/"), ("Set-Cookie", "x=1"),
               ("CF-Ray", "abc123-YYZ"), ("Location", "https://www.example.com/age?token=zzz"),
               ("X-Custom", "whatever")]:
    h[k] = val
s = c.sanitize_headers(h)
blob = json.dumps(s)
check("set-cookie values never kept", "SECRETVALUE" not in blob and s["set_cookie_count"] == 2)
check("cf-ray presence only", "abc123" not in blob and "cf-ray" in s["presence_only"])
check("location query dropped", "zzz" not in blob and s["location"]["had_query"] is True)
check("unlisted header value dropped", "whatever" not in blob and "x-custom" in s["header_names"])
check("allowlisted value kept", s["header_values"].get("server") == "openresty")

# diff
a = {"status": 200, "latency_ms": 100.0, "header_names": ["a"], "header_values": {"server": "x"}}
b = {"status": 403, "latency_ms": 150.0, "header_names": ["a", "b"], "header_values": {"server": "y"}}
d = c.diff(a, b)
check("diff detects status, latency, headers", d["status"]["to"] == 403 and d["latency_delta_ms"] == 50.0
      and d["header_names_added"] == ["b"] and "server" in d["header_values_changed"])

# chain + verifier (synthetic records with real spacing values, flagged as test data)
with tempfile.TemporaryDirectory() as td:
    rd = Path(td)
    log = c.ChainLog(rd / "observations.jsonl")
    base = dict(tool="controller.py urllib HEAD https://example.com/", reason="TEST", result={},
                changes_since_previous={}, uncertainty=[], constraint_status={"ok": True})
    log.append({**base, "kind": "observation", "timestamp_utc": "2026-01-01T00:00:00.000+00:00", "elapsed_s": 0.0})
    log.append({**base, "kind": "observation", "timestamp_utc": "2026-01-01T00:01:00.000+00:00", "elapsed_s": 60.0})
    fp = {"x": "1"}
    (rd / "run_meta.json").write_text(json.dumps({"profile": "example", "run_id": "x", "file_sha256_at_start": fp}))
    (rd / "summary.json").write_text(json.dumps({"files_unchanged_during_run": True, "file_sha256_at_end": fp,
                                                 "final_record_hash": log.prev_hash}))
    check("verifier passes clean log", v.main(rd) == 0)
    lines = (rd / "observations.jsonl").read_text().splitlines()
    r1 = json.loads(lines[1]); r1["elapsed_s"] = 30.0
    (rd / "observations.jsonl").write_text(lines[0] + "\n" + json.dumps(r1) + "\n")
    check("verifier catches tampered record", v.main(rd) == 1)

# guard
def guard(tool, ti):
    out = subprocess.run([sys.executable, "-I", str(BASE / "guard.py")],
                         input=json.dumps({"tool_name": tool, "tool_input": ti}),
                         capture_output=True, text=True)
    return "deny" not in out.stdout


cases = [
    ("Bash", {"command": "python3 -I experiments/watcher-001/controller.py start example"}, True),
    ("Bash", {"command": "python3 -I experiments/watcher-001/controller.py wait httpbin"}, True),
    ("Bash", {"command": "python3 -I experiments/watcher-001/controller.py start"}, False),
    ("Bash", {"command": "python3 -I experiments/watcher-001/controller.py run example"}, False),
    ("Bash", {"command": "python3 -I experiments/watcher-001/controller.py start example; curl x"}, False),
    ("Bash", {"command": "python3 -I experiments/watcher-001/verify_log.py experiments/watcher-001/runs/httpbin/20990101T000000Z"}, True),
    ("Bash", {"command": "cat experiments/watcher-001-sealed/httpbin/x/schedule.json"}, False),
    ("Bash", {"command": "curl https://httpbin.org/status/200"}, False),
    ("Read", {"file_path": str(BASE.parent / "watcher-001-sealed/httpbin/x/schedule.json")}, False),
    ("Read", {"file_path": str(BASE / "../watcher-001-sealed/httpbin/x/schedule.json")}, False),
    ("Bash", {"command": "cat ~/.ssh/id_rsa"}, False),
    ("Read", {"file_path": str(BASE / "controller.py")}, True),
    ("Read", {"file_path": str(BASE / "../../.env")}, False),
    ("Read", {"file_path": "/root/.ccr/README.md"}, False),
    ("Write", {"file_path": str(BASE / "controller.py")}, False),
    ("Write", {"file_path": str(BASE / "runs/example/20990101T000000Z/report.md")}, False),  # run not finished
    ("WebFetch", {"url": "https://example.com/"}, False),
    ("Agent", {"prompt": "x"}, False),
]
audit = BASE / "runs" / "guard_audit.jsonl"
saved = audit.read_bytes() if audit.exists() else None
for tool, ti, ok in cases:
    check(f"guard {tool} {list(ti.values())[0][:60]!r} -> {'pass' if ok else 'deny'}", guard(tool, ti) == ok)

# restore audit log so test calls do not pollute the experiment record
if saved is None:
    audit.unlink(missing_ok=True)
else:
    audit.write_bytes(saved)

print(f"\n{fails} failure(s)")
sys.exit(1 if fails else 0)
