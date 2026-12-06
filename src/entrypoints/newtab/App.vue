<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import AppIcon from '@/components/AppIcon.vue';
import Hitokoto from '@/components/Hitokoto.vue';
import SearchBar from '@/components/SearchBar.vue';
import SettingsDialog from '@/components/SettingsDialog.vue';
import StarGrid from '@/components/StarGrid.vue';
import StarRail from '@/components/StarRail.vue';
import { useSettings } from '@/composables/useSettings';
import { useStars, loadStarData } from '@/composables/useStars';
import { useSync } from '@/composables/useSync';
import { useTheme } from '@/composables/useTheme';
import { clearLocalData } from '@/lib/db';
import { formatDateTime, formatRelativeTime } from '@/lib/format';
import { getSearchEngine, type SearchEngineId, type SortKey } from '@/lib/types';

const { settings, load, update } = useSettings();
const { resolved, toggle } = useTheme();
const { repos, lists, syncState, loading, reload } = useStars();
const { progress, error, busy, run, cancel } = useSync();

const settingsOpen = ref(false);
const activeList = ref('all');
const lastUsername = ref('');

/** 距离上次同步超过该时长时，打开新标签页会自动刷新一次。 */
const AUTO_SYNC_AFTER_MS = 6 * 60 * 60 * 1000;

const configured = computed(() => settings.value.username.trim().length > 0);
const hasToken = computed(() => settings.value.token.trim().length > 0);

const engine = computed<SearchEngineId>({
  get: () => settings.value.engine,
  set: (value) => {
    void update({ engine: value });
  },
});

const sort = computed<SortKey>({
  get: () => settings.value.sort,
  set: (value) => {
    void update({ sort: value });
  },
});

const currentEngine = computed(() => getSearchEngine(settings.value.engine));

const sortedLists = computed(() =>
  [...lists.value].sort((a, b) => {
    const left = a.lastAddedAt ? new Date(a.lastAddedAt).getTime() : 0;
    const right = b.lastAddedAt ? new Date(b.lastAddedAt).getTime() : 0;
    return right - left;
  }),
);

const counts = computed(() => {
  const map: Record<string, number> = {};
  for (const repo of repos.value) {
    for (const slug of repo.listSlugs) map[slug] = (map[slug] ?? 0) + 1;
  }
  return map;
});

const syncLabel = computed(() => {
  if (busy.value) {
    const current = progress.value;
    if (current?.total) return `同步中 ${Math.min(current.fetched, current.total)}/${current.total}`;
    return current?.message ?? '同步中……';
  }
  if (error.value) return '同步失败';
  if (!configured.value) return '未配置账号';
  if (!syncState.value?.lastSyncAt) return '尚未同步';
  return `已同步 ${formatRelativeTime(syncState.value.lastSyncAt)}`;
});

const syncTitle = computed(() => {
  if (!configured.value) return '点击打开设置，填写 GitHub 用户名';
  if (busy.value) return progress.value?.message ?? '正在同步';
  if (error.value) return error.value;
  return `最近同步：${formatDateTime(syncState.value?.lastSyncAt)}。点击刷新最新 Star`;
});

function searchWeb(query: string): void {
  const url = currentEngine.value.url.replace('%s', encodeURIComponent(query));
  window.location.assign(url);
}

async function onSyncClick(): Promise<void> {
  if (busy.value) return;
  if (!configured.value) {
    settingsOpen.value = true;
    return;
  }
  await run(repos.value.length ? 'quick' : 'full');
}

async function onSettingsSaved(): Promise<void> {
  const username = settings.value.username.trim();
  const changed = username !== lastUsername.value;
  lastUsername.value = username;
  activeList.value = 'all';

  if (!username) {
    await clearLocalData();
    await reload();
    return;
  }
  if (changed) {
    await clearLocalData();
    await reload();
    await run('full');
    return;
  }
  if (!repos.value.length) await run('full');
}

function maybeAutoSync(): void {
  if (!configured.value || busy.value) return;
  const last = syncState.value?.lastSyncAt ? new Date(syncState.value.lastSyncAt).getTime() : 0;
  if (!last || Date.now() - last > AUTO_SYNC_AFTER_MS) {
    void run(syncState.value?.lastSyncAt ? 'quick' : 'full');
  }
}

onMounted(async () => {
  await load();
  lastUsername.value = settings.value.username.trim();
  await loadStarData();
  maybeAutoSync();
});
</script>

<template>
  <div class="page">
    <div class="page__inner">
      <div class="toolbar" role="toolbar" aria-label="页面操作">
        <button
          type="button"
          class="toolbar__pill md-state-layer"
          :disabled="busy"
          :title="syncTitle"
          @click="onSyncClick"
        >
          <AppIcon name="sync" :size="18" :class="{ 'is-spinning': busy }" />
          <span>{{ syncLabel }}</span>
        </button>
        <button
          type="button"
          class="toolbar__icon md-state-layer"
          :aria-label="resolved === 'dark' ? '切换到浅色模式' : '切换到深色模式'"
          :title="resolved === 'dark' ? '切换到浅色模式' : '切换到深色模式'"
          @click="toggle"
        >
          <AppIcon :name="resolved === 'dark' ? 'light-mode' : 'dark-mode'" :size="24" />
        </button>
        <button
          type="button"
          class="toolbar__icon md-state-layer"
          aria-label="设置"
          title="设置"
          @click="settingsOpen = true"
        >
          <AppIcon name="settings" :size="24" />
        </button>
      </div>

      <main class="page__content">
        <header class="hero">
          <Hitokoto v-if="settings.quoteEnabled" />
          <SearchBar v-model:engine="engine" @search="searchWeb" />
        </header>

        <div class="workspace">
          <StarRail
            :lists="sortedLists"
            :active="activeList"
            :counts="counts"
            :total="repos.length"
            :has-token="hasToken"
            @select="activeList = $event"
          />
          <div class="workspace__content">
            <StarGrid
              v-model:active-list="activeList"
              v-model:sort="sort"
              :repos="repos"
              :lists="sortedLists"
              :loading="loading"
              :configured="configured"
              :has-token="hasToken"
              :last-sync-at="syncState?.lastSyncAt ?? null"
              :source="syncState?.source ?? null"
              :syncing="busy"
              :progress="progress"
              :error="error"
              @open-settings="settingsOpen = true"
              @sync="run"
              @cancel="cancel"
            />
          </div>
        </div>
      </main>
    </div>

    <SettingsDialog
      :open="settingsOpen"
      @close="settingsOpen = false"
      @saved="onSettingsSaved"
    />
  </div>
</template>

<style scoped>
.page {
  min-height: 100vh;
  background-color: var(--md-sys-color-background);
}

.page__inner {
  position: relative;
  max-width: calc(var(--st-layout-max-width) + var(--st-layout-gutter) * 2);
  margin: 0 auto;
}

.toolbar {
  position: absolute;
  top: clamp(10px, 1.8vh, 20px);
  right: var(--st-layout-gutter);
  z-index: 5;
  display: flex;
  align-items: center;
  gap: 4px;
}

.toolbar__pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 40px;
  padding: 0 16px 0 12px;
  border-radius: var(--md-sys-shape-corner-full);
  background-color: var(--md-sys-color-surface-container);
  color: var(--md-sys-color-on-surface-variant);
  font-size: var(--md-sys-typescale-label-large-size);
  font-weight: 500;
  line-height: var(--md-sys-typescale-label-large-line-height);
  letter-spacing: 0.1px;
  white-space: nowrap;
}

.toolbar__pill:disabled {
  cursor: default;
}

.toolbar__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: var(--md-sys-shape-corner-full);
  color: var(--md-sys-color-on-surface-variant);
}

.page__content {
  padding: var(--st-layout-top) var(--st-layout-gutter) 96px;
}

.hero {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 32px;
  padding: clamp(40px, 7vw, 96px) 0;
}

.workspace {
  display: flex;
  align-items: flex-start;
}

.workspace__content {
  flex: 1 1 auto;
  min-width: 0;
  padding-left: 28px;
}

:deep(.is-spinning) {
  animation: page-spin 900ms linear infinite;
}

@keyframes page-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  :deep(.is-spinning) {
    animation: none;
  }
}

@media (max-width: 900px) {
  .workspace {
    flex-direction: column;
    gap: 16px;
  }

  .workspace__content {
    width: 100%;
    padding-left: 0;
  }
}
</style>
