<script setup lang="ts">
import AppIcon from '@/components/AppIcon.vue';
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
</script>

<template>
  <nav class="rail" aria-label="Star 列表">
    <button
      type="button"
      class="rail__item md-state-layer"
      :class="{ 'is-active': active === 'all' }"
      :aria-current="active === 'all' ? 'true' : undefined"
      @click="emit('select', 'all')"
    >
      <AppIcon name="star" :filled="active === 'all'" :size="24" />
      <span class="rail__label">全部 Star</span>
      <span class="rail__count">{{ total }}</span>
    </button>

    <button
      v-for="list in lists"
      :key="list.slug"
      type="button"
      class="rail__item md-state-layer"
      :class="{ 'is-active': active === list.slug }"
      :aria-current="active === list.slug ? 'true' : undefined"
      :title="list.description || list.name"
      @click="emit('select', list.slug)"
    >
      <AppIcon name="star" :filled="active === list.slug" :size="24" />
      <span class="rail__label">{{ list.name }}</span>
      <span class="rail__count">{{ counts[list.slug] ?? 0 }}</span>
    </button>

    <p v-if="!lists.length && !hasToken" class="rail__hint">
      填写 GitHub Token 后可以同步 Star 列表。
    </p>
  </nav>
</template>

<style scoped>
.rail {
  display: flex;
  flex: none;
  flex-direction: column;
  gap: 2px;
  width: 220px;
  max-height: calc(100vh - 48px);
  padding: 20px;
  overflow-y: auto;
  border-radius: var(--md-sys-shape-corner-search);
  background-color: var(--md-sys-color-surface-container);
  position: sticky;
  top: 24px;
}

.rail__item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  height: 56px;
  padding: 0 16px;
  border-radius: var(--md-sys-shape-corner-full);
  color: var(--md-sys-color-on-surface-variant);
  font-size: var(--md-sys-typescale-label-large-size);
  font-weight: 500;
  line-height: var(--md-sys-typescale-label-large-line-height);
  letter-spacing: 0.1px;
  text-align: left;
  transition: background-color var(--md-sys-motion-duration-short)
    var(--md-sys-motion-easing-emphasized);
}

.rail__item.is-active {
  background-color: var(--md-sys-color-secondary-container);
  color: var(--md-sys-color-on-secondary-container);
}

.rail__label {
  flex: 1 1 auto;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.rail__count {
  flex: none;
  font-family: var(--st-font-mono);
  font-size: var(--md-sys-typescale-label-small-size);
  font-weight: 500;
  opacity: 0.7;
}

.rail__hint {
  margin: 12px 16px 0;
  font-size: var(--md-sys-typescale-body-medium-size);
  line-height: var(--md-sys-typescale-body-medium-line-height);
  color: var(--md-sys-color-on-surface-variant);
}

@media (max-width: 900px) {
  .rail {
    flex-direction: row;
    gap: 8px;
    width: 100%;
    max-height: none;
    padding: 12px;
    overflow-x: auto;
    overflow-y: hidden;
    border-radius: var(--md-sys-shape-corner-extra-large);
    position: static;
  }

  .rail__item {
    flex: none;
    width: auto;
    height: 48px;
    padding: 0 14px;
  }

  .rail__hint {
    flex: none;
    margin: 0 12px;
    align-self: center;
    white-space: nowrap;
  }
}
</style>
