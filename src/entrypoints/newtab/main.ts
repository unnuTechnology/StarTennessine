import { createApp } from 'vue';
// 本地捆绑的字体（离线自托管）：Google Sans Flex 作为拉丁/正文主字体，
// Noto Sans SC 负责中文正文，Noto Serif SC 供引用（一言）的衬线排版使用。
import '@fontsource-variable/google-sans-flex';
import '@fontsource-variable/noto-sans-sc';
import '@fontsource-variable/noto-serif-sc';
import '@fontsource/jetbrains-mono/500.css';
// material（md3.io）组件的基础样式：主题令牌、reset 与对比度。
// 组件自身的样式随 `material/vue` 注入各自的 shadow root，无需再引入组件样式表。
import 'material/styles/base-elements';
import '@/assets/styles/tokens.css';
// 由 scripts/generate-theme.mjs 用 Material 动态取色生成的调色方案
import '@/assets/styles/schemes.css';
import '@/assets/styles/base.css';
import App from './App.vue';

createApp(App).mount('#app');
