# 典型任务 recipe

## 1. 只写提示词，不操作 WOF

1. 加载 `nai5-prompting`，按构思卷/写法卷处理。
2. 直接交付画面方案、正向、负面、角色提示词（如需要）和必要说明。
3. 不加载或调用 WOF 工具；不声称已同步、已生成。

## 2. 基于当前 WOF 草稿做最小修改

**用户示例**：“把当前草稿的角色 2 上衣改成红色，其他不要动。”

1. 先用 `mcp__wof__load_tools` 加载 `studio_session`、`studio_context`、`prompt_update`；需要核对字段时再加载 `studio_skills`。
2. `studio_session(open)` 后读取 `studio_context(scope="draft")`，只看相关角色栏、主提示词与 `field_versions`；若该栏有积木或依赖，改用 `block_manage`。
3. 根据原稿确认要改的一个或几个字段；不要重建角色数组，不要动未提及的角色、负面、参考图和积木。
4. 用 `prompt_update` 提交最小 `changes`，`expected` 只带这些字段的版本（切换模型时按说明补采样器版本），请求 `include:["draft"]`。
5. 回读确认角色 2 的改动已生效、其他角色未变。返回 `conflict`、`stale` 或 `block_overwrite_risk` 时停止并说明，不盲目重试。
6. 报告实际改动字段与保留未动项。

## 3. 把刚写好的提示词同步进 WOF

**用户示例**：“把刚才这版主提示词同步到 WOF 草稿，负面保留原样。”

1. 先产出一份确定的正向/负面文本，并说明本次只同步哪一部分。
2. 读取当前草稿。对比目标字段，明确最小改动集合；用户只说同步主正向时，不改负面、角色栏、参考图或预设。
3. 如草稿目标字段包含积木或返回 `block_overwrite_risk`，不要强行覆盖：改用 `block_manage` 的实例/文字锚点操作，或告诉用户需要先决定如何处理积木。
4. 用 `prompt_update` 带 `expected` 版本和 `include:["draft"]` 写入；回读后确认与用户确认的文本一致。
5. 不把 WOF 的 effective 预设或积木展开文本复制回普通字段。

## 4. 只检查当前草稿并报价（不生成）

**用户示例**：“看看现在草稿哪里有问题，顺便报个 2 张的价，不要生成。”

1. 加载 `studio_session`、`studio_context`、`generation_prepare`；需要模型/标签规则时加载 `studio_skills`，需要看参考状态时加载 `reference_manage`。
2. 按 [draft-review.md](draft-review.md) 做只读检查；只汇报有证据的发现，明确区分确定问题与审美建议。
3. 需要参考图参与状态时调用 `reference_manage(action="list")`；不要改参考图。
4. 调用 `generation_prepare({"images_per_request":2})`，按实际返回汇报张数、Anlas 预估、编码、总计、余额、readiness；说明报价 5 分钟内有效。
5. 明确下一步需用户在 WOF 里点击生成。不要调用或尝试调用 `generation_run`，也不要声称已生成。

## 5. 多角色画面（V5）

1. 按 nai5 方法确定每个角色的可见外观、动作和互动关系；主提示词写总人数、场景与共同特征，角色栏分别写各自外观与动作，不把数量重复放进每个角色栏。
2. 需要同步到 WOF 时，先读现有角色栏数量、顺序、对应负面栏与位置；只替换用户授权的角色栏文本，保持角色位置和其他角色原样。
3. 角色关系不清时，用一句自然语言补充谁在做什么；动作前缀（如 `source#hug`）只作辅助，不依赖它单独承担复杂关系。
4. 同步后回读，确认角色顺序、正负对应和未改角色均保持；报价与生成边界同 recipe 4。

## 6. 图库/参考图只读核对

- “这张参考图为什么没生效/现在用的是哪张参考图”：加载 `reference_manage`，调用 `action="list"`，按 `enabled`、`participates`、`inactive_reason` 和当前模型解释；不要擅自改参考。
- “看看这张图/上次生成参数”：加载 `gallery_query`、`image_read`；已知 `image_id` 时直接读单张，需要图库筛选时再分页查询。
- 读取到的在线/本地图片参数只用于当前任务；未记录的参数写“未知”，不要补猜。

## 7. 失败与冲突

- `conflict` / `stale` / `target_changed`：停止写入；重新读取 summary 与相关原稿/参考状态，向用户说明版本或目标已变，等待明确指示或重新确认最小差异。
- `busy`：说明 WOF 当前有其他任务/操作在进行；不要并发重试或强行覆盖。
- 离线/连接失败/路径错误：提示用户打开 WOF 并检查本地桥接；不反复重试同一调用。
- 写入部分成功或回读不一致：先读当前草稿确认实际状态，只处理未完成部分，避免重复或反向覆盖。
- 任何情况下都不使用 `settings_update`、`snapshot(load)` 或内部接口绕过当前任务授权。
