# V5 与 WOF 参数护栏

本文件是 `wof-studio-bridge` 的速查提醒，不是模型规格的最终来源。本插件只针对 **NAI5 / NovelAI Diffusion V5**，不把其他模型的专用控制词、画质前缀、LoRA 触发词、采样器或工作流设置套到 V5。涉及 WOF 当前模型和参数时，先读 `studio_context(scope=summary/draft)`；必要时先用 `mcp__wof__studio_skills`（无参数）列出技能，再按返回的 `key` / `path` 读取 WOF 自带的 `builtin/nai-prompt` 中 `references/models-v5.md`。实时返回与 WOF 自带说明优先。

## 先确认目标

- 目标模型以当前草稿为准，不假设一定是 V5；用户指定其他模型时按用户指定。
- V5 的 Curated、Full、Full Turbo 不是同一种生成配置。尤其是 Full Turbo 使用固定负面，主栏和角色栏的自定义负面不生效；不要整栏把负面改写成负数权重。
- 质量档、UC 预设、透明背景、Furry、精确参考等开关可能改变实际生效内容或可用模式。先读当前状态，再报告或提出建议；改变这些设置需用户明确授权。

## 画面表达

- V5 接受 Tag、自然语言或混写。几个词能说准就不扩写；自然语言能说清的关系不必拆成 Tag。不要为了格式整齐而把用户要的句子改成 Tag 堆叠。
- 英文 Tag 通常小写、用逗号和空格分隔；用户明确指定语言或写法时服从用户。
- 主提示词负责总人数（例如 `2girls`）、场景和共同特征；角色栏用不带数量的 `girl`、`boy` 或 `other` 等开头，分别描述外观和动作。角色顺序、位置和场景描述要一致。
- `source#hug`、`target#hug`、`mutual#hug` 等动作前缀可辅助表达互动，但并非总是可靠；关系不清时可用一句自然语言说明。

## 权重与负面

- `{fog}` 加强、`[fog]` 减弱；也可用 `1.2::fog::`、`0.7::fog::` 等数值权重，末尾 `::` 结束范围。
- 正向里的 `-1::fog::` 是抑制表达，不等于在所有模型/预设下都等同于负面栏；需要彻底排除时判断当前模式是否采用负面栏。
- 负面栏中加强某词会加强回避；只想让某个角色不戴眼镜时，优先检查该角色的负面栏，而不是改主负面。
- Full Turbo 优先采用正向负数权重抑制个别概念，并保留原有负面草稿；是否生效仍以当前模型/预设的实时说明为准。
- 不要凭空添加大量质量词或 UC；先看当前质量预设/UC 已提供什么，避免重复。质量词的选择不按提示词长短机械决定。

## 特殊 Tag 与开关

- 复杂度：`low complexity`、`medium complexity`、`high complexity`、`ultra complexity`；质量档：`best quality`、`amazing quality`、`great quality`、`normal quality`、`bad quality`、`worst quality`；美学档：`masterpiece`、`top aesthetic`、`very aesthetic`、`aesthetic`、`displeasing`、`very displeasing` 等。只在有助于本次画面且用户接受时使用，不由提示词长短机械决定。
- 年代/风格：`year XXXX`、`meta:novel era`、`meta:golden era` 等；场景/风格：`location`、`depthness`、`visual novel art` 等。按实际目标选用，不堆砌。
- 数据集与背景：`fur dataset`、`background dataset`、`transparent background` 等；Studio 开启对应开关时可能自动追加，先检查草稿/开关再决定是否重复手写。
- 画面文字：V5 支持多语言文字。用 `Text:` 引出原文，`Text:` 与原文放在实际发送文本靠后处；多段文字可共用一个 `Text:`，段间空行。Standard 和 Light 质量预设含 `no text`，可能干扰短文字，处理前需确认质量预设。
- 这些 Tag 不是“越多越好”的默认清单；叙事表达优先服从用户的画面目标和 nai5 的写法判断。

## WOF 补全候选怎么用

`tag_query`、`tag_related`、`wiki_query` 可以帮助查找 WOF 本地标签目录和共现数据中的候选；它们不改变 NAI5 的写法原则。补全候选只有在能补足画面信息、且符合用户目标时才采用；V5 接受自然语言，不需要把每个词都变成 Tag。不要添加其他模型专用的质量前缀、LoRA 触发词或 `score_*` 类控制词；详细流程见 [wof-completion.md](wof-completion.md)。

## 生成参数与参考图

- **WOF 3.4.0 画布与张数**：草稿宽度和高度都取 64 的倍数，总面积最多 **3,145,728 像素**。单次多图张数用 `generation_prepare` 的 `images_per_request` 设置（1–6，实际受返回上限约束），草稿保留 `n_samples=1`；不要用 `n_samples` 控制张数，也不要为了“高清”擅自把尺寸调到超限。
- 草稿里已有哪些参数字段、当前值、允许范围，以 `studio_context(scope=draft)` 和 WOF 自带说明为准。不要照搬 V4/V4.5 的采样参数；WOF 的 `prompt_set` 也明确把 `noise_schedule`、`smea*`、`variety_plus` 视为 V4/V4.5 专属项。
- 切换模型时，按 `prompt_update` 的实时说明在 `changes` 中提供模型相关字段，并为每个改动字段在 `expected` 中提供最新版本；需要时同时带采样器版本。
- 参考图、源图、蒙版用 `reference_manage`，写入要带 `expected_draft_version`。参考是否参与、为什么未参与，用 `reference_manage(action="list")` 的 `enabled`、`participates`、`inactive_reason` 判断。
- 本机 WOF 3.2.0 的参考工具说明：V4.5 的 strength/fidelity 为 0–10；V5 精确参考 strength 为 0–5（具体以实时返回为准），支持 `outfit` 类型，并可能让 V5 从 Turbo 切回 Full；V5 在局部重绘时会暂停精确参考。当前说明写明 V5 没有 V4.5 的 fidelity/Vibe 配置，不要向 V5 套用 V4.5 的参考策略。
- 参考图库条目或源图变更可能影响生成尺寸、蒙版和模式；除非用户明确要求，不顺手改动。

## 报价与提交

- `generation_prepare` 只报价，不提交生成。返回的实际张数、Anlas 预估、编码、总价、余额与 readiness 必须按原值汇报；报价 5 分钟内有效。
- `images_per_request` 的范围是 1–6，实际张数受本次有效上限约束；以返回值为准，不根据请求值承诺张数。
- 外部 MCP 不提供 `generation_run`；`image_generate`、`image_cloud` 的提交动作也被移除。不要尝试绕过、改用内部接口或声称已经出图；需要实际生成或付费云端处理时，让用户在 WOF 界面确认。
- `generation_cancel` 只能取消当前对话发起的任务，且不保证退款；仅在用户要求取消时使用。
