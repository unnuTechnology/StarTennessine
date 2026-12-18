<script setup lang="ts">
import { useMediaQuery } from '@/composables/useMediaQuery';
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

/** 窄屏下导航栏只能竖排，改用可横向滚动的标签页。 */
const compact = useMediaQuery('(max-width: 900px)');

function onNavChange(event: Event): void {
  const rail = event.currentTarget as HTMLElement & { selected: HTMLElement | null };
  const slug = rail.selected?.dataset.slug;
  if (slug) emit('select', slug);
}

function onTabsChange(event: Event): void {
  const tabs = event.currentTarget as HTMLElement & { selectedTab: HTMLElement | null };
  const slug = tabs.selectedTab?.dataset.slug;
  if (slug) emit('select', slug);
}
</script>

<template>
  <div class="rail">
    <m3e-tabs
      v-if="compact"
      class="rail__tabs"
      stretch
      aria-label="Star 列表"
      @change="onTabsChange"
    >
      <m3e-tab :selected="active === 'all'" data-slug="all">
        <m3e-icon slot="icon" name="star" variant="rounded"></m3e-icon>
        全部 Star
        <span class="rail__count">{{ total }}</span>
      </m3e-tab>
      <m3e-tab
        v-for="list in lists"
        :key="list.slug"
        :selected="active === list.slug"
        :data-slug="list.slug"
      >
        <m3e-icon slot="icon" name="star" variant="rounded"></m3e-icon>
        {{ list.name }}
        <span class="rail__count">{{ counts[list.slug] ?? 0 }}</span>
      </m3e-tab>
    </m3e-tabs>

    <m3e-nav-rail
      v-else
      class="rail__nav"
      mode="expanded"
      aria-label="Star 列表"
      @change="onNavChange"
    >
      <m3e-nav-item :selected="active === 'all'" data-slug="all">
        <m3e-icon slot="icon" name="star" variant="rounded"></m3e-icon>
        <span class="rail__label">全部 Star</span>
        <span class="rail__count">{{ total }}</span>
      </m3e-nav-item>
      <m3e-nav-item
        v-for="list in lists"
        :key="list.slug"
        :selected="active === list.slug"
        :data-slug="list.slug"
        :title="list.description || list.name"
      >
        <m3e-icon slot="icon" name="star" variant="rounded"></m3e-icon>
        <span class="rail__label">{{ list.name }}</span>
        <span class="rail__count">{{ counts[list.slug] ?? 0 }}</span>
      </m3e-nav-item>
    </m3e-nav-rail>

    <p v-if="!lists.length && !hasToken" class="rail__hint">填写 GitHub Token 后可以同步 Star 列表。</p>
  </div>
</template>

<style scoped>
.rail {
  display: flex;
  flex: none;
  flex-direction: column;
  gap: 12px;
  width: 260px;
}

.rail__nav {
  position: sticky;
  top: 24px;
  max-height: calc(100vh - 48px);
  overflow-y: auto;
  border-radius: var(--md-sys-shape-corner-extra-large);
  background-color: var(--md-sys-color-surface-container);
  --m3e-nav-rail-expanded-width: 260px;
}

/* m3e-nav-item 在横向（expanded）模式下默认 max-width: fit-content，会让胶囊只包住文字；
 * 这里放开，让它按 rail 的宽度撑满。 */
.rail__nav m3e-nav-item {
  width: 100%;
  max-width: none;
}

.rail__label {
  flex: 1 1 auto;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rail__count {
  flex: none;
  margin-inline-start: 8px;
  font-family: var(--st-font-mono);
  font-size: var(--md-sys-typescale-label-small-size);
  font-weight: 500;
  opacity: 0.7;
}

.rail__hint {
  margin: 0 16px;
  font-size: var(--md-sys-typescale-body-medium-size);
  line-height: var(--md-sys-typescale-body-medium-line-height);
  color: var(--md-sys-color-on-surface-variant);
}

@media (max-width: 900px) {
  .rail {
    width: 100%;
  }

  .rail__hint {
    margin: 0 4px;
  }
}
</style>
