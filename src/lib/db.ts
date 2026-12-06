import Dexie, { type Table } from 'dexie';
import type { StarList, StarredRepo, SyncStateRecord } from './types';

/**
 * 本地数据库：所有 Star 仓库、Star 列表与同步状态都存在浏览器 IndexedDB 中。
 * 不依赖后台 Service Worker，新标签页直接读写。
 */
export class StarDatabase extends Dexie {
  repos!: Table<StarredRepo, string>;
  lists!: Table<StarList, string>;
  syncState!: Table<SyncStateRecord, string>;

  constructor() {
    super('star-tennessine');
    this.version(1).stores({
      repos:
        'id, name, nameWithOwner, owner, language, stargazerCount, starredAt, updatedAt, *topics, *listSlugs',
      lists: 'slug, lastAddedAt, name',
      state: 'key',
    });
    // Dexie 不会自动把表名挂成实例属性，必须显式绑定。
    this.repos = this.table('repos');
    this.lists = this.table('lists');
    this.syncState = this.table('state');
  }
}

export const db = new StarDatabase();

export async function getAllRepos(): Promise<StarredRepo[]> {
  return db.repos.toArray();
}

export async function getAllLists(): Promise<StarList[]> {
  return db.lists.toArray();
}

export async function getSyncState(): Promise<SyncStateRecord | undefined> {
  return db.syncState.get('sync');
}

export async function getRepoCount(): Promise<number> {
  return db.repos.count();
}

/** 清空所有本地缓存（保留设置）。 */
export async function clearLocalData(): Promise<void> {
  await db.transaction('rw', db.repos, db.lists, db.syncState, async () => {
    await db.repos.clear();
    await db.lists.clear();
    await db.syncState.clear();
  });
}
