import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { ColorSchemeId, ThemeMode } from '@/lib/types';
import { applySchemeTokens } from '@/lib/theme';
import { useSettings } from './useSettings';

export type ResolvedTheme = 'light' | 'dark';

/** 供 index.html 首帧脚本同步读取，避免主题闪烁。 */
export const THEME_STORAGE_KEY = 'st-theme';
export const SCHEME_STORAGE_KEY = 'st-scheme';
export const SEED_STORAGE_KEY = 'st-seed';

const QUERY = '(prefers-color-scheme: dark)';

const systemDark = ref(false);
let listenerCount = 0;
let mediaQuery: MediaQueryList | null = null;

function onSystemChange(event: MediaQueryListEvent): void {
  systemDark.value = event.matches;
}

function apply(
  resolved: ResolvedTheme,
  mode: ThemeMode,
  scheme: ColorSchemeId,
  seed: string,
  ready: boolean,
): void {
  // 设置还没读出来时保留首帧脚本写入的值，否则会把用户上次的选择冲掉。
  if (!ready) return;

  const root = document.documentElement;
  root.dataset.theme = resolved;
  root.dataset.scheme = scheme;
  // 运行时按用户种子色重新生成整套颜色角色，覆盖静态 schemes.css。
  applySchemeTokens(seed, scheme, resolved === 'dark');
  try {
    localStorage.setItem(THEME_STORAGE_KEY, mode);
    localStorage.setItem(SCHEME_STORAGE_KEY, scheme);
    localStorage.setItem(SEED_STORAGE_KEY, seed);
  } catch {
    /* 隐私模式下 localStorage 不可用时忽略 */
  }
}

/** 主题：跟随系统 / 强制亮色 / 强制深色，写入 `data-theme`；调色方案写入 `data-scheme`。 */
export function useTheme() {
  const { settings, ready, update } = useSettings();

  const resolved = computed<ResolvedTheme>(() => {
    if (settings.value.theme === 'system') return systemDark.value ? 'dark' : 'light';
    return settings.value.theme;
  });

  watch(
    [
      ready,
      resolved,
      () => settings.value.theme,
      () => settings.value.scheme,
      () => settings.value.seed,
    ],
    ([isReady, next, mode, scheme, seed]) => apply(next, mode, scheme, seed, isReady),
    { immediate: true },
  );

  onMounted(() => {
    if (!mediaQuery) mediaQuery = window.matchMedia(QUERY);
    systemDark.value = mediaQuery.matches;
    if (listenerCount === 0) mediaQuery.addEventListener('change', onSystemChange);
    listenerCount += 1;
  });

  onBeforeUnmount(() => {
    listenerCount = Math.max(0, listenerCount - 1);
    if (listenerCount === 0) mediaQuery?.removeEventListener('change', onSystemChange);
  });

  async function setMode(mode: ThemeMode): Promise<void> {
    await update({ theme: mode });
  }

  /** 在当前生效主题的亮/暗之间切换。 */
  async function toggle(): Promise<void> {
    await setMode(resolved.value === 'dark' ? 'light' : 'dark');
  }

  return {
    mode: computed(() => settings.value.theme),
    resolved,
    setMode,
    toggle,
  };
}
