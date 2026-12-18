import { createApp } from 'vue';
// 本地捆绑的字体（离线自托管）：Google Sans Flex 作为拉丁/正文主字体，
// Noto Sans SC 负责中文正文，Noto Serif SC 供引用（一言）的衬线排版使用。
import '@fontsource-variable/google-sans-flex';
import '@fontsource-variable/noto-sans-sc';
import '@fontsource-variable/noto-serif-sc';
import '@fontsource/jetbrains-mono/500.css';
// 注册用到的 M3E（@m3e/web）Web Components 与本地图标。
import '@/lib/m3e';
import '@/assets/styles/tokens.css';
import '@/assets/styles/base.css';
import App from './App.vue';
import { bootTheme } from '@/composables/useTheme';

// 在首帧渲染前先按上次保存的调色偏好设置 m3e-theme，避免闪一下默认配色。
bootTheme();

createApp(App).mount('#app');
