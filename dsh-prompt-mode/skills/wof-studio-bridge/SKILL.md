---
name: wof-studio-bridge
description: 当用户要求查看、审阅或修改 W.O.F NAI Studio 草稿，核对提示词/模型/参数，读取图库或准备生成报价时使用。给出 WOF 专用的字段、版本、V5 与报价护栏；外部接口不能提交付费生成。
---

# W.O.F NAI Studio 桥接

## 何时使用

- **用**：用户明确要求查看/审阅 WOF 当前草稿、把提示词同步进 WOF、修改草稿中的指定内容、检查参考图参与状态、查图库或准备生成报价。
- **不用**：用户只要提示词文本、画面构思或改稿建议。这类任务直接使用 `nai5-prompting`，交付可粘贴文本，不调用 WOF 工具。
- **职责分开**：`nai5-prompting` 决定怎么写；本技能决定如何安全地读、改、核对 WOF 状态。涉及 WOF 字段、模型或参数时，先读 WOF 自带说明，再读实时草稿，不凭记忆猜。

## 参考文档

按任务读取，不要每次都加载全部：

| 情况 | 读取 |
|---|---|
| 要写入或改字段、处理版本与积木依赖 | [字段映射与最小改动协议](references/field-and-versioning.md) |
| 用户只要求检查草稿或报价前核对 | [草稿审阅与报价前检查](references/draft-review.md) |
| 涉及 V5、负面/权重、质量预设、参考图或生成参数 | [V5 与 WOF 参数护栏](references/v5-and-parameters.md) |
| 按场景执行同步、检查、多角色、图库等任务 | [典型任务 recipe](references/recipes.md) |
| 不确定外部 MCP 有哪些工具、哪些动作可用 | [WOF 3.2.0 外部 MCP 工具面](references/tool-surface.md) |

## 标准流程

1. **先加载最小工具集**：在按需加载模式下调用 `mcp__wof__load_tools`。只同步并报价时通常只需 `studio_session`、`studio_context`、`prompt_update`、`generation_prepare`；核对字段或模型时再加 `studio_skills`；读参考状态时加 `reference_manage`。
2. **建立逻辑任务**：调用 `mcp__wof__studio_session`，用 `{"action":"open","summary":"..."}` 写明用户要求；同一对话已有活动会话时先 `status`，需要结束才 `end`。`summary` 不写隐藏推理。
3. **需要时读 WOF 自带说明**：先调用 `mcp__wof__studio_skills`（无参数）列出现有技能，再按返回的 `key` 读取（例如 `builtin/nai-prompt`、`builtin/nai-studio`，必要时读 `builtin/nai-prompt` 的 `references/models-v5.md`）。不要自己猜技能 key 或路径。只读本次需要的条目；实时说明与旧记忆冲突时以实时说明为准。
4. **先读再判断**：`mcp__wof__studio_context({"scope":"summary"})` 看模型与概览，`{"scope":"draft"}` 看可编辑原稿、`field_versions`、积木依赖和参数。长内容按 `next_cursor` 用 `{"scope":"continuation","cursor":"..."}` 续读。不要把 effective 预设文本复制回草稿。
5. **只读请求**：按 [draft-review.md](references/draft-review.md) 汇报，不改任何状态。需要参考状态时调用 `mcp__wof__reference_manage(action="list")`。
6. **写入请求**：仅改用户明确授权的字段；写入前重读最新状态，`mcp__wof__prompt_update` 的 `expected` 只放本次改动字段的版本，并请求 `include:["draft"]` 回读。含积木的栏位用 `mcp__wof__block_manage` 的实例/文字锚点操作并带最新 `expected_draft_version`，遇到 `block_overwrite_risk` 不强行覆盖。写入后核对实际回读再报告。
7. **报价请求**：只调用 `mcp__wof__generation_prepare`，按实际返回报告张数、Anlas 预估、编码、总计、余额和 readiness；报价 5 分钟内有效。明确告诉用户还需在 WOF 界面点击生成。

## 不可越过的边界

- 用户没有明确要求操作 WOF 时，不加载、不调用 WOF 工具，不写草稿。
- 外部 MCP 不提供 `generation_run`；`image_generate`、`image_cloud` 的提交动作也被移除。不要声称已生成、已提交或尝试绕过限制、调用内部接口、读取账户凭据。
- 不把未提及的角色、参考图、积木、翻译原文、启用状态或全局偏好顺手改掉。`settings_update`、`snapshot` 的 `load`、积木库原件和参考素材库修改影响范围更大，需用户明确授权。
- 不凭通用 NAI 知识编造 WOF 字段名、模型能力或参数范围；字段以原稿为准，模型与参考能力以 WOF 实时说明和 `reference_manage(action="list")` 为准。
- 涉及 V5 时先确认 Curated / Full / Full Turbo 等实际模式，注意 Full Turbo 的固定负面、精确参考可能切回 Full，以及 V5 与 V4.5 参考配置的差别。详见 [v5-and-parameters.md](references/v5-and-parameters.md)。

## 冲突与失败

- `conflict`、`stale`、`target_changed`、`busy` 或版本不匹配时：停止写入，重新读取当前状态并向用户说明实际变化；不要循环重试、换键重放或强制覆盖。
- 写入后回读不一致或部分成功时：以当前草稿为准，只处理未完成部分；不重复整个写入。
- WOF 未打开、桥接未启用或路径变化导致离线时：提醒用户检查 WOF 和本地桥接设置，不反复重试同一调用。
- 只读任务中工具失败：说明已读取到的范围和失败原因，不把旧状态说成当前状态。
