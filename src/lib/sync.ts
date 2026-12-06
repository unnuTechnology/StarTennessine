import { db } from './db';
import {
  GitHubError,
  fetchListRepoRefs,
  fetchListsPage,
  fetchRestProfile,
  fetchRestStarredPage,
  fetchStarredPage,
  fetchUserProfile,
  type StarPageResult,
} from './github';
import type { StarList, StarredRepo, SyncSource, SyncStateRecord } from './types';

export type SyncPhase = 'profile' | 'lists' | 'list-items' | 'repos' | 'cleanup';

export interface SyncProgress {
  phase: SyncPhase;
  message: string;
  fetched: number;
  total: number | null;
}

export type SyncMode = 'full' | 'quick';

export interface SyncOptions {
  username: string;
  token: string;
  mode: SyncMode;
  signal?: AbortSignal;
  onProgress?: (progress: SyncProgress) => void;
}

/** 快速刷新最多读取的页数（每页 100 条）。 */
const QUICK_MAX_PAGES = 2;

const nowIso = () => new Date().toISOString();

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) throw new DOMException('同步已取消', 'AbortError');
}

function report(options: SyncOptions, progress: SyncProgress): void {
  options.onProgress?.(progress);
}

/** 把已读取的仓库写入 IndexedDB（逐页提交，避免内存占用过高）。 */
async function upsertRepos(repos: StarredRepo[]): Promise<void> {
  if (!repos.length) return;
  await db.repos.bulkPut(repos);
}

/** 快速刷新时保留已有的列表归属，避免把 listSlugs 覆盖为空。 */
async function mergeExistingListSlugs(repos: StarredRepo[]): Promise<StarredRepo[]> {
  const existing = await db.repos.bulkGet(repos.map((repo) => repo.id));
  return repos.map((repo, index) => ({
    ...repo,
    listSlugs: existing[index]?.listSlugs ?? repo.listSlugs,
  }));
}

async function writeState(
  username: string,
  source: SyncSource,
  mode: SyncMode,
  profile: { name: string | null; avatarUrl: string | null },
  error: string | null,
): Promise<SyncStateRecord> {
  const previous = await db.syncState.get('sync');
  const record: SyncStateRecord = {
    key: 'sync',
    username,
    lastSyncAt: nowIso(),
    lastFullSyncAt:
      mode === 'full' ? nowIso() : (previous?.username === username ? previous.lastFullSyncAt : null),
    source,
    totalRepos: await db.repos.count(),
    totalLists: await db.lists.count(),
    profileName: profile.name,
    profileAvatarUrl: profile.avatarUrl,
    complete: mode === 'full',
    error,
  };
  await db.syncState.put(record);
  return record;
}

/**
 * 同步指定 GitHub 账号的 Star 仓库与 Star 列表。
 *
 * - 有 Token：使用 GraphQL（`user.starredRepositories` + `user.lists`），可读取私有列表；
 * - 无 Token：回退到公开 REST（`GET /users/{login}/starred`），无法读取 Star 列表。
 *
 * 全量模式会在同步结束后清理已取消 Star 的仓库与已删除的列表。
 */
export async function syncStars(options: SyncOptions): Promise<SyncStateRecord> {
  const username = options.username.replace(/^@/, '').trim();
  if (!username) throw new Error('请先在设置中填写 GitHub 用户名。');

  const token = options.token.trim();
  const source: SyncSource = token ? 'graphql' : 'rest';

  // 没有本地数据时，快速刷新没有意义，自动升级为全量同步。
  let mode = options.mode;
  if (mode === 'quick' && (await db.repos.count()) === 0) mode = 'full';

  report(options, { phase: 'profile', message: '正在读取 GitHub 账号信息……', fetched: 0, total: null });
  const profile = token
    ? await fetchUserProfile(token, username, options.signal)
    : await fetchRestProfile(username, options.signal);

  const listMembership = new Map<string, string[]>();
  let lists: StarList[] = [];

  if (token && mode === 'full') {
    report(options, { phase: 'lists', message: '正在读取 Star 列表……', fetched: 0, total: null });
    let after: string | null = null;
    let total: number | null = null;
    do {
      throwIfAborted(options.signal);
      const page = await fetchListsPage(token, username, after, options.signal);
      total = page.totalCount;
      lists = lists.concat(page.lists);
      report(options, {
        phase: 'lists',
        message: `正在读取 Star 列表（${lists.length}/${total}）……`,
        fetched: lists.length,
        total,
      });
      after = page.hasNextPage ? page.endCursor : null;
    } while (after);

    for (const [index, list] of lists.entries()) {
      throwIfAborted(options.signal);
      report(options, {
        phase: 'list-items',
        message: `正在读取列表「${list.name}」（${index + 1}/${lists.length}）……`,
        fetched: index,
        total: lists.length,
      });
      const refs = await fetchListRepoRefs(token, list.id, options.signal);
      for (const ref of refs) {
        const bucket = listMembership.get(ref.nameWithOwner);
        if (bucket) bucket.push(list.slug);
        else listMembership.set(ref.nameWithOwner, [list.slug]);
      }
    }
  } else if (token) {
    // 快速刷新：保留上次的列表数据，仅同步仓库首页。
    lists = await db.lists.toArray();
  }

  const seen = new Set<string>();
  let fetched = 0;
  let total: number | null = profile.starredCount;
  let pageIndex = 0;
  let hasNextPage = true;
  let endCursor: string | null = null;

  while (hasNextPage) {
    throwIfAborted(options.signal);
    if (mode === 'quick' && pageIndex >= QUICK_MAX_PAGES) break;

    const page: StarPageResult = token
      ? await fetchStarredPage(token, username, endCursor, options.signal)
      : await fetchRestStarredPage(username, pageIndex + 1, options.signal);

    total = page.totalCount ?? total;
    const mapped: StarredRepo[] = page.repos.map((repo) => ({
      ...repo,
      listSlugs: listMembership.get(repo.nameWithOwner) ?? repo.listSlugs,
    }));
    for (const repo of mapped) seen.add(repo.id);

    await upsertRepos(mode === 'full' ? mapped : await mergeExistingListSlugs(mapped));

    fetched += mapped.length;
    pageIndex += 1;
    report(options, {
      phase: 'repos',
      message: total
        ? `正在同步 Star 仓库（${Math.min(fetched, total)}/${total}）……`
        : `正在同步 Star 仓库（已读取 ${fetched} 个）……`,
      fetched,
      total,
    });

    hasNextPage = page.hasNextPage;
    endCursor = page.endCursor;
    if (!page.repos.length) break;
  }

  if (mode === 'full') {
    report(options, { phase: 'cleanup', message: '正在清理已取消 Star 的仓库……', fetched, total });
    const keys = (await db.repos.toCollection().primaryKeys()) as string[];
    const stale = keys.filter((key) => !seen.has(key));
    if (stale.length) await db.repos.bulkDelete(stale);

    if (token) {
      const slugs = new Set(lists.map((list) => list.slug));
      const existing = (await db.lists.toCollection().primaryKeys()) as string[];
      const staleLists = existing.filter((slug) => !slugs.has(slug));
      if (staleLists.length) await db.lists.bulkDelete(staleLists);
      if (lists.length) await db.lists.bulkPut(lists);
    } else {
      // 匿名 REST 无法读取 Star 列表，清空以免残留旧数据误导。
      await db.lists.clear();
      lists = [];
    }
  }

  return writeState(username, source, mode, { name: profile.name, avatarUrl: profile.avatarUrl }, null);
}

/** 写入最近一次同步失败的提示（数据保留不清空）。 */
export async function recordSyncError(username: string, error: string): Promise<void> {
  const previous = await db.syncState.get('sync');
  if (!previous || previous.username !== username) return;
  await db.syncState.put({ ...previous, error });
}

export { GitHubError };
