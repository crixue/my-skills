#!/usr/bin/env node
// 一次安装全部技能、developer/evaluator、AGENTS.md 编排段、OpenSpec schema 与 .delivery 目录。
// 用法：node install.mjs --platform codex|claude|opencode|all[,..] [--target <项目根>] [--skip-openspec]
import { execSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SOURCE = path.dirname(fileURLToPath(import.meta.url));
const SDD = path.join(SOURCE, "engineering", "spec-driven-delivery");
const PLATFORMS = {
  codex: { label: "Codex", skills: ".agents/skills", agents: ".codex/agents", openspecTool: "codex" },
  claude: { label: "Claude Code", skills: ".claude/skills", agents: ".claude/agents", openspecTool: "claude" },
  opencode: { label: "OpenCode", skills: ".opencode/skills", agents: ".opencode/agents", openspecTool: "opencode" },
};
const MARK = {
  start: "<!-- spec-driven-delivery:start -->",
  end: "<!-- spec-driven-delivery:end -->",
  projectStart: "<!-- spec-driven-delivery:project:start -->",
  projectEnd: "<!-- spec-driven-delivery:project:end -->",
};

function usage(code) {
  console.log("usage: node install.mjs --platform codex|claude|opencode|all[,..] [--target <项目根>] [--skip-openspec]");
  process.exit(code);
}

function parseArgs(argv) {
  const args = { platforms: null, target: process.cwd(), skipOpenspec: false };
  for (let i = 0; i < argv.length; i++) {
    const key = argv[i];
    if (key === "--platform") {
      const raw = (argv[++i] ?? "").split(",").map((s) => s.trim()).filter(Boolean);
      args.platforms = raw.includes("all") ? Object.keys(PLATFORMS) : raw;
    } else if (key === "--target") args.target = path.resolve(argv[++i] ?? ".");
    else if (key === "--skip-openspec") args.skipOpenspec = true;
    else if (key === "-h" || key === "--help") usage(0);
    else {
      console.error(`install: unknown argument ${key}`);
      usage(2);
    }
  }
  if (!args.platforms?.length) usage(2);
  for (const p of args.platforms) {
    if (!PLATFORMS[p]) {
      console.error(`install: unsupported platform ${p}`);
      usage(2);
    }
  }
  return args;
}

const read = (p) => fs.readFileSync(p, "utf8");
const write = (p, text) => {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, text, "utf8");
};
const sh = (cmd, cwd) => spawnSync(cmd, { cwd, shell: true, encoding: "utf8" });

function findSkills() {
  const skills = [];
  for (const group of ["engineering", "methodology"]) {
    const dir = path.join(SOURCE, group);
    if (!fs.existsSync(dir)) continue;
    for (const name of fs.readdirSync(dir)) {
      if (fs.existsSync(path.join(dir, name, "SKILL.md"))) skills.push({ name, dir: path.join(dir, name) });
    }
  }
  return skills;
}

function parseAgent(file) {
  const text = read(file).replace(/^\uFEFF/, "");
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) throw new Error(`agent template without frontmatter: ${file}`);
  const meta = {};
  for (const line of match[1].split(/\r?\n/)) {
    const i = line.indexOf(":");
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return { name: meta.name, description: meta.description, body: match[2].trim() };
}

function renderAgent(platform, agent) {
  const q = JSON.stringify;
  if (platform === "codex") {
    if (agent.body.includes("'''")) throw new Error(`agent body cannot contain ''': ${agent.name}`);
    return `name = ${q(agent.name)}\ndescription = ${q(agent.description)}\ndeveloper_instructions = '''\n${agent.body}\n'''\n`;
  }
  const lines = ["---"];
  if (platform === "claude") {
    lines.push(`name: ${agent.name}`, `description: ${q(agent.description)}`);
    if (agent.name === "developer") lines.push("disallowedTools: Agent");
    if (agent.name === "evaluator") lines.push("skills:", "  - verification-gates");
  } else {
    lines.push(`description: ${q(agent.description)}`, "mode: subagent");
    if (agent.name === "developer") {
      lines.push("permissions:", "  - action: subagent", '    resource: "*"', "    effect: deny");
    }
  }
  lines.push("---", "", agent.body, "");
  return lines.join("\n");
}

function upsertBlock(file, start, end, content, { replace }) {
  const block = `${start}\n${content.trim()}\n${end}`;
  if (!fs.existsSync(file)) return write(file, `${block}\n`), "created";
  const text = read(file);
  const s = text.indexOf(start);
  const e = text.indexOf(end);
  if (s >= 0 && e > s) {
    if (!replace) return "kept";
    write(file, text.slice(0, s) + block + text.slice(e + end.length));
    return "updated";
  }
  write(file, `${text.replace(/\s*$/, "")}\n\n${block}\n`);
  return "appended";
}

function setupOpenspec(target, platforms, skip) {
  const osDir = path.join(target, "openspec");
  const schemaDst = path.join(osDir, "schemas", "coding-delivery");
  const configPath = path.join(osDir, "config.yaml");
  let version = null;
  if (!skip) {
    const v = sh("openspec --version", target);
    if (v.status === 0) version = v.stdout.trim();
  }
  if (version) {
    const tools = [...new Set(platforms.map((p) => PLATFORMS[p].openspecTool))].join(",");
    let r = sh(`openspec init --tools ${tools} --scope project --no-animation`, target);
    if (r.status !== 0 && /unknown option/i.test(`${r.stdout}${r.stderr}`)) {
      r = sh(`openspec init --tools ${tools} --no-animation`, target);
    }
    if (r.status !== 0) console.warn(`install: openspec init failed\n${r.stdout}${r.stderr}`);
  }
  for (const d of ["changes", "specs"]) fs.mkdirSync(path.join(osDir, d), { recursive: true });
  fs.rmSync(schemaDst, { recursive: true, force: true });
  fs.cpSync(path.join(SDD, "assets", "openspec", "coding-delivery"), schemaDst, { recursive: true });
  if (fs.existsSync(configPath)) {
    const text = read(configPath);
    write(configPath, /^schema:.*$/m.test(text) ? text.replace(/^schema:.*$/m, "schema: coding-delivery") : `schema: coding-delivery\n${text}`);
  } else {
    write(configPath, "schema: coding-delivery\n");
  }
  let validated = "skipped";
  if (version) {
    const r = sh("openspec schema validate coding-delivery", target);
    validated = r.status === 0 ? "ok" : `failed: ${(r.stdout + r.stderr).trim()}`;
  }
  return { version, validated };
}

function gitCommit() {
  try {
    return execSync("git rev-parse HEAD", { cwd: SOURCE, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return null;
  }
}

const args = parseArgs(process.argv.slice(2));
const target = args.target;
fs.mkdirSync(target, { recursive: true });
const skills = findSkills();
const agents = fs
  .readdirSync(path.join(SDD, "assets", "agents"))
  .filter((f) => f.endsWith(".md"))
  .map((f) => parseAgent(path.join(SDD, "assets", "agents", f)));

for (const p of args.platforms) {
  const conf = PLATFORMS[p];
  for (const skill of skills) {
    const dst = path.join(target, conf.skills, skill.name);
    fs.rmSync(dst, { recursive: true, force: true });
    fs.cpSync(skill.dir, dst, { recursive: true });
  }
  for (const agent of agents) {
    const body = agent.body.replaceAll("{{SKILLS_DIR}}", conf.skills);
    const ext = p === "codex" ? "toml" : "md";
    write(path.join(target, conf.agents, `${agent.name}.${ext}`), renderAgent(p, { ...agent, body }));
  }
  console.log(`install: ${conf.label} · ${skills.length} skills → ${conf.skills} · agents → ${conf.agents}`);
}

const primary = PLATFORMS[args.platforms[0]];
let section = read(path.join(SDD, "assets", "AGENTS-section.md")).replaceAll("{{SKILLS_DIR}}", primary.skills);
if (args.platforms.length > 1) {
  section += `\n- 各平台技能目录：${args.platforms.map((p) => `\`${PLATFORMS[p].skills}\`（${PLATFORMS[p].label}）`).join("、")}。\n`;
}
const agentsMd = path.join(target, "AGENTS.md");
console.log(`install: AGENTS.md protocol ${upsertBlock(agentsMd, MARK.start, MARK.end, section, { replace: true })}`);
const project = read(path.join(SDD, "assets", "AGENTS-project.md"));
console.log(`install: AGENTS.md project ${upsertBlock(agentsMd, MARK.projectStart, MARK.projectEnd, project, { replace: false })}`);
if (args.platforms.includes("claude")) {
  console.log(`install: CLAUDE.md ${upsertBlock(path.join(target, "CLAUDE.md"), MARK.start, MARK.end, "@AGENTS.md", { replace: true })}`);
}

const openspec = setupOpenspec(target, args.platforms, args.skipOpenspec);
if (openspec.version) {
  console.log(`install: OpenSpec ${openspec.version} · schema coding-delivery ${openspec.validated}`);
} else {
  console.log("install: OpenSpec CLI 不可用，已手工建立 openspec/ 与 schema 模板。");
  console.log("install: 如需安装（Node >= 22.20.0，需用户同意）：npm install -g @fission-ai/openspec@latest，然后重跑本脚本。");
}

const delivery = path.join(target, ".delivery");
const record = path.join(delivery, "交付记录.md");
if (!fs.existsSync(record)) fs.cpSync(path.join(SDD, "assets", "交付记录模板.md"), record);
write(
  path.join(delivery, "install.json"),
  JSON.stringify(
    {
      source: "https://github.com/crixue/my-skills",
      commit: gitCommit(),
      installedAt: new Date().toISOString(),
      platforms: args.platforms,
      skills: skills.map((s) => s.name),
      agents: agents.map((a) => a.name),
      openspec: openspec.version ?? "missing",
      schema: openspec.validated,
    },
    null,
    2,
  ) + "\n",
);
console.log(`install: done → ${path.join(".delivery", "install.json")}`);
