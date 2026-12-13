<script setup lang="ts">
import { computed, ref } from 'vue';
import { MIconButton, MMenu, MMenuItem, MSearch, type Exposed } from 'material/vue';
import type { SearchElement } from 'material/elements';
import { engineIconMarkup, iconMarkup } from '@/lib/icons';
import {
  SEARCH_ENGINES,
  getSearchEngine,
  type SearchEngine,
  type SearchEngineId,
} from '@/lib/types';

const props = defineProps<{ engine: SearchEngineId }>();

const emit = defineEmits<{
  (event: 'update:engine', id: SearchEngineId): void;
  (event: 'search', query: string): void;
}>();

const query = ref('');
const search = ref<(InstanceType<typeof MSearch> & Exposed<SearchElement>) | null>(null);

const current = computed<SearchEngine>(() => getSearchEngine(props.engine));

const searchIcon = iconMarkup('search');
const engineIcon = computed(() => engineIconMarkup(props.engine));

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

function onSelect(event: CustomEvent<{ value: string | null }>): void {
  const id = event.detail.value;
  if (id && SEARCH_ENGINES.some((item) => item.id === id)) {
    emit('update:engine', id as SearchEngineId);
  }
  focus();
}

defineExpose({ focus });
</script>

<template>
  <div class="searchbar" role="search">
    <MIconButton
      id="searchbar-engine"
      class="searchbar__engine"
      variant="tonal"
      size="m"
      :icon="engineIcon"
      :aria-label="`当前搜索引擎：${current.label}，点击切换`"
    />
    <MMenu default-anchor="searchbar-engine" position="bottom-start" @select="onSelect">
      <MMenuItem
        v-for="item in SEARCH_ENGINES"
        :key="item.id"
        :value="item.id"
        :label="item.label"
        :icon="engineIconMarkup(item.id)"
      />
    </MMenu>

    <MSearch
      ref="search"
      v-model="query"
      class="searchbar__field"
      full-width
      no-expand-on-focus
      placeholder="搜索互联网……"
      aria-label="搜索互联网"
      @change="onChange"
    />

    <MIconButton
      class="searchbar__submit"
      variant="filled"
      size="m"
      :icon="searchIcon"
      aria-label="搜索"
      @click="submit()"
    />
  </div>
</template>

<style scoped>
.searchbar {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
}

/* 引擎按钮与搜索按钮等宽、等边距，中间的搜索框因此始终水平居中 */
.searchbar__engine,
.searchbar__submit {
  flex: 0 0 auto;
  width: var(--st-searchbar-button, 56px);
  min-width: 0;
}

.searchbar__field {
  flex: 1 1 auto;
  min-width: 0;
}

@media (max-width: 560px) {
  .searchbar {
    gap: 8px;
  }

  .searchbar__engine,
  .searchbar__submit {
    width: 48px;
  }
}
</style>
