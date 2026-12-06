import { defineConfig } from 'wxt';

// 星鿬 StarTennessine — Material 3 Expressive GitHub Stars 新标签页
// 设计来源：Figma「StarTennessine / Desktop - 1」(1440×1024)
export default defineConfig({
  modules: ['@wxt-dev/module-vue'],
  srcDir: 'src',
  manifest: ({ browser }) => ({
    name: '星鿬 StarTennessine',
    short_name: '星鿬',
    description: 'Material 3 Expressive 风格的 GitHub Stars 新标签页：搜索互联网，浏览任意账号的 Star 仓库。',
    version: '0.1.0',
    permissions: ['storage', 'unlimitedStorage'],
    host_permissions: ['https://api.github.com/*'],
    ...(browser === 'firefox'
      ? {
          browser_specific_settings: {
            gecko: {
              id: 'startennessine@unnu.technology',
              strict_min_version: '115.0',
              data_collection_permissions: { required: ['none'] },
            },
          },
        }
      : {}),
  }),
  vite: () => ({
    build: {
      // 新标签页资源全部本地化，避免首屏空白
      target: 'es2022',
    },
  }),
});
