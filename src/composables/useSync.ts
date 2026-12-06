import { computed, ref } from 'vue';
import { recordSyncError, syncStars, type SyncMode, type SyncProgress } from '@/lib/sync';
import { loadStarData } from './useStars';
import { useSettings } from './useSettings';

export type SyncStatus = 'idle' | 'syncing' | 'success' | 'error';

const status = ref<SyncStatus>('idle');
const progress = ref<SyncProgress | null>(null);
const error = ref<string | null>(null);

let controller: AbortController | null = null;

function isAbort(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
}

/** 同步流程状态（单例）：全量/快速同步、进度、错误与取消。 */
export function useSync() {
  const { settings } = useSettings();

  const busy = computed(() => status.value === 'syncing');

  const percent = computed<number | null>(() => {
    const current = progress.value;
    if (!current || !current.total) return null;
    return Math.min(100, Math.round((current.fetched / current.total) * 100));
  });

  async function run(mode: SyncMode = 'full'): Promise<void> {
    if (status.value === 'syncing') return;
    const username = settings.value.username.trim();
    if (!username) {
      error.value = '请先在设置中填写 GitHub 用户名。';
      status.value = 'error';
      return;
    }

    status.value = 'syncing';
    error.value = null;
    progress.value = null;
    controller = new AbortController();

    try {
      await syncStars({
        username,
        token: settings.value.token,
        mode,
        signal: controller.signal,
        onProgress: (next) => {
          progress.value = next;
        },
      });
      await loadStarData(true);
      status.value = 'success';
    } catch (cause) {
      if (isAbort(cause)) {
        status.value = 'idle';
        return;
      }
      const message = cause instanceof Error ? cause.message : String(cause);
      error.value = message;
      status.value = 'error';
      await recordSyncError(username, message).catch(() => undefined);
      await loadStarData(true).catch(() => undefined);
    } finally {
      controller = null;
    }
  }

  function cancel(): void {
    controller?.abort();
  }

  function reset(): void {
    error.value = null;
    status.value = 'idle';
  }

  return { status, progress, percent, error, busy, run, cancel, reset };
}
