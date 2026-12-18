/**
 * M3E（@m3e/web）Web Components 的注册入口。
 *
 * 所有组件都是原生自定义元素（`m3e-*`），在 `wxt.config.ts` 里通过
 * `compilerOptions.isCustomElement` 告诉 Vue 编译器把它们当作自定义元素处理。
 * 这里按需逐个引入用到的模块（比 `@m3e/web/all` 小得多），并注册本地 SVG 图标
 * （@m3e/icons 的 rounded 变体）——运行时不访问网络。
 */

// 主题：动态取色 + 明暗方案 + 动效/密度令牌（m3e-theme）
import '@m3e/web/theme';
// 基础
import '@m3e/web/icon';
import '@m3e/web/icon-button';
import '@m3e/web/button';
import '@m3e/web/toolbar';
import '@m3e/web/tooltip';
import '@m3e/web/card';
import '@m3e/web/chips';
import '@m3e/web/divider';
// 表单与设置
import '@m3e/web/form-field';
import '@m3e/web/select';
import '@m3e/web/switch';
import '@m3e/web/segmented-button';
import '@m3e/web/dialog';
import '@m3e/web/search';
// 导航与列表
import '@m3e/web/nav-rail';
import '@m3e/web/tabs';
import '@m3e/web/list';
// 状态与反馈
import '@m3e/web/progress-indicator';
import '@m3e/web/skeleton';

// 本地 Material Symbols（rounded）图标，按需注册
import '@m3e/icons/rounded/archive';
import '@m3e/icons/rounded/brightness_auto';
import '@m3e/icons/rounded/cloud_download';
import '@m3e/icons/rounded/close';
import '@m3e/icons/rounded/dark_mode';
import '@m3e/icons/rounded/delete';
import '@m3e/icons/rounded/error';
import '@m3e/icons/rounded/format_quote';
import '@m3e/icons/rounded/info';
import '@m3e/icons/rounded/light_mode';
import '@m3e/icons/rounded/lock';
import '@m3e/icons/rounded/open_in_new';
import '@m3e/icons/rounded/palette';
import '@m3e/icons/rounded/person';
import '@m3e/icons/rounded/public';
import '@m3e/icons/rounded/refresh';
import '@m3e/icons/rounded/schedule';
import '@m3e/icons/rounded/search';
import '@m3e/icons/rounded/search_off';
import '@m3e/icons/rounded/settings';
import '@m3e/icons/rounded/sort';
import '@m3e/icons/rounded/star';
import '@m3e/icons/rounded/sync';
import '@m3e/icons/rounded/tune';
import '@m3e/icons/rounded/visibility';
import '@m3e/icons/rounded/visibility_off';
