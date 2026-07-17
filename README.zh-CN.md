<p align="center">
  <img src="./public/pushready-logo.svg" width="88" height="88" alt="PushReady 标志">
</p>

<h1 align="center">PushReady</h1>

<p align="center"><strong>在 push 之前，先给项目做一次体检。</strong></p>

<p align="center">
  一个隐私优先的浏览器工具，在 push 之前检查项目中的敏感信息、调试残留、超大文件和缺失的仓库基础文件。
</p>

<p align="center">
  <a href="./README.md">English</a>
  ·
  <a href="https://kanadek.github.io/pushready/">在线演示</a>
  ·
  <a href="./docs/PRIVACY.zh-CN.md">隐私说明</a>
</p>

> [!NOTE]
> 在线演示已通过 GitHub Pages 部署，项目扫描仍完全在你的浏览器本地运行。

![PushReady 扫描结果](./docs/screenshot-results.png)

## 为什么使用 PushReady

PushReady 是一个本地优先的发布前检查工具，用于发现容易遗漏的问题，例如误提交的 `.env` 文件、看起来像真实凭据的无效测试密钥、遗留的 `console.log`、合并冲突标记、超大资源、本地数据库，或缺失的仓库基础文件。

选择或拖入项目文件夹后，你可以查看可执行的检查报告，并导出 Markdown 或 JSON。PushReady 不会修改所选项目。

## 功能

- 使用文件夹选择器或拖放目录，在浏览器本地扫描
- 使用稳定规则检查凭据、冲突标记、调试残留、超大文件、仓库基础文件和其他发布风险
- 提供 Ready、Review、Risky、Stop 四种状态的发布准备度评分
- 支持按严重等级和规则筛选、路径搜索、结果展开折叠和一键复制路径
- 敏感片段在展示前脱敏，不会主动显示完整密钥
- 使用稳定结构导出 Markdown 和 JSON 报告
- 根据技术栈生成 `.gitignore` 新增建议，保留现有内容且不直接写入文件
- 提供固定结果的内置示例项目，可立即体验
- 完整支持英文和简体中文
- 支持深色、浅色和跟随系统主题
- 支持键盘操作和减少动态效果设置

## 隐私承诺

所有项目检查均在浏览器本地完成。PushReady 不会上传、保存或遥测所选文件。

- 不使用后端、数据库、账号、分析统计、远程字体、CDN 资源或第三方脚本
- 不将项目内容写入 `localStorage`、`sessionStorage` 或 IndexedDB
- `localStorage` 只允许保存语言和主题偏好
- 敏感片段在进入界面状态和导出报告之前完成脱敏
- 不直接修改所选文件夹中的任何文件

此承诺覆盖 PushReady 自身代码。浏览器、浏览器扩展、操作系统和其他已安装软件不在 PushReady 的安全保证范围内。详情参阅[隐私说明](./docs/PRIVACY.zh-CN.md)。

## 使用方法

1. 打开应用，点击**选择项目文件夹**，或将文件夹拖入扫描区域。
2. PushReady 在本地读取支持的文件时，请保持页面打开。
3. 查看准备度评分、扫描统计和问题列表。
4. 按严重等级或规则筛选，搜索路径，并按照每条建议修复。
5. 复制需要新增的 `.gitignore` 建议。PushReady 不会代替你写入。
6. 如需保留审查记录，可导出 Markdown 或 JSON 报告。
7. 选择其他文件夹即可开始新的扫描。

如果浏览器不支持文件夹拖放，请使用文件夹选择按钮。你也可以点击**使用示例项目体验**，无需授予文件夹访问权限。

### 扫描边界

- 每次扫描最多处理 5,000 个文件。
- 只读取不超过 2 MB 的文本文件内容。
- 大于 5 MB 的文件即使不读取内容，也会记录为超大文件候选。
- 自动跳过常见二进制格式。
- 文件路径统一转换为正斜杠。
- 单个文件无法读取时会跳过，不影响剩余扫描。
- 默认忽略 `.git`、`node_modules`、`dist`、`build`、`coverage`、`.next`、`.nuxt`、`.output`、`vendor`、`target`、`bin`、`obj`、`.cache`、`.vite`、`.idea` 和 `.vscode`。
- `.vscode/settings.json`、`.vscode/tasks.json` 和 `.vscode/launch.json` 仍可参与检查。

报告会显示已处理、已忽略和已跳过的数量。触发限制时，PushReady 会明确说明，不会把结果描述为完整扫描。

## 检查规则

| 规则  | 默认等级          | 检查内容                                               |
| ----- | ----------------- | ------------------------------------------------------ |
| PR001 | Critical          | `.env` 和各环境变体，同时允许示例模板                  |
| PR002 | Critical          | 保守且高可信度的密钥特征和可疑凭据赋值                 |
| PR003 | Critical          | 合理组合出现的 Git 合并冲突标记                        |
| PR004 | Warning 或 Notice | `debugger`、`console.log`、TODO 和 FIXME               |
| PR005 | Warning           | 大于 5 MB 的文件，并对大于 20 MB 的文件给出更强提示    |
| PR006 | Warning           | 项目根目录或生产位置中的 Source Map                    |
| PR007 | Warning           | SQLite、Access 和常见本地数据库文件                    |
| PR008 | Warning 或 Notice | 日志、临时文件、备份文件和系统元数据                   |
| PR009 | Warning 或 Notice | 根目录缺少 README、许可证或 `.gitignore`               |
| PR010 | Notice            | 需要确认是否应提交的压缩包、可执行文件、动态库和安装包 |
| PR011 | Critical          | 疑似凭据文件和私钥内容                                 |

PR002 有意采用保守策略。检测值最多保留前四位和后四位，中间使用星号替换。测试和示例凭据均为明确无效的数据。

## 准备度评分

评分从 100 分开始。每个 critical 扣 20 分，每个 warning 扣 6 分，每个 notice 扣 2 分。单条规则设置扣分上限，避免大量重复问题完全主导评分。最低为 0 分。

| 分数   | 状态   |
| ------ | ------ |
| 90-100 | Ready  |
| 70-89  | Review |
| 40-69  | Risky  |
| 0-39   | Stop   |

评分只是发布准备度提示，不是安全认证。

## 浏览器兼容性

| 浏览器环境               | 文件夹选择                  | 文件夹拖放       | 说明                               |
| ------------------------ | --------------------------- | ---------------- | ---------------------------------- |
| 当前 Chromium 桌面浏览器 | 通过 `webkitdirectory` 支持 | 支持             | 推荐体验                           |
| 当前 Safari 桌面版本     | 通过 `webkitdirectory` 支持 | 不同版本能力不同 | 无法拖放目录时请使用选择按钮       |
| Firefox 桌面版本         | 不同版本能力不同            | 可能不可用       | 浏览器提供目录选择时请使用选择按钮 |
| 移动浏览器               | 取决于浏览器和操作系统      | 通常受限         | 完整项目建议使用桌面浏览器         |

不同浏览器对目录 API 的支持并不统一。PushReady 会根据可用能力工作，并在支持目录选择时保留选择按钮作为替代入口。

## 本地开发

环境要求：

- Node.js 22
- npm

```bash
git clone https://github.com/KanadeK/pushready.git
cd pushready
npm ci
npm run dev
```

Vite 使用相对 base，因此生产构建可以在 GitHub Pages 的 `/pushready/` 项目路径下工作。

## 质量检查

```bash
npm run lint
npm run format:check
npm run typecheck
npm run test
npm run test:coverage
npm run test:e2e
npm run build
npm run verify
```

Playwright 对无法自动操作的系统文件夹选择器使用浏览器内可控的 File 对象进行等价测试。任何测试夹具都不得包含可用凭据。

## 局限性和替代方案

- PushReady 是启发式检查器，可能存在误报和漏报。
- 它不能证明仓库绝对安全，也不能替代专业安全审计。
- 如需更深入的密钥检测和 Git 历史覆盖，请使用 GitHub Secret Scanning、[Gitleaks](https://github.com/gitleaks/gitleaks) 或 [TruffleHog](https://github.com/trufflesecurity/trufflehog)。
- 浏览器文件 API 会因浏览器和操作系统而异，文件夹拖放尤其如此。
- 默认不会扫描忽略目录，但上方列出的三个 VS Code 配置文件除外。
- 大型项目受 5,000 个文件和 2 MB 文本读取限制。
- PushReady 只扫描浏览器提供的文件，不检查 Git 历史、远程分支、子模块历史、已删除内容或服务端仓库设置。
- 浏览器扩展、浏览器本身、操作系统和其他已安装软件不在 PushReady 的保证范围内。

请将无问题结果视为一次聚焦的发布辅助检查，而不是跳过常规安全和发布流程的依据。

## 路线图

以下为规划范围，并不表示对应版本已经部署或发布。

### v0.1.0

- 仅浏览器端文件夹扫描
- 内置发布前检查规则
- 发布准备度评分
- Markdown 和 JSON 报告
- `.gitignore` 建议
- 中文和英文界面

### v0.2.0

- 自定义忽略规则
- ZIP 项目扫描
- 可共享规则预设
- 更多框架识别

### v0.3.0

- 可选 CLI
- SARIF 导出
- Git pre-push hook
- GitHub Action 集成

v0.2.0 和 v0.3.0 中的功能仅为路线图内容，不属于本次 v0.1.0 实现范围。

## 参与贡献

欢迎提交问题和聚焦的 Pull Request。请先阅读[贡献指南](./CONTRIBUTING.md)，遵守[行为准则](./CODE_OF_CONDUCT.md)，并按照[安全政策](./SECURITY.md)中的流程报告漏洞。

如果 PushReady 成为了你的发布清单工具，可以给仓库一个 Star，方便以后再次找到。

## 许可证

PushReady 使用 [MIT License](./LICENSE)。
