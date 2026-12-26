# DeepSeek Harness · NAI5 提示词模式

这是一个 DeepSeek Harness（DSH）的 agent preset 插件包。安装后，新建对话时的模式列表会多出「提示词模式」。只有在选择该模式的新会话里，才会加载完整的 `nai5-prompting` 合并版技能以及 WOF 桥接技能；标准模式、聊天模式和其他模式不受影响。

兼容范围：DSH `>=0.3.0-rc.4 <0.4.0-0` 或 `^0.4.0-rc.1`。本版本（1.1.0）把预设声明检查到 DSH `0.4.0-rc.1`；该版本仍使用相同的 agent preset、技能与 MCP 接口。

## 包含内容

- `cordis.patch.yml`：声明 `nai5-prompt` preset（显示名「提示词模式」）。
  - 专属 persona：把会话定位为 NAI5 提示词导演与写作助手。
  - `skill-filesystem` 设置 `includeDefaultRoots: false`，只扫描本包 `skills/`，不扫描用户/项目的全局技能目录。
  - 工具：技能加载、网页读取、提问、上下文压缩，以及可选的 WOF 本地 MCP（按需加载）。
- `skills/nai5-prompting/`：从 nai5-prompting v1.2.9 合并版（构思、写法两卷）引入的完整技能，保留 GPL-3.0 许可、NOTICE 和原文。
- `skills/wof-studio-bridge/SKILL.md`：说明如何按需加载 WOF MCP 工具、读取或准备 WOF 草稿，以及外部接口不能提交生成的边界。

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
2. 在提示词模式中告诉助手「把刚才这版同步到 WOF 草稿」或「看一下 WOF 现在的提示词」。助手会按需加载 `mcp__wof__*` 工具。
3. 需要出图时，助手可以准备草稿并调用 `generation_prepare` 核对张数与费用；实际生成仍需在 WOF 中确认点击。

## 明确的能力边界

WOF 3.2.0 对外提供的本地 MCP 工具刻意移除了外部提交生成的入口：没有 `generation_run`，`image_generate` / `image_cloud` 的 `run` 动作也会被拒绝。因此：

- **可以**：读取 WOF 草稿、图库、参考图和积木；写入授权字段；生成前报价；取消当前对话发起的任务。
- **不可以**：仅通过该 MCP 从 DSH 远程点击「生成」。这是 WOF 自身的安全设计，不是提示词模式的权限问题。

若之后需要真正的“从 DSH 一键出图”，只能另外评估桌面 GUI 自动化等脆弱方案，或等 WOF 提供受支持的生成控制接口。

## 许可

插件包整体遵循仓库的 GPL-3.0-only；`skills/nai5-prompting/` 保留上游 LICENSE、NOTICE 和原文。
