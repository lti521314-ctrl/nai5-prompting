# WOF 3.2.0 外部 MCP 工具面

本表按本机 W.O.F NAI Studio 3.2.0 的 `external-mcp.mjs` 与 `lib/domain-tools.mjs` 整理。它只描述 DSH 配置所连接的外部接口；WOF 升级后，以 `mcp__wof__load_tools`、`mcp__wof__studio_context` 和 `mcp__wof__studio_skills` 的实时返回为准，并同步更新本文件与校验脚本。

## 按需加载

工具在 DSH 中按需加载。当前会话还没有 WOF 工具时，先用 `mcp__wof__load_tools` 加载本次真正需要的最小集合；加载后按 `mcp__wof__<原始工具名>` 调用。

只做“同步提示词并准备报价”时，通常足够：

```json
{"tools":["studio_session","studio_context","prompt_update","generation_prepare"]}
```

需要核对 WOF 自带说明时加 `studio_skills`；读取参考图状态时加 `reference_manage`；查图库时再加 `gallery_query` 或 `image_read`。不要一次加载全部工具。

## 会话与上下文

| 原始工具 | 用途与要点 |
|---|---|
| `studio_session` | `open` 开始一个逻辑任务，`status` 查询，`end` 结束。`summary` 写用户要求的简短任务说明，不写隐藏推理。同一对话可复用会话。 |
| `studio_skills` | 无参数调用时列出启用的 WOF 技能及各自 `key`；再按返回的 `key`、`path` 读取正文和参考，例如 `key="builtin/nai-prompt"`、`path="references/models-v5.md"`。不要自己猜 `key`。涉及字段、模型或参数时先读这些说明，避免与 WOF 实时规则冲突。 |
| `studio_context` | `scope=summary` 读概览和当前模型；`scope=draft` 读原始可编辑字段、积木文档、依赖、`field_versions`、`draft_version` 等；`fields` 可限定字段。结果分页时按 `next_cursor` 用 `scope=continuation` 和同一 `cursor` 续读。不要把 effective 预设文本复制回草稿。 |
| `prompt_update` | 只对原始草稿字段做最小补丁。`changes` 放要改的字段，`expected` 放每个改动字段的 `field_versions` 值；切换模型时按实时说明同时带采样器版本。`include:["draft"]` 可让返回附带完整回读。已知别名包括 `clear_characters→characters`、`seed_lock→seed`、`quality_toggle→quality_preset`；仍以原稿返回字段为准。遇到 `block_overwrite_risk` 改用 `block_manage` 或停止并说明。 |
| `image_read` | 读取一个 `image_id` 或工作区相对路径；`mode` 可为 `visual`、`metadata`、`both`。只读任务需要的图片或元数据。 |
| `ask_user` | 需要用户补充信息或做方向选择时使用。 |
| `prompt_set` | 创建、读取或更新独立卡组。普通改稿不要用它替换当前草稿；只有用户明确要求操作卡组时才使用。 |

## 草稿、积木与参考

| 原始工具 | 用途与要点 |
|---|---|
| `block_query` | 查询积木库、树、文件夹、收藏集；`include:["text"]` 读取正文。 |
| `block_manage` | 只修改草稿中的积木实例和周围手写文字，写入需带 `expected_draft_version`。定位用 `scope`、`marker`、`occurrence`。只改积木旁文字可用 `text_replace`，但不能跨过积木。 |
| `block_library` | 管理积木库原件；可能影响其他引用它的实例，只有用户明确要求改库中原件时使用。 |
| `block_organize` | 整理积木库的目录、收藏集与排序。 |
| `reference_manage` | 查看或调整当前草稿的源图、蒙版与参考；写入需带 `expected_draft_version`。模型能力、参与状态、可用强度和类型以 `action="list"` 的实时返回为准。 |
| `reference_library` | 管理可复用的参考素材；应用或修改库条目需要对应的草稿/条目版本。 |
| `snapshot` | 保存、读取、列出或加载整套生成配置。加载会替换当前整套生图配置，不能用于局部改稿。 |

## 查询、图库与素材

| 原始工具 | 用途与要点 |
|---|---|
| `tag_query` | 查询本地 Tag 索引、别名、类别与简短释义。 |
| `tag_related` | 根据共同出现关系找相关 Tag；分数表示关联，不是概率。 |
| `wiki_query` | 读取本地 Danbooru Wiki 文本，可分页；使用返回的 `source_url` 作为来源。 |
| `studio_search` | 语义检索本地图库、积木、Wiki 或 Tag；检索未执行或只部分覆盖时，不能当作“没有结果”。 |
| `gallery_query` | 查询画布历史或本地图库，可按条件筛选或分页。 |
| `gallery_manage` | 读取、更新、删除、恢复或导出图库图片；修改前读取图片版本，删除必须指定范围。 |
| `gallery_collections` | 管理本地收藏集；取消收藏会把图片移出全部收藏集。 |
| `gallery_files` | 管理图库文件、目录或磁盘位置。 |
| `online_gallery` | 查看在线图库；只读取所需页面或详情，下载仅限用户明确要求的内容。 |

## 生成、报价与图像处理

| 原始工具 | 用途与要点 |
|---|---|
| `generation_prepare` | 只对当前草稿准备一次报价，不提交生成。可传 `images_per_request`（1–6），实际张数受该次返回的有效上限约束；返回内容以实际张数、Anlas、编码、总计、余额与 readiness 为准，报价 5 分钟内有效。 |
| `generation_cancel` | 取消当前对话发起的活动生成；不保证退款。 |
| `image_generate` | 对外部接口只保留准备报价、状态、取消等非提交动作；不能提交付费变体或增强生成。 |
| `image_cloud` | 对外部接口只保留准备报价、状态、取消等非提交动作；不能提交付费云端处理。 |
| `image_local` | 本地图像处理，动作包括 `list`、`status`、`upscale`、`cancel`、`pixel_snap`。不自动下载模型，也不自动回退云端；只有用户明确要求时才使用。 |
| `settings_read` / `settings_update` | 读取或修改 WOF 公共偏好。偏好可能影响其他工作区，不要为单次改稿擅改全局设置。 |

## 固定边界

- 外部接口不提供 `generation_run`；不要声称已提交生成，也不要尝试调用内部接口、绕过桥接或读取账户凭据。
- `image_generate`、`image_cloud` 的提交动作（`run`）同样被移除。需要实际出图或付费云端处理时，只能让用户在 WOF 界面中确认并点击。
- `settings_update`、`snapshot` 的 `load`、积木原件修改和参考素材库修改都会影响当前或未来的生成配置；除非用户明确要求，不要顺手执行。
- 以上工具都可返回错误、冲突或过期状态；处理规则见 [draft-review.md](draft-review.md) 与 [field-and-versioning.md](field-and-versioning.md)。
