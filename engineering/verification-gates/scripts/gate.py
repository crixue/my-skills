#!/usr/bin/env python3
"""门禁运行器：python gate.py --tier fast|full [--only G1,G4] [--config .delivery/gates.json] [--root .]"""

import argparse
import json
import os
import re
import signal
import subprocess
import sys
import time
from datetime import datetime
from pathlib import Path


def load_gates(config_path):
    try:
        data = json.loads(Path(config_path).read_text(encoding="utf-8"))
    except (OSError, ValueError) as error:
        print(f"gate: cannot read {config_path}: {error}", file=sys.stderr)
        sys.exit(2)
    gates = data if isinstance(data, list) else data.get("gates")
    if not isinstance(gates, list):
        print("gate: config must contain a gates array", file=sys.stderr)
        sys.exit(2)
    for gate in gates:
        if not all(gate.get(key) for key in ("id", "name", "cmd")):
            print(f"gate: every gate needs id, name, cmd: {gate}", file=sys.stderr)
            sys.exit(2)
    return gates


def kill_tree(proc):
    # shell 会再起子进程，只杀 shell 无法中止命令本身，所以按进程树结束。
    if os.name == "nt":
        subprocess.run(["taskkill", "/pid", str(proc.pid), "/T", "/F"],
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    else:
        try:
            os.killpg(proc.pid, signal.SIGKILL)
        except OSError:
            proc.kill()


def run_gate(gate, root, log_path):
    timeout = gate.get("timeoutSec", 600)
    env = {**os.environ, **{k: str(v) for k, v in gate.get("env", {}).items()}}
    started = time.time()
    note = ""
    with open(log_path, "w", encoding="utf-8", errors="replace") as log:
        log.write(f"$ {gate['cmd']}\n\n")
        log.flush()
        try:
            proc = subprocess.Popen(
                gate["cmd"], shell=True, cwd=str((root / gate.get("cwd", ".")).resolve()),
                env=env, stdout=log, stderr=subprocess.STDOUT, start_new_session=os.name != "nt",
            )
            try:
                code = proc.wait(timeout=timeout)
            except subprocess.TimeoutExpired:
                kill_tree(proc)
                proc.wait()
                code, note = -1, f"timeout after {timeout}s"
        except OSError as error:
            code, note = -1, str(error)
        log.write(f"\n<exit {code}>{' ' + note if note else ''}\n")
    return code, f"{time.time() - started:.1f}", note


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--tier", choices=("fast", "full"), default="fast")
    parser.add_argument("--only")
    parser.add_argument("--config")
    parser.add_argument("--root", default=".")
    args = parser.parse_args()

    root = Path(args.root).resolve()
    config = (root / (args.config or ".delivery/gates.json")).resolve()
    only = [s.strip() for s in args.only.split(",")] if args.only else None
    gates = [
        g for g in load_gates(config)
        if args.tier in g.get("tiers", ["fast", "full"]) and (not only or g["id"] in only)
    ]
    log_dir = root / ".delivery" / "gate-logs" / f"{datetime.now():%Y%m%d-%H%M%S}-{args.tier}"
    log_dir.mkdir(parents=True, exist_ok=True)

    def rel(path):
        return Path(os.path.relpath(path, root)).as_posix()

    results = []
    for gate in gates:
        label = f"gate:{gate['id']}:{gate['name']}"
        if gate.get("skip"):
            results.append({**gate, "status": "SKIP", "seconds": "0.0", "note": gate["skip"]})
            print(f"{label} SKIP ({gate['skip']})")
            continue
        if gate.get("blocked"):
            results.append({**gate, "status": "BLOCKED", "seconds": "0.0", "note": gate["blocked"]})
            print(f"{label} BLOCKED ({gate['blocked']})")
            continue
        log_path = log_dir / re.sub(r'[\\/:*?"<>|\s]+', "_", f"{gate['id']}-{gate['name']}.log")
        code, seconds, note = run_gate(gate, root, log_path)
        status = "PASS" if code == 0 else "FAIL"
        if status == "FAIL" and gate.get("allowFail"):
            status, note = "KNOWN_FAIL", gate["allowFail"]
        results.append({**gate, "status": status, "seconds": seconds, "note": note, "log": rel(log_path)})
        print(f"{label} PASS ({seconds}s)" if status == "PASS" else f"{label} {status} ({seconds}s) log={rel(log_path)}")

    def count(status):
        return sum(1 for r in results if r["status"] == status)

    verdict = "FAIL" if count("FAIL") else "BLOCKED" if count("BLOCKED") else "PASS"
    keys = ("id", "name", "cmd", "status", "seconds", "note", "log")
    summary = {
        "verdict": verdict, "tier": args.tier,
        "passed": count("PASS"), "failed": count("FAIL"), "known": count("KNOWN_FAIL"),
        "skipped": count("SKIP"), "blocked": count("BLOCKED"),
        "results": [{k: r.get(k) for k in keys} for r in results],
    }
    (log_dir / "summary.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")
    lines = [
        f"# 门禁报告 · {args.tier}", "",
        f"- 结论：**{verdict}**",
        f"- 通过 / 失败 / 基线失败 / 跳过 / 阻塞：{summary['passed']} / {summary['failed']} / "
        f"{summary['known']} / {summary['skipped']} / {summary['blocked']}", "",
        "| 门 | 名称 | 结果 | 耗时 | 日志 / 原因 |", "|---|---|---|---|---|",
    ]
    lines += [
        f"| {r['id']} | {r['name']} | {r['status']} | {r['seconds']}s | {r.get('log') or ''} {r.get('note') or ''} |"
        for r in summary["results"]
    ]
    (log_dir / "summary.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(
        f"gate:summary {verdict} tier={args.tier} passed={summary['passed']} failed={summary['failed']} "
        f"known={summary['known']} skipped={summary['skipped']} blocked={summary['blocked']} log={rel(log_dir)}/"
    )
    return 0 if verdict == "PASS" else 1 if verdict == "FAIL" else 3


if __name__ == "__main__":
    sys.exit(main())
