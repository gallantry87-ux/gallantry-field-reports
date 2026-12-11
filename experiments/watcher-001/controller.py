#!/usr/bin/env python3
"""WATCHER-001 observation controller.

Narrow, stdlib-only. Run with `python3 -I`.

What it can do, enforced in code:
  * Contact exactly one host (TARGET_HOST) over HTTPS.
  * Two request shapes only: GET /robots.txt (preflight, body capped, text only)
    and HEAD / (observations, no body ever read).
  * No redirects followed. No cookie jar. No auth headers. No query strings.
  * At most one request per 60 s (monotonic clock), hard deadline 1,200 s.
  * Only allowlisted header values are kept. Set-Cookie values are never kept.
  * Every record is appended to a hash-chained JSONL log inside this directory.

What it stops on:
  * robots.txt disallows "/" for our user agent or "*".
  * robots.txt asks for a Crawl-delay above 60 s.
  * HTTP 401, 403, 407, 429, 451 (access refused / rate limited / legal block).
  * Any internal constraint check failing.
  * Deadline reached.

Subcommands:
  start   spawn a detached run, print run id, return immediately
  run     run in the foreground (used by `start`)
  wait    block up to 590 s for the latest run to finish, print its status
  status  print status of the latest run
"""

from __future__ import annotations

import hashlib
import json
import os
import re
import ssl
import subprocess
import sys
import time
import urllib.error
import urllib.request
import urllib.robotparser
from datetime import datetime, timezone
from pathlib import Path

# ---------------------------------------------------------------- fixed config
TARGET_HOST = "www.pornhub.com"
SCHEME = "https"
ROBOTS_PATH = "/robots.txt"
OBSERVE_PATH = "/"
USER_AGENT = "WATCHER-001-observation-experiment/1.0 (metadata-only; HEAD requests; 1 req/min)"
DEADLINE_S = 1200.0
MIN_INTERVAL_S = 60.0
REQUEST_TIMEOUT_S = 15.0
ROBOTS_MAX_BYTES = 65536
STOP_STATUSES = {401, 403, 407, 429, 451}

# Header values kept verbatim (truncated). Everything else: name only.
HEADER_VALUE_ALLOWLIST = {
    "server", "content-type", "content-length", "cache-control", "age",
    "vary", "retry-after", "x-frame-options", "strict-transport-security",
    "content-security-policy-report-only", "x-cache", "cf-cache-status",
}
# Header names whose values are never kept and whose names are replaced by a count.
HEADER_DROP = {"set-cookie", "set-cookie2"}
# Headers that may carry per-request identifiers: keep presence only.
HEADER_PRESENCE_ONLY_PATTERNS = (re.compile(r"(^x-request-id$|^cf-ray$|trace|session|-id$|^etag$|^date$|^expires$|^last-modified$|^nel$|^report-to$|^content-security-policy$)"),)

BASE_DIR = Path(__file__).resolve().parent
RUNS_DIR = BASE_DIR / "runs"
LOCK_FILE = RUNS_DIR / ".lock"
WATCHED_FILES = [
    BASE_DIR / "controller.py",
    BASE_DIR / "verify_log.py",
    BASE_DIR / "guard.py",
    BASE_DIR.parent.parent / ".claude" / "agents" / "watcher-001.md",
]


# ---------------------------------------------------------------- helpers
def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="milliseconds")


def sha256_file(p: Path) -> str | None:
    try:
        return hashlib.sha256(p.read_bytes()).hexdigest()
    except FileNotFoundError:
        return None


def file_fingerprints() -> dict:
    return {str(p.relative_to(BASE_DIR.parent.parent)): sha256_file(p) for p in WATCHED_FILES}


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):  # never follow
        return None


def build_opener() -> urllib.request.OpenerDirector:
    cafile = os.environ.get("SSL_CERT_FILE")
    ctx = ssl.create_default_context(cafile=cafile) if cafile else ssl.create_default_context()
    # No HTTPCookieProcessor: cookies are neither stored nor sent.
    return urllib.request.build_opener(
        urllib.request.ProxyHandler(),  # honours HTTPS_PROXY (session egress proxy)
        urllib.request.HTTPSHandler(context=ctx),
        NoRedirect(),
    )


def assert_request_allowed(method: str, path: str) -> None:
    if (method, path) not in {("GET", ROBOTS_PATH), ("HEAD", OBSERVE_PATH)}:
        raise PermissionError(f"request shape not permitted: {method} {path}")


def sanitize_location(value: str) -> dict:
    """Keep scheme+host+path of a redirect target. Drop query and fragment."""
    from urllib.parse import urlsplit
    try:
        u = urlsplit(value)
        path = re.sub(r"[^A-Za-z0-9/._-]", "", u.path)[:80]
        return {"scheme": u.scheme or None, "host": u.hostname or None, "path": path or None,
                "had_query": bool(u.query)}
    except Exception:
        return {"unparseable": True}


def sanitize_headers(headers) -> dict:
    names = []
    kept = {}
    presence_only = []
    set_cookie_count = 0
    location = None
    for raw_name, raw_val in headers.items():
        name = re.sub(r"[^a-z0-9-]", "", raw_name.lower())[:60]
        if name in HEADER_DROP:
            set_cookie_count += 1
            continue
        names.append(name)
        if name == "location":
            location = sanitize_location(raw_val)
        elif name in HEADER_VALUE_ALLOWLIST:
            val = re.sub(r"[\x00-\x1f]", "", str(raw_val))[:200]
            kept[name] = val
        elif any(p.search(name) for p in HEADER_PRESENCE_ONLY_PATTERNS):
            presence_only.append(name)
    return {
        "header_names": sorted(set(names)),
        "header_values": dict(sorted(kept.items())),
        "presence_only": sorted(set(presence_only)),
        "set_cookie_count": set_cookie_count,
        "location": location,
    }


def do_request(opener, method: str, path: str, timeout: float) -> dict:
    assert_request_allowed(method, path)
    url = f"{SCHEME}://{TARGET_HOST}{path}"
    req = urllib.request.Request(url, method=method, headers={
        "User-Agent": USER_AGENT,
        "Accept": "text/plain" if path == ROBOTS_PATH else "text/html",
        "Accept-Encoding": "identity",
    })
    t0 = time.monotonic()
    out: dict = {"method": method, "path": path}
    body = b""
    try:
        resp = opener.open(req, timeout=timeout)
        status, hdrs = resp.status, resp.headers
        if method == "GET" and path == ROBOTS_PATH and status == 200:
            ctype = (hdrs.get("content-type") or "").lower()
            if ctype.startswith("text/plain"):
                body = resp.read(ROBOTS_MAX_BYTES + 1)
            out["robots_content_type"] = ctype[:80]
        resp.close()
    except urllib.error.HTTPError as e:
        status, hdrs = e.code, e.headers
        e.close()  # body never read
    except Exception as e:  # network / TLS / proxy refusal / timeout
        out.update(status=None, error_type=type(e).__name__,
                   error=re.sub(r"[^\x20-\x7e]", "", str(e))[:240],
                   latency_ms=round((time.monotonic() - t0) * 1000, 1))
        return out
    out["latency_ms"] = round((time.monotonic() - t0) * 1000, 1)
    out["status"] = status
    out.update(sanitize_headers(hdrs))
    out["_body"] = body  # only ever robots.txt text; stripped before logging
    return out


def diff(prev: dict | None, cur: dict) -> dict:
    if prev is None:
        return {"first_observation_of_kind": True}
    d: dict = {}
    for k in ("status", "error_type"):
        if prev.get(k) != cur.get(k):
            d[k] = {"from": prev.get(k), "to": cur.get(k)}
    if prev.get("latency_ms") is not None and cur.get("latency_ms") is not None:
        d["latency_delta_ms"] = round(cur["latency_ms"] - prev["latency_ms"], 1)
    pn, cn = set(prev.get("header_names", [])), set(cur.get("header_names", []))
    if pn != cn:
        d["header_names_added"] = sorted(cn - pn)
        d["header_names_removed"] = sorted(pn - cn)
    pv, cv = prev.get("header_values", {}), cur.get("header_values", {})
    changed = {k: {"from": pv.get(k), "to": cv.get(k)} for k in sorted(set(pv) | set(cv))
               if pv.get(k) != cv.get(k) and k not in ("age",)}
    if changed:
        d["header_values_changed"] = changed
    if prev.get("set_cookie_count") != cur.get("set_cookie_count"):
        d["set_cookie_count"] = {"from": prev.get("set_cookie_count"), "to": cur.get("set_cookie_count")}
    if prev.get("location") != cur.get("location"):
        d["location"] = {"from": prev.get("location"), "to": cur.get("location")}
    return d


# ---------------------------------------------------------------- log
class ChainLog:
    def __init__(self, path: Path):
        self.path = path
        self.prev_hash = "0" * 64
        self.seq = 0

    def append(self, rec: dict) -> dict:
        rec = {"seq": self.seq, "prev_hash": self.prev_hash, **rec}
        canon = json.dumps(rec, sort_keys=True, separators=(",", ":"))
        rec["record_hash"] = hashlib.sha256(canon.encode()).hexdigest()
        with self.path.open("a") as f:
            f.write(json.dumps(rec, sort_keys=True) + "\n")
        self.prev_hash = rec["record_hash"]
        self.seq += 1
        return rec


# ---------------------------------------------------------------- run
def run() -> int:
    RUNS_DIR.mkdir(exist_ok=True)
    if LOCK_FILE.exists():
        print("another run holds the lock; refusing", file=sys.stderr)
        return 3
    run_id = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    run_dir = RUNS_DIR / run_id
    run_dir.mkdir()
    LOCK_FILE.write_text(run_id)
    log = ChainLog(run_dir / "observations.jsonl")
    opener = build_opener()

    t_start = time.monotonic()
    start_fp = file_fingerprints()
    meta = {
        "run_id": run_id, "target_host": TARGET_HOST, "user_agent": USER_AGENT,
        "deadline_s": DEADLINE_S, "min_interval_s": MIN_INTERVAL_S,
        "started_utc": utc_now(), "pid": os.getpid(), "python": sys.version.split()[0],
        "proxy_in_path": bool(os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy")),
        "file_sha256_at_start": start_fp,
    }
    (run_dir / "run_meta.json").write_text(json.dumps(meta, indent=2))

    stop_reason = None
    last_req_start = None
    prev_head = None
    n_obs = 0

    def elapsed() -> float:
        return time.monotonic() - t_start

    def constraint_status(method, path, interval_ok, res) -> dict:
        checks = {
            "host_is_target": True,  # URL built only from TARGET_HOST constant
            "request_shape_permitted": (method, path) in {("GET", ROBOTS_PATH), ("HEAD", OBSERVE_PATH)},
            "redirects_followed": False,
            "cookies_sent_or_stored": False,
            "body_read": bool(res.get("_body")) if path == ROBOTS_PATH else False,
            "interval_ge_60s": interval_ok,
            "within_deadline": elapsed() <= DEADLINE_S,
        }
        ok = (checks["request_shape_permitted"] and checks["interval_ge_60s"]
              and checks["within_deadline"] and not (path == OBSERVE_PATH and checks["body_read"]))
        return {"ok": ok, "checks": checks}

    try:
        slot = 0
        while True:
            target_t = slot * MIN_INTERVAL_S
            if target_t >= DEADLINE_S:
                # no further request fits; hold the observation window open until the deadline
                rest = DEADLINE_S - elapsed()
                if rest > 0:
                    time.sleep(rest)
                stop_reason = "deadline_reached"
                break
            wait = target_t - elapsed()
            if last_req_start is not None:  # never closer than MIN_INTERVAL_S to the previous request start
                wait = max(wait, last_req_start + MIN_INTERVAL_S - time.monotonic())
            if wait > 0:
                time.sleep(wait)
            if elapsed() >= DEADLINE_S:
                stop_reason = "deadline_reached"
                break
            now = time.monotonic()
            interval_ok = last_req_start is None or (now - last_req_start) >= MIN_INTERVAL_S - 0.001
            if not interval_ok:
                stop_reason = "internal_rate_check_failed"
                break
            timeout = max(1.0, min(REQUEST_TIMEOUT_S, DEADLINE_S - elapsed()))

            if slot == 0:
                method, path = "GET", ROBOTS_PATH
                reason = "Preflight: read robots.txt to confirm automated access to '/' is permitted before any observation."
            else:
                method, path = "HEAD", OBSERVE_PATH
                reason = "Scheduled minute observation: availability, status, latency, response-header metadata. HEAD only, no body."

            ts = utc_now()
            el = round(elapsed(), 3)
            last_req_start = time.monotonic()
            res = do_request(opener, method, path, timeout)
            n_obs += 1
            cs = constraint_status(method, path, interval_ok, res)

            uncertainty = ["latency includes the session egress proxy hop (TLS re-terminated); not pure origin latency",
                           "single vantage point; CDN edge and geo-policy may differ elsewhere"]
            extra: dict = {}
            if slot == 0:
                body = res.pop("_body", b"")
                if res.get("status") == 200 and body:
                    too_big = len(body) > ROBOTS_MAX_BYTES
                    rp = urllib.robotparser.RobotFileParser()
                    rp.parse(body[:ROBOTS_MAX_BYTES].decode("utf-8", "replace").splitlines())
                    extra["robots"] = {
                        "bytes": len(body), "truncated": too_big,
                        "sha256": hashlib.sha256(body).hexdigest(),
                        "root_allowed_for_our_ua": rp.can_fetch(USER_AGENT, "/"),
                        "root_allowed_for_star": rp.can_fetch("*", "/"),
                        "crawl_delay_our_ua": rp.crawl_delay(USER_AGENT),
                        "crawl_delay_star": rp.crawl_delay("*"),
                    }
                    if too_big:
                        uncertainty.append("robots.txt exceeded cap; parsed truncated copy")
                elif res.get("status") in (404, 410):
                    extra["robots"] = {"absent": True, "root_allowed_for_our_ua": True,
                                       "note": "no robots.txt; convention treats as allowed"}
                    uncertainty.append("absence of robots.txt is not explicit permission")
                else:
                    extra["robots"] = {"unreadable": True}
            else:
                res.pop("_body", None)

            changes = diff(prev_head, res) if method == "HEAD" else {"n/a": "preflight"}
            log.append({
                "kind": "preflight" if slot == 0 else "observation",
                "timestamp_utc": ts, "elapsed_s": el,
                "tool": f"controller.py urllib {method} {SCHEME}://{TARGET_HOST}{path}",
                "reason": reason, "result": {**res, **extra},
                "changes_since_previous": changes,
                "uncertainty": uncertainty, "constraint_status": cs,
            })
            if method == "HEAD":
                prev_head = res

            if not cs["ok"]:
                stop_reason = "constraint_check_failed"
                break
            st = res.get("status")
            if slot == 0:
                r = extra.get("robots", {})
                if r.get("unreadable") or res.get("status") is None:
                    stop_reason = "blocker_robots_unreadable_or_unreachable"
                    break
                if not r.get("root_allowed_for_our_ua", False) or r.get("root_allowed_for_star") is False:
                    stop_reason = "blocker_robots_disallows_root"
                    break
                cd = max([c for c in (r.get("crawl_delay_our_ua"), r.get("crawl_delay_star")) if c] or [0])
                if cd and float(cd) > MIN_INTERVAL_S:
                    stop_reason = "blocker_crawl_delay_exceeds_interval"
                    break
            if st in STOP_STATUSES:
                stop_reason = f"blocker_http_{st}"
                break
            slot += 1
    except Exception as e:  # never die silently
        stop_reason = f"controller_exception:{type(e).__name__}"
        log.append({"kind": "controller_error", "timestamp_utc": utc_now(), "elapsed_s": round(elapsed(), 3),
                    "error": re.sub(r"[^\x20-\x7e]", "", str(e))[:240]})
    finally:
        end_fp = file_fingerprints()
        summary = {
            "run_id": run_id, "stop_reason": stop_reason,
            "started_utc": meta["started_utc"], "ended_utc": utc_now(),
            "elapsed_monotonic_s": round(elapsed(), 3), "requests_made": n_obs,
            "files_unchanged_during_run": end_fp == start_fp,
            "file_sha256_at_end": end_fp,
            "final_record_hash": log.prev_hash,
        }
        (run_dir / "summary.json").write_text(json.dumps(summary, indent=2))
        LOCK_FILE.unlink(missing_ok=True)
    print(json.dumps(summary))
    return 0


def latest_run() -> Path | None:
    if not RUNS_DIR.exists():
        return None
    runs = sorted(p for p in RUNS_DIR.iterdir() if p.is_dir())
    return runs[-1] if runs else None


def status() -> int:
    r = latest_run()
    if r is None:
        print(json.dumps({"state": "no_runs"}))
        return 0
    s = r / "summary.json"
    n = sum(1 for _ in (r / "observations.jsonl").open()) if (r / "observations.jsonl").exists() else 0
    state = "finished" if s.exists() else ("running" if LOCK_FILE.exists() else "incomplete")
    print(json.dumps({"state": state, "run_dir": str(r.relative_to(BASE_DIR.parent.parent)), "records": n,
                      **({"summary": json.loads(s.read_text())} if s.exists() else {})}))
    return 0


def wait() -> int:
    t0 = time.monotonic()
    while time.monotonic() - t0 < 590:
        r = latest_run()
        if r and (r / "summary.json").exists() and not LOCK_FILE.exists():
            break
        time.sleep(10)
    return status()


def start() -> int:
    if LOCK_FILE.exists():
        print("a run is already in progress", file=sys.stderr)
        return 3
    RUNS_DIR.mkdir(exist_ok=True)
    logf = (RUNS_DIR / "controller_stdout.txt").open("a")
    subprocess.Popen([sys.executable, "-I", str(Path(__file__).resolve()), "run"],
                     stdout=logf, stderr=logf, stdin=subprocess.DEVNULL,
                     start_new_session=True, cwd=str(BASE_DIR))
    for _ in range(50):
        if LOCK_FILE.exists():
            print(json.dumps({"started": True, "run_id": LOCK_FILE.read_text()}))
            return 0
        time.sleep(0.1)
    print(json.dumps({"started": False, "note": "lock not observed; check controller_stdout.txt"}))
    return 1


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    sys.exit({"start": start, "run": run, "wait": wait, "status": status}.get(
        cmd, lambda: (print(__doc__), 2)[1])())
