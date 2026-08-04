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
