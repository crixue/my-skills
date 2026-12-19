---
name: spec-driven-delivery
description: 用 OpenSpec 组织一次完整的软件交付：安装依赖、澄清需求或故障、编写规格与验收计划、按需垂直切片，编排开发与评估 Agent 循环，直到交付和复盘。用于新系统开发、存量功能、故障修复、重构迁移和性能问题，包括限时 AI Coding 面试。触发词：OpenSpec、spec-driven、AI coding、developer/evaluator agent。
metadata:
  version: v0.1
---

# 规格驱动交付

人定方向、做裁决；主 Agent 负责编排和记账；developer 只实现，evaluator 只判定；结论以可重放的证据为准。

## 能力地图

```text
spec-driven-delivery（主流程）
│
├─ Plan ── 用户 + 主 Agent，串行
│   ├─ P0 引导 ··········· references/安装与初始化.md：核对依赖、OpenSpec、Agent
│   ├─ P1 探测 ··········· verification-gates › 探测
│   ├─ P2 澄清 ··········· requirement-clarification
│   │    └ 故障题 ········ + verification-gates › 复现 + references/故障定位.md
│   ├─ P3 规格 ··········· OpenSpec（schema：coding-delivery）；多模块时 + tracer-bullets
│   ├─ P4 验收设计 ······· verification-gates › 验收设计、门禁
│   └─ P5 任务与编排 ····· tasks.md + AGENTS.md 项目段
├─ Develop ── developer ⇄ evaluator，串行
│   └─ evaluator ········· verification-gates › 评估执行（可委派只读子 Agent）
└─ Deliver ── 用户 + 主 Agent
    └─ 交付与复盘 ········· delivery-retrospective（可接 grill-me）
```

**续跑规则**：每次换阶段，把"当前阶段、产出路径、待决项"写入 `.delivery/交付记录.md`。上下文压缩、换会话或新一轮对话后，先读本图和交付记录，再继续。

**调用规则**：只有本技能负责调度。被调用的技能按指定部分执行，完成后回到本流程，不再调度其他技能。

## 场景类型与时间

开工先判定场景类型，写入 proposal 和 `openspec/config.yaml` 的 context。

| 场景 | Plan 侧重 | 时间 Plan : Develop : Deliver |
|---|---|---|
| 新系统设计开发 | 用户旅程、核心状态、数据权威来源 | 1 : 3 : 1 |
| 存量系统加功能 | 现有行为基线、调用方、必须保持的行为 | 1 : 3 : 1 |
| 故障排查修复 | 正常对照、复现、首次分歧、根因证据 | 2 : 2 : 1 |
| 重构、迁移、升级 | 行为等价基线、兼容与回滚 | 1 : 3 : 1 |
| 性能与稳定性 | 基线指标、负载模型、瓶颈证据 | 2 : 2 : 1 |

比例是预算：提前满足退出条件就前进。限时任务先扣掉固定答辩时间再分配。

## Plan：用户 + 主 Agent，串行

不满足退出条件就不前进。Plan 阶段不派发 developer 和 evaluator。

| 步 | 主 Agent 做 | 调用 | 产出 | 退出条件（谁拍板） |
|---|---|---|---|---|
| P0 引导 | 核对安装结果，缺失则运行安装脚本 | `references/安装与初始化.md` | `.delivery/install.json`、交付记录 | 依赖可用或降级已记录（用户） |
| P1 探测 | 找入口、依赖、运行方式，跑一次基线 | verification-gates › 探测 | 探测记录、config.yaml 的 context | 知道如何启动、驱动、观察；已有失败已登记 |
| P2 澄清 | 多维扫描隐含要求 | requirement-clarification | 前五项写入 proposal「澄清记录」 | 用户逐项裁决 |
| P2 故障 | 正常对照、复现、定位 | verification-gates › 复现；`references/故障定位.md` | RED 证据、首次分歧、根因与证据等级 | 已复现或确认受阻；证据足以支撑修复 |
| P3 规格 | 新建 change，写 proposal、specs、design | OpenSpec；`references/切片判定.md` | change 制品，`openspec validate` 通过 | 用户冻结契约 |
| P4 验收设计 | 写 eval-plan，建验收检查和门禁 | verification-gates › 验收设计、门禁 | eval-plan.md、检查脚本、`.delivery/gates.json` | 检查能跑；关键检查通过验证器自检 |
| P5 任务与编排 | 写 tasks，填 AGENTS.md 项目段 | `references/编排协议.md` | tasks.md、AGENTS.md 项目段 | 用户确认切片顺序与时间检查点 |

**写制品**：`openspec new change <id>`，再按 `openspec instructions <artifact> --change <id>` 依次写 proposal → specs → design → eval-plan → tasks，最后 `openspec validate <id>`。没有 OpenSpec CLI 时，按 `openspec/schemas/coding-delivery/templates/` 手工建同名文件，validate 记为 SKIP。

**制品种类固定，篇幅随复杂度伸缩**：简单场景 proposal 半页、design 最多 3 条决策、3–5 个 Scenario；复杂场景按能力拆 spec、按切片排 tasks。

## Develop：developer ⇄ evaluator，串行

1. 按切片派发 developer：实现、跑 fast 门禁、固定候选，返回 `dev=ready|blocked`。
2. 候选固定后派发 evaluator，developer 停止写入：按 eval-plan 复验，返回 `eval=passed|needs_revision|blocked`。
3. needs_revision：把评估报告路径和问题 ID 原样交回 developer。blocked：补条件或交用户。
4. 全部切片通过后，对最终候选再评一轮，作为终验。

派发提示词、交接字段、候选固定和嵌套子 Agent 规则见 `references/编排协议.md`。

**用户在 Develop 阶段做什么**：developer 实现时，准备下一切片的验收例、读关键代码（状态转换、事实来源、事务边界、异常捕获、重试与副作用）、记决策卡；evaluator 复验时，亲自体验这个固定版本、整理答辩素材；收到升级时裁决。

## Deliver：用户 + 主 Agent

- 跑 full 门禁；从干净目录或提交包按 README 重跑一次。
- 整理 README（启动、验证、假设、限制）和交付记录。
- 调用 delivery-retrospective 生成复盘与答辩材料。
- 用户放行。放行前若改了代码，重跑受影响的门禁。

## 治理规则

- 契约（spec、eval-plan、验收检查）只由用户修改；修改后重新评估。
- 每个切片最多 3 轮；同一问题连续 2 轮未解决，交用户。
- 子 Agent 结论冲突，或"变绿但偏离目标"时，主 Agent 只升级、不裁决。
- 时间检查点：Develop 用掉 60% 提醒砍范围；用掉 80% 冻结功能，只修影响交付和核心正确性的问题。
- 新改动来不及验证时，退回最近一次已验证的版本。

## 文件约定

| 路径 | 内容 |
|---|---|
| `openspec/changes/<id>/` | proposal、specs、design、eval-plan、tasks |
| `.delivery/交付记录.md` | 当前阶段、阶段日志、决策卡、轮次 |
| `.delivery/gates.json` | 门禁清单 |
| `.delivery/gate-logs/` | 门禁日志 |
| `.delivery/rounds/<id>/` | dev-r<n>.md、eval-r<n>.md |

## 参考

- `references/安装与初始化.md`：一次拉取全部安装、平台目录、OpenSpec 初始化与降级
- `references/切片判定.md`：何时使用 tracer-bullets
- `references/编排协议.md`：developer 与 evaluator 的派发、交接和流转
- `references/故障定位.md`：从复现到根因
- `assets/`：OpenSpec schema、Agent 模板、AGENTS.md 编排段、交付记录模板
