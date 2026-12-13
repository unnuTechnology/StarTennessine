<script setup lang="ts">
/**
 * AppIcon — 在普通 HTML 里内联渲染一个本地图标。
 *
 * 图标字符串来自 `@/lib/icons`（构建期内联的本地 SVG）。
 * 需要把图标交给 material 组件的 `icon` / `leading-icon` 等属性时，
 * 直接使用 `iconMarkup()`，不必经过这个组件。
 */
import { computed } from 'vue';
import { iconMarkup } from '@/lib/icons';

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

const props = withDefaults(defineProps<Props>(), {
  size: 24,
  filled: false,
});

const markup = computed(() =>
  iconMarkup(props.name, { filled: props.filled, title: props.title }),
);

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
