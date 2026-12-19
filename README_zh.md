# my-skills

一个个人精选的Harness agent skills 集合，面向软件工程。  
每个 skill 不是教你"怎么做一个动作"——它编码的是"怎么思考这件事。"

---

## 为什么有这个仓库

AI 编程 agent 能力很强，但没有好的引导，它就是无头苍蝇。  
市面上大多数"skills"都是表层配方——先做这个，再做那个。

这里的不同。

这里的每一个 skill，都封装了一个在实践中打磨过的心智模型，  
让 agent 以此为立场去工作、以约束去决策、以判断力去行动——  
而不是机械地模仿步骤。

---

## Skills

### Problem-Solving
*方法论 / 思维*

一个专注于Agent协同时代解决问题的策略与方法的框架，包括以下五个步骤：  
**弄清问题 → 探索思考 → 拟定计划 → 实现计划 → 回顾总结。**

Agent **不是替你做**，而是**协助你**——  
照亮路径、呈现约束、探索可能性、外化权衡——而把最重要的判断和选择留给你。

衡量成败的标准不是"问题解决了没有"，而是  
**问题解决了，且你解决问题的思维变强了。**

这个技能不仅适用于软件工程问题，也适用于任何需要协作解决的问题。

### Tracer Bullets
*工程 / 切片*

软件工作应按垂直的、端到端的路径来切，而不是水平地逐层堆叠。  
每一颗"曳光弹"都贯穿所有相关层次，验证部件之间的真实连接，  
并携带一条真实链路的集成测试。

本技能建立在《程序员修炼之道》Tracer Bullets 思想之上，做出两个延伸：

- **维护性工作同样适用垂直切片** —— 只要变动触及了尚未在真实链路上验证过的连接。
- **切片形态与测试形态是同一枚硬币的两面。** 水平切片自然导向过度 mock 的单元测试；  
  垂直切片则让集成测试成为自然的产物。让二者对齐。

### Legacy Service Knowledgebase Builder
*工程 / 知识库*

为老旧代码仓库系统化构建可交付的中文知识库。多阶段并行调查、跨模块整合、分层质量控制，覆盖单体、微服务、批处理、ETL、脚本堆、无框架/自研框架等多种形态。让接手者安全地理解并修改 legacy 系统。

### Spec-Driven Delivery
*工程 / 交付编排*

用 OpenSpec 组织一次完整交付：Plan（安装、探测、澄清、规格、验收设计、任务与编排）由人和主 Agent 串行完成；Develop 由 developer 与 evaluator 两个子 Agent 串行循环；Deliver 由主 Agent 交付并复盘。SKILL.md 开头的能力地图说明每个阶段调用哪个技能。适用于新系统、存量功能、故障修复、重构迁移和限时 AI Coding。

### Requirement Clarification
*工程 / 需求*

开工前按九个维度扫描隐含要求，只输出后果最严重的前五项：明确要求、合理假设、待确认歧义、反例和必须保持的行为，每项写明可观察结果，由用户裁决。

### Verification Gates
*工程 / 验证*

为陌生项目快速建立验证能力：探测启动与观察方式、复现故障、用黑盒契约 / 先红后绿 / 业务不变量 / 验证器自检设计验收，生成 fast / full 两档门禁（Node 运行器，Python 备用）。

### Delivery Retrospective
*工程 / 复盘*

把交付或排障结果整理成有证据的复盘与答辩材料：证据链、决策取舍、架构缺陷、重新设计、90 秒陈述和追问清单。

---

## 设计哲学

这些 skills 遵循几个原则：

- **是罗盘，不是剧本。** 好 skill 给出立场、约束和决策标准——  
  而不是步步照搬的操作清单。

- **抬高地板，而不是天花板。** 捕捉常见失败模式（水平切片、  
  过度 mock、过早给答案），将其引导回更好的默认行为。

- **值得被激活。** Skill 的 description 同时也是触发规则——  
  只有当你真正需要它时它才入场，否则保持沉默。

---

## 使用方式

### 一次安装到项目（推荐）

克隆一次，安装全部技能、developer / evaluator 两个 Agent、AGENTS.md 编排段、OpenSpec 与 coding-delivery schema：

```sh
git clone --depth 1 https://github.com/crixue/my-skills.git <缓存目录>/my-skills
node <缓存目录>/my-skills/install.mjs --platform codex --target <项目根>
# 没有 Node：python <缓存目录>/my-skills/install.py --platform codex --target <项目根>
```

`--platform` 可选 `codex`、`claude`、`opencode`，可逗号分隔或 `all`。脚本可重复运行，不会覆盖 AGENTS.md 中已填写的项目段。OpenSpec CLI 缺失时会手工建立目录并提示安装命令。

### 只用单个技能

克隆到 OpenCode 的 skills 目录：

```sh
git clone https://github.com/crixue/my-skills.git ~/.config/opencode/skills
```

或在任意项目中通过 `.opencode.json` 引用。  
Agent 会自动加载 description 与当前上下文匹配的 skill。

---

## 作者

个人精选，by [@crixue](https://github.com/crixue)。

这些 skill 来自真实的工程实践。如果它们能让你的 agent   
思考得更好，那它们就在做自己该做的事。
