// 首帧同步决定主题，避免新标签页打开时闪烁。
// 必须以外部脚本引入：MV3 的 CSP 禁止内联脚本。
// 放在 public/ 下由 WXT 原样拷贝到构建产物根部。
// 首帧主题：给 CSS 的 data-theme / data-scheme 打底；m3e-theme 的配色由 main.ts 的
// bootTheme() 在挂载前按同样的 localStorage 偏好写入。
(function () {
  var root = document.documentElement;
  try {
    var mode = localStorage.getItem('st-theme');
    if (mode !== 'light' && mode !== 'dark') {
      mode = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    root.dataset.theme = mode;
    root.dataset.scheme = localStorage.getItem('st-scheme') || 'tonal-spot';
  } catch (error) {
    root.dataset.theme = 'light';
    root.dataset.scheme = 'tonal-spot';
  }
})();
