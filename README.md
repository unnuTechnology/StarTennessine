> ⚠️ 包含未经审查的 AI 生成内容。

<div align="center">

# 星鿬 · StarTennessine

**星鿬 - GitHub Stars 新标签页**

Relight your stars

[![总 Commit](https://img.shields.io/github/commit-activity/t/unnuTechnology/StarTennessine?style=for-the-badge&label=%E6%80%BB%20COMMIT)](https://github.com/unnuTechnology/StarTennessine) [![贡献者数](https://img.shields.io/github/contributors-anon/unnuTechnology/StarTennessine?style=for-the-badge&label=%E8%B4%A1%E7%8C%AE%E8%80%85%E6%95%B0)](https://github.com/unnuTechnology/StarTennessine/graphs/contributors) [![最常用语言](https://img.shields.io/github/languages/top/unnuTechnology/StarTennessine?style=for-the-badge&label=%E6%9C%80%E5%B8%B8%E7%94%A8%E8%AF%AD%E8%A8%80)](https://github.com/unnuTechnology/StarTennessine) [![Issues](https://img.shields.io/github/issues/unnuTechnology/StarTennessine?style=for-the-badge&label=ISSUES)](https://github.com/unnuTechnology/StarTennessine/issues) [![Pull Requests](https://img.shields.io/github/issues-pr/unnuTechnology/StarTennessine?style=for-the-badge&label=PRs)](https://github.com/unnuTechnology/StarTennessine/pulls) [![License](https://img.shields.io/github/license/unnuTechnology/StarTennessine?style=for-the-badge&label=%E8%AE%B8%E5%8F%AF)](LICENSE) [![Forks](https://img.shields.io/github/forks/unnuTechnology/StarTennessine?style=for-the-badge&label=FORK%20%E6%95%B0)](https://github.com/unnuTechnology/StarTennessine/forks) [![Stars](https://img.shields.io/github/stars/unnuTechnology/StarTennessine?style=for-the-badge&label=STAR%20%E6%95%B0)](https://github.com/unnuTechnology/StarTennessine)

</div>

## 📖 简介

星鿬（StarTennessine）是一款面向 Chromium 与 Gecko 的浏览器扩展，可在 Chrome、Edge 与 Firefox 中运行。它接管浏览器的新标签页：上方是可切换搜索引擎的网页搜索栏，下方展示「设置中指定的某个 GitHub 账号」Star 过的仓库。

Star 数据会同步到浏览器本地的 IndexedDB。浏览、搜索与排序都在本地完成，不会因为翻页或输入关键词而反复请求 GitHub；已经同步的仓库信息即使暂时离线也仍然可见。项目不设账号体系，也不经过任何第三方中转服务。

**适合使用的人：**

- 习惯用 GitHub Star 收藏项目、做技术选型或资料归档的开发者。
- 希望新标签页兼具搜索与个人收藏入口，而不是被资讯流占满的人。
- 在意数据存放位置，希望 Star 列表留在本机的人。

**不适合的场景：**

- 需要在扩展内管理 Issue、Pull Request、通知或组织权限。
- 需要 Safari、移动端浏览器或非 Chromium / Gecko 内核的浏览器。
- 需要多人共享同一份 Star 视图或云端同步。

> **关于名字**：「星鿬」中的「鿬」读作 tián，由「石」与「田」组成，取星与田的意象；英文名 StarTennessine 取自 117 号元素 Tennessine（Ts），与「星」和元素命名法相呼应。

## ✨ 功能特性

| 能力 | 说明 |
| --- | --- |
| 新标签页骨架 | 一言（Hitokoto）引文、可切换搜索引擎的 Split Button 搜索栏，以及亮色 / 暗色两种外观。 |
| 搜索引擎 | 内置 Bing、Google、百度、DuckDuckGo 与 GitHub，可在设置中切换默认引擎。 |
| 账号设置 | 指定要展示 Star 的 GitHub 用户名；可选填 Personal Access Token；可调整主题、调色方案、搜索引擎与同步偏好。 |
| 全量同步 | 通过 GitHub GraphQL 分页拉取全部 Star 仓库（每页 100 条，按 Star 时间排序），并同步 GitHub Star Lists；写入本地 IndexedDB。 |
| 稳健的同步过程 | 显示同步进度，支持中断与失败重试；首次全量同步后可做增量快速刷新。 |
| 匿名回退 | 没有 Token 时回退到 REST 接口，至少可以浏览公开 Star；受匿名限流约束，且无法读取 Lists 与私有 Star。 |
| 浏览与检索 | 左侧导航列出「全部 Star」与各个 Star List，右侧为瀑布流排布的仓库卡片；支持按仓库名、作者、描述、语言与主题搜索。 |
| 本地排序 | 支持按 Star 时间、Star 数、最近更新时间排序，全部在本地完成。 |
| 主题与调色方案 | 亮 / 暗两套色调都由 Material 动态取色从种子色生成，可在设置里切换调色方案（默认 Fruit Salad）；可跟随系统或手动切换明暗，首帧不闪烁。 |
| 本地优先 | Token 与 Star 数据只保存在浏览器本地（`storage.local` / IndexedDB），不经过项目自建服务器。 |

## 🖼️ 截图与设计稿

WIP...

## 🚀 快速开始

星鿬尚未发布到 Chrome Web Store 或 Firefox Add-ons。你可以从源码构建，并在浏览器中以开发者模式加载。

### 环境要求

- **Node.js** ≥ 20
- **pnpm**（项目使用 pnpm 管理依赖）
- **Git**
- 桌面版 Chrome / Edge（Chromium），或 Firefox（Gecko）

### 获取代码并安装依赖

```bash
git clone https://github.com/unnuTechnology/StarTennessine.git
cd StarTennessine
pnpm install
```

### 开发模式

```bash
pnpm dev          # Chromium 开发模式
pnpm dev:firefox  # Firefox 开发模式
```

开发模式会启动对应的浏览器并加载扩展，修改代码后可热更新。

### 构建与打包

```bash
pnpm build           # Chromium 生产构建，输出到 .output/chrome-mv3
pnpm build:firefox   # Firefox 生产构建，输出到 .output/firefox-mv2
pnpm zip             # 打包 Chromium 发布用 zip
pnpm zip:firefox     # 打包 Firefox 发布用 zip
pnpm compile         # vue-tsc 类型检查
```

构建产物位于 `.output/`，该目录已在 `.gitignore` 中忽略，不需要提交。

### 在 Chrome / Edge 中加载

1. 执行 `pnpm build` 生成 Chromium 构建。
2. 打开 `chrome://extensions`（Edge 为 `edge://extensions`）。
3. 打开右上角的「开发者模式」。
4. 点击「加载已解压的扩展程序」，选择项目下的 `.output/chrome-mv3` 目录。
5. 新建标签页，即可看到星鿬。

> 使用 `pnpm dev` 时，WXT 会自行启动浏览器并加载开发版本；上面的手动步骤适合加载生产构建或排查加载问题。

### 在 Firefox 中加载

1. 执行 `pnpm build:firefox` 生成 Firefox 构建。
2. 打开 `about:debugging#/runtime/this-firefox`。
3. 点击「临时载入附加组件」。
4. 选择 `.output/firefox-mv2/manifest.json`。
5. 新建标签页即可使用。

> Firefox 的临时附加组件会在浏览器重启后失效，需要重新载入。由于项目尚未上架 Firefox Add-ons，目前没有签名的永久安装包。

## 📘 使用说明

### 首次设置

1. 打开新标签页，点击界面中的设置入口。
2. 在「GitHub 用户名」中填写要展示 Star 的账号（例如 `torvalds`）。这是必填项。
3. 如需同步 Star Lists 或私有 Star，填写 Personal Access Token；只浏览公开 Star 时可以留空。
4. 按需选择主题（跟随系统 / 亮色 / 暗色）、默认搜索引擎与同步偏好。
5. 保存设置，然后开始同步。

### 创建 GitHub Token

> 星鿬只需要读取 Star 数据，不需要任何写入权限。请优先使用 fine-grained token，并遵循最小权限原则。

1. 打开 GitHub 的 **Settings → Developer settings → Personal access tokens → Fine-grained tokens**。
2. 点击 **Generate new token**，选择自己的账号作为 Resource owner，并设置合理的过期时间。
3. **Repository access** 选择 **Public repositories (read-only)**，这是浏览公开 Star 所需的最小仓库权限。
4. GitHub GraphQL 还需要读取用户资料的权限：经典 Token 对应 `read:user`；fine-grained token 请按 GitHub 的权限提示勾选最小的用户读取项。不要勾选写入类权限。
5. 生成后复制 Token（通常以 `github_pat_` 或 `ghp_` 开头），粘贴到星鿬的设置中。
6. 如果确实需要读取私有 Star，再把相应私有仓库纳入 Token 的访问范围，并授予读取私有仓库 / Star 所需的权限（经典 Token 还需要 `repo` 范围）；这会扩大 Token 的能力，请只在必要时开启。

> [!WARNING]
> Token 只保存在浏览器本地（`storage.local` / IndexedDB），仅在向 GitHub API 发起请求时使用，不会上传到星鿬自己的服务器——项目也没有这样的服务器。即便如此，仍建议：
>
> - 使用 fine-grained token，默认只授予公开仓库读取权限。
> - 为 Token 设置过期时间，不再使用时立即在 GitHub 撤销。
> - 不要在公共电脑、共享浏览器配置或他人设备上保存 Token。
> - 不要把 Token 写进 Issue、截图、日志或提交记录。

### 同步 Star

- 首次同步会拉取该账号的全部 Star 仓库，并显示当前进度。
- 同步过程中可以中断；失败后可以直接重试。
- 已有完整数据后，可使用增量快速刷新来更新变化，减少重复请求。
- 使用 GraphQL 时每页 100 条，按 Star 时间排序；同步结果会连同 Star Lists 一起写入本地数据库。
- 没有填写 Token 时，扩展会回退到 REST 接口；匿名请求受 GitHub 每小时 60 次的限流约束，且无法读取 Lists 与私有 Star。

### 浏览、搜索与排序

- 左侧导航展示「全部 Star」与各个 Star List，点击即可切换视图。
- 右侧仓库卡片包含头像、仓库名与作者、描述、Star 数、Star 时间与语言；仓库主设置过社交媒体预览（Social preview）时，卡片顶部会显示预览图，没有预览的仓库不显示 Banner。
- 搜索框支持按仓库名、作者、描述、语言和主题匹配，输入即筛选。
- 排序支持 Star 时间、Star 数与最近更新时间。
- 以上操作全部查询本地 IndexedDB，不会因为搜索或排序重复请求 GitHub。

### 主题与搜索引擎

- 主题可选「跟随系统」「亮色」「暗色」，设置会持久化。
- 颜色由 Material 动态取色从种子色（当前为暖金色 `#725c0c`）生成，亮 / 暗各一套；设置里可切换调色方案，默认 Fruit Salad。
- 页面首帧即应用正确的明暗与调色方案，避免闪烁。
- 搜索栏左侧的 Split Button 用各搜索引擎的图标显示当前引擎，点击展开菜单切换；当前内置 Bing、Google、百度、DuckDuckGo 与 GitHub。

## 🔍 工作原理

### GraphQL 全量同步

扩展使用 GitHub GraphQL API 读取指定账号的 Star。查询结构大致如下（省略了部分展示字段）：

```graphql
query StarredRepositories($login: String!, $cursor: String) {
  user(login: $login) {
    starredRepositories(
      first: 100
      after: $cursor
      orderBy: { field: STARRED_AT, direction: DESC }
    ) {
      pageInfo {
        hasNextPage
        endCursor
      }
      edges {
        starredAt
        node {
          nameWithOwner
          description
          stargazerCount
          primaryLanguage { name }
          repositoryTopics(first: 10) {
            nodes { topic { name } }
          }
        }
      }
    }
  }
}
```

- 每页 100 条，使用 `pageInfo.endCursor` 继续翻页，直到 `hasNextPage` 为 false。
- 以 `STARRED_AT` 倒序排列，保证最近 Star 的仓库优先出现。
- Star Lists 通过 `user.lists` 与 `UserList.items` 读取，并与仓库记录建立关联。

### REST 回退

未配置 Token 时，扩展回退到：

```text
GET https://api.github.com/users/{username}/starred?per_page=100&page={page}
```

匿名请求的限额为每小时 60 次，因此只适合轻量浏览公开 Star；完整同步、Lists 与私有 Star 都需要 Token。

### 本地数据

同步结果写入 IndexedDB（由 Dexie 封装），大致分为三类记录：

- **仓库**：名称、作者、描述、Star 数、Star 时间、语言、主题、OpenGraph 预览图地址等。
- **Star Lists**：列表名称、标识与包含的仓库。
- **同步状态**：最近同步时间、进度、增量刷新所需的信息。

搜索与排序直接基于这些本地记录完成。具体表结构与字段以 [`src/lib/db.ts`](src/lib/db.ts) 为准。

### 为什么需要 Token

GitHub GraphQL API 要求请求携带身份凭证，因此「全量同步 + Lists」这条主路径需要 Personal Access Token。没有 Token 时，REST 回退只能读取公开数据，并受匿名限流限制。Token 只用于访问 GitHub API，不会被发送到其他服务。

## 🗺️ 路线图

### 已实现（0.1.0）

- [x] 新标签页骨架：一言引文、搜索引擎 Split Button、亮 / 暗主题。
- [x] 设置：GitHub 用户名、可选 Token、主题、搜索引擎与同步偏好。
- [x] 全量同步：GraphQL 分页拉取 Star 仓库与 Star Lists，写入 IndexedDB。
- [x] 同步体验：进度展示、中断、重试与增量快速刷新。
- [x] 列表与搜索：全部 Star / Lists 导航、仓库卡片网格、关键词搜索与本地排序。
- [x] 深色模式：Material 3 暗色方案、跟随系统或手动切换、首帧无闪烁。
- [x] 界面组件：全部改用 [md3.io](https://md3.io/)（`material`）的 Vue 组件，设置界面一并重写。
- [x] 没有社交媒体预览的仓库不显示 Banner。
- [x] 调色方案：颜色由 Material 动态取色从种子色生成，设置里可选（默认 Fruit Salad）。

### 计划中

- [ ] 在设置里选择种子色
- [ ] 把控制项做成按钮组
- [ ] 背景图与模糊
- [ ] 更加 Expressive 的设计
- [ ] 自定义搜索引擎
- [ ] 评估上架 Edge 与 Firefox 插件商城
  - Chrome 商店不在考虑范围内

## ❓ FAQ

### 没有 Token 可以使用吗？

可以浏览公开 Star，但走的是 REST 回退：匿名限流为每小时 60 次，无法读取 Star Lists，也看不到私有 Star。想要完整同步，请配置 Token。

### Token 会被上传吗？

不会。Token 保存在浏览器本地，只用于向 GitHub API 发起请求。项目没有自建后端，也不会上传 Star 数据。即便如此，仍建议使用最小权限的 fine-grained token，并避免在公共设备上保存。

### 为什么匿名同步容易失败？

GitHub 对未认证请求限制为每小时 60 次。Star 较多的账号需要翻很多页，很快就会触达限额。配置 Token 后使用 GraphQL，限额与体验都会好很多。

### 为什么 Star 数与 GitHub 页面不一致？

Star 数是同步时的快照。GitHub 上的 Star 数会持续变化，重新同步或增量刷新后即可更新。

### 为什么 Lists 是空的？

请先确认已配置有效 Token，并且该账号的 Lists 对当前 Token 可见。部分 Lists 可能受账号可见性设置限制；如果刚创建 List，重新同步一次即可。

### 数据保存在哪里？换电脑会怎样？

数据保存在当前浏览器的 IndexedDB 与 `storage.local` 中，不会自动跨设备同步。更换电脑或浏览器后需要重新配置并同步；卸载扩展或清除扩展数据也会移除本地记录。

### 支持 Safari 或移动端吗？

目前只面向 Chromium 与 Gecko 桌面浏览器，支持 Chrome、Edge 与 Firefox。Safari 与移动端浏览器不在当前支持范围内。

### 已经上架应用商店了吗？

尚未上架 Chrome Web Store 或 Firefox Add-ons。请从源码自行构建，或使用 `pnpm build` / `pnpm build:firefox` 的产物在浏览器中加载。

## 💻 开发与贡献

### 技术栈

| 类别 | 选型 |
| --- | --- |
| 扩展框架 | [WXT](https://wxt.dev/) 0.21 |
| UI | [Vue](https://vuejs.org/) 3.5（SFC + TypeScript） |
| 组件库 | [material](https://md3.io/)（Material 3 Expressive Web Components 的 Vue 适配） |
| 构建 | [Vite](https://vite.dev/) |
| 本地存储 | [Dexie](https://dexie.org/) 4 / IndexedDB |
| 设计系统 | Material 3 Expressive，暖金种子色；色调由 `material/theme` 动态取色生成，亮 / 暗双主题 |
| 字体 | [@fontsource](https://fontsource.org/) 本地打包的 Google Sans Flex、Noto Sans SC、Noto Serif SC 与 JetBrains Mono |

### 目录结构

```text
StarTennessine/
├─ src/
│  ├─ entrypoints/
│  │  └─ newtab/              # 新标签页入口：index.html、main.ts、App.vue
│  ├─ components/             # SearchBar、Hitokoto、StarRail、RepoCard、StarGrid、SettingsSheet 等 Vue 组件
│  ├─ composables/            # useSettings、useTheme、useStars、useHitokoto、useSync、useMediaQuery
│  ├─ lib/                    # db.ts（IndexedDB / Dexie）、github.ts（GraphQL + REST）、sync.ts、types.ts、format.ts、icons.ts、preview.ts
│  └─ assets/
│     ├─ styles/              # tokens.css（非颜色令牌）、schemes.css（生成的调色方案）、base.css（基础样式）
│     ├─ icons/               # 本地化的 Material Symbols 图标
│     └─ engines/             # 搜索引擎图标
├─ public/
│  └─ icon/                   # 扩展图标（16 / 32 / 48 / 96 / 128 px）
├─ scripts/                   # generate-theme.mjs：从种子色生成调色方案
├─ images/                    # README 海报与 Logo
├─ .output/                   # 构建产物（生成，不提交）
├─ wxt.config.ts              # WXT 配置
├─ package.json               # 依赖与脚本
├─ CONTRIBUTING.md            # 贡献指南
├─ LICENSE                    # 许可证
└─ README.md
```

### 常用命令

| 命令 | 作用 |
| --- | --- |
| `pnpm install` | 安装依赖 |
| `pnpm dev` | 启动 Chromium 开发模式 |
| `pnpm dev:firefox` | 启动 Firefox 开发模式 |
| `pnpm build` | 构建 Chromium 生产版本到 `.output/chrome-mv3` |
| `pnpm build:firefox` | 构建 Firefox 生产版本到 `.output/firefox-mv2` |
| `pnpm zip` | 打包 Chromium 发布 zip |
| `pnpm zip:firefox` | 打包 Firefox 发布 zip |
| `pnpm compile` | 使用 vue-tsc 做类型检查 |
| `pnpm theme:generate` | 用 Material 动态取色从种子色重新生成 `src/assets/styles/schemes.css`（改动种子色或方案列表后运行） |

### 参与贡献

欢迎提交 Issue 与 Pull Request。提交前请先阅读 [贡献指南](CONTRIBUTING.md)，其中说明了 Issue 模板、分支与 PR 流程、代码风格以及必须通过的检查。

## ⚖️ 许可与致谢

本项目以 **PolyForm NonCommercial License 1.0.0** 许可证开放在公共领域，版权归 **unnuTechnology** 所有。完整条款见 [LICENSE](LICENSE)。

星鿬得以实现，离不开以下开源项目与资源：

| 项目 / 资源 | 用途 | 许可 |
| --- | --- | --- |
| [WXT](https://wxt.dev/) | 浏览器扩展开发与构建框架 | MIT |
| [Vue](https://vuejs.org/) | 新标签页 UI | MIT |
| [Vite](https://vite.dev/) | 前端构建工具 | MIT |
| [Dexie.js](https://dexie.org/) | IndexedDB 封装 | Apache-2.0 |
| [material](https://md3.io/) | Material 3 Expressive 组件（Web Components 与 Vue 适配）与动态取色 | MIT |
| [Simple Icons](https://simpleicons.org/) | 搜索引擎图标（Bing、Google、百度、DuckDuckGo、GitHub） | CC0-1.0 |
| [Material Color Utilities](https://github.com/material-foundation/material-color-utilities) | 开发期依赖，暂未直接使用 | Apache-2.0 |
| [Google Sans Flex](https://fonts.google.com/specimen/Google+Sans+Flex) | 界面/正文主字体（拉丁） | SIL Open Font License 1.1 |
| [Noto Sans SC](https://fonts.google.com/noto/specimen/Noto+Sans+SC) | 中文正文字体 | SIL Open Font License 1.1 |
| [Noto Serif SC](https://fonts.google.com/noto/specimen/Noto+Serif+SC) | 衬线字体（一言/引用排版） | SIL Open Font License 1.1 |
| [JetBrains Mono](https://www.jetbrains.com/lp/mono/) | 等宽字体 | SIL Open Font License 1.1 |
| [@fontsource](https://fontsource.org/) | 本地字体打包 | MIT（字体本身遵循各自许可） |

字体通过 `@fontsource` 随扩展本地打包，不依赖外部 CDN。Material 3 Expressive 是 Google 的设计体系，本项目使用 `material` 的组件，并由它的动态取色从种子色生成全部色调。

感谢 [Hitokoto](https://hitokoto.cn/) 提供的一言开放接口，也感谢所有提交 Issue、建议与代码的贡献者。

---

<div align="center">

© 2026 unnuTechnology

</div>
