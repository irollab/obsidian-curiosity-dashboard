**Curiosity Dashboard · v0.1.7**

`Chase your curiosity` — 把创作者 Vault 中的本地 Markdown 变成 Obsidian 内容生产工作台。从「灵感发现」到「发布复盘」，一条完整的内容生产流水线。

[下载插件 v0.1.7](https://github.com/irollab/obsidian-curiosity-dashboard/releases/download/v0.1.7/curiosity-dashboard-0.1.7.zip) · [下载三份创作模板](https://github.com/irollab/obsidian-curiosity-dashboard/releases/download/v0.1.7/curiosity-templates.zip) · [安装说明](#安装)

## 创作概览（main 分支预览）

新安装默认使用「宣纸」主题。首页集中展示当前作品、下一步任务与本周日历，点击带圆点的日期可筛选当天到期的作品，再点一次恢复整周。制作队列默认使用列表，未填写优先级时自动隐藏该列。宽屏左侧可切换页面，窄屏顶部切换视图、底部打开快捷入口。已有主题会保留，点「外观 → 宣纸 → 保存主题」即可切换。山景随插件内置，Vault 自定义封面优先。下方 v0.1.7 下载及截图仍对应已发布版本。

# 这是什么

一个为**技术型自媒体创作者**打造的 Obsidian 插件。它不替你写内容，而是把你 Vault 里已有的选题卡、脚本、素材、发布复盘组织成一个**可视化驾驶舱**，并接通外部热点信号，解决「没灵感时不知做什么选题」的难题。

核心闭环：

```
发现热点 × 受众反馈 → 拼 Codex 选题提示词 → 写卡到选题池
  → 评估立项 → 脚本大纲 → 扩写成稿 → 发布素材 → 发布复盘 → 沉淀长期知识
```

# 功能总览

工作台包含概览、任务、工作流、立项、发现和数据六个页面。

## 主分支预览（尚未包含在 v0.1.7 安装包中）

以下截图来自 Linux 版 Obsidian 1.15.1 的独立示例库，使用「宣纸」主题和演示数据。

[创作概览](docs/screenshots/studio-overview.png) · [任务管理](docs/screenshots/studio-tasks.png) · [创作工作流](docs/screenshots/studio-workflow.png) · [选题立项](docs/screenshots/studio-promote.png) · [灵感发现](docs/screenshots/studio-discover.png) · [发布复盘](docs/screenshots/studio-data.png)

### 流体玻璃卡片

![Obsidian 客户端中的流体玻璃复盘卡片](docs/screenshots/studio-data.png)

工作台使用 [Fluid Glass UI](https://github.com/csuyincs-creator/fluidglass-ui/blob/main/README.zh-CN.md) 的 WebGL 着色器和玻璃材质。移动指针或触摸卡片可扰动流体。「外观」里的玻璃不透明度默认 8%，已保存的设置会保留。背景流动速度只控制封面，卡片独立播放。

默认纸色主题沿用封面的松绿、赭红、青灰和金棕。制作队列中，每条细线表示该组作品占全部作品的比例，亮点标记当前筛选项。工作流随窗口宽度调整列数，展开模板时会独占一行。

指标卡高 144px，任务、工程、工作流等内容卡随内容增高。卡片共享最多 8 个 WebGL 上下文，超出预算或无法使用 WebGL 时自动切换为 CSS 效果。系统开启「减少动态效果」时使用静态材质。

渲染器和样式已针对 Obsidian 的视图生命周期与布局调整。原作者为 csuyincs-creator（清晨方白晓），[Apache-2.0 许可及修改说明](src/vendor/fluidglass/LICENSE.txt) 随插件打包。所有材质资源均在本地运行。

### 其他功能

- **工程目录直达**在桌面端「任务 → 创作工程 → 管理目录」中填写本机文件夹的绝对路径，点击「固定目录」。点击目录名可在系统文件管理器打开。取消固定只移除快捷方式。路径和监控开关保存在本机当前笔记库的本地存储中，不写入笔记。
- **Git 状态监控**需要系统能找到 Git。只为你信任的仓库根目录勾选监控，已有快捷方式点「配置 Git」即可设置。任务面板显示期间每分钟检查一次，也可以手动刷新或停止监控。展示分支、暂存、未暂存、未跟踪和冲突状态。未跟踪目录按 Git 默认方式合并计数，子模块不计。领先和落后以本地已有的上游引用为准，插件不会执行 fetch、pull、commit 或 push。
- **复盘对比**在「数据」页切换播放、点赞、收藏、评论和分享。卡片显示当前复盘中各指标的单条最高值，柱条按记录排序，保留采集时间，缺失值不作零处理。原始表格与复盘笔记入口保留在图表下方。
- **跨选题待办**在「任务」页按选题截止日汇总所有已识别选题卡的 `## 本期执行清单`。页头显示全部任务的完成率，未完成的任务会标明今日截止或已逾期。支持按任务、标题或期数搜索，切换待办、已完成和全部。点选题名定位到原文，点任务即可勾选或撤销。移动端只读。
- **工作流**按阶段浏览提示词，左右方向键切换阶段。展开「预览模板」可以查看含占位符的原文，复制时再填入当前上下文。
- **立项**支持搜索标题或期数，可按期数升序或降序浏览，页头数字随搜索结果更新。点击标题先读原卡，点击「立项」会将选题设为当前作品并返回概览。
- **发现**可以按来源筛选热点，按问题、高赞或灵感筛选受众反馈。切换筛选或翻页时保留已勾选的素材。底部显示已选热点和受众反馈数量。
- **动态背景**在「外观」中将「背景流动速度」调到大于零，调整流光强度或开启「跟随鼠标」。速度或强度为零时关闭。默认保持静态，尊重系统的减少动态效果设置。

## 概览（Overview）
Hero 大图焦点（当前期数 / 阶段 / 下一步）+ 焦点切换器 + 本周排期 + 制作队列 + 渠道脉搏 + 快捷操作。

- **制作队列**可按标题、期数、阶段搜索，或点统计卡筛选。选择「3D 环形」后，横向拖动、点两侧卡片或按左右方向键切换作品，点中央卡片或按 Enter 打开笔记。
- **时间轴**按本地截止日排列队列作品，显示下一步并高亮当前阶段。无日期和无效日期排在末尾。它展示当前排期，不记录历史阶段变更。
- **外观**位于顶部菜单。六款配色和 0–100% 玻璃不透明度可实时预览。桌面端点「保存主题」后生效于下次打开，取消或按 Esc 放弃预览。移动端仅预览。

## 任务（Tasks）
五阶段 Checklist + 关联文件 + 受控推进（策划→制作→发布）。

## 工作流（Workflow）
把 `99-模板/codex-提示词/` 下的提示词模板搬进面板，按阶段分组、一键复制到剪贴板，粘进 Codex/Claude Code 执行。冷启动点「生成默认提示词模板」即可获得 11 个内置工作流动作（收集灵感→评估→脚本大纲→扩写→发布素材→复盘→沉淀→联网核验热点→周复盘 等）。

## 发现（Discover）✨
灵感枯竭时的入口。**抓取外部热点 × 你的受众反馈**，拼成选题提示词：

- **热点源**（内置抓取，可逐源开关）：
  - Hacker News（Algolia 官方 API）
  - GitHub Trending（GitHub 官方 Search API）
  - 订阅 RSS（你自配的技术博客 / Newsletter）
  - 官方发布（Anthropic / OpenAI 等 changelog 的 RSS）
  - 国内热榜（第三方聚合，默认关，服务不稳定时勿开）
- **受众反馈**（读你 Vault 内的信号）：灵感收集箱、待评估选题卡、复盘里的 `audience_questions`、专门的评论收集档。
- **热点列表**：分页浏览、按来源分类过滤（点某个来源即单独聚焦）、来源彩色标签、点击标题在浏览器看原文。
- **生成选题提示词**：勾选热点 + 受众信号 → 一键拼好提示词复制进 Codex → Codex 写卡到 `10-选题池/待评估`。
- **归档本次热点**：把这次抓取写一篇 `30-竞品热点/热点观察/YYYY-MM-DD-热点.md`，和「联网核验热点」工作流同源。
- **打开 Tab 自动刷新**：缓存超过 TTL（默认 6 小时）或为空时自动抓一次；手动刷新也随时可用。

## 数据（Data）
渠道脉搏表格：平台彩色标签、各指标列分色（播放=蓝 / 点赞=粉 / 收藏=金 / 评论=紫 / 分享=绿）、**每列最高值放大突出**，重点数据一目了然。可验证的评论需求与样本。

# 截图

## v0.1.7 制作队列与外观

下面是新版组件在浏览器中使用虚构数据渲染的预览。背景和字体会随本地配置变化。

**3D 环形浏览** · 搜索、筛选后，拖动卡片切换作品。[查看窄屏布局](docs/screenshots/narrow.png)

![3D 环形制作队列](docs/screenshots/orbit.png)

**实时外观设置** · 打开顶栏「外观」预览五种配色，调整玻璃不透明度。

![翡翠主题与玻璃不透明度设置](docs/screenshots/theme.png)

**制作时间轴** · 按截止日查看作品、下一步和当前阶段。

![制作时间轴与当前阶段](docs/screenshots/timeline.png)

## 其他面板

![概览](docs/screenshots/overview.png)

![发现 tab](docs/screenshots/discover.png)

![工作流 tab](docs/screenshots/workflow.png)

![数据 tab](docs/screenshots/data.png)

# 安装

## 方式一：下载 Release（推荐普通用户）

下载 [curiosity-dashboard-0.1.7.zip](https://github.com/irollab/obsidian-curiosity-dashboard/releases/download/v0.1.7/curiosity-dashboard-0.1.7.zip)，解压后把整个 `curiosity-dashboard` 文件夹放到笔记库的 `.obsidian/plugins/` 下，保留 `fonts/`。请勿下载 GitHub 自动生成的 Source code 压缩包作为插件安装。

从旧版本升级时，先关闭插件并备份笔记库，再合并同名目录，替换插件文件并保留已有的 `data.json` 和自定义模板。

目录结构应为：

```text
<你的Vault>/.obsidian/plugins/curiosity-dashboard/
├── main.js
├── manifest.json
├── styles.css
└── fonts/
    ├── SmileySans-Oblique.woff2
    └── OFL.txt
```

然后在 Obsidian：**设置 → 第三方插件 → 关闭「安全模式」→ 找到「Curiosity Dashboard」→ 启用**。

> 如果 `.obsidian/plugins/` 目录不存在，手动创建即可。

## 安装选题、脚本和复盘模板

使用「创建选题」「创建脚本」「创建复盘」前，先[下载模板包](https://github.com/irollab/obsidian-curiosity-dashboard/releases/download/v0.1.7/curiosity-templates.zip)。已安装 v0.1.6 的用户可以直接使用，无需重装插件。

1. 解压后，把 `99-模板` 和三个内容目录放到笔记库根目录，与 `.obsidian` 同级。已有目录请合并，跳过同名文件，保留自己的模板。
2. 确认 `99-模板` 下直接放着 `选题卡模板.md`、`脚本大纲模板.md` 和 `发布复盘模板.md`。如果用自定义路径，请在插件设置中指定对应文件。
3. 确认输出目录 `10-选题池/待评估`、`40-脚本大纲/草稿`、`60-发布复盘` 已存在。部分解压工具会跳过空目录，缺少时请手动新建。

「工作流」里的「生成默认提示词模板」只生成 AI 提示词。若只缺个别文件，可以从[模板目录](examples/99-模板/)单独下载。

## 方式二：从源码构建（开发者）

需要 Node.js 24：

```powershell
git clone https://github.com/irollab/obsidian-curiosity-dashboard.git
cd obsidian-curiosity-dashboard
npm ci
npm run build      # 产出 main.js + styles.css
```

把产出的 `main.js`、`styles.css` 连同 `manifest.json`、`fonts/` 复制到上面的插件目录即可。

打包发布件用 `npm run package`，会在 `dist/` 下生成可直接分发的 `curiosity-dashboard-<version>.zip`。

# 配置你的 Vault

启用插件后，到 **设置 → Curiosity Dashboard** 配置：

## 目录
- 选题池目录（默认 `10-选题池`）
- 选题待评估目录（默认 `10-选题池/待评估`）
- 脚本目录（默认 `40-脚本大纲`）
- 素材库目录（默认 `20-素材库`）
- 复盘目录（默认 `60-发布复盘`）
- 评论收集档路径（默认 `20-素材库/受众问题.md`，「发现」tab 读这里）
- 热点归档目录（默认 `30-竞品热点/热点观察`）

## 模板
- 选题卡 / 脚本大纲 / 发布复盘 三种模板路径（默认在 `99-模板/`）
- 提示词模板目录（默认 `99-模板/codex-提示词`，「工作流」tab 读这里）

## 发现功能
- **RSS 订阅源**：每行一个 URL，技术博客 / Newsletter / 公众号镜像皆可。
- **热点缓存有效期**：小时数，控制「打开发现 tab 自动刷新」的触发阈值（默认 6）。
- **启用的热点源**：逐个开关 HN / GitHub / 订阅RSS / 官方发布 / 国内热榜。

## 焦点
选题卡用 `homepage_focus: true` 标记当前作品（同时只能有一个）。Hero 会展示它，焦点切换器列出其他活跃选题。

完整字段说明见 [docs/fields.md](docs/fields.md)；可解析的虚构数据见 [examples/topic.md](examples/topic.md) 和 [examples/review.md](examples/review.md)。

# 快速上手（5 分钟）

1. **启用插件** → 看「概览」tab（首次可能提示无焦点选题，正常）。
2. **生成提示词模板**：「工作流」tab 点「生成默认提示词模板」，获得 11 个 Codex 工作流动作。
3. **创建第一个选题**：「概览」快捷操作 → 创建选题，或在工作流用「收集灵感→整理选题卡」。
4. 在「立项」中选择刚创建的待评估选题并确认立项，概览就会显示这期作品。
5. **没灵感时**：「发现」tab 点「刷新热点」→ 勾选热点 + 受众反馈 → 「生成选题提示词」→ 粘进 Codex。

# 隐私与安全

- **默认零网络**：核心面板（概览/任务/工作流/数据）不依赖任何外部 API、CDN、远程字体或图标，不上传 Vault 内容。
- **「发现」tab 主动联网**：仅在你打开「发现」tab 并触发热点抓取时，插件会请求你启用的热点源（GitHub / HN / RSS 等公开端点）。请求只读取公开列表，不发送任何 Vault 数据，不携带鉴权信息。GitHub 官方 API 未认证限 60 次/小时。
- **提示词驾驶舱**：插件**不内置 LLM、不调用 API、不桥接 CLI**。它只把拼好的提示词复制到剪贴板，由你粘进 Codex / Claude Code 执行。
- 运行时不依赖 Bases、Dataview、React、Tailwind 或 Framer Motion。
- 不执行 Shell、Codex 或外部程序，不删除、移动或重命名 Vault 文件。
- 写入仅限：Checklist 标记、经确认的阶段推进、经预览的模板创建、受控的关联字段（`script_path`/`asset_path`/`review_path`）、发现功能的缓存（`data.json`）与热点归档文件。
- 移动端始终只读。

# 兼容的数据格式

支持选题 Frontmatter（`type/title/issue/stage/status/score/priority/channel/next_action/homepage_focus` 等）、精确 `## 本期执行清单` 下的 Checkbox、跨平台复盘表、单平台数据快照，以及「评论区需求」「评论反馈」「评论样本」列表。

复盘卡可用 `audience_questions: [问题1, 问题2]` frontmatter 字段记录评论区高频问题，「发现」tab 会读它作为受众信号。

# 开发

```powershell
npm ci
npm test           # vitest 全量测试
npm run typecheck  # tsc 类型检查
npm run build      # esbuild 生产构建
npm run package    # 构建 + 打包发布 ZIP
```

CI 在 Windows 和 macOS 上执行安装、测试、生产构建、打包和 ZIP 内容验证。真实 Obsidian 视觉、交互和 Network 检查仍必须按 [独立 Vault 验证清单](docs/installation.md#独立-vault-验证) 手动完成。

# 发布文件

`npm run package` 生成：

```text
dist/curiosity-dashboard/main.js
dist/curiosity-dashboard/manifest.json
dist/curiosity-dashboard/styles.css
dist/curiosity-dashboard/fonts/SmileySans-Oblique.woff2
dist/curiosity-dashboard/fonts/OFL.txt
dist/curiosity-dashboard-<version>.zip
```

插件 ZIP 中只有 `curiosity-dashboard/` 下的发布文件，不包含源码、示例、用户数据或背景图：

- `main.js`、`manifest.json`、`styles.css` — 插件主体。
- `fonts/SmileySans-Oblique.woff2` — 得意黑 Smiley Sans v2.0.1 网页字体，仅用于展示性标题/期数，离线加载。
- `fonts/OFL.txt` — Smiley Sans 的 SIL Open Font License 1.1 全文。

Release 另附 `curiosity-templates.zip`，提供三份 Markdown 模板及默认输出目录。它应解压到笔记库根目录。

版本号来自 `package.json` 并与 `manifest.json` 一致。打包命令会立即解析 ZIP 验证条目集合、UTF-8 标志、CRC、解压长度与源文件内容；任一检查失败则命令失败。

# 反馈与联系

- **开源仓库**：https://github.com/irollab/obsidian-curiosity-dashboard
- **问题反馈**：[GitHub Issues](https://github.com/irollab/obsidian-curiosity-dashboard/issues)
- **邮箱**：th@tancem.cn

# License

No open-source license has been selected for V1. All rights are reserved unless the repository owner adds a license later.
