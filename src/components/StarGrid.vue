<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import AppIcon from '@/components/AppIcon.vue';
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

const query = ref('');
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
const progressPercent = computed(() => {
  const current = props.progress;
  if (!current?.total) return null;
  return Math.min(100, Math.round((current.fetched / current.total) * 100));
});

const skeletonCount = 6;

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
        <label class="field">
          <AppIcon name="search" :size="20" />
          <input
            v-model="query"
            type="search"
            placeholder="搜索仓库、作者、语言……"
            aria-label="在 Star 仓库中搜索"
            spellcheck="false"
          />
          <button
            v-if="query"
            type="button"
            class="field__clear"
            aria-label="清除搜索"
            @click="query = ''"
          >
            <AppIcon name="close" :size="18" />
          </button>
        </label>

        <label class="field field--select">
          <AppIcon name="sort" :size="20" />
          <select
            :value="sort"
            aria-label="排序方式"
            @change="emit('update:sort', ($event.target as HTMLSelectElement).value as SortKey)"
          >
            <option value="starred">按 Star 时间</option>
            <option value="stars">按 Star 数</option>
            <option value="updated">按最近更新</option>
          </select>
        </label>
      </div>
    </header>

    <div v-if="syncing" class="banner" role="status" aria-live="polite">
      <div class="banner__row">
        <AppIcon name="sync" :size="20" class="is-spinning" />
        <span class="banner__text">{{ syncMessage }}</span>
        <button type="button" class="banner__action" @click="emit('cancel')">取消</button>
      </div>
      <div v-if="progressPercent !== null" class="banner__track">
        <div class="banner__bar" :style="{ width: `${progressPercent}%` }"></div>
      </div>
    </div>

    <div v-else-if="error" class="banner banner--error" role="alert">
      <div class="banner__row">
        <AppIcon name="error" :size="20" />
        <span class="banner__text">{{ error }}</span>
        <button type="button" class="banner__action" @click="emit('sync', 'full')">重试</button>
        <button type="button" class="banner__action" @click="emit('open-settings')">设置</button>
      </div>
    </div>

    <div v-if="loading && !repos.length" class="grid" aria-hidden="true">
      <div v-for="index in skeletonCount" :key="index" class="skeleton-card">
        <div class="skeleton-card__header">
          <span class="st-skeleton skeleton-card__avatar"></span>
          <span class="skeleton-card__lines">
            <span class="st-skeleton skeleton-card__line skeleton-card__line--wide"></span>
            <span class="st-skeleton skeleton-card__line"></span>
          </span>
        </div>
        <div class="st-skeleton skeleton-card__media"></div>
        <div class="skeleton-card__body">
          <span class="st-skeleton skeleton-card__line skeleton-card__line--wide"></span>
          <span class="st-skeleton skeleton-card__chips"></span>
        </div>
      </div>
    </div>

    <div v-else-if="!configured" class="empty">
      <AppIcon name="person" :size="40" />
      <h3>先指定一个 GitHub 账号</h3>
      <p>在设置中填写用户名，星鿬会把该账号的 Star 仓库同步到本地并展示在这里。</p>
      <button type="button" class="button button--filled" @click="emit('open-settings')">
        打开设置
      </button>
    </div>

    <div v-else-if="!repos.length" class="empty">
      <AppIcon name="cloud-download" :size="40" />
      <h3>本地还没有 Star 数据</h3>
      <p>
        点击下方按钮从 GitHub 同步
        <template v-if="!hasToken">
          。当前未配置 Token，将使用匿名 REST 接口（限流 60 次/小时，且无法读取 Star 列表）
        </template>
        。
      </p>
      <button type="button" class="button button--filled" :disabled="syncing" @click="emit('sync', 'full')">
        <AppIcon name="sync" :size="20" />
        <span>开始同步</span>
      </button>
    </div>

    <div v-else-if="!filtered.length" class="empty">
      <AppIcon name="search-off" :size="40" />
      <h3>没有匹配的仓库</h3>
      <p>当前列表或关键词下没有找到结果，可以换个关键词或切回「全部 Star」。</p>
      <button type="button" class="button button--tonal" @click="clearFilters">清除筛选</button>
    </div>

    <template v-else>
      <div class="grid">
        <RepoCard v-for="repo in visible" :key="repo.id" :repo="repo" :query="query" />
      </div>
      <div ref="sentinel" class="grid__sentinel" aria-hidden="true"></div>
      <p v-if="hasMore" class="starlist__more">
        <button type="button" class="button button--text" @click="loadMore">
          继续加载（剩余 {{ filtered.length - visible.length }} 个）
        </button>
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
  color: var(--md-sys-color-on-surface);
}

.starlist__meta {
  margin-top: 2px;
  font-size: var(--md-sys-typescale-body-medium-size);
  line-height: var(--md-sys-typescale-body-medium-line-height);
  color: var(--md-sys-color-on-surface-variant);
}

.starlist__controls {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.field {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 48px;
  min-width: 240px;
  padding: 0 16px;
  border: 1px solid var(--md-sys-color-outline-variant);
  border-radius: var(--md-sys-shape-corner-full);
  background-color: var(--md-sys-color-surface-container-low);
  color: var(--md-sys-color-on-surface-variant);
  transition: border-color var(--md-sys-motion-duration-short)
    var(--md-sys-motion-easing-emphasized);
}

.field:focus-within {
  border-color: var(--md-sys-color-primary);
  color: var(--md-sys-color-primary);
}

.field input,
.field select {
  flex: 1 1 auto;
  min-width: 0;
  border: none;
  outline: none;
  background: transparent;
  color: var(--md-sys-color-on-surface);
  font-size: var(--md-sys-typescale-body-medium-size);
}

/* 隐藏浏览器原生的清除按钮，统一使用自定义的清除按钮 */
.field input::-webkit-search-cancel-button,
.field input::-webkit-search-decoration {
  appearance: none;
  display: none;
}

.field input::placeholder {
  color: var(--md-sys-color-on-surface-variant);
  opacity: 0.8;
}

.field__clear {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: var(--md-sys-shape-corner-full);
  color: var(--md-sys-color-on-surface-variant);
}

.field--select {
  min-width: 0;
}

.field--select select {
  cursor: pointer;
  appearance: none;
  padding-right: 4px;
}

.banner {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 20px;
  padding: 12px 16px;
  border-radius: var(--md-sys-shape-corner-large);
  background-color: var(--md-sys-color-secondary-container);
  color: var(--md-sys-color-on-secondary-container);
}

.banner--error {
  background-color: var(--md-sys-color-error-container);
  color: var(--md-sys-color-on-error-container);
}

.banner__row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.banner__text {
  flex: 1 1 auto;
  min-width: 0;
  font-size: var(--md-sys-typescale-body-medium-size);
  line-height: var(--md-sys-typescale-body-medium-line-height);
}

.banner__action {
  flex: none;
  padding: 6px 12px;
  border-radius: var(--md-sys-shape-corner-full);
  font-size: var(--md-sys-typescale-label-large-size);
  font-weight: 500;
  color: inherit;
}

.banner__action:hover {
  background-color: color-mix(in srgb, currentColor 12%, transparent);
}

.banner__track {
  height: 4px;
  overflow: hidden;
  border-radius: var(--md-sys-shape-corner-full);
  background-color: color-mix(in srgb, currentColor 20%, transparent);
}

.banner__bar {
  height: 100%;
  border-radius: inherit;
  background-color: currentColor;
  transition: width var(--md-sys-motion-duration-medium)
    var(--md-sys-motion-easing-emphasized);
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
}

.grid__sentinel {
  height: 1px;
}

.skeleton-card {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--st-card-border);
  border-radius: var(--md-sys-shape-corner-medium);
  background-color: var(--st-card-bg);
}

.skeleton-card__header {
  display: flex;
  align-items: center;
  gap: 16px;
  min-height: 72px;
  padding: 12px 16px;
}

.skeleton-card__avatar {
  width: 40px;
  height: 40px;
  border-radius: var(--md-sys-shape-corner-full);
}

.skeleton-card__lines {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 8px;
}

.skeleton-card__line {
  display: block;
  height: 12px;
  border-radius: 6px;
  width: 45%;
}

.skeleton-card__line--wide {
  width: 75%;
  height: 14px;
}

.skeleton-card__media {
  height: 188px;
}

.skeleton-card__body {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 16px;
}

.skeleton-card__chips {
  display: block;
  width: 60%;
  height: 32px;
  border-radius: var(--md-sys-shape-corner-small);
}

.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 56px 24px;
  border: 1px dashed var(--md-sys-color-outline-variant);
  border-radius: var(--md-sys-shape-corner-search);
  background-color: var(--md-sys-color-surface-container-low);
  color: var(--md-sys-color-on-surface-variant);
  text-align: center;
}

.empty h3 {
  font-size: var(--md-sys-typescale-title-large-size);
  font-weight: 500;
  color: var(--md-sys-color-on-surface);
}

.empty p {
  max-width: 46ch;
  font-size: var(--md-sys-typescale-body-medium-size);
  line-height: var(--md-sys-typescale-body-medium-line-height);
}

.button {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 48px;
  margin-top: 8px;
  padding: 0 24px;
  border-radius: var(--md-sys-shape-corner-full);
  font-size: var(--md-sys-typescale-label-large-size);
  font-weight: 500;
  letter-spacing: 0.1px;
}

.button--filled {
  background-color: var(--md-sys-color-primary);
  color: var(--md-sys-color-on-primary);
}

.button--tonal {
  background-color: var(--md-sys-color-secondary-container);
  color: var(--md-sys-color-on-secondary-container);
}

.button--text {
  color: var(--md-sys-color-primary);
}

.button:disabled {
  opacity: 0.5;
  cursor: default;
}

.starlist__more,
.starlist__end {
  margin-top: 20px;
  font-size: var(--md-sys-typescale-body-medium-size);
  color: var(--md-sys-color-on-surface-variant);
  text-align: center;
}

.starlist__more .button {
  margin-top: 0;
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
  .field {
    flex: 1 1 100%;
    min-width: 0;
  }

  .field--select {
    flex: 1 1 auto;
  }
}
</style>
