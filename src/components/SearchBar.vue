<script setup lang="ts">
import { computed, ref } from 'vue';
import { MSearch, type Exposed } from 'material/vue';
import type { SearchElement } from 'material/elements';
import { iconMarkup } from '@/lib/icons';
import { getSearchEngine, type SearchEngineId } from '@/lib/types';

const props = defineProps<{ engine: SearchEngineId }>();

const emit = defineEmits<{
  (event: 'search', query: string): void;
}>();

const query = ref('');
const search = ref<(InstanceType<typeof MSearch> & Exposed<SearchElement>) | null>(null);

const searchIcon = iconMarkup('search');
/** 未输入时提示「使用（引擎名）搜索」；搜索引擎只在设置里配置。 */
const placeholder = computed(() => `使用${getSearchEngine(props.engine).label}搜索`);

function focus(): void {
  search.value?.element?.focus();
}

function submit(value: string = query.value): void {
  const keyword = value.trim();
  if (!keyword) {
    focus();
    return;
  }
  emit('search', keyword);
}

/** MSearch 在按下 Enter 时派发 change（内部即 submit），不会触发表单提交。 */
function onChange(event: CustomEvent<{ value: string }>): void {
  submit(event.detail.value);
}

/**
 * 搜索栏自带的左侧图标按钮就是「搜索」按钮：把它当作触发搜索的入口。
 * 点击事件来自 shadow DOM，用 composedPath 判断是否落在左侧图标上。
 */
function onFieldClick(event: MouseEvent): void {
  const hitLeading = event
    .composedPath()
    .some((node) => node instanceof HTMLElement && node.classList.contains('mtrl-search__leading-icon'));
  if (hitLeading) submit();
}

defineExpose({ focus });
</script>

<template>
  <div class="searchbar" role="search">
    <MSearch
      ref="search"
      v-model="query"
      class="searchbar__field"
      full-width
      no-expand-on-focus
      :leading-icon="searchIcon"
      :placeholder="placeholder"
      :aria-label="placeholder"
      @change="onChange"
      @click="onFieldClick"
    />
  </div>
</template>

<style scoped>
.searchbar {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
}

.searchbar__field {
  flex: 1 1 auto;
  min-width: 0;
}
</style>
