// 首帧同步决定主题，避免新标签页打开时闪烁。
// 必须以外部脚本引入：MV3 的 CSP 禁止内联脚本。
// 放在 public/ 下由 WXT 原样拷贝到构建产物根部。
// 颜色来自 src/assets/styles/schemes.css，按 data-scheme + data-theme 选择。
(function () {
  var root = document.documentElement;
  try {
    var mode = localStorage.getItem('st-theme');
    if (mode !== 'light' && mode !== 'dark') {
      mode = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    root.dataset.theme = mode;
    root.dataset.scheme = localStorage.getItem('st-scheme') || 'fruit-salad';
  } catch (error) {
    root.dataset.theme = 'light';
    root.dataset.scheme = 'fruit-salad';
  }
})();
