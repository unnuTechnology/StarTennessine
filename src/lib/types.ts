/** 应用共享类型与常量。 */

/** 一条 Star 仓库记录（IndexedDB 中的主存储单元）。 */
export interface StarredRepo {
  /** GitHub 全局 node id。 */
  id: string;
  name: string;
  nameWithOwner: string;
  /** 仓库所有者的 login。 */
  owner: string;
  ownerAvatarUrl: string;
  description: string | null;
  url: string;
  homepageUrl: string | null;
  stargazerCount: number;
  forkCount: number;
  language: string | null;
  languageColor: string | null;
  topics: string[];
  /** 该仓库被 Star 的时间（ISO 8601）。 */
  starredAt: string;
  pushedAt: string | null;
  updatedAt: string | null;
  isArchived: boolean;
  isFork: boolean;
  isPrivate: boolean;
  isTemplate: boolean;
  /** GitHub 生成的 OpenGraph 预览图，用于卡片媒体区。 */
  openGraphImageUrl: string | null;
  /** 该仓库所属的 Star List slug（可能属于多个列表）。 */
  listSlugs: string[];
}

/** GitHub Star List（由 GraphQL `user.lists` 同步）。 */
export interface StarList {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  isPrivate: boolean;
  itemCount: number;
  lastAddedAt: string | null;
}

export type SyncSource = 'graphql' | 'rest';

/** 单例同步状态记录（IndexedDB `state` 表中 key = "sync"）。 */
export interface SyncStateRecord {
  key: 'sync';
  username: string;
  lastSyncAt: string | null;
  lastFullSyncAt: string | null;
  source: SyncSource;
  totalRepos: number;
  totalLists: number;
  profileName: string | null;
  profileAvatarUrl: string | null;
  /** 最近一次是否为全量同步（全量才会清理已取消 Star 的仓库）。 */
  complete: boolean;
  error: string | null;
}

export type ThemeMode = 'system' | 'light' | 'dark';

/** Material 动态取色的调色方案（与 scripts/generate-theme.mjs 中的列表一致）。 */
export type ColorSchemeId =
  | 'fruit-salad'
  | 'tonal-spot'
  | 'neutral'
  | 'vibrant'
  | 'expressive'
  | 'fidelity'
  | 'content'
  | 'monochrome'
  | 'rainbow';

export const COLOR_SCHEMES: { id: ColorSchemeId; label: string }[] = [
  { id: 'fruit-salad', label: 'Fruit Salad' },
  { id: 'tonal-spot', label: 'Tonal Spot' },
  { id: 'neutral', label: 'Neutral' },
  { id: 'vibrant', label: 'Vibrant' },
  { id: 'expressive', label: 'Expressive' },
  { id: 'fidelity', label: 'Fidelity' },
  { id: 'content', label: 'Content' },
  { id: 'monochrome', label: 'Monochrome' },
  { id: 'rainbow', label: 'Rainbow' },
];

export type SortKey = 'starred' | 'stars' | 'updated';

export interface Settings {
  /** 要浏览其 Star 的 GitHub 账号。 */
  username: string;
  /** GitHub Personal Access Token；GraphQL 必需，留空则回退到匿名 REST。 */
  token: string;
  theme: ThemeMode;
  /** 调色方案：颜色由 Material 动态取色从种子色生成。 */
  scheme: ColorSchemeId;
  /** 种子色（#rrggbb）：整套颜色角色都由 Material 动态取色据此生成。 */
  seed: string;
  engine: SearchEngineId;
  sort: SortKey;
  quoteEnabled: boolean;
}

export type SearchEngineId =
  | 'google'
  | 'bing'
  | 'baidu'
  | 'duckduckgo'
  | 'wikipedia'
  | 'qiuwen';

export interface SearchEngine {
  id: SearchEngineId;
  label: string;
  /** 使用 %s 占位查询词。 */
  url: string;
  /** 没有本地图标时使用的站点 favicon。 */
  favicon?: string;
}

export const SEARCH_ENGINES: SearchEngine[] = [
  { id: 'google', label: 'Google', url: 'https://www.google.com/search?q=%s' },
  { id: 'bing', label: 'Bing', url: 'https://www.bing.com/search?q=%s' },
  { id: 'baidu', label: '百度', url: 'https://www.baidu.com/s?wd=%s' },
  { id: 'duckduckgo', label: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=%s' },
  {
    id: 'wikipedia',
    label: 'Wikipedia',
    url: 'https://zh.wikipedia.org/w/index.php?search=%s',
    favicon: 'https://zh.wikipedia.org/favicon.ico',
  },
  {
    id: 'qiuwen',
    label: '求闻百科',
    url: 'https://qiuwenbaike.cn/index.php?search=%s',
    favicon: 'https://qiuwenbaike.cn/favicon.ico',
  },
];

/** 按 id 取搜索引擎，未知 id 回退到 Bing。 */
export function getSearchEngine(id: string): SearchEngine {
  return SEARCH_ENGINES.find((engine) => engine.id === id) ?? DEFAULT_SEARCH_ENGINE;
}

export const DEFAULT_SEARCH_ENGINE: SearchEngine = {
  id: 'bing',
  label: 'Bing',
  url: 'https://www.bing.com/search?q=%s',
};

/** 可选种子色：Material 动态取色据此生成整套配色。 */
export const DEFAULT_SEED = '#725c0c';

export interface SeedColor {
  id: string;
  label: string;
  value: string;
}

export const SEED_COLORS: SeedColor[] = [
  { id: 'amber', label: '琥珀', value: '#725c0c' },
  { id: 'teal', label: '青碧', value: '#00695c' },
  { id: 'indigo', label: '靛蓝', value: '#1a237e' },
  { id: 'rose', label: '蔷薇', value: '#ad1457' },
  { id: 'lime', label: '青柠', value: '#558b2f' },
  { id: 'violet', label: '紫罗兰', value: '#6a1b9a' },
];

export const DEFAULT_SETTINGS: Settings = {
  username: '',
  token: '',
  theme: 'system',
  scheme: 'fruit-salad',
  seed: DEFAULT_SEED,
  engine: DEFAULT_SEARCH_ENGINE.id,
  sort: 'starred',
  quoteEnabled: true,
};

/** 一言服务不可用时的本地兜底。 */
export const FALLBACK_QUOTES: readonly { text: string; from: string }[] = [
  { text: '上古有大椿者，以八千岁为春，八千岁为秋。', from: '《逍遥游》 · 庄子' },
  { text: '且将新火试新茶，诗酒趁年华。', from: '《望江南》 · 苏轼' },
  { text: '人生如逆旅，我亦是行人。', from: '《临江仙》 · 苏轼' },
  { text: '星汉灿烂，若出其里。', from: '《观沧海》 · 曹操' },
  { text: '万物皆有裂痕，那是光照进来的地方。', from: 'Leonard Cohen' },
];

export const DEFAULT_QUOTE = FALLBACK_QUOTES[0]!;
