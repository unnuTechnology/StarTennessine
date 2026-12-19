<script setup lang="ts">
import type { StarList } from '@/lib/types';

defineProps<{
  lists: StarList[];
  active: string;
  counts: Record<string, number>;
  total: number;
  /** 未配置 Token 时无法同步 Star 列表，用于展示提示。 */
  hasToken: boolean;
}>();

const emit = defineEmits<{ (event: 'select', slug: string): void }>();

/** 边栏始终以展开（expanded）模式显示，不再随窗口宽度切换成标签页。 */
function onNavChange(event: Event): void {
  const rail = event.currentTarget as HTMLElement & { selected: HTMLElement | null };
  const slug = rail.selected?.dataset.slug;
  if (slug) emit('select', slug);
}
</script>

<template>
  <div class="rail">
    <m3e-nav-rail class="rail__nav" mode="expanded" aria-label="Star 列表" @change="onNavChange">
      <m3e-nav-item :selected="active === 'all'" data-slug="all">
        <m3e-icon slot="icon" name="star" variant="rounded"></m3e-icon>
        <span class="rail__body">
          <span class="rail__label">全部 Star</span>
          <span class="rail__count">{{ total }}</span>
        </span>
      </m3e-nav-item>
      <m3e-nav-item
        v-for="list in lists"
        :key="list.slug"
        :selected="active === list.slug"
        :data-slug="list.slug"
        :title="list.description || list.name"
      >
        <m3e-icon slot="icon" name="bookmark" variant="rounded"></m3e-icon>
        <span class="rail__body">
          <span class="rail__label">{{ list.name }}</span>
          <span class="rail__count">{{ counts[list.slug] ?? 0 }}</span>
        </span>
      </m3e-nav-item>
    </m3e-nav-rail>

    <p v-if="!lists.length && !hasToken" class="rail__hint">填写 GitHub Token 后可以同步 Star 列表。</p>
  </div>
</template>

<style scoped>
.rail {
  /* 统一的内边距：导航容器 16px、列表项内部 16px、提示文字 16px。 */
  --rail-inline: 16px;
  --rail-item-inline: 16px;
  --rail-icon: 24px;
  --rail-gap: 4px;

  display: flex;
  flex: none;
  flex-direction: column;
  gap: 12px;
  width: 260px;
  /* 作为尺寸查询容器，让列表项里的文字区精确撑满整行，计数贴右对齐。 */
  container-type: inline-size;
}

.rail__nav {
  position: sticky;
  top: 24px;
  max-height: calc(100vh - 48px);
  overflow-y: auto;
  border-radius: var(--md-sys-shape-corner-extra-large);
  background-color: var(--md-sys-color-surface-container);
  --m3e-nav-rail-expanded-width: 260px;
  --m3e-nav-rail-inline-padding: var(--rail-inline);
  --m3e-nav-rail-top-space: var(--rail-inline);
  --m3e-nav-rail-bottom-space: var(--rail-inline);
  --m3e-nav-rail-expanded-item-height: 56px;
  --m3e-nav-item-shape: var(--md-sys-shape-corner-full);
}

/* m3e-nav-item 横向（expanded）模式默认 max-width: fit-content，会让胶囊只包住文字；
 * 这里放开，让它按 rail 的宽度撑满。 */
.rail__nav m3e-nav-item {
  width: 100%;
  max-width: none;
}

/* 列表项内容区：图标 24 + 间距 4 + 文字区，文字区按容器宽度算满，使激活指示器铺满整项。 */
.rail__body {
  display: flex;
  flex: 1 1 auto;
  align-items: center;
  gap: 8px;
  width: calc(
    100cqw - 2 * var(--rail-inline) - 2 * var(--rail-item-inline) - var(--rail-icon) -
      var(--rail-gap)
  );
  min-width: 0;
}

.rail__label {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  font-size: var(--md-sys-typescale-label-large-font-size);
  font-weight: 500;
  line-height: var(--md-sys-typescale-label-large-line-height);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rail__count {
  flex: none;
  font-family: var(--st-font-mono);
  font-size: var(--md-sys-typescale-label-small-font-size);
  font-weight: 500;
  line-height: var(--md-sys-typescale-label-small-line-height);
  opacity: 0.7;
}

.rail__hint {
  margin: 0 var(--rail-inline);
  font-size: var(--md-sys-typescale-body-medium-font-size);
  line-height: var(--md-sys-typescale-body-medium-line-height);
  color: var(--md-sys-color-on-surface-variant);
}

/* 窄窗口下边栏仍然展开，只是占满整行；此时不再吸顶，避免遮住内容。 */
@media (max-width: 900px) {
  .rail {
    width: 100%;
  }

  .rail__nav {
    position: static;
    max-height: none;
    --m3e-nav-rail-expanded-width: 100%;
  }
}
</style>
