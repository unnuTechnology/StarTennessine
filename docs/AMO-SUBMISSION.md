# 提交到 Mozilla Add-ons（AMO）— 准备清单

本文档整理星鿬（StarTennessine）提交到 [addons.mozilla.org](https://addons.mozilla.org) 上架（listed）所需的资料与注意事项。构建与打包命令见 [README](../README.md)。

## 1. 上传什么

- 上传**未签名**的扩展 ZIP：`manifest.json` 必须位于 ZIP 根目录（不套一层文件夹），上限 200 MB，AMO 负责签名。
- 因为项目用 Vite/WXT 打包且产物是压缩混淆的 JS，**必须额外附上源码包**（见第 4 节）。源码包与每个版本绑定。
- 产物命令：`pnpm build:firefox` 后，用 `web-ext build` 打包 `.output/firefox-mv2`（见 README 的 `pnpm zip:firefox`）。

## 2. Manifest 关键字段（已配置）

- `browser_specific_settings.gecko.id` = `startennessine@unnu.technology`（email 形式，≤80 字符）。
- `strict_min_version` = `115.0`。
- `data_collection_permissions.required = ["authenticationInfo"]`：因为用户填写的 GitHub Token 会通过 `Authorization` 头发送到 `api.github.com`。这是从 2025-11-03 起对新扩展的强制要求。
- 权限：`storage`、`unlimitedStorage`、`https://api.github.com/*`（窄范围，无 `<all_urls>`）。

## 3. 上架页面（Describe Add-on）资料

| 字段 | 建议值 |
| --- | --- |
| Name | 星鿬 StarTennessine |
| Summary（≤250 字符） | Material 3 Expressive 风格的 GitHub Stars 新标签页：搜索互联网，浏览任意账号 Star 的仓库。数据全部保存在本地。 |
| Categories | 至多 2 个，建议「New Tabs」+「Productivity」 |
| Support email | 维护者邮箱 |
| Support website | https://github.com/unnuTechnology/StarTennessine/issues |
| Homepage | https://github.com/unnuTechnology/StarTennessine |
| License | PolyForm Noncommercial License 1.0.0（AMO 选择「Other / 自定义」并粘贴文本） |
| Privacy policy | 勾选「This add-on has a privacy policy」，链接到 PRIVACY.md 的仓库地址 |
| 截图 | 已有 `.output/screenshots/*.png`，建议导出 1280×800（或 1.6:1）后上传 |

## 4. 源码提交（Source code submission）

AMO 会重建并对比产物。需要提供**独立源码 ZIP**，包含：

- 完整源码，以及 `package.json` 与 `pnpm-lock.yaml`（锁定依赖）。
- `README` 说明构建环境：Node.js 版本、pnpm 版本、构建命令。
  - 参考：Node.js 24.x、pnpm 12.x。
  - 构建：`pnpm install && pnpm build:firefox`。
- 不要包含 `node_modules/`、`.output/`、`.wxt/`（评审会用锁文件自行安装）。
- 注意：WXT 会在 `pnpm install` 后执行 `postinstall: wxt prepare` 生成 `.wxt/` 类型，这是构建的一部分，正常。

## 5. Notes for Reviewers（评审备注，提交时填入）

> 本扩展是一个**新标签页替代**扩展，这是它的主要功能，用户主动安装后才会替换新标签页；不修改主页、默认搜索引擎或其他浏览器默认值。
>
> - 扩展完全自包含：新标签页 `newtab.html` 与全部脚本、样式、字体都打包在扩展内，**不加载任何远程代码**，只把 GitHub API 与一言返回的 **JSON 当数据**渲染（文本用 `{{ }}` 插值，转义输出）。
> - `https://api.github.com/*` 主机权限仅用于读取 Star 数据；Token 仅通过 HTTPS 发送给 GitHub，不发送到任何其他站点。
> - 一言 `https://v1.hitokoto.cn` 仅获取展示用引文，请求不携带任何用户数据；失败时回退到内置语句。
> - 数据收集：`authenticationInfo`（用户可选填的 GitHub Token），仅用于访问 GitHub API。
>
> **测试账号 / Token：** （请维护者填写一个只读的 fine-grained token 或测试账号，供评审验证同步；不要使用真实个人 Token。）
>
> 公开仓库（源码可直接核对）：https://github.com/unnuTechnology/StarTennessine

## 6. 常见拒审点自查

- [x] 新标签页为**本地页面**，非远程重定向（政策 §1.1 / §4）。
- [x] 无远程代码执行、无 `eval`；远程 JSON 只当数据。
- [x] 权限最小化，并在描述中解释 `api.github.com` 用途。
- [x] 数据收集按实际声明为 `authenticationInfo`，并提供隐私政策。
- [x] 附源码包与可复现构建说明；第三方库均为公开发布版本。
- [ ] 提供测试 Token / 账号（提交前务必补上）。
- [ ] 截图导出为 1280×800 后上传。
- [ ] 核对 LICENSE 与 CONTRIBUTING 的许可证表述一致（均为 PolyForm NonCommercial 1.0.0）。

## 7. 参考资料

- 提交扩展：https://extensionworkshop.com/documentation/publish/submitting-an-add-on/
- 源码提交：https://extensionworkshop.com/documentation/publish/source-code-submission/
- 数据收集声明：https://extensionworkshop.com/documentation/develop/firefox-builtin-data-consent/
- Add-on 政策：https://extensionworkshop.com/documentation/publish/add-on-policies/
- Manifest `browser_specific_settings`：https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/manifest.json/browser_specific_settings
