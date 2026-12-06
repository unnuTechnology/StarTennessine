<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import AppIcon from '@/components/AppIcon.vue';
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
const menuOpen = ref(false);
const rootEl = ref<HTMLFormElement | null>(null);
const inputEl = ref<HTMLInputElement | null>(null);

const current = computed<SearchEngine>(() => getSearchEngine(props.engine));

function submit(): void {
  const keyword = query.value.trim();
  if (!keyword) {
    inputEl.value?.focus();
    return;
  }
  emit('search', keyword);
}

function toggleMenu(): void {
  menuOpen.value = !menuOpen.value;
}

function pick(id: SearchEngineId): void {
  emit('update:engine', id);
  menuOpen.value = false;
  inputEl.value?.focus();
}

function onDocumentPointerDown(event: PointerEvent): void {
  if (!menuOpen.value) return;
  if (rootEl.value && !rootEl.value.contains(event.target as Node)) menuOpen.value = false;
}

function onDocumentKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && menuOpen.value) menuOpen.value = false;
}

onMounted(() => {
  document.addEventListener('pointerdown', onDocumentPointerDown);
  document.addEventListener('keydown', onDocumentKeydown);
});

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocumentPointerDown);
  document.removeEventListener('keydown', onDocumentKeydown);
});

defineExpose({ focus: () => inputEl.value?.focus() });
</script>

<template>
  <form ref="rootEl" class="searchbar" role="search" @submit.prevent="submit">
    <div class="searchbar__engine">
      <button
        type="button"
        class="engine"
        aria-haspopup="listbox"
        :aria-expanded="menuOpen"
        :aria-label="`当前搜索引擎：${current.label}。点击切换`"
        @click="toggleMenu"
      >
        <span class="engine__lead md-state-layer">
          <AppIcon name="swap-vert" :size="24" />
          <span class="engine__label">{{ current.label }}</span>
        </span>
        <span class="engine__trail md-state-layer" aria-hidden="true">
          <AppIcon name="keyboard-arrow-down" :size="26" />
        </span>
      </button>

      <ul v-if="menuOpen" class="engine-menu" role="listbox" aria-label="搜索引擎">
        <li v-for="item in SEARCH_ENGINES" :key="item.id" role="option" :aria-selected="item.id === engine">
          <button type="button" class="engine-menu__item md-state-layer" @click="pick(item.id)">
            <span>{{ item.label }}</span>
            <AppIcon v-if="item.id === engine" name="check" :size="20" />
          </button>
        </li>
      </ul>
    </div>

    <input
      ref="inputEl"
      v-model="query"
      class="searchbar__input"
      type="search"
      inputmode="search"
      placeholder="搜索互联网……"
      autocomplete="off"
      autocapitalize="off"
      spellcheck="false"
      aria-label="搜索互联网"
    />

    <button type="submit" class="searchbar__submit md-state-layer">
      <AppIcon name="search" :size="24" />
      <span class="searchbar__submit-label">搜索</span>
    </button>
  </form>
</template>

<style scoped>
.searchbar {
  display: flex;
  align-items: center;
  gap: 16px;
  width: 100%;
  min-height: 86px;
  padding: 13px;
  border: 2px solid var(--st-search-border);
  border-radius: var(--md-sys-shape-corner-search);
  background-color: var(--st-search-bg);
  box-shadow: var(--st-search-shadow);
  transition:
    border-color var(--md-sys-motion-duration-short) var(--md-sys-motion-easing-emphasized),
    box-shadow var(--md-sys-motion-duration-medium) var(--md-sys-motion-easing-emphasized);
}

.searchbar:focus-within {
  border-color: var(--md-sys-color-primary);
}

.searchbar__engine {
  position: relative;
  flex: none;
}

.engine {
  display: flex;
  gap: 2px;
  height: 56px;
  color: var(--st-engine-on-bg);
}

.engine__lead,
.engine__trail {
  display: flex;
  align-items: center;
  height: 56px;
  background-color: var(--st-engine-bg);
  transition: background-color var(--md-sys-motion-duration-short)
    var(--md-sys-motion-easing-emphasized);
}

.engine__lead {
  gap: 8px;
  padding: 0 24px 0 20px;
  border-radius: 19px 4px 4px 19px;
  font-size: var(--md-sys-typescale-label-large-size);
  font-weight: 500;
  line-height: var(--md-sys-typescale-label-large-line-height);
  letter-spacing: 0.15px;
  white-space: nowrap;
}

.engine__trail {
  justify-content: center;
  width: 56px;
  border-radius: 4px 19px 19px 4px;
}

.engine:hover .engine__lead,
.engine:hover .engine__trail {
  background-color: var(--st-engine-hover);
}

.engine-menu {
  position: absolute;
  z-index: 20;
  top: calc(100% + 10px);
  left: 0;
  min-width: 220px;
  margin: 0;
  padding: 8px;
  list-style: none;
  border-radius: var(--md-sys-shape-corner-medium);
  background-color: var(--md-sys-color-surface-container-low);
  box-shadow:
    0 2px 6px rgba(0, 0, 0, 0.22),
    0 8px 24px rgba(0, 0, 0, 0.16);
}

.engine-menu__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  height: 48px;
  padding: 0 12px;
  border-radius: var(--md-sys-shape-corner-small);
  font-size: var(--md-sys-typescale-body-large-size);
  color: var(--md-sys-color-on-surface);
  text-align: left;
}

.searchbar__input {
  flex: 1 1 auto;
  min-width: 0;
  height: 56px;
  border: none;
  outline: none;
  background: transparent;
  font-size: 20px;
  color: var(--md-sys-color-on-surface);
}

.searchbar__input::placeholder {
  color: var(--md-sys-color-on-surface-variant);
  opacity: 0.75;
}

.searchbar__input::-webkit-search-cancel-button {
  cursor: pointer;
}

.searchbar__submit {
  display: flex;
  flex: none;
  align-items: center;
  gap: 8px;
  height: 56px;
  padding: 0 24px;
  border-radius: 19px;
  background-color: var(--md-sys-color-primary);
  color: var(--md-sys-color-on-primary);
  font-size: var(--md-sys-typescale-label-large-size);
  font-weight: 500;
  line-height: var(--md-sys-typescale-label-large-line-height);
  letter-spacing: 0.15px;
  white-space: nowrap;
}

@media (max-width: 720px) {
  .searchbar {
    gap: 8px;
    min-height: 70px;
    padding: 9px;
    border-radius: 24px;
  }

  .engine__lead {
    padding: 0 16px 0 12px;
  }

  .engine__lead,
  .engine__trail,
  .searchbar__input,
  .searchbar__submit {
    height: 48px;
  }

  .engine__trail {
    width: 44px;
  }

  .searchbar__input {
    font-size: 16px;
  }

  .searchbar__submit {
    padding: 0 16px;
  }

  .searchbar__submit-label {
    display: none;
  }
}
</style>
