<script lang="ts">
/**
 * AppIcon — 本地化的 Material Symbols 图标组件。
 *
 * 图标来源：@material-symbols/svg-400（weight 400）中逐个下载的 SVG，
 * 存放于 src/assets/icons/，构建期用 Vite 的 `?raw` 以字符串形式内联打包。
 * 因此运行时不依赖网络，也不会加载整套 Material Symbols 字体。
 *
 * 文件命名约定：
 *   rounded-<kebab-name>.svg  →  Rounded（默认）变体
 *   filled-<kebab-name>.svg   →  Filled 变体（仅 star / settings）
 *
 * 模块级（<script> 块）只执行一次：一次性 glob 导入、构建键映射、缺失告警去重；
 * <script setup> 里只保留与单个实例相关的 props / computed。
 *
 * 安全说明：v-html 的内容只可能来自下面 import.meta.glob 在构建期收集到的
 * 本地静态 SVG 文件，不接收任何用户输入，也不拼接触发运行时数据。
 */

interface Props {
  /** kebab-case 图标名，如 'search'、'star'、'keyboard-arrow-down' */
  name: string;
  /** 图标边长；数字按 px 处理，字符串原样使用（如 '1.5rem'、'100%'） */
  size?: number | string;
  /** 为 true 且存在 filled 变体时优先使用 filled，否则回退到 rounded */
  filled?: boolean;
  /** 无障碍标题：有值时渲染 <title> 并暴露 role="img" */
  title?: string;
}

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
    `[AppIcon] 找不到图标 "${name}"，已渲染空占位。` +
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
 * 1. 剥离根元素上的 width / height，尺寸完全交给外层 span 与 CSS；
 * 2. 保留 viewBox；
 * 3. 根元素没有 fill 时补上 fill="currentColor"，硬编码的颜色统一改为 currentColor
 *    （fill="none" 保留，避免破坏可能的描边图标）。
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
</script>

<script setup lang="ts">
import { computed } from 'vue';

const props = withDefaults(defineProps<Props>(), {
  size: 24,
  filled: false,
});

const markup = computed(() => {
  const rounded = ICONS[`rounded-${props.name}`];
  const filled = ICONS[`filled-${props.name}`];
  const raw = (props.filled && filled) || rounded;

  if (!raw) {
    warnMissing(props.name);
    return '';
  }

  const svg = normalizeSvg(raw);
  return props.title ? withTitle(svg, props.title) : svg;
});

/** 数字按 px；纯数字字符串也按 px；其余单位（rem / em / % 等）原样传递 */
const px = computed(() => {
  const size = props.size;
  if (typeof size === 'number') return `${size}px`;

  const trimmed = size.trim();
  return /^\d+(?:\.\d+)?$/.test(trimmed) ? `${trimmed}px` : trimmed;
});
</script>

<template>
  <span
    class="app-icon"
    :role="title ? 'img' : undefined"
    :aria-hidden="title ? undefined : 'true'"
    :aria-label="title || undefined"
    :style="{ width: px, height: px }"
    v-html="markup"
  ></span>
</template>

<style scoped>
.app-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
}

.app-icon :deep(svg) {
  width: 100%;
  height: 100%;
  display: block;
  fill: currentColor;
}
</style>
