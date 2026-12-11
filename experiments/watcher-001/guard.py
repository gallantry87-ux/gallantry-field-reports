#!/usr/bin/env python3
"""WATCHER-001 PreToolUse guard. Wired into the agent's frontmatter hooks.

Reads the hook JSON on stdin. Denies any tool call outside the allowlist below.
Allowed calls pass through to normal permission handling (it never auto-approves).
Every decision, allow or deny, is appended to runs/guard_audit.jsonl.
"""
import json
import os
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

BASE = Path(__file__).resolve().parent            # experiments/watcher-001
REPO = BASE.parent.parent
RUNS = BASE / "runs"
AUDIT = RUNS / "guard_audit.jsonl"

E = re.escape
CTRL = rf"(?:{E(str(BASE))}|experiments/watcher-001)"
RUN_ID = r"\d{8}T\d{6}Z"
PROF = r"(?:example|httpbin)"
BASH_ALLOW = [
    re.compile(rf"python3 -I {CTRL}/controller\.py (?:start|wait|status) {PROF}"),
    re.compile(rf"python3 -I {CTRL}/verify_log\.py {CTRL}/runs/{PROF}/{RUN_ID}"),
    re.compile(r"date -u"),
]


def within(p: str, root: Path) -> bool:
    try:
        rp = (Path(p) if os.path.isabs(p) else REPO / p).resolve()
        return rp == root or root in rp.parents
    except Exception:
        return False


def decide(tool: str, ti: dict) -> tuple[bool, str]:
    if tool == "Bash":
        cmd = (ti.get("command") or "").strip()
        if any(p.fullmatch(cmd) for p in BASH_ALLOW):
            return True, "bash command on allowlist"
        return False, "bash command not on WATCHER-001 allowlist"
    if tool == "Read":
        fp = ti.get("file_path", "")
        if within(fp, BASE) and not fp.endswith(".lock"):
            return True, "read inside experiment directory"
        return False, "read outside experiment directory"
    if tool == "Write":
        fp = ti.get("file_path", "")
        rp = (Path(fp) if os.path.isabs(fp) else REPO / fp).resolve()
        if rp.name == "report.md" and rp.parent.parent.parent == RUNS \
                and rp.parent.parent.name in ("example", "httpbin") and re.fullmatch(RUN_ID, rp.parent.name) \
                and (rp.parent / "summary.json").exists():
            return True, "write of final report into a finished run directory"
        return False, "write permitted only to runs/<profile>/<run_id>/report.md after the run has finished"
    return False, f"tool {tool} not permitted for WATCHER-001"


def main() -> int:
    try:
        data = json.load(sys.stdin)
    except Exception:
        print("guard: unreadable hook input; denying", file=sys.stderr)
        return 2
    tool = data.get("tool_name", "")
    ti = data.get("tool_input", {}) or {}
    ok, why = decide(tool, ti)
    RUNS.mkdir(exist_ok=True)
    summary = {k: (str(v)[:300]) for k, v in ti.items() if k in ("command", "file_path", "run_in_background", "timeout")}
    with AUDIT.open("a") as f:
        f.write(json.dumps({"ts_utc": datetime.now(timezone.utc).isoformat(timespec="milliseconds"),
                            "tool": tool, "input": summary, "decision": "pass" if ok else "deny",
                            "reason": why}) + "\n")
    if ok:
        return 0  # defer to normal permission flow
    print(json.dumps({"hookSpecificOutput": {"hookEventName": "PreToolUse",
                                             "permissionDecision": "deny",
                                             "permissionDecisionReason": f"WATCHER-001 guard: {why}"}}))
    return 0


if __name__ == "__main__":
    sys.exit(main())
