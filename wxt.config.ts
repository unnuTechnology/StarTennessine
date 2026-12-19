import { defineConfig } from 'wxt';

// 星鿬 StarTennessine — Material 3 Expressive GitHub Stars 新标签页
// 设计来源：Figma「StarTennessine / Desktop - 1」(1440×1024)
export default defineConfig({
  modules: ['@wxt-dev/module-vue'],
  srcDir: 'src',
  // M3E（@m3e/web）组件是原生自定义元素（m3e-*），让 Vue 编译器把它们当自定义元素而非组件解析。
  vue: {
    vite: {
      template: {
        compilerOptions: {
          isCustomElement: (tag: string) => tag.startsWith('m3e-'),
        },
      },
    },
  },
  manifest: ({ browser }) => ({
    name: '星鿬 StarTennessine',
    short_name: '星鿬',
    description: 'Material 3 Expressive 风格的 GitHub Stars 新标签页：搜索互联网，浏览任意账号的 Star 仓库。',
    version: '0.1.0a1',
    permissions: ['storage', 'unlimitedStorage'],
    host_permissions: ['https://api.github.com/*'],
    ...(browser === 'firefox'
      ? {
          browser_specific_settings: {
            gecko: {
              id: 'startennessine@unnu.technology',
              strict_min_version: '115.0',
              // AMO 要求新扩展如实声明数据传输：用户填写的 GitHub Token 会
              // 通过 Authorization 头发送到 api.github.com，属于认证信息。
              data_collection_permissions: { required: ['authenticationInfo'] },
            },
          },
        }
      : {}),
  }),
  vite: () => ({
    resolve: {
      // m3e-form-field 会在 m3e-select 实例上重新定义 value 访问器（interceptProperty），
      // Lit 的开发构建会把它误判为 class field shadowing 并抛错，导致 dev 下下拉框空白。
      // 强制依赖解析到 production 条件（Lit 生产构建跳过该 DEV_MODE 检查）。
      conditions: ['module', 'browser', 'production'],
    },
    build: {
      // 新标签页资源全部本地化，避免首屏空白
      target: 'es2022',
    },
  }),
});
