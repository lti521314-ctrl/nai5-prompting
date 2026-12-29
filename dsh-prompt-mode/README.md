# DeepSeek Harness · NAI5 提示词模式

这是一个 DeepSeek Harness（DSH）的 agent preset 插件包。安装后，新建对话时的模式列表会多出「提示词模式」。只有在选择该模式的新会话里，才会加载完整的 `nai5-prompting` 合并版技能以及 WOF 桥接技能；标准模式、聊天模式和其他模式不受影响。

兼容范围：DSH `>=0.3.0-rc.4 <0.4.0-0` 或 `^0.4.0-rc.1`。1.2.0 在 1.1.0 的 DSH `0.4.0-rc.1` 兼容基础上，新增 WOF 3.2.0 专用的字段/版本、草稿审阅、V5 参数与报价检查层；不修改 `nai5-prompting` 上游方法正文。

## 包含内容

- `cordis.patch.yml`：声明 `nai5-prompt` preset（显示名「提示词模式」）。
  - 专属 persona：把会话定位为 NAI5 提示词导演与写作助手。
  - `skill-filesystem` 设置 `includeDefaultRoots: false`，只扫描本包 `skills/`，不扫描用户/项目的全局技能目录。
  - 工具：技能加载、网页读取、提问、上下文压缩，以及可选的 WOF 本地 MCP（按需加载）。
- `skills/nai5-prompting/`：从 nai5-prompting v1.2.9 合并版（构思、写法两卷）引入的完整技能，保留 GPL-3.0 许可、NOTICE 和原文。
- `skills/wof-studio-bridge/`：WOF 专项桥接技能与参考文档，负责字段与版本、只读审阅、V5 参数护栏、典型任务 recipe 和外部 MCP 工具面。
- `scripts/check-wof-bridge.mjs`：零依赖校验脚本，检查技能入口、参考链接、工具白名单、persona 规则和付费生成边界。

## WOF 专项适配（1.2.0）

WOF 优化不改写 `skills/nai5-prompting/` 的构思卷或写法卷，而是在 DSH 插件层增加护栏：

- [dsh-prompt-mode/skills/wof-studio-bridge/SKILL.md](skills/wof-studio-bridge/SKILL.md)：先判断是否真的需要操作 WOF；需要时按需加载最小 MCP 工具集，先读 WOF 自带说明与实时草稿，再决定只读、写入或报价。
- [references/field-and-versioning.md](skills/wof-studio-bridge/references/field-and-versioning.md)：字段概念映射、`expected` 版本协议、只改授权字段、积木依赖和冲突处理。
- [references/draft-review.md](skills/wof-studio-bridge/references/draft-review.md)：草稿审阅表、只读流程与 `generation_prepare` 报价前检查格式。
- [references/v5-and-parameters.md](skills/wof-studio-bridge/references/v5-and-parameters.md)：V5、Full Turbo、负面/权重、质量预设、画面文字、参考图与参数护栏。
- [references/recipes.md](skills/wof-studio-bridge/references/recipes.md)：只写文本、基于现有草稿最小修改、同步提示词、检查并报价、多角色、图库核对和失败恢复。
- [references/tool-surface.md](skills/wof-studio-bridge/references/tool-surface.md)：按 WOF 3.2.0 外部 MCP 实际工具面整理的可用工具与固定边界；WOF 升级后需同步更新并运行校验。

## 安装（DSH Desktop / Web）

插件包通过 DSH 的 bundle 安装机制安装，不需要手工编辑 profile 目录。把下面的路径作为本地 bundle 安装：

```text
<仓库目录>\dsh-prompt-mode
```

或在有 `plugin_manager` 工具的环境中调用 `install_bundle`，`target` 使用上面的绝对路径。安装后，在 **新建对话** 的模式选择器里选择「提示词模式」。如果列表还没刷新，请新开一个会话或重启 DSH。

`cordis.patch.yml` 里的 WOF 路径按当前机器固定为：

```text
E:\nai\WOF_NAI_Studio_3.2.0
```

如果 WOF 安装位置不同，修改 `mcp-wof` 行的 `command`、`args`、`cwd`。

## 使用方式

新建对话 → 选择「提示词模式」→ 直接描述想要的人、场景、情绪、镜头或角色设定。助手会加载 `nai5-prompting`，需要时读取构思卷或写法卷，并交付可直接粘贴到 WOF 的正向、负向提示词。

如果想让助手同时查看或准备 WOF：

1. 打开 W.O.F NAI Studio，在「设置 → 桥接与集成」启用「外部 Agent 桥接」，并开启 NAI Agent 的 Studio 业务工具组（外部 MCP 共用这本机桥接鉴权）。`DSH` 是客户端自报名称，不需要另加白名单。若只需要读写草稿而不使用业务工具，也可以用 WOF 自带的 `tools/studio-bridge.exe`。
2. 在提示词模式中告诉助手「把刚才这版同步到 WOF 草稿」「看一下 WOF 现在的提示词并检查问题」或「报个 2 张的价但不要生成」。助手会先加载桥接技能、读取 WOF 自带说明和实时草稿，再按需加载最小 `mcp__wof__*` 工具集；只读请求不会写草稿，写入只改明确授权的字段并回读。
3. 需要出图时，助手可以准备草稿并调用 `generation_prepare` 核对张数与费用；实际生成仍需在 WOF 中确认点击。

## 明确的能力边界

WOF 3.2.0 对外提供的本地 MCP 工具刻意移除了外部提交生成的入口：没有 `generation_run`，`image_generate` / `image_cloud` 的 `run` 动作也已从外部工具中移除。因此：

- **可以**：读取 WOF 草稿、图库、参考图和积木；写入授权字段；生成前报价；取消当前对话发起的任务。
- **不可以**：仅通过该 MCP 从 DSH 远程点击「生成」。这是 WOF 自身的安全设计，不是提示词模式的权限问题。

若之后需要真正的“从 DSH 一键出图”，只能另外评估桌面 GUI 自动化等脆弱方案，或等 WOF 提供受支持的生成控制接口。

## 开发校验

在 `dsh-prompt-mode/` 中运行：

```sh
npm test
```

它只做静态与结构校验，不需要启动 WOF 或消耗生成额度。真实字段与参数行为仍需在 WOF 打开时检查；WOF 升级后请先读其自带的 `nai-prompt` / `nai-studio` 技能，再更新 `references/tool-surface.md` 和本包测试。

## 许可

插件包整体遵循仓库的 GPL-3.0-only；`skills/nai5-prompting/` 保留上游 LICENSE、NOTICE 和原文。
