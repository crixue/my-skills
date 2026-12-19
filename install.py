#!/usr/bin/env python3
"""一次安装全部技能、developer/evaluator、AGENTS.md 编排段、OpenSpec schema 与 .delivery 目录。

用法：python install.py --platform codex|claude|opencode|all[,..] [--target <项目根>] [--skip-openspec]
"""

import argparse
import json
import re
import shutil
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

SOURCE = Path(__file__).resolve().parent
SDD = SOURCE / "engineering" / "spec-driven-delivery"
PLATFORMS = {
    "codex": {"label": "Codex", "skills": ".agents/skills", "agents": ".codex/agents", "tool": "codex"},
    "claude": {"label": "Claude Code", "skills": ".claude/skills", "agents": ".claude/agents", "tool": "claude"},
    "opencode": {"label": "OpenCode", "skills": ".opencode/skills", "agents": ".opencode/agents", "tool": "opencode"},
}
START, END = "<!-- spec-driven-delivery:start -->", "<!-- spec-driven-delivery:end -->"
PSTART, PEND = "<!-- spec-driven-delivery:project:start -->", "<!-- spec-driven-delivery:project:end -->"


def read(path):
    return Path(path).read_text(encoding="utf-8").lstrip("\ufeff")


def write(path, text):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8", newline="\n")


def sh(cmd, cwd):
    return subprocess.run(cmd, cwd=str(cwd), shell=True, capture_output=True, text=True,
                          encoding="utf-8", errors="replace")


def find_skills():
    skills = []
    for group in ("engineering", "methodology"):
        base = SOURCE / group
        if base.is_dir():
            skills += [d for d in sorted(base.iterdir()) if (d / "SKILL.md").is_file()]
    return skills


def parse_agent(path):
    match = re.match(r"^---\r?\n(.*?)\r?\n---\r?\n(.*)$", read(path), re.S)
    if not match:
        raise ValueError(f"agent template without frontmatter: {path}")
    meta = {}
    for line in match.group(1).splitlines():
        key, sep, value = line.partition(":")
        if sep:
            meta[key.strip()] = value.strip()
    return {"name": meta["name"], "description": meta["description"], "body": match.group(2).strip()}


def render_agent(platform, agent):
    q = lambda s: json.dumps(s, ensure_ascii=False)
    if platform == "codex":
        if "'''" in agent["body"]:
            raise ValueError(f"agent body cannot contain ''': {agent['name']}")
        return (f"name = {q(agent['name'])}\ndescription = {q(agent['description'])}\n"
                f"developer_instructions = '''\n{agent['body']}\n'''\n")
    lines = ["---"]
    if platform == "claude":
        lines += [f"name: {agent['name']}", f"description: {q(agent['description'])}"]
        if agent["name"] == "developer":
            lines.append("disallowedTools: Agent")
        if agent["name"] == "evaluator":
            lines += ["skills:", "  - verification-gates"]
    else:
        lines += [f"description: {q(agent['description'])}", "mode: subagent"]
        if agent["name"] == "developer":
            lines += ["permissions:", "  - action: subagent", '    resource: "*"', "    effect: deny"]
    lines += ["---", "", agent["body"], ""]
    return "\n".join(lines)


def upsert_block(path, start, end, content, replace):
    block = f"{start}\n{content.strip()}\n{end}"
    path = Path(path)
    if not path.exists():
        write(path, block + "\n")
        return "created"
    text = read(path)
    s, e = text.find(start), text.find(end)
    if s >= 0 and e > s:
        if not replace:
            return "kept"
        write(path, text[:s] + block + text[e + len(end):])
        return "updated"
    write(path, text.rstrip() + "\n\n" + block + "\n")
    return "appended"


def setup_openspec(target, platforms, skip):
    os_dir = target / "openspec"
    schema_dst = os_dir / "schemas" / "coding-delivery"
    config = os_dir / "config.yaml"
    version = None
    if not skip:
        r = sh("openspec --version", target)
        if r.returncode == 0:
            version = r.stdout.strip()
    if version:
        tools = ",".join(dict.fromkeys(PLATFORMS[p]["tool"] for p in platforms))
        r = sh(f"openspec init --tools {tools} --scope project --no-animation", target)
        if r.returncode != 0 and re.search("unknown option", r.stdout + r.stderr, re.I):
            r = sh(f"openspec init --tools {tools} --no-animation", target)
        if r.returncode != 0:
            print(f"install: openspec init failed\n{r.stdout}{r.stderr}", file=sys.stderr)
    for d in ("changes", "specs"):
        (os_dir / d).mkdir(parents=True, exist_ok=True)
    shutil.rmtree(schema_dst, ignore_errors=True)
    shutil.copytree(SDD / "assets" / "openspec" / "coding-delivery", schema_dst)
    if config.exists():
        text = read(config)
        if re.search(r"^schema:.*$", text, re.M):
            text = re.sub(r"^schema:.*$", "schema: coding-delivery", text, count=1, flags=re.M)
        else:
            text = "schema: coding-delivery\n" + text
        write(config, text)
    else:
        write(config, "schema: coding-delivery\n")
    validated = "skipped"
    if version:
        r = sh("openspec schema validate coding-delivery", target)
        validated = "ok" if r.returncode == 0 else f"failed: {(r.stdout + r.stderr).strip()}"
    return version, validated


def git_commit():
    r = subprocess.run("git rev-parse HEAD", cwd=str(SOURCE), shell=True, capture_output=True, text=True)
    return r.stdout.strip() if r.returncode == 0 else None


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--platform", required=True)
    parser.add_argument("--target", default=".")
    parser.add_argument("--skip-openspec", action="store_true")
    args = parser.parse_args()
    platforms = [p.strip() for p in args.platform.split(",") if p.strip()]
    if "all" in platforms:
        platforms = list(PLATFORMS)
    for p in platforms:
        if p not in PLATFORMS:
            parser.error(f"unsupported platform {p}")

    target = Path(args.target).resolve()
    target.mkdir(parents=True, exist_ok=True)
    skills = find_skills()
    agents = [parse_agent(f) for f in sorted((SDD / "assets" / "agents").glob("*.md"))]

    for p in platforms:
        conf = PLATFORMS[p]
        for skill in skills:
            dst = target / conf["skills"] / skill.name
            shutil.rmtree(dst, ignore_errors=True)
            shutil.copytree(skill, dst)
        for agent in agents:
            body = agent["body"].replace("{{SKILLS_DIR}}", conf["skills"])
            ext = "toml" if p == "codex" else "md"
            write(target / conf["agents"] / f"{agent['name']}.{ext}", render_agent(p, {**agent, "body": body}))
        print(f"install: {conf['label']} · {len(skills)} skills → {conf['skills']} · agents → {conf['agents']}")

    primary = PLATFORMS[platforms[0]]
    section = read(SDD / "assets" / "AGENTS-section.md").replace("{{SKILLS_DIR}}", primary["skills"])
    if len(platforms) > 1:
        dirs = "、".join(f"`{PLATFORMS[p]['skills']}`（{PLATFORMS[p]['label']}）" for p in platforms)
        section += f"\n- 各平台技能目录：{dirs}。\n"
    agents_md = target / "AGENTS.md"
    print(f"install: AGENTS.md protocol {upsert_block(agents_md, START, END, section, True)}")
    project = read(SDD / "assets" / "AGENTS-project.md")
    print(f"install: AGENTS.md project {upsert_block(agents_md, PSTART, PEND, project, False)}")
    if "claude" in platforms:
        print(f"install: CLAUDE.md {upsert_block(target / 'CLAUDE.md', START, END, '@AGENTS.md', True)}")

    version, validated = setup_openspec(target, platforms, args.skip_openspec)
    if version:
        print(f"install: OpenSpec {version} · schema coding-delivery {validated}")
    else:
        print("install: OpenSpec CLI 不可用，已手工建立 openspec/ 与 schema 模板。")
        print("install: 如需安装（Node >= 22.20.0，需用户同意）：npm install -g @fission-ai/openspec@latest，然后重跑本脚本。")

    delivery = target / ".delivery"
    record = delivery / "交付记录.md"
    if not record.exists():
        write(record, read(SDD / "assets" / "交付记录模板.md"))
    info = {
        "source": "https://github.com/crixue/my-skills",
        "commit": git_commit(),
        "installedAt": datetime.now(timezone.utc).isoformat(),
        "platforms": platforms,
        "skills": [s.name for s in skills],
        "agents": [a["name"] for a in agents],
        "openspec": version or "missing",
        "schema": validated,
    }
    write(delivery / "install.json", json.dumps(info, ensure_ascii=False, indent=2) + "\n")
    print(f"install: done → {Path('.delivery') / 'install.json'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
