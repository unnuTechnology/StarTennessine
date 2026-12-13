# 星鿬 StarTennessine 隐私政策

星鿬是一款**本地优先**的浏览器扩展，用于在新标签页展示指定 GitHub 账号 Star 过的仓库。本项目没有自建服务器、没有账号体系，也不做统计分析。

## 我们是否收集数据

**我们不收集任何数据。** 你在扩展中填写的信息只保存在你自己的浏览器里：

- GitHub 用户名（必填，用于指定要展示的账号）。
- Personal Access Token / PAT（可选，用于读取私有 Star 与 Star Lists）。
- 同步下来的仓库、Star Lists 与同步状态，保存在浏览器 IndexedDB（由 Dexie 管理）。
- 主题、搜索引擎、同步偏好等设置，保存在浏览器 `storage.local`。

这些数据不会上传到我们的服务器——项目没有服务器；也不会自动跨设备同步。清除扩展数据或卸载扩展会删除它们。

## 我们会向哪些服务传输数据

为了让功能可用，扩展会发起以下网络请求：

1. **GitHub API（`https://api.github.com/*`）**
   - 当你填写 Token 并点击同步时，扩展会把 Token 放在 `Authorization` 请求头中，通过 HTTPS 发送给 GitHub，用于读取你的 Star 与 Star Lists。
   - 你填写的用户名会作为 API 路径的一部分发送。
   - 未填写 Token 时，扩展以匿名方式访问 GitHub 公开接口，不携带 Token。
2. **一言服务（`https://v1.hitokoto.cn`）**
   - 扩展启动时会请求一句引文显示在页面顶部。该请求不包含你的 GitHub 用户名、Token 或 Star 数据。
   - 请求失败时自动回退到内置语句，不影响扩展使用。
3. **搜索引擎**
   - 当你在搜索栏输入关键词并切换搜索引擎时，浏览器会跳转到 Bing / Google / 百度 / DuckDuckGo / GitHub 的搜索结果页。搜索词由对应搜索引擎按其自身政策处理，扩展不记录、不中转这些内容。

除上述情况外，扩展不会向任何第三方发送你的信息，也不会加载远程代码执行。

## 你如何控制自己的数据

- **不填 Token**：扩展仅匿名读取公开 Star，此时不传输任何认证信息（受 GitHub 每小时 60 次匿名限流约束）。
- **随时清除 Token**：在设置中删掉 Token 并保存，扩展即停止携带 Token 发起请求。
- **停止同步 / 卸载**：卸载扩展或在浏览器中清除扩展数据，会移除本地保存的全部信息。
- **权限说明**：扩展只申请 `storage`、`unlimitedStorage` 和 `https://api.github.com/*` 主机权限，没有 `<all_urls>`，也没有后台常驻脚本。

## Token 的安全建议

- 优先使用 fine-grained token，默认只授予公开仓库读取权限。
- 为 Token 设置过期时间，不再使用时在 GitHub 撤销。
- 不要在公共电脑或他人设备上保存 Token，也不要把 Token 写进 Issue、截图或日志。

## 联系我们

如有隐私问题，请通过项目仓库的 Issue 联系：<https://github.com/unnuTechnology/StarTennessine/issues>

---

© 2026 unnuTechnology。本项目以 [PolyForm NonCommercial License 1.0.0](LICENSE) 发布。
