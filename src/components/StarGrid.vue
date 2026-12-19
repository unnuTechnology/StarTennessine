<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import RepoCard from '@/components/RepoCard.vue';
import { formatDateTime, formatRelativeTime, splitKeywords } from '@/lib/format';
import type { SyncMode, SyncProgress } from '@/lib/sync';
import type { SortKey, StarList, StarredRepo, SyncSource } from '@/lib/types';

const props = defineProps<{
  repos: StarredRepo[];
  lists: StarList[];
  activeList: string;
  sort: SortKey;
  loading: boolean;
  /** 是否已在设置中填写 GitHub 用户名。 */
  configured: boolean;
  hasToken: boolean;
  lastSyncAt: string | null;
  source: SyncSource | null;
  syncing: boolean;
  progress: SyncProgress | null;
  error: string | null;
}>();

const emit = defineEmits<{
  (event: 'update:activeList', slug: string): void;
  (event: 'update:sort', sort: SortKey): void;
  (event: 'open-settings'): void;
  (event: 'sync', mode: SyncMode): void;
  (event: 'cancel'): void;
}>();

const PAGE_SIZE = 60;

type ControlPanel = 'search' | 'sort';

const sortOptions: { value: SortKey; label: string }[] = [
  { value: 'starred', label: '按 Star 时间' },
  { value: 'stars', label: '按 Star 数' },
  { value: 'updated', label: '按最近更新' },
];

const query = ref('');
const openPanel = ref<ControlPanel | null>(null);
const searchInput = ref<HTMLInputElement | null>(null);
const sortSelect = ref<HTMLElement | null>(null);
const searchToggle = ref<HTMLElement | null>(null);
const sortToggle = ref<HTMLElement | null>(null);
const visibleCount = ref(PAGE_SIZE);
const sentinel = ref<HTMLElement | null>(null);
let observer: IntersectionObserver | null = null;

const keywords = computed(() => splitKeywords(query.value));

function matches(repo: StarredRepo, keyword: string): boolean {
  return (
    repo.nameWithOwner.toLowerCase().includes(keyword) ||
    (repo.description?.toLowerCase().includes(keyword) ?? false) ||
    (repo.language?.toLowerCase().includes(keyword) ?? false) ||
    repo.owner.toLowerCase().includes(keyword) ||
    repo.topics.some((topic) => topic.toLowerCase().includes(keyword))
  );
}

function compare(a: StarredRepo, b: StarredRepo): number {
  if (props.sort === 'stars') return b.stargazerCount - a.stargazerCount;
  if (props.sort === 'updated') {
    const left = new Date(a.updatedAt ?? a.pushedAt ?? a.starredAt).getTime();
    const right = new Date(b.updatedAt ?? b.pushedAt ?? b.starredAt).getTime();
    return right - left;
  }
  return new Date(b.starredAt).getTime() - new Date(a.starredAt).getTime();
}

const filtered = computed(() => {
  const inList =
    props.activeList === 'all'
      ? props.repos
      : props.repos.filter((repo) => repo.listSlugs.includes(props.activeList));
  const searched = keywords.value.length
    ? inList.filter((repo) => keywords.value.every((keyword) => matches(repo, keyword)))
    : inList;
  return [...searched].sort(compare);
});

const visible = computed(() => filtered.value.slice(0, visibleCount.value));
const hasMore = computed(() => visible.value.length < filtered.value.length);

const activeListName = computed(() => {
  if (props.activeList === 'all') return '全部 Star';
  return props.lists.find((list) => list.slug === props.activeList)?.name ?? '全部 Star';
});

const syncMessage = computed(() => props.progress?.message ?? '正在同步……');
const sortLabel = computed(
  () => sortOptions.find((option) => option.value === props.sort)?.label ?? sortOptions[0]?.label ?? '',
);
const progressPercent = computed(() => {
  const current = props.progress;
  if (!current?.total) return null;
  return Math.min(100, Math.round((current.fetched / current.total) * 100));
});

watch([query, () => props.activeList, () => props.sort, () => props.repos], () => {
  visibleCount.value = PAGE_SIZE;
});

function loadMore(): void {
  if (hasMore.value) visibleCount.value += PAGE_SIZE;
}

function clearFilters(): void {
  query.value = '';
  if (props.activeList !== 'all') emit('update:activeList', 'all');
}

function onSortChange(event: Event): void {
  const select = event.currentTarget as HTMLElement & { value: string | readonly string[] | null };
  const value = Array.isArray(select.value) ? select.value[0] : select.value;
  if (value === 'starred' || value === 'stars' || value === 'updated') {
    emit('update:sort', value);
    void closePanel('sort');
  }
}

function focusToggle(panel: ControlPanel): void {
  (panel === 'search' ? searchToggle.value : sortToggle.value)?.focus();
}

async function togglePanel(panel: ControlPanel): Promise<void> {
  if (openPanel.value === panel) {
    openPanel.value = null;
    await nextTick();
    focusToggle(panel);
    return;
  }

  openPanel.value = panel;
  await nextTick();
  if (panel === 'search') searchInput.value?.focus();
  else sortSelect.value?.focus();
}

async function closePanel(panel: ControlPanel): Promise<void> {
  if (openPanel.value !== panel) return;
  openPanel.value = null;
  await nextTick();
  focusToggle(panel);
}

onMounted(() => {
  if (typeof IntersectionObserver === 'undefined') return;
  observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) loadMore();
    },
    { rootMargin: '600px 0px' },
  );
  if (sentinel.value) observer.observe(sentinel.value);
});

onBeforeUnmount(() => {
  observer?.disconnect();
});
</script>

<template>
  <section class="starlist" aria-label="Star 仓库">
    <header class="starlist__header">
      <div class="starlist__title">
        <h2>{{ activeListName }}</h2>
        <p class="starlist__meta">
          <template v-if="repos.length">
            显示 {{ filtered.length }} / 共 {{ repos.length }} 个 Star
            <span v-if="lastSyncAt"> · 同步于 {{ formatRelativeTime(lastSyncAt) }}</span>
          </template>
          <template v-else>尚未同步任何仓库</template>
        </p>
      </div>

      <div class="starlist__controls">
        <m3e-icon-button
          id="starlist-search-toggle"
          ref="searchToggle"
          :variant="openPanel === 'search' ? 'filled' : query ? 'tonal' : 'standard'"
          :aria-label="query ? '搜索仓库（已输入关键词）' : '搜索仓库'"
          aria-controls="starlist-search-panel"
          :aria-expanded="openPanel === 'search' ? 'true' : 'false'"
          @click="togglePanel('search')"
        >
          <m3e-icon name="search" variant="rounded"></m3e-icon>
        </m3e-icon-button>
        <m3e-tooltip for="starlist-search-toggle">
          {{ query ? '搜索仓库（已输入关键词）' : '搜索仓库' }}
        </m3e-tooltip>

        <m3e-icon-button
          id="starlist-sort-toggle"
          ref="sortToggle"
          :variant="openPanel === 'sort' ? 'filled' : sort !== 'starred' ? 'tonal' : 'standard'"
          :aria-label="`排序方式：${sortLabel}`"
          aria-controls="starlist-sort-panel"
          :aria-expanded="openPanel === 'sort' ? 'true' : 'false'"
          @click="togglePanel('sort')"
        >
          <m3e-icon name="sort" variant="rounded"></m3e-icon>
        </m3e-icon-button>
        <m3e-tooltip for="starlist-sort-toggle">排序方式：{{ sortLabel }}</m3e-tooltip>
      </div>

      <Transition name="starlist-panel">
        <div v-show="openPanel !== null" class="starlist__panel">
          <m3e-form-field
            v-show="openPanel === 'search'"
            id="starlist-search-panel"
            class="starlist__search"
            variant="outlined"
          >
            <label slot="label" for="starlist-search">搜索仓库、作者、语言……</label>
            <m3e-icon slot="prefix" name="search" variant="rounded"></m3e-icon>
            <input
              id="starlist-search"
              ref="searchInput"
              v-model="query"
              type="search"
              autocomplete="off"
              spellcheck="false"
              @keydown.esc="closePanel('search')"
            />
            <m3e-icon-button
              v-if="query"
              slot="suffix"
              size="small"
              aria-label="清除搜索"
              @click="query = ''"
            >
              <m3e-icon name="close" variant="rounded"></m3e-icon>
            </m3e-icon-button>
          </m3e-form-field>

          <m3e-form-field
            v-show="openPanel === 'sort'"
            id="starlist-sort-panel"
            class="starlist__sort"
            variant="outlined"
          >
            <label slot="label" for="starlist-sort">排序方式</label>
            <m3e-select id="starlist-sort" ref="sortSelect" :value="sort" @change="onSortChange">
              <m3e-option v-for="option in sortOptions" :key="option.value" :value="option.value">
                {{ option.label }}
              </m3e-option>
            </m3e-select>
          </m3e-form-field>
        </div>
      </Transition>
    </header>

    <m3e-card v-if="syncing" class="banner" variant="filled" role="status" aria-live="polite">
      <div class="banner__content">
        <div class="banner__row">
          <m3e-icon name="sync" variant="rounded" class="is-spinning"></m3e-icon>
          <span class="banner__text">{{ syncMessage }}</span>
          <m3e-button variant="text" size="small" @click="emit('cancel')">取消</m3e-button>
        </div>
        <m3e-linear-progress-indicator
          variant="wavy"
          :value="progressPercent ?? 0"
          :max="100"
          :mode="progressPercent === null ? 'indeterminate' : 'determinate'"
          aria-label="同步进度"
        ></m3e-linear-progress-indicator>
      </div>
    </m3e-card>

    <m3e-card v-else-if="error" class="banner banner--error" variant="filled" role="alert">
      <div class="banner__content">
        <div class="banner__row">
          <m3e-icon name="error" variant="rounded"></m3e-icon>
          <span class="banner__text">{{ error }}</span>
          <m3e-button variant="text" size="small" @click="emit('sync', 'full')">重试</m3e-button>
          <m3e-button variant="text" size="small" @click="emit('open-settings')">设置</m3e-button>
        </div>
      </div>
    </m3e-card>

    <div v-if="loading && !repos.length" class="starlist__loading">
      <m3e-loading-indicator
        variant="contained"
        synchronized
        aria-label="正在读取本地 Star 数据"
      ></m3e-loading-indicator>
      <p>正在读取本地数据……</p>
    </div>

    <div v-else-if="!configured" class="empty">
      <span class="empty__badge" aria-hidden="true">
        <m3e-shape class="empty__shape" name="soft-burst"></m3e-shape>
        <m3e-icon name="person" variant="rounded"></m3e-icon>
      </span>
      <h3>先指定一个 GitHub 账号</h3>
      <p>在设置中填写用户名，星鿬会把该账号的 Star 仓库同步到本地并展示在这里。</p>
      <m3e-button variant="filled" size="medium" @click="emit('open-settings')">打开设置</m3e-button>
    </div>

    <div v-else-if="!repos.length" class="empty">
      <span class="empty__badge" aria-hidden="true">
        <m3e-shape class="empty__shape" name="soft-burst"></m3e-shape>
        <m3e-icon name="cloud_download" variant="rounded"></m3e-icon>
      </span>
      <h3>本地还没有 Star 数据</h3>
      <p>
        点击下方按钮从 GitHub 同步
        <template v-if="!hasToken">
          。当前未配置 Token，将使用匿名 REST 接口（限流 60 次/小时，且无法读取 Star 列表）
        </template>
        。
      </p>
      <m3e-button variant="filled" size="medium" :disabled="syncing" @click="emit('sync', 'full')">
        <m3e-icon slot="icon" name="sync" variant="rounded"></m3e-icon>
        开始同步
      </m3e-button>
    </div>

    <div v-else-if="!filtered.length" class="empty">
      <span class="empty__badge" aria-hidden="true">
        <m3e-shape class="empty__shape" name="soft-burst"></m3e-shape>
        <m3e-icon name="search_off" variant="rounded"></m3e-icon>
      </span>
      <h3>没有匹配的仓库</h3>
      <p>当前列表或关键词下没有找到结果，可以换个关键词或切回「全部 Star」。</p>
      <m3e-button variant="tonal" size="medium" @click="clearFilters">清除筛选</m3e-button>
    </div>

    <template v-else>
      <div class="grid">
        <RepoCard v-for="repo in visible" :key="repo.id" :repo="repo" :query="query" />
      </div>
      <div ref="sentinel" class="grid__sentinel" aria-hidden="true"></div>
      <p v-if="hasMore" class="starlist__more">
        <m3e-button variant="text" size="medium" @click="loadMore">
          继续加载（剩余 {{ filtered.length - visible.length }} 个）
        </m3e-button>
      </p>
      <p v-else-if="repos.length" class="starlist__end">
        已展示全部 {{ filtered.length }} 个仓库
        <span v-if="source"> · 数据来源：{{ source === 'graphql' ? 'GraphQL API' : 'REST API（匿名）' }}</span>
        <span v-if="lastSyncAt"> · {{ formatDateTime(lastSyncAt) }}</span>
      </p>
    </template>
  </section>
</template>

<style scoped>
.starlist {
  flex: 1 1 auto;
  min-width: 0;
}

.starlist__header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
}

.starlist__title h2 {
  font-size: var(--md-sys-typescale-title-large-font-size);
  font-weight: 600;
  line-height: var(--md-sys-typescale-title-large-line-height);
  letter-spacing: -0.1px;
  color: var(--md-sys-color-on-surface);
}

.starlist__meta {
  margin-top: 2px;
  font-size: var(--md-sys-typescale-body-medium-font-size);
  line-height: var(--md-sys-typescale-body-medium-line-height);
  color: var(--md-sys-color-on-surface-variant);
}

.starlist__controls {
  display: flex;
  align-items: center;
  gap: 4px;
}

.starlist__panel {
  display: flex;
  flex: 1 1 100%;
  flex-wrap: wrap;
  gap: 12px;
}

.starlist__search {
  flex: 1 1 320px;
  max-width: 480px;
  min-width: 220px;
}

.starlist__sort {
  flex: 0 1 260px;
  min-width: 200px;
}

.starlist-panel-enter-active,
.starlist-panel-leave-active {
  transition:
    opacity var(--md-sys-motion-duration-short-3) var(--md-sys-motion-easing-emphasized),
    transform var(--md-sys-motion-duration-short-3) var(--md-sys-motion-easing-emphasized);
}

.starlist-panel-enter-from,
.starlist-panel-leave-to {
  opacity: 0;
  transform: translateY(-6px) scale(0.98);
}

.banner {
  margin-bottom: 20px;
  --m3e-card-shape: var(--st-shape-group);
  --m3e-filled-card-container-color: var(--md-sys-color-secondary-container);
  --m3e-filled-card-text-color: var(--md-sys-color-on-secondary-container);
}

.banner--error {
  --m3e-filled-card-container-color: var(--md-sys-color-error-container);
  --m3e-filled-card-text-color: var(--md-sys-color-on-error-container);
}

.banner__content {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px 16px;
}

.banner__row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.banner__text {
  flex: 1 1 auto;
  min-width: 0;
  font-size: var(--md-sys-typescale-body-medium-font-size);
  line-height: var(--md-sys-typescale-body-medium-line-height);
}

.starlist__loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
  padding: 72px 24px;
  color: var(--md-sys-color-on-surface-variant);
  font-size: var(--md-sys-typescale-body-medium-font-size);
  line-height: var(--md-sys-typescale-body-medium-line-height);
}

.starlist__loading m3e-loading-indicator {
  --m3e-loading-indicator-container-size: 56px;
  --m3e-loading-indicator-contained-container-color: var(--md-sys-color-secondary-container);
  --m3e-loading-indicator-contained-active-indicator-color: var(--md-sys-color-primary);
}

/* 瀑布流：各列高度独立，卡片不再按行对齐 */
.grid {
  column-width: 280px;
  column-gap: 16px;
}

.grid > * {
  break-inside: avoid;
  margin-bottom: 16px;
}

.grid__sentinel {
  height: 1px;
}

/* 空状态不再是一整块描边大卡片，而是留白 + 一枚 Expressive 形状徽章。 */
.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 64px 24px 72px;
  color: var(--md-sys-color-on-surface-variant);
  text-align: center;
}

.empty__badge {
  position: relative;
  display: grid;
  place-items: center;
  width: 96px;
  height: 96px;
  margin-bottom: 8px;
}

.empty__shape {
  position: absolute;
  inset: 0;
  --m3e-shape-size: 96px;
  --m3e-shape-container-color: var(--md-sys-color-primary-container);
}

.empty__badge m3e-icon {
  position: relative;
  --m3e-icon-size: 40px;
  color: var(--md-sys-color-on-primary-container);
}

.empty h3 {
  font-size: var(--md-sys-typescale-title-large-font-size);
  font-weight: 500;
  line-height: var(--md-sys-typescale-title-large-line-height);
  color: var(--md-sys-color-on-surface);
}

.empty p {
  max-width: 46ch;
  font-size: var(--md-sys-typescale-body-medium-font-size);
  line-height: var(--md-sys-typescale-body-medium-line-height);
}

.empty m3e-button {
  margin-top: 8px;
}

.starlist__more,
.starlist__end {
  margin-top: 20px;
  font-size: var(--md-sys-typescale-body-medium-font-size);
  color: var(--md-sys-color-on-surface-variant);
  text-align: center;
}

.is-spinning {
  animation: starlist-spin 900ms linear infinite;
}

@keyframes starlist-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .is-spinning {
    animation: none;
  }

  .starlist-panel-enter-active,
  .starlist-panel-leave-active {
    transition: none;
  }
}

@media (max-width: 720px) {
  .starlist__panel {
    flex-direction: column;
  }

  .starlist__search {
    flex: 1 1 auto;
    width: 100%;
    max-width: none;
  }

  .starlist__sort {
    flex: 1 1 auto;
    width: 100%;
  }
}
</style>
