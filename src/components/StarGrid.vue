<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import {
  MButton,
  MCard,
  MIconButton,
  MLoadingIndicator,
  MMenu,
  MMenuItem,
  MProgress,
  MSelect,
  MSelectOption,
  MTextField,
} from 'material/vue';
import AppIcon from '@/components/AppIcon.vue';
import RepoCard from '@/components/RepoCard.vue';
import { useMediaQuery } from '@/composables/useMediaQuery';
import { formatDateTime, formatRelativeTime, splitKeywords } from '@/lib/format';
import { iconMarkup } from '@/lib/icons';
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

const query = ref('');
const visibleCount = ref(PAGE_SIZE);
const sentinel = ref<HTMLElement | null>(null);
let observer: IntersectionObserver | null = null;

const searchIcon = iconMarkup('search');
const closeIcon = iconMarkup('close');
const syncIcon = iconMarkup('sync');
const sortIcon = iconMarkup('sort');

/** 窄屏下把搜索与排序收成两个图标按钮，按下再展开。 */
const compact = useMediaQuery('(max-width: 720px)');
const mobileSearchOpen = ref(false);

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

function toggleMobileSearch(): void {
  mobileSearchOpen.value = !mobileSearchOpen.value;
}

function onSortChange(event: CustomEvent<{ value: string | null }>): void {
  const value = event.detail.value;
  if (value === 'starred' || value === 'stars' || value === 'updated') {
    emit('update:sort', value);
  }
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
        <template v-if="compact">
          <MIconButton
            id="starlist-search"
            class="starlist__search-button"
            variant="tonal"
            size="m"
            :icon="mobileSearchOpen ? closeIcon : searchIcon"
            :aria-label="mobileSearchOpen ? '收起搜索' : '搜索仓库'"
            :aria-expanded="mobileSearchOpen"
            @click="toggleMobileSearch"
          />
          <MIconButton
            id="starlist-sort"
            class="starlist__sort-button"
            variant="tonal"
            size="m"
            :icon="sortIcon"
            aria-label="排序方式"
          />
          <MMenu default-anchor="starlist-sort" position="bottom-end" @select="onSortChange">
            <MMenuItem value="starred" label="按 Star 时间" />
            <MMenuItem value="stars" label="按 Star 数" />
            <MMenuItem value="updated" label="按最近更新" />
          </MMenu>
          <MTextField
            v-if="mobileSearchOpen"
            v-model="query"
            class="starlist__search"
            variant="outlined"
            type="search"
            label="搜索仓库、作者、语言……"
            :leading-icon="searchIcon"
            :trailing-icon="query ? closeIcon : undefined"
            trailing-icon-label="清除搜索"
            autocomplete="off"
            @trailing="query = ''"
          />
        </template>

        <template v-else>
          <MTextField
            v-model="query"
            class="starlist__search"
            variant="outlined"
            type="search"
            label="搜索仓库、作者、语言……"
            :leading-icon="searchIcon"
            :trailing-icon="query ? closeIcon : undefined"
            trailing-icon-label="清除搜索"
            autocomplete="off"
            @trailing="query = ''"
          />

          <MSelect
            class="starlist__sort"
            :model-value="sort"
            variant="outlined"
            label="排序方式"
            @change="onSortChange"
          >
            <MSelectOption value="starred" label="按 Star 时间" />
            <MSelectOption value="stars" label="按 Star 数" />
            <MSelectOption value="updated" label="按最近更新" />
          </MSelect>
        </template>
      </div>
    </header>

    <MCard v-if="syncing" class="banner" variant="outlined" role="status" aria-live="polite">
      <div class="banner__row">
        <AppIcon name="sync" :size="20" class="is-spinning" />
        <span class="banner__text">{{ syncMessage }}</span>
        <MButton variant="text" size="s" @click="emit('cancel')">取消</MButton>
      </div>
      <MProgress
        shape="wavy"
        :value="progressPercent ?? undefined"
        :indeterminate="progressPercent === null"
        aria-label="同步进度"
      />
    </MCard>

    <MCard v-else-if="error" class="banner banner--error" variant="outlined" role="alert">
      <div class="banner__row">
        <AppIcon name="error" :size="20" />
        <span class="banner__text">{{ error }}</span>
        <MButton variant="text" size="s" @click="emit('sync', 'full')">重试</MButton>
        <MButton variant="text" size="s" @click="emit('open-settings')">设置</MButton>
      </div>
    </MCard>

    <div v-if="loading && !repos.length" class="starlist__loading">
      <MLoadingIndicator contained :size="72" aria-label="正在读取本地 Star 数据" />
      <p>正在读取本地数据……</p>
    </div>

    <MCard v-else-if="!configured" class="empty" variant="outlined">
      <AppIcon name="person" :size="40" />
      <h3>先指定一个 GitHub 账号</h3>
      <p>在设置中填写用户名，星鿬会把该账号的 Star 仓库同步到本地并展示在这里。</p>
      <MButton variant="filled" size="m" @click="emit('open-settings')">打开设置</MButton>
    </MCard>

    <MCard v-else-if="!repos.length" class="empty" variant="outlined">
      <AppIcon name="cloud-download" :size="40" />
      <h3>本地还没有 Star 数据</h3>
      <p>
        点击下方按钮从 GitHub 同步
        <template v-if="!hasToken">
          。当前未配置 Token，将使用匿名 REST 接口（限流 60 次/小时，且无法读取 Star 列表）
        </template>
        。
      </p>
      <MButton
        variant="filled"
        size="m"
        :icon="syncIcon"
        :disabled="syncing"
        @click="emit('sync', 'full')"
      >
        开始同步
      </MButton>
    </MCard>

    <MCard v-else-if="!filtered.length" class="empty" variant="outlined">
      <AppIcon name="search-off" :size="40" />
      <h3>没有匹配的仓库</h3>
      <p>当前列表或关键词下没有找到结果，可以换个关键词或切回「全部 Star」。</p>
      <MButton variant="tonal" size="m" @click="clearFilters">清除筛选</MButton>
    </MCard>

    <template v-else>
      <div class="grid">
        <RepoCard v-for="repo in visible" :key="repo.id" :repo="repo" :query="query" />
      </div>
      <div ref="sentinel" class="grid__sentinel" aria-hidden="true"></div>
      <p v-if="hasMore" class="starlist__more">
        <MButton variant="text" size="m" @click="loadMore">
          继续加载（剩余 {{ filtered.length - visible.length }} 个）
        </MButton>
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
  font-size: var(--md-sys-typescale-title-large-size);
  font-weight: 500;
  line-height: var(--md-sys-typescale-title-large-line-height);
  color: var(--mtrl-sys-color-on-surface);
}

.starlist__meta {
  margin-top: 2px;
  font-size: var(--md-sys-typescale-body-medium-size);
  line-height: var(--md-sys-typescale-body-medium-line-height);
  color: var(--mtrl-sys-color-on-surface-variant);
}

.starlist__controls {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.starlist__search {
  flex: 1 1 280px;
  max-width: 420px;
}

.starlist__sort {
  flex: 0 0 auto;
  min-width: 200px;
}

.starlist__search-button,
.starlist__sort-button {
  flex: 0 0 auto;
}

.banner {
  margin-bottom: 20px;
}

.banner::part(card) {
  border-color: transparent;
  /* 中性 surface-container-low：既符合 M3E 对“状态卡片/中性容器”用色的规范，
     也不会和同色 secondary-container 的波浪进度条轨道融在一起。 */
  background-color: var(--mtrl-sys-color-surface-container-low);
  color: var(--mtrl-sys-color-on-surface);
}

.banner--error::part(card) {
  background-color: var(--mtrl-sys-color-error-container);
  color: var(--mtrl-sys-color-on-error-container);
}

.banner__row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}

.banner__row > :deep(.app-icon) {
  flex: none;
}

.banner__text {
  flex: 1 1 auto;
  min-width: 0;
  font-size: var(--md-sys-typescale-body-medium-size);
  line-height: var(--md-sys-typescale-body-medium-line-height);
}

.starlist__loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding: 72px 24px;
  color: var(--mtrl-sys-color-on-surface-variant);
  font-size: var(--md-sys-typescale-body-medium-size);
  line-height: var(--md-sys-typescale-body-medium-line-height);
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

.empty::part(content) {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 56px 24px;
  color: var(--mtrl-sys-color-on-surface-variant);
  text-align: center;
}

.empty h3 {
  font-size: var(--md-sys-typescale-title-large-size);
  font-weight: 500;
  color: var(--mtrl-sys-color-on-surface);
}

.empty p {
  max-width: 46ch;
  font-size: var(--md-sys-typescale-body-medium-size);
  line-height: var(--md-sys-typescale-body-medium-line-height);
}

.empty :deep(.app-icon) {
  color: var(--mtrl-sys-color-outline);
}

.starlist__more,
.starlist__end {
  margin-top: 20px;
  font-size: var(--md-sys-typescale-body-medium-size);
  color: var(--mtrl-sys-color-on-surface-variant);
  text-align: center;
}

:deep(.is-spinning) {
  animation: starlist-spin 900ms linear infinite;
}

@keyframes starlist-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  :deep(.is-spinning) {
    animation: none;
  }
}

@media (max-width: 720px) {
  .starlist__search {
    flex: 1 1 100%;
    max-width: none;
  }

  .starlist__sort {
    flex: 1 1 auto;
  }
}
</style>
