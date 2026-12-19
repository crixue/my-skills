# my-skills

A personally curated collection of Harness agent skills for software engineering.
Not "how to do X" — each skill encodes a way of *thinking* about X.

---

## Why This Exists

AI coding agents are powerful but directionless without good guidance.  
Most "skills" out there are surface-level recipes — do this, then that.

These are different.

Each skill here captures a mental model refined through practice, giving  
the agent a stance to operate from, constraints to respect, and judgment  
to exercise — not just steps to mimic.

---

## Skills

### Problem-Solving
*Methodology / thinking*

A structured 5-step collaborative problem-solving framework:
**Define → Explore → Plan → Execute → Review.**

Crucially, the agent does **not** solve the problem *for* you; it **assists**
you — illuminating paths, surfacing constraints, exploring possibilities,
externalizing tradeoffs — while keeping the most important judgment and choices
in your hands.

The goal: **solve the problem, and make your thinking stronger in the process.**

This skill applies not only to software engineering problems, but to any
problem that benefits from collaborative thinking.

### Tracer Bullets
*Engineering / slicing*

Software work should be sliced into vertical, end-to-end paths — not into
horizontal layers. Each "tracer bullet" cuts through every layer it touches,
validates real connections between parts, and carries a real-path
integration test.

This skill builds on *The Pragmatic Programmer* with two extensions:

- **Maintenance work also benefits from vertical slicing** — whenever a change
  touches connections not yet validated by real-path tests.
- **How you slice and how you test are two sides of the same coin.** If you
  slice horizontally, you'll reach for over-mocked unit tests. If you slice
  vertically, integration tests become natural. Keep them aligned.

### Legacy Service Knowledgebase Builder
*Engineering / knowledgebase*

Systematically build a deliverable Chinese knowledge base for legacy codebases.
Uses multi-phase parallel investigation, cross-module integration, and tiered
quality control to cover monoliths, microservices, batch jobs, ETL pipelines,
script piles, and custom frameworks — helping newcomers safely understand and
modify aging systems.

### Spec-Driven Delivery
*Engineering / delivery orchestration*

Runs a full delivery on OpenSpec. Plan (setup, probing, clarification, specs,
acceptance design, tasks) is done serially by the human and the main agent;
Develop loops serially between a `developer` and an `evaluator` subagent;
Deliver is handled by the main agent with a retrospective. A capability map at
the top of SKILL.md shows which skill each phase calls.

### Requirement Clarification
*Engineering / requirements*

Scans nine dimensions for hidden requirements before coding and reports only
the five most consequential items, each with an observable outcome, for the
user to decide.

### Verification Gates
*Engineering / verification*

Builds verification for an unfamiliar project fast: probe how to launch and
observe it, reproduce bugs, design acceptance with black-box contracts,
red-to-green, business invariants and verifier self-checks, and run fast/full
gates (Node runner, Python fallback).

### Delivery Retrospective
*Engineering / retrospective*

Turns a delivery or incident fix into evidence-backed retrospective and defense
material: evidence chain, trade-offs, design flaws, redesign, a 90-second pitch
and likely follow-up questions.

> The four skills above are written in Chinese.

## Philosophy

These skills follow a few principles:

- **Be a compass, not a script.** A good skill gives the agent a stance,  
  constraints, and decision criteria — not step-by-step instructions.

- **Raise the floor, not the ceiling.** Catch common failure modes (horizontal  
  slicing, mock-heavy testing, premature solution-giving) and redirect toward  
  better defaults.

- **Earn its activation.** The skill's description doubles as a triggering rule  
  — it should fire when you genuinely need it, and stay silent otherwise.

---

## Usage

### Install everything into a project (recommended)

One clone installs all skills, the `developer`/`evaluator` agents, the
AGENTS.md orchestration section, and OpenSpec with the `coding-delivery` schema:

```sh
git clone --depth 1 https://github.com/crixue/my-skills.git <cache>/my-skills
node <cache>/my-skills/install.mjs --platform codex --target <project-root>
# without Node: python <cache>/my-skills/install.py --platform codex --target <project-root>
```

`--platform` accepts `codex`, `claude`, `opencode`, a comma-separated list, or
`all`. Re-running is safe and keeps the filled-in project section of AGENTS.md.

### Use individual skills

Clone into your OpenCode skills directory:

```sh
git clone https://github.com/crixue/my-skills.git ~/.config/opencode/skills
```

Or point to it via `.opencode.json` in any project.  
The agent automatically loads skills whose description matches your context.

---

## Author

Personal curation by [@crixue](https://github.com/crixue).  

These are skills refined through real engineering work. If they help  
your agent think better, they're doing their job.
