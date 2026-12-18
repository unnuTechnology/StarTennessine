import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import {
  COLOR_SCHEMES,
  DEFAULT_SETTINGS,
  SEED_COLORS,
  type ColorSchemeId,
  type ThemeMode,
} from '@/lib/types';
import { useSettings } from './useSettings';

export type ResolvedTheme = 'light' | 'dark';

/** 供 index.html 首帧脚本同步读取，避免主题闪烁。 */
export const THEME_STORAGE_KEY = 'st-theme';
export const SCHEME_STORAGE_KEY = 'st-scheme';
export const SEED_STORAGE_KEY = 'st-seed';

const QUERY = '(prefers-color-scheme: dark)';

/** index.html 里包住整个应用的 m3e-theme 元素。 */
const THEME_ELEMENT_ID = 'app-theme';

const systemDark = ref(false);
let listenerCount = 0;
let mediaQuery: MediaQueryList | null = null;

function onSystemChange(event: MediaQueryListEvent): void {
  systemDark.value = event.matches;
}

/** 把当前配色写进 m3e-theme：它据此生成整套 --md-sys-color-* 令牌。 */
function applyThemeElement(resolved: ResolvedTheme, scheme: ColorSchemeId, seed: string): void {
  const theme = document.getElementById(THEME_ELEMENT_ID);
  if (!theme) return;
  theme.setAttribute('color', seed);
  theme.setAttribute('variant', scheme);
  theme.setAttribute('scheme', resolved);
}

function isColorSchemeId(value: string | null): value is ColorSchemeId {
  return value !== null && COLOR_SCHEMES.some((item) => item.id === value);
}

function isSeed(value: string | null): value is string {
  return value !== null && SEED_COLORS.some((item) => item.value.toLowerCase() === value.toLowerCase());
}

/**
 * 首帧兜底：在 Vue 应用挂载前，按 localStorage 里上次保存的主题 / 调色方案 / 种子色
 * 设置 m3e-theme，尽量让第一帧就是正确配色（m3e-theme 的配色由 JS 计算，晚一步就会闪）。
 */
export function bootTheme(): void {
  try {
    const mode = localStorage.getItem(THEME_STORAGE_KEY);
    const scheme = localStorage.getItem(SCHEME_STORAGE_KEY);
    const seed = localStorage.getItem(SEED_STORAGE_KEY);
    const resolved: ResolvedTheme =
      mode === 'light' || mode === 'dark'
        ? mode
        : window.matchMedia(QUERY).matches
          ? 'dark'
          : 'light';
    document.documentElement.dataset.theme = resolved;
    applyThemeElement(
      resolved,
      isColorSchemeId(scheme) ? scheme : DEFAULT_SETTINGS.scheme,
      isSeed(seed) ? seed : DEFAULT_SETTINGS.seed,
    );
  } catch {
    /* 隐私模式下 localStorage 不可用时保持 index.html 的默认值 */
  }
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
  // 由 m3e-theme 按种子色 + 调色方案 + 明暗模式重新生成整套颜色角色。
  applyThemeElement(resolved, scheme, seed);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, mode);
    localStorage.setItem(SCHEME_STORAGE_KEY, scheme);
    localStorage.setItem(SEED_STORAGE_KEY, seed);
  } catch {
    /* 隐私模式下 localStorage 不可用时忽略 */
  }
}

/** 主题：跟随系统 / 强制亮色 / 强制深色，写入 `data-theme`；调色方案交给 m3e-theme。 */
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
