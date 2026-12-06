import { ref, shallowRef } from 'vue';
import { getAllLists, getAllRepos, getSyncState } from '@/lib/db';
import type { StarList, StarredRepo, SyncStateRecord } from '@/lib/types';

const repos = shallowRef<StarredRepo[]>([]);
const lists = ref<StarList[]>([]);
const syncState = ref<SyncStateRecord | null>(null);
const loading = ref(false);
const loaded = ref(false);

let loadSeq = 0;

/** 从 IndexedDB 读取全部 Star 仓库、列表与同步状态。 */
export async function loadStarData(force = false): Promise<void> {
  if (loaded.value && !force) return;
  const seq = ++loadSeq;
  loading.value = true;
  try {
    const [nextRepos, nextLists, nextState] = await Promise.all([
      getAllRepos(),
      getAllLists(),
      getSyncState(),
    ]);
    if (seq !== loadSeq) return;
    repos.value = nextRepos;
    lists.value = nextLists;
    syncState.value = nextState ?? null;
    loaded.value = true;
  } finally {
    if (seq === loadSeq) loading.value = false;
  }
}

/**
 * 本地 Star 数据（单例）。仓库数组使用 `shallowRef`：
 * 数量可能达到数千条，无需深层响应式代理。
 */
export function useStars() {
  return {
    repos,
    lists,
    syncState,
    loading,
    loaded,
    reload: () => loadStarData(true),
  };
}
