/**
 * 本地化的 Material Symbols 图标。
 *
 * 图标来源：@material-symbols/svg-400（weight 400）中逐个下载的 SVG，
 * 存放于 src/assets/icons/，构建期用 Vite 的 `?raw` 以字符串形式内联打包。
 * 因此运行时不依赖网络，也不会加载整套 Material Symbols 字体。
 *
 * 文件命名约定：
 *   rounded-<kebab-name>.svg  →  Rounded（默认）变体
 *   filled-<kebab-name>.svg   →  Filled 变体（仅 star / settings）
 *
 * `material` 组件的 `icon` / `leading-icon` / `trailing-icon` 等属性接收的是
 * HTML 标记字符串（内部以 innerHTML 写入），所以这里直接产出规范化后的 SVG 字符串，
 * 既给 `AppIcon.vue` 用，也直接传给 material 组件。
 *
 * 安全说明：产出的内容只可能来自下面 import.meta.glob 在构建期收集到的
 * 本地静态 SVG 文件，不接收任何用户输入，也不拼接触发运行时数据。
 */

import { SEARCH_ENGINES } from '@/lib/types';

/**
 * 一次性、eager 地把所有 SVG 以原始字符串导入，构建产物里是静态字符串常量。
 * 键形如 `../assets/icons/rounded-search.svg`。
 */
const modules = import.meta.glob('../assets/icons/*.svg', {
  query: '?raw',
  import: 'default',
  eager: true,
});

/** 文件名解析为 `${style}-${name}` 键的映射，例如 'rounded-search'、'filled-star' */
const ICONS: Record<string, string> = Object.create(null) as Record<string, string>;

for (const [path, raw] of Object.entries(modules)) {
  if (typeof raw !== 'string') continue;

  const file = path.slice(path.lastIndexOf('/') + 1).replace(/\.svg$/i, '');
  // 图标名本身含连字符（如 keyboard-arrow-down），因此只在第一个 '-' 处切分
  const sep = file.indexOf('-');
  if (sep <= 0 || sep === file.length - 1) continue;

  const style = file.slice(0, sep);
  const name = file.slice(sep + 1);
  if (style !== 'rounded' && style !== 'filled') continue;

  ICONS[`${style}-${name}`] = raw;
}

/** 已经警告过的缺失图标；模块级 Set 保证整个页面生命周期内同一个名字只警告一次 */
const warnedIcons = new Set<string>();

function warnMissing(name: string): void {
  if (warnedIcons.has(name)) return;
  warnedIcons.add(name);
  console.warn(
    `[icons] 找不到图标 "${name}"，已渲染空占位。` +
      `请确认 src/assets/icons/ 下存在 rounded-${name}.svg 或 filled-${name}.svg。`,
  );
}

/** 转义 <title> 文本，避免标题里的特殊字符破坏标记结构 */
function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

const SVG_OPEN_TAG = /<svg\b[^>]*>/i;

/**
 * 清理原始 SVG：
 * 1. 剥离根元素上的 width / height，尺寸完全交给使用方（外层 span 或 material 组件的图标样式）；
 * 2. 保留 viewBox；
 * 3. 根元素没有 fill 时补上 fill="currentColor"，硬编码的颜色统一改为 currentColor
 *    （fill="none" 保留，避免破坏可能的描边图标）。
 *
 * material 的多数组件（按钮、图标按钮、菜单、文本框……）只给 svg 设宽高、不设 fill，
 * 所以 `fill="currentColor"` 必须在这里补齐，否则图标会渲染成纯黑。
 */
function normalizeSvg(raw: string): string {
  let svg = raw.trim();

  svg = svg.replace(SVG_OPEN_TAG, (tag) => {
    const stripped = tag.replace(/\s(?:width|height)\s*=\s*("[^"]*"|'[^']*')/gi, '');
    return /\sfill\s*=/i.test(stripped)
      ? stripped
      : stripped.replace(/^<svg/i, '<svg fill="currentColor"');
  });

  svg = svg.replace(
    /\sfill\s*=\s*("([^"]*)"|'([^']*)')/gi,
    (_match, _quoted: string, doubleQuoted?: string, singleQuoted?: string) => {
      const value = (doubleQuoted ?? singleQuoted ?? '').trim().toLowerCase();
      return value === 'none' ? ' fill="none"' : ' fill="currentColor"';
    },
  );

  return svg;
}

/** 在 <svg> 起始标签之后插入 <title>，供无障碍名称与浏览器 tooltip 使用 */
function withTitle(svg: string, title: string): string {
  const safeTitle = escapeXml(title);
  return svg.replace(SVG_OPEN_TAG, (tag) => `${tag}<title>${safeTitle}</title>`);
}

export interface IconOptions {
  /** 为 true 且存在 filled 变体时优先使用 filled，否则回退到 rounded */
  filled?: boolean;
  /** 无障碍标题：有值时在 svg 内插入 <title> */
  title?: string;
}

/**
 * 取图标的 SVG 标记字符串；找不到时告警一次并返回空字符串。
 *
 * @param name kebab-case 图标名，如 'search'、'star'、'keyboard-arrow-down'
 */
export function iconMarkup(name: string, options: IconOptions = {}): string {
  const rounded = ICONS[`rounded-${name}`];
  const filled = ICONS[`filled-${name}`];
  const raw = (options.filled && filled) || rounded;

  if (!raw) {
    warnMissing(name);
    return '';
  }

  const svg = normalizeSvg(raw);
  return options.title ? withTitle(svg, options.title) : svg;
}

/**
 * 搜索引擎的品牌图标（来自 Simple Icons，CC0），按 `SearchEngineId` 命名。
 * 同样在构建期内联，颜色跟随 `currentColor`。
 */
const engineModules = import.meta.glob('../assets/engines/*.svg', {
  query: '?raw',
  import: 'default',
  eager: true,
});

const ENGINE_ICONS: Record<string, string> = Object.create(null) as Record<string, string>;

for (const [path, raw] of Object.entries(engineModules)) {
  if (typeof raw !== 'string') continue;
  const id = path.slice(path.lastIndexOf('/') + 1).replace(/\.svg$/i, '');
  // 去掉 <title>，避免悬停时冒出浏览器自带的提示
  ENGINE_ICONS[id] = normalizeSvg(raw.replace(/<title>[\s\S]*?<\/title>/gi, ''));
}

/** 取搜索引擎图标的 SVG 标记字符串；没有本地图标时回退到站点 favicon。 */
export function engineIconMarkup(id: string): string {
  const local = ENGINE_ICONS[id];
  if (local) return local;

  const favicon = SEARCH_ENGINES.find((engine) => engine.id === id)?.favicon;
  if (!favicon) return '';
  // 站点 favicon 直接以 <img> 交给 material 组件的 icon 插槽（innerHTML）。
  return `<img src="${favicon}" alt="" width="24" height="24" style="width:24px;height:24px;object-fit:contain;border-radius:4px" />`;
}
