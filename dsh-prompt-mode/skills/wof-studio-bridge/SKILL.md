---
name: wof-studio-bridge
description: 当用户要求查看或同步 W.O.F NAI Studio 的草稿/提示词、读取 WOF 图库或准备生成报价时使用。WOF 外部接口只能读取、改草稿、准备报价和取消，不能提交付费生成。
---

# W.O.F NAI Studio 桥接

## 何时使用

用户明确要求查看 WOF 当前草稿、提示词、参数或图库，或者要把刚写好的提示词同步进 WOF、准备一次生成报价时使用。只写纯文本提示词且不涉及 WOF 状态时，不需要调用这些工具。

## 前提与边界

- 工具来自 W.O.F NAI Studio 的本地桥接，在这个模式里以 `mcp__wof__*` 出现，并按需加载。WOF 未打开、本地桥接未启用或 WOF 路径改变时，调用会失败；提醒用户打开 WOF 并检查本地桥接设置，不要反复重试同一调用。
- **WOF 外部接口不会提交付费生成。** `generation_prepare` 只报价；`image_generate`、`image_cloud` 只能准备；`generation_cancel` 只能取消当前对话发起的任务。不要声称已经生成图片，也不要尝试绕过限制、直接调用内部接口或读取账户凭据。
- WOF 的图库、草稿和设置以实时返回内容为准。写入前读取最新版本；只改用户授权的字段，保留未提到的角色、参考图、积木和启用状态。

## 按需加载工具

首次使用或当前会话尚未加载 WOF 工具时，调用 `mcp__wof__load_tools`，只加载本次需要的原始工具名。例如只同步提示词并准备报价：

```json
{"tools":["studio_session","studio_context","prompt_update","generation_prepare"]}
```

看图或查图库时再加 `image_read`、`gallery_query`；查积木或参考时再加 `block_query`、`block_manage`、`reference_manage`。不要一次加载全部工具。

## 典型流程

1. **开启逻辑任务**：调用 `mcp__wof__studio_session`，参数为 `{"action":"open","summary":"本次任务的一句话说明"}`。同一对话沿用这个会话；需要时用 `{"action":"status"}` 查询，结束时用 `{"action":"end"}`。
2. **先读状态**：用 `mcp__wof__studio_context` 的 `{"scope":"summary"}` 了解概览；要写入或核对原文时用 `{"scope":"draft"}` 读取原始字段、`field_versions`、角色和积木依赖。字段名以原稿返回为准，不要猜测。结果太长时按返回的 `next_cursor` 与 `{"scope":"continuation","cursor":"..."}` 续读。
3. **同步提示词**：只把用户确认过的内容通过原稿同名字段传给 `prompt_update`：

   ```json
   {"changes":{"<原稿字段>":"..."},"expected":{"<原稿字段>":"<field_versions 里的版本>"},"include":["draft"]}
   ```

   `expected` 只放要改字段的版本；切换模型且界面要求时同时带上采样器版本。不要用整套 `prompt_set` 导入替换用户未要求改的角色或负面词，除非用户明确要求整套替换。写入后检查回读结果。
4. **准备生成**：调用 `generation_prepare`（可选 `images_per_request`，范围 1–6）只取得张数、Anlas 预估、余额和 readiness。把报价与即将生成的配置摘要告诉用户，并明确下一步需要用户在 WOF 里点击生成；不要声称已经提交。需要取消当前对话发起的任务时用 `generation_cancel`，它不保证退款。
5. **图片和图库**：`image_read` 可读取单张图，`visual` 看图、`metadata` 看参数；`gallery_query` 可查画布历史或本地图库。只读取任务所需内容，不把图片或参数发到外部服务。

## 冲突与失败

返回 `conflict`、`target_changed`、`busy`、`stale` 等状态时，停止写入，重新读取最新状态并向用户说明，不要盲目重试。用户只要求“写提示词”时优先交付文本；除非用户要求“写进 WOF / 同步草稿 / 准备报价”，否则不要主动改动 WOF 草稿。
