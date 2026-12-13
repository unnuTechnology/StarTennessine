<script setup lang="ts">
import { MNavigationRail, MNavigationRailItem, MTab, MTabs } from 'material/vue';
import { iconMarkup } from '@/lib/icons';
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

const starIcon = iconMarkup('star');
const starFilledIcon = iconMarkup('star', { filled: true });

function onChange(event: CustomEvent<{ value: string | null }>): void {
  if (event.detail.value) emit('select', event.detail.value);
}
</script>

<template>
  <div class="rail">
    <MTabs
      v-if="compact"
      class="rail__tabs"
      :model-value="active"
      aria-label="Star 列表"
      @change="onChange"
    >
      <MTab value="all" label="全部 Star" :icon="starIcon" :badge="String(total)" />
      <MTab
        v-for="list in lists"
        :key="list.slug"
        :value="list.slug"
        :label="list.name"
        :icon="starIcon"
        :badge="String(counts[list.slug] ?? 0)"
      />
    </MTabs>

    <MNavigationRail
      v-else
      class="rail__nav"
      :model-value="active"
      expanded
      no-toggle
      :expanded-width="260"
      aria-label="Star 列表"
      @change="onChange"
    >
      <MNavigationRailItem
        value="all"
        label="全部 Star"
        :icon="starIcon"
        :selected-icon="starFilledIcon"
        :badge="String(total)"
      />
      <MNavigationRailItem
        v-for="list in lists"
        :key="list.slug"
        :value="list.slug"
        :label="list.name"
        :icon="starIcon"
        :selected-icon="starFilledIcon"
        :badge="String(counts[list.slug] ?? 0)"
      />
    </MNavigationRail>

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
  background-color: var(--mtrl-sys-color-surface-container);
}

/* 数量只是计数，不需要徽标的强调色 */
.rail__nav::part(badge) {
  background-color: transparent;
  color: var(--mtrl-sys-color-on-surface-variant);
  font-family: var(--st-font-mono);
}

.rail__hint {
  margin: 0 16px;
  font-size: var(--md-sys-typescale-body-medium-size);
  line-height: var(--md-sys-typescale-body-medium-line-height);
  color: var(--mtrl-sys-color-on-surface-variant);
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
