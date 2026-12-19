## 规格驱动交付（spec-driven-delivery）

本项目按 `{{SKILLS_DIR}}/spec-driven-delivery/SKILL.md` 交付，主会话即主 Agent。

- **每次进入新阶段，先重读该技能的「能力地图」和 `.delivery/交付记录.md`，再继续。**
- Plan（P0–P5）由主 Agent 与用户串行完成，不派发子 Agent。
- Develop 由主 Agent 派发自定义角色 `developer` 与 `evaluator`，串行交接，协议见 `{{SKILLS_DIR}}/spec-driven-delivery/references/编排协议.md`。
- 契约只由用户修改。每个切片最多 3 轮；同一问题连续 2 轮未解决，交用户。
- 交接只传文件路径、版本标识和问题 ID；不把 developer 的叙述交给 evaluator。
- 门禁运行器：`node {{SKILLS_DIR}}/verification-gates/scripts/gate.mjs --tier fast|full`（无 Node 时用同目录的 `gate.py`）。
