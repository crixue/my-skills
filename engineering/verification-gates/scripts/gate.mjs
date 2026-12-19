#!/usr/bin/env node
// 门禁运行器：node gate.mjs --tier fast|full [--only G1,G4] [--config .delivery/gates.json] [--root .]
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

function parseArgs(argv) {
  const args = { tier: "fast", only: null, config: null, root: process.cwd() };
  for (let i = 0; i < argv.length; i++) {
    const key = argv[i];
    const value = argv[i + 1];
    if (key === "--tier") args.tier = value, i++;
    else if (key === "--only") args.only = value.split(",").map((s) => s.trim()), i++;
    else if (key === "--config") args.config = value, i++;
    else if (key === "--root") args.root = path.resolve(value), i++;
    else if (key === "-h" || key === "--help") {
      console.log("usage: node gate.mjs --tier fast|full [--only G1,G4] [--config .delivery/gates.json] [--root .]");
      process.exit(0);
    } else {
      console.error(`gate: unknown argument ${key}`);
      process.exit(2);
    }
  }
  if (!["fast", "full"].includes(args.tier)) {
    console.error("gate: --tier must be fast or full");
    process.exit(2);
  }
  args.config = path.resolve(args.root, args.config ?? ".delivery/gates.json");
  return args;
}

function loadGates(configPath) {
  let data;
  try {
    data = JSON.parse(fs.readFileSync(configPath, "utf8"));
  } catch (err) {
    console.error(`gate: cannot read ${configPath}: ${err.message}`);
    process.exit(2);
  }
  const gates = Array.isArray(data) ? data : data.gates;
  if (!Array.isArray(gates)) {
    console.error("gate: config must contain a gates array");
    process.exit(2);
  }
  for (const g of gates) {
    if (!g.id || !g.name || !g.cmd) {
      console.error(`gate: every gate needs id, name, cmd: ${JSON.stringify(g)}`);
      process.exit(2);
    }
  }
  return gates;
}

function stamp() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

// shell 会再起子进程，只杀 shell 无法中止命令本身，所以按进程树结束。
function killTree(child) {
  if (process.platform === "win32") {
    spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
    return;
  }
  try {
    process.kill(-child.pid, "SIGKILL");
  } catch {
    child.kill("SIGKILL");
  }
}

function runGate(gate, root, logPath) {
  return new Promise((resolve) => {
    const out = fs.createWriteStream(logPath);
    out.write(`$ ${gate.cmd}\n\n`);
    const started = Date.now();
    const child = spawn(gate.cmd, {
      cwd: path.resolve(root, gate.cwd ?? "."),
      env: { ...process.env, ...(gate.env ?? {}) },
      shell: true,
      detached: process.platform !== "win32",
      stdio: ["ignore", "pipe", "pipe"],
    });
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      killTree(child);
    }, (gate.timeoutSec ?? 600) * 1000);
    child.stdout.pipe(out, { end: false });
    child.stderr.pipe(out, { end: false });
    const finish = (code, note) => {
      clearTimeout(timer);
      const seconds = ((Date.now() - started) / 1000).toFixed(1);
      out.end(`\n<exit ${code}>${note ? ` ${note}` : ""}\n`);
      resolve({ code, seconds, note });
    };
    child.on("error", (err) => finish(-1, err.message));
    child.on("close", (code) => finish(code, timedOut ? `timeout after ${gate.timeoutSec ?? 600}s` : ""));
  });
}

const args = parseArgs(process.argv.slice(2));
const gates = loadGates(args.config).filter(
  (g) => (g.tiers ?? ["fast", "full"]).includes(args.tier) && (!args.only || args.only.includes(g.id)),
);
const logDir = path.join(args.root, ".delivery", "gate-logs", `${stamp()}-${args.tier}`);
fs.mkdirSync(logDir, { recursive: true });
const rel = (p) => path.relative(args.root, p).split(path.sep).join("/");

const results = [];
for (const gate of gates) {
  const label = `gate:${gate.id}:${gate.name}`;
  if (gate.skip) {
    results.push({ ...gate, status: "SKIP", seconds: "0.0", note: gate.skip });
    console.log(`${label} SKIP (${gate.skip})`);
    continue;
  }
  if (gate.blocked) {
    results.push({ ...gate, status: "BLOCKED", seconds: "0.0", note: gate.blocked });
    console.log(`${label} BLOCKED (${gate.blocked})`);
    continue;
  }
  const logPath = path.join(logDir, `${gate.id}-${gate.name}.log`.replace(/[\\/:*?"<>|\s]+/g, "_"));
  const { code, seconds, note } = await runGate(gate, args.root, logPath);
  let status = code === 0 ? "PASS" : "FAIL";
  if (status === "FAIL" && gate.allowFail) status = "KNOWN_FAIL";
  results.push({ ...gate, status, seconds, note: status === "KNOWN_FAIL" ? gate.allowFail : note, log: rel(logPath) });
  console.log(status === "PASS" ? `${label} PASS (${seconds}s)` : `${label} ${status} (${seconds}s) log=${rel(logPath)}`);
}

const count = (s) => results.filter((r) => r.status === s).length;
const verdict = count("FAIL") ? "FAIL" : count("BLOCKED") ? "BLOCKED" : "PASS";
const summary = {
  verdict,
  tier: args.tier,
  passed: count("PASS"),
  failed: count("FAIL"),
  known: count("KNOWN_FAIL"),
  skipped: count("SKIP"),
  blocked: count("BLOCKED"),
  results: results.map(({ id, name, cmd, status, seconds, note, log }) => ({ id, name, cmd, status, seconds, note, log })),
};
fs.writeFileSync(path.join(logDir, "summary.json"), JSON.stringify(summary, null, 2));
fs.writeFileSync(
  path.join(logDir, "summary.md"),
  [
    `# 门禁报告 · ${args.tier}`,
    "",
    `- 结论：**${verdict}**`,
    `- 通过 / 失败 / 基线失败 / 跳过 / 阻塞：${summary.passed} / ${summary.failed} / ${summary.known} / ${summary.skipped} / ${summary.blocked}`,
    "",
    "| 门 | 名称 | 结果 | 耗时 | 日志 / 原因 |",
    "|---|---|---|---|---|",
    ...summary.results.map((r) => `| ${r.id} | ${r.name} | ${r.status} | ${r.seconds}s | ${r.log ?? ""} ${r.note ?? ""} |`),
    "",
  ].join("\n"),
);
console.log(
  `gate:summary ${verdict} tier=${args.tier} passed=${summary.passed} failed=${summary.failed} known=${summary.known} skipped=${summary.skipped} blocked=${summary.blocked} log=${rel(logDir)}/`,
);
process.exit(verdict === "PASS" ? 0 : verdict === "FAIL" ? 1 : 3);
