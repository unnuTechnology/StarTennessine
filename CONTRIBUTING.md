# 贡献指南

感谢你愿意为星鿬（StarTennessine）投入时间。无论是报告 Bug、提出新功能、改进文档，还是提交代码，都是在帮助这个项目变得更好。

在开始之前，请先阅读 [README](README.md) 与其中的 FAQ，并搜索现有的 [Issues](https://github.com/unnuTechnology/StarTennessine/issues)，确认没有重复的讨论。

## 提交 Issue

仓库启用了 Issue 模板与空白 Issue：Bug 反馈请使用 [Issue 模板](https://github.com/unnuTechnology/StarTennessine/issues/new/choose) 中的 Bug 模板；新功能建议同样通过 Issue 提交，若现有模板不完全适用，可直接新建空白 Issue。

### Bug 反馈

一份容易定位问题的 Bug 报告通常包含：

- 浏览器与版本（Chrome / Edge / Firefox），以及操作系统。
- 扩展版本或对应的提交。
- 复现步骤：从打开新标签页开始，越具体越好。
- 期望行为与实际行为。
- 截图、录屏或控制台报错（如有）。
- 是否配置了 Token，以及同步的大致规模（例如 Star 数量级）。**不要粘贴 Token 本身。**

如果一个问题可以稳定复现，请尽量提供最小复现路径；如果是偶发问题，也请说明发生频率和可能相关的操作。

### 新功能建议

新功能建议请说明：

- 你遇到的使用场景，以及当前做法为什么不方便。
- 期望的行为或交互。
- 是否考虑过替代方案。
- 如果涉及界面调整，可以附上草图、参考截图或 Figma 设计说明。

功能建议会从使用价值、实现成本和项目定位等角度评估，不保证一定进入路线图。

### 其他说明

- 一个 Issue 尽量只讨论一个问题，便于跟踪。
- 提交前请删除日志与截图中的 Token、Cookie、邮箱等敏感信息。
- 涉及界面问题时，附上亮色与暗色两种主题的截图会很有帮助。

## Fork、分支与 Pull Request

1. 在 GitHub 上 Fork 本仓库到自己的账号。
2. Clone 你的 Fork 到本地，并添加上游仓库：

   ```bash
   git clone https://github.com/<your-name>/StarTennessine.git
   cd StarTennessine
   git remote add upstream https://github.com/unnuTechnology/StarTennessine.git
   ```

3. 安装依赖：

   ```bash
   pnpm install
   ```

4. 从最新的 `main` 创建功能分支：

   ```bash
   git fetch upstream
   git checkout -b feat/your-change upstream/main
   ```

5. 完成修改并本地验证后提交：

   ```bash
   git add <changed-files>
   git commit -m "feat: 简要说明这次改动"
   git push origin feat/your-change
   ```

6. 在 GitHub 上向 `unnuTechnology/StarTennessine` 的 `main` 分支发起 Pull Request。

### PR 的基本要求

- **保持聚焦**：一个 PR 解决一个问题，避免混入无关的格式化、重命名或依赖升级。
- **说明动机**：在描述中写清「改了什么、为什么改、如何验证」，并关联相关 Issue。
- **控制规模**：较大的功能或架构调整建议先开 Issue 讨论方向，再提交实现。
- **附上验证**：UI 改动请提供改动前后的截图或 GIF；同步、设置等逻辑改动请说明测试过的场景。
- **及时沟通**：评审提出问题时，直接在 PR 中回复或补充提交；如果暂时无法继续，也可以说明情况。
- **不要提交敏感信息**：Token、Cookie、个人配置与本地日志都不要进入提交历史。

如果实现过程中发现方向需要调整，欢迎先提交 Draft PR 征求意见。

## 代码风格

### TypeScript

- 项目使用 TypeScript 严格模式，请保持类型完整，避免用 `any` 绕过检查。
- 公共函数与数据结构应有清晰的类型；能从现有类型推导的地方不必重复标注。
- 不要在组件中散落 `fetch` 或直接操作 IndexedDB；网络请求走 `src/lib/github.ts`，本地数据访问走 `src/lib/db.ts`，同步流程由 `src/lib/sync.ts` 编排。

### Vue

- 使用 Vue 3 单文件组件与 `<script setup lang="ts">`。
- 可复用的状态与副作用放进 `src/composables/`，遵循现有的 `useXxx` 命名。
- 组件保持职责单一；展示组件不要承担同步或持久化逻辑。
- Props、Emits 与对外暴露的方法应有明确类型。

### 样式与设计令牌

- 组件样式必须使用 `src/assets/styles/tokens.css` 中的 CSS 变量，不要硬编码色值；圆角、间距等设计值也应优先复用现有令牌。
- 新增或调整视觉样式时，同时检查亮色与暗色主题；暗色方案应由同一套色板推导，而不是单独写死。
- 保持 Material 3 Expressive 的层级、状态与动效语言，避免引入与现有设计不一致的组件风格。
- 页面首帧应直接呈现正确主题，避免先亮后暗的闪烁。

### 其他约定

- 文件命名与目录结构遵循现有代码：组件使用 PascalCase，模块与 composable 使用 camelCase。
- 注释与文案使用中文或英文均可，但应与所在文件的风格保持一致。
- 引入新的运行时依赖前请先开 Issue 讨论，说明用途、体积与替代方案。
- 不要提交 `node_modules/`、`.output/`、`.wxt/` 等依赖或构建产物，也不要提交本地环境文件。
- 如果参考了外部实现，请在 PR 中注明来源与许可，确保与项目的 MIT 许可证兼容。

## 提交前必须通过的检查

在发起 PR 前，至少确保以下命令通过：

```bash
pnpm compile   # vue-tsc 类型检查
pnpm build     # Chromium 生产构建
```

涉及 Firefox 或跨浏览器行为时，再补充：

```bash
pnpm build:firefox
```

如果改动影响运行时行为，请同时用开发模式手动验证：

```bash
pnpm dev
```

建议覆盖的场景包括：

- 新标签页正常加载，搜索栏与设置入口可用。
- 修改 GitHub 用户名、Token、主题与搜索引擎后设置能持久化。
- 有 Token 时全量同步、增量刷新、中断与重试正常。
- 无 Token 时 REST 回退可用，并能在限流时给出可理解的提示。
- 搜索、排序与 List 切换在本地数据上正常工作。
- 亮色 / 暗色主题、跟随系统切换、首帧无闪烁。
- 较窄窗口下卡片网格与导航不溢出。

## UI 改动与 Figma

界面设计以 Figma 文件「StarTennessine」中的 **Desktop - 1** 画板为参照，整体采用 Material 3 Expressive 与暖金主题。

提交 UI 改动时：

- 说明改动对应的设计稿区域，或解释为什么需要偏离设计稿。
- 同时提供亮色与暗色截图；涉及交互的改动建议附 GIF。
- 检查不同窗口宽度下的布局，而不是只在一个尺寸下查看。
- 截图前遮盖 Token、私人 Star 列表等敏感信息。

如果设计稿与实际实现存在冲突，以「保持设计语言一致、优先可访问性与可读性」为原则处理，并在 PR 中记录取舍。

## Commit Message

提交信息建议使用语义化前缀，中文或英文均可：

| 前缀 | 适用场景 |
| --- | --- |
| `feat` | 新功能 |
| `fix` | Bug 修复 |
| `docs` | 文档变更 |
| `chore` | 构建、依赖、配置等杂项 |
| `refactor` | 不改变外部行为的重构 |

也可以按需使用 `style`、`perf`、`test` 等前缀。格式建议为：

```text
<type>(<scope>): <subject>
```

例如：

```text
feat(sync): 支持中断后继续同步
fix(theme): 修复首帧暗色闪烁
docs: 补充 fine-grained token 权限说明
refactor(db): 拆分仓库与 List 的写入逻辑
```

一个提交尽量只做一件事；如果改动包含多个相互独立的主题，拆成多个提交会更方便评审。

## 评审期望

- 维护者会尽快查看 PR，但评审与回复时间取决于可用精力，请给彼此一些耐心。
- 评审可能会提出修改意见，也可能建议缩小范围或调整实现方式；这些讨论是为了让改动更容易维护。
- 小而清晰、带验证说明的 PR 通常更快合并。
- 较大的功能、涉及数据模型或依赖变更的 PR，建议先通过 Issue 对齐方向，避免做完后才发现不适合项目。
- 不是所有功能建议都会被接受；如果暂不纳入，维护者会尽量说明原因。
- 如果 PR 长时间没有进展，维护者可能会先关闭以保持队列清晰；补充信息或继续实现后，可以随时重新开启。

## 许可

本项目以 PolyForm NonCommercial License 1.0.0 许可证发布（见 [LICENSE](LICENSE)）。你提交的贡献将按同一许可证授权；提交 PR 即表示你同意这一点。

请确保提交的代码、文案与素材有权使用，并兼容 MIT 许可证。不要直接复制来源不明或许可不兼容的代码。

---

再次感谢你的贡献。每一个清晰的 Issue、每一处细致的修改，都会让星鿬更好用。
