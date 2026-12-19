<script setup lang="ts">
import { computed, ref } from 'vue';
import { getSearchEngine, type SearchEngineId } from '@/lib/types';

const props = defineProps<{ engine: SearchEngineId }>();

const emit = defineEmits<{
  (event: 'search', query: string): void;
}>();

const query = ref('');
const input = ref<HTMLInputElement | null>(null);

/** 未输入时提示「使用（引擎名）搜索」；搜索引擎只在设置里配置。 */
const placeholder = computed(() => `使用${getSearchEngine(props.engine).label}搜索`);

function focus(): void {
  input.value?.focus();
}

function submit(): void {
  const keyword = query.value.trim();
  if (!keyword) {
    focus();
    return;
  }
  emit('search', keyword);
}

defineExpose({ focus });
</script>

<template>
  <div class="searchbar" role="search">
    <m3e-search-bar class="searchbar__field" clearable clear-label="清除搜索" @clear="query = ''">
      <m3e-icon-button slot="leading" variant="standard" aria-label="搜索" @click="submit">
        <m3e-icon name="search" variant="rounded"></m3e-icon>
      </m3e-icon-button>
      <input
        ref="input"
        v-model="query"
        slot="input"
        type="search"
        :placeholder="placeholder"
        :aria-label="placeholder"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        @keydown.enter.prevent="submit"
      />
    </m3e-search-bar>
  </div>
</template>

<style scoped>
.searchbar {
  display: flex;
  align-items: center;
  width: 100%;
}

/* 与一言同宽：铺满内容列，不再限制在 720px；圆角与搜索框胶囊一致，焦点环包住整个搜索框。 */
.searchbar__field {
  flex: 1 1 auto;
  min-width: 0;
  width: 100%;
  border-radius: var(--md-sys-shape-corner-full);
  transition: box-shadow var(--md-sys-motion-duration-short-3) var(--md-sys-motion-easing-emphasized);
}

.searchbar__field:focus-within {
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--md-sys-color-primary) 32%, transparent);
}

.searchbar__field m3e-icon {
  color: var(--md-sys-color-primary);
}

/* 焦点由外层搜索框统一呈现，输入框本身不再画第二圈轮廓。 */
.searchbar__field input:focus-visible {
  outline: none;
}

@media (prefers-reduced-motion: reduce) {
  .searchbar__field {
    transition: none;
  }
}
</style>
