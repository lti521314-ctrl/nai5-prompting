---
name: wof-studio-bridge
description: 在 DeepSeek Harness 的提示词模式中撰写或补全 NAI5（NovelAI Diffusion V5）提示词、查看/审阅/修改 W.O.F NAI Studio（3.4.0，兼容 3.2.0）草稿、核对参考图或准备生成报价时使用。通过 WOF 本地标签与共现数据做补全筛选；外部接口不能提交付费生成。
---

# W.O.F NAI Studio 桥接（NAI5 专用）

本技能只服务 **DeepSeek Harness + W.O.F NAI Studio + NovelAI Diffusion V5**。其他宿主、其他模型、ComfyUI 或其他生图工作流不在本插件的维护范围。

## 何时使用

- **补全或撰写提示词**：用 `nai5-prompting` 完成构思和写法，再用本技能的 [WOF 补全联动](references/wof-completion.md) 通过 WOF 本地标签/共现数据筛选候选。即使用户只要文本、不写 WOF 草稿，也可以在 WOF 可用时做这一步只读补全；WOF 不可用时直接交付 NAI5 文本，不阻塞。
- **操作 WOF 草稿**：用户明确要求查看、审阅、同步或修改 WOF 时才读取/写入活动草稿。
- **准备报价**：用户要求核对张数/Anlas/余额时只调用 `generation_prepare`，不提交生成。

## 参考文档

按任务读取，不要每次都加载全部：

| 情况 | 读取 |
|---|---|
| 写提示词或填 WOF 前，用 WOF 本地数据补全/筛候选 | [WOF 补全联动](references/wof-completion.md) |
| 要写入或改字段、处理版本、积木与提示词分区 | [字段映射与最小改动协议](references/field-and-versioning.md) |
| 用户只要求检查草稿或报价前核对 | [草稿审阅与报价前检查](references/draft-review.md) |
| 涉及 V5、负面/权重、画质写法、画布、参考图或参数 | [V5 与 WOF 参数护栏](references/v5-and-parameters.md) |
| 按场景执行撰写、补全、同步、检查、多角色、图库等任务 | [典型任务 recipe](references/recipes.md) |
| 不确定外部 MCP 有哪些工具、哪些动作在哪个版本可用 | [WOF 3.4.0 外部 MCP 工具面](references/tool-surface.md) |

## 标准流程

1. **加载最小工具集**：在按需加载模式下调用 `mcp__wof__load_tools`。只做文本补全时通常只需 `tag_query`、`tag_related`（必要时 `wiki_query`）；要读/改草稿再加 `studio_session`、`studio_context`、`prompt_update`；有积木或分区时再加 `block_manage`；要报价再加 `generation_prepare`。
2. **只在操作草稿时建立逻辑任务**：要读/写 WOF 草稿时先调用 `mcp__wof__studio_session`，用 `{"action":"open","summary":"..."}` 写明用户要求；只写或补全纯文本时不需要开启会话，也不要写入草稿。
3. **需要时读 WOF 自带说明**：先无参数调用 `mcp__wof__studio_skills` 列出现有技能，再按返回的 `key` 读取（例如 `builtin/nai-prompt`、`builtin/nai-studio`，必要时读 `builtin/nai-prompt` 的 `references/models-v5.md`）。不要猜技能 key；实时说明与旧记忆冲突时以实时说明为准。
4. **操作草稿时先读再判断**：`mcp__wof__studio_context({"scope":"summary"})` 看模型与概览，`{"scope":"draft"}` 看可编辑原稿、`field_versions`、积木、提示词分区和参数。长内容按 `next_cursor` 用 `{"scope":"continuation","cursor":"..."}` 续读。不要把 effective 预设文本或展开后的积木写回草稿。
5. **做一次 WOF 补全筛选**：在最终确定 NAI5 提示词或准备写入草稿前，按 [wof-completion.md](references/wof-completion.md) 对 1–3 个具体锚点使用 WOF 的本地标签/共现数据筛候选：
   - 已知完整词或部分前缀用 `mcp__wof__tag_query`（片段查询加 `contains:true`）；
   - 需要画面搭配/变体时用 `mcp__wof__tag_related`（少量核心 Tag、排除已有词）；
   - 释义不清时用 `mcp__wof__wiki_query`；只采纳符合画面意图的候选，不堆 Tag，不把 NAI5 的自然语言句子强改成 Tag。
6. **只读请求**：按 [draft-review.md](references/draft-review.md) 汇报，不改任何状态。需要参考状态时调用 `mcp__wof__reference_manage(action="list")`。
7. **写入请求**：仅改用户明确授权的字段；写入前重读最新状态，`mcp__wof__prompt_update` 的 `expected` 只放本次改动字段的版本，并请求 `include:["draft"]` 回读。含积木或提示词分区的栏位用 `mcp__wof__block_manage` 处理并带最新 `expected_draft_version`；遇到 `block_overwrite_risk` 不强行覆盖。提示词分区的 `section_add` / `section_update` / `section_remove` 只在 WOF 3.4.0+ 可用，调用前以当前工具列表与实时返回为准。写入后核对实际回读再报告。
8. **报价请求**：只调用 `mcp__wof__generation_prepare`，多图张数用 `images_per_request`（不要用 `n_samples`，保持 `n_samples=1`），按实际返回报告张数、Anlas 预估、编码、总计、余额和 readiness；报价 5 分钟内有效。明确告诉用户还需在 WOF 界面点击生成。

## 不可越过的边界

- **只服务 NAI5**：只采用 NAI5 / NovelAI Diffusion V5 的写法与 WOF 的 V5 规则；不要加入其他模型专用的质量前缀、LoRA 触发词、画师融合参数或其他生图工作流设置。用户只使用 NAI5。
- 用户没有要求写 WOF 草稿时，不写草稿、不改设置；可以只读调用 WOF 的标签补全工具。WOF 不可用时退回纯 NAI5 文本交付，不反复重试。
- 外部 MCP 不提供 `generation_run`；`image_generate`、`image_cloud` 的提交动作也被移除。不要声称已生成、已提交，也不要尝试绕过限制、调用内部接口或读取账户凭据。
- 不把未提及的角色、参考图、积木、提示词分区、翻译原文、启用状态或全局偏好顺手改掉。`settings_update`、`snapshot` 的 `load`、积木库原件和参考素材库修改影响范围更大，需用户明确授权。
- 不凭通用 NAI 知识编造 WOF 字段名、模型能力、参数范围或 Tag 释义；字段以原稿为准，模型与参考能力以 WOF 实时说明和 `reference_manage(action="list")` 为准。
- 涉及 V5 时先确认 Curated / Full / Full Turbo 等实际模式，注意 Full Turbo 的固定负面、精确参考可能切回 Full，以及 V5 与 V4.5 参考配置的差别。详见 [v5-and-parameters.md](references/v5-and-parameters.md)。

## 冲突与失败

- `conflict`、`stale`、`target_changed`、`busy` 或版本不匹配时：停止写入，重新读取当前状态并向用户说明实际变化；不要循环重试、换键重放或强制覆盖。
- 写入后回读不一致或部分成功时：以当前草稿为准，只处理未完成部分；不重复整个写入。
- WOF 未打开、桥接未启用或路径变化导致离线时：提醒用户检查 WOF 和本地桥接设置；补全工具失败时保留 NAI5 原文案并说明未做自动补全，不反复重试同一调用。
- 只读任务中工具失败：说明已读取到的范围和失败原因，不把旧状态说成当前状态。
