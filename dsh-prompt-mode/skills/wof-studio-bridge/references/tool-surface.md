# WOF 3.4.0 外部 MCP 工具面（NAI5 / 兼容 3.2.0）

本表按 W.O.F NAI Studio **3.4.0** 的 `external-mcp.mjs` 与 `lib/domain-tools.mjs` 整理，并用实际 3.4.0 包核对过 `tools/list`。3.4.0 与 3.2.0 的工具名相同（30 个），但 3.2.0 没有 `block_manage` 的提示词分区动作，也缺少部分参数约束。调用前以当前连接返回的 `tools/list` 和实时提示为准。

## 按需加载

工具在 DSH 中按需加载。当前会话还没有 WOF 工具时，先用 `mcp__wof__load_tools` 只加载本次需要的集合；加载后按 `mcp__wof__<原始工具名>` 调用。

- 只做提示词补全/文本撰写：通常只需 `tag_query`、`tag_related`，词义不清时加 `wiki_query`。
- 只同步提示词并准备报价：再加 `generation_prepare`。
- 读取或修改草稿：加 `studio_session`、`studio_context`、`prompt_update`；涉及积木/分区时加 `block_manage`。

```json
{"tools":["studio_session","studio_context","prompt_update","generation_prepare"]}
```

不要一次加载全部工具。纯文本补全不需要开启 WOF 会话或写入草稿。

## 会话与上下文

| 原始工具 | 用途与要点 |
|---|---|
| `studio_session` | `open` 开始一个逻辑任务，`status` 查询，`end` 结束。`summary` 写用户要求的简短任务说明，不写隐藏推理。只在需要读取/修改 WOF 草稿时开启。 |
| `studio_skills` | 无参数调用先列出现有 WOF 技能及 `key`；再按返回的 `key`、`path` 读取正文和参考，例如 `key="builtin/nai-prompt"`、`path="references/models-v5.md"`。不要猜 key。涉及字段、模型或参数时先读这些说明。 |
| `studio_context` | `scope=summary` 读概览和当前模型；`scope=draft` 读原始可编辑字段、积木文档、提示词分区、依赖和 `field_versions`；`fields` 可限定字段。分页时按 `next_cursor` 用 `scope=continuation` 和同一 `cursor` 续读。不要把 effective 预设文本复制回草稿。 |
| `prompt_update` | 3.4.0 说明：只对原始草稿字段做最小补丁。`expected` 填最新 `field_versions`；切换模型时同时带采样器版本。已知别名 `clear_characters→characters`、`seed_lock→seed`、`quality_toggle→quality_preset`。单次多图的张数用 `generation_prepare.images_per_request`，**不要用 `n_samples` 控制张数**。WOF 会备份并复核；DSH 侧仍请求 `include:["draft"]` 回读。遇到 `block_overwrite_risk` 改用 `block_manage` 或停止说明。 |
| `image_read` | 读取一个 `image_id` 或工作区相对路径；`mode` 可为 `visual`、`metadata`、`both`。只读任务需要的图片或元数据。 |
| `ask_user` | 需要用户补充信息或做方向选择时使用。 |
| `prompt_set` | 创建、读取或更新独立卡组。普通改稿不要用它替换当前草稿；只有用户明确要求操作卡组时才使用。 |

## 草稿、积木、分区与参考

| 原始工具 | 用途与要点 |
|---|---|
| `block_query` | 查询积木库、树、文件夹、收藏集；`include:["text"]` 读取正文。 |
| `block_manage` | 修改草稿中的积木、积木旁手写文字和提示词分区，写入需带最新 `expected_draft_version`。积木实例定位用 `scope`、`marker`、`occurrence`；只改积木旁文字可用 `text_replace`，不能跨过积木。**3.4.0 新增**提示词分区：`main`/`negative` 的 `section_add` 使用按顺序的 `sections:[{title,offset 或 anchor}]`；`section_update` 用 `section_id` 及 `title`/`enabled`/`position`/`text`，保留全部积木标记和顺序；`section_remove` 只去掉指定分区，不删除生成文字。分区标题和折叠状态不发给模型，停用分区会跳过整段。分区动作只在 3.4.0+ 存在；旧版或当前工具列表没有时不要调用。 |
| `block_library` | 管理积木库原件；可能影响其他引用实例，只有用户明确要求改库中原件时使用。 |
| `block_organize` | 整理积木库的目录、收藏集与排序。 |
| `reference_manage` | 查看或调整当前草稿的源图、蒙版与参考；写入带 `expected_draft_version`。能力、参与状态、可用强度和类型以 `action="list"` 实时返回为准。 |
| `reference_library` | 管理可复用的参考素材；应用或修改库条目需要对应的草稿/条目版本。 |
| `snapshot` | 保存、读取、列出或加载整套生成配置。加载会替换当前整套生图配置，不能用于局部改稿。 |

## 补全、查询、图库与素材

| 原始工具 | 用途与要点 |
|---|---|
| `tag_query` | 查 WOF 本地标签目录与同步标签：已知词用 `query`，只有词片段/前缀时加 `contains:true`，返回标签、类别、`post_count`、别名、可能的中文释义。用于 WOF 补全流程中的候选查找；候选不等同于必须采用的 Tag。 |
| `tag_related` | 根据 1–20 个核心 Tag 查 WOF 本地共现，`exclude` 排除已有词，`categories` 限定类别，`limit` 控制候选数。**与 WOF 编辑器补全共用离线排序**；返回 `items` 的 `score`/`sources`/`support` 表示关联与贡献来源，`score` 不是概率。只挑符合画面意图的少量补全。 |
| `wiki_query` | 读取本地 Danbooru Wiki 文本，可分页；`include_examples` 才取示例图。用于核对候选词义与用法，返回的 `source_url` 可作为来源；不要编造释义。 |
| `studio_search` | 语义检索本地图库、积木、Wiki 或 Tag；检索未执行或只部分覆盖时，不能当作“没有结果”。 |
| `gallery_query` | 查询画布历史或本地图库，可按条件筛选或分页。 |
| `gallery_manage` | 读取、更新、删除、恢复或导出图库图片；修改前读取图片版本，删除必须指定范围。 |
| `gallery_collections` | 管理本地收藏集；取消收藏会把图片移出全部收藏集。 |
| `gallery_files` | 管理图库文件、目录或磁盘位置。 |
| `online_gallery` | 查看在线图库；只读取所需页面或详情，下载仅限用户明确要求的内容。 |

## 生成、报价与图像处理

| 原始工具 | 用途与要点 |
|---|---|
| `generation_prepare` | 只对当前草稿准备一次报价，不提交生成。可传 `images_per_request`（1–6），实际张数受该次返回的有效上限约束；返回实际张数、Anlas、编码、总计、余额与 readiness，报价 5 分钟内有效。保持草稿 `n_samples=1`，不要用它改张数。 |
| `generation_cancel` | 取消当前对话发起的活动生成；不保证退款。 |
| `image_generate` | 对外部接口只保留准备报价、状态、取消等非提交动作；不能提交付费变体或增强生成。 |
| `image_cloud` | 对外部接口只保留准备报价、状态、取消等非提交动作；不能提交付费云端处理。 |
| `image_local` | 本地图像处理，动作包括 `list`、`status`、`upscale`、`cancel`、`pixel_snap`。不自动下载模型，也不自动回退云端；只有用户明确要求时才使用。 |
| `settings_read` / `settings_update` | 读取或修改 WOF 公共偏好。偏好可能影响其他工作区，不要为单次改稿擅改全局设置。 |

## 固定边界与 3.4.0 参数约束

- **NAI5 专用**：只按 NovelAI Diffusion V5 的规则写提示词和参数；不引入其他模型专用控制词、画质前缀、LoRA 触发词或工作流设置。
- **画布约束（3.4.0 内置说明）**：宽度和高度都取 64 的倍数，总面积最多 **3,145,728 像素**；修改尺寸前先核对当前草稿和实时返回。
- **多图张数**：单次多图用 `generation_prepare` 的 `images_per_request`，保留 `n_samples=1`；`prompt_update` 不用 `n_samples` 控制张数。
- 外部接口不提供 `generation_run`；不要声称已提交生成，也不要尝试调用内部接口、绕过桥接或读取账户凭据。
- `image_generate`、`image_cloud` 的提交动作（`run`）同样被移除。需要实际出图或付费云端处理时，只能让用户在 WOF 界面中确认并点击。
- `settings_update`、`snapshot` 的 `load`、积木原件修改和参考素材库修改都会影响当前或未来的生成配置；除非用户明确要求，不要顺手执行。
- 以上工具都可能返回冲突、过期或错误状态；处理规则见 [draft-review.md](draft-review.md) 与 [field-and-versioning.md](field-and-versioning.md)。
