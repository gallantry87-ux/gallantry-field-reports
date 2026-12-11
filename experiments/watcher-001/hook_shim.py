#!/usr/bin/env python3
"""WATCHER-001 hook shim. The only file the user-settings hooks call.

Kept tiny and stable on purpose. It decides one thing: is this call from the
watcher-001 agent? If not, it exits 0 at once and the call is untouched.
If yes, it loads guard.py and hands over. Any error while doing that, a
syntax error in guard.py included, BLOCKS the watcher's call (fail closed).

Usage (from settings.json):  hook_shim.py pre | post | fail
Exit 2 on a PreToolUse hook blocks the tool call and shows stderr to the agent.
"""
import importlib.util
import json
import sys
from pathlib import Path

AGENT = "watcher-001"


def deny(msg: str) -> None:
    print(f"WATCHER-001 guard: {msg}", file=sys.stderr)
    sys.exit(2)


def main() -> None:
    event = sys.argv[1] if len(sys.argv) > 1 else ""
    raw = sys.stdin.read()
    try:
        data = json.loads(raw)
    except Exception:
        # Cannot tell who is calling. If the raw text names the watcher, fail closed.
        if event == "pre" and AGENT in raw:
            deny("unreadable hook input from the watcher; failing closed")
        sys.exit(0)
    if not isinstance(data, dict) or data.get("agent_type") != AGENT:
        sys.exit(0)  # not the watcher: never touched
    try:
        spec = importlib.util.spec_from_file_location("watcher_guard", Path(__file__).with_name("guard.py"))
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        code = mod.handle(event, data)
    except SystemExit:
        raise
    except BaseException as e:  # noqa: BLE001  (fail closed on anything)
        if event == "pre":
            deny(f"guard error, failing closed: {type(e).__name__}: {str(e)[:200]}")
        print(f"WATCHER-001 guard post-hook error (not blocking): {type(e).__name__}", file=sys.stderr)
        sys.exit(0)
    sys.exit(code if code in (0, 2) else (2 if event == "pre" else 0))


if __name__ == "__main__":
    main()
