import { ref } from 'vue';
import { browser } from 'wxt/browser';
import {
  COLOR_SCHEMES,
  DEFAULT_SETTINGS,
  SEARCH_ENGINES,
  type ColorSchemeId,
  type SearchEngineId,
  type Settings,
  type SortKey,
  type ThemeMode,
} from '@/lib/types';
const SETTINGS_KEY = 'settings';

const settings = ref<Settings>({ ...DEFAULT_SETTINGS });
const ready = ref(false);
let loadPromise: Promise<Settings> | null = null;

const THEMES: ThemeMode[] = ['system', 'light', 'dark'];
const SORTS: SortKey[] = ['starred', 'stars', 'updated'];

function sanitize(raw: unknown): Settings {
  const source = (raw ?? {}) as Partial<Settings>;
  const engine = SEARCH_ENGINES.some((item) => item.id === source.engine)
    ? (source.engine as SearchEngineId)
    : DEFAULT_SETTINGS.engine;
  const scheme = COLOR_SCHEMES.some((item) => item.id === source.scheme)
    ? (source.scheme as ColorSchemeId)
    : DEFAULT_SETTINGS.scheme;
  const seed =
    typeof source.seed === 'string' && /^#[\da-f]{6}$/i.test(source.seed)
      ? source.seed.toLowerCase()
      : DEFAULT_SETTINGS.seed;
  return {
    username: typeof source.username === 'string' ? source.username.trim() : '',
    token: typeof source.token === 'string' ? source.token : '',
    theme: THEMES.includes(source.theme as ThemeMode) ? (source.theme as ThemeMode) : DEFAULT_SETTINGS.theme,
    scheme,
    seed,
    engine,
    sort: SORTS.includes(source.sort as SortKey) ? (source.sort as SortKey) : DEFAULT_SETTINGS.sort,
    quoteEnabled: source.quoteEnabled !== false,
  };
}

/**
 * 设置（单例）：保存在 `browser.storage.local`，
 * 仅存于本机浏览器，不参与 `storage.sync` 同步。
 */
export function useSettings() {
  async function load(): Promise<Settings> {
    if (ready.value) return settings.value;
    if (!loadPromise) {
      loadPromise = (async () => {
        const stored = await browser.storage.local.get(SETTINGS_KEY);
        settings.value = sanitize(stored?.[SETTINGS_KEY]);
        ready.value = true;
        return settings.value;
      })();
    }
    return loadPromise;
  }

  async function update(patch: Partial<Settings>): Promise<Settings> {
    settings.value = sanitize({ ...settings.value, ...patch });
    await browser.storage.local.set({ [SETTINGS_KEY]: settings.value });
    return settings.value;
  }

  return { settings, ready, load, update };
}
