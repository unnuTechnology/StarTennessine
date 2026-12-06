import type { StarList, StarredRepo } from './types';

const GRAPHQL_ENDPOINT = 'https://api.github.com/graphql';
const REST_BASE = 'https://api.github.com';

export type GitHubErrorKind = 'auth' | 'rate-limit' | 'not-found' | 'network' | 'graphql' | 'unknown';

export class GitHubError extends Error {
  readonly kind: GitHubErrorKind;
  readonly status?: number;

  constructor(message: string, kind: GitHubErrorKind = 'unknown', status?: number) {
    super(message);
    this.name = 'GitHubError';
    this.kind = kind;
    this.status = status;
  }
}

export interface GitHubProfile {
  login: string;
  name: string | null;
  avatarUrl: string | null;
  bio?: string | null;
  starredCount: number | null;
}

export interface StarPageResult {
  repos: StarredRepo[];
  totalCount: number | null;
  hasNextPage: boolean;
  endCursor: string | null;
}

export interface ListsPageResult {
  lists: StarList[];
  totalCount: number;
  hasNextPage: boolean;
  endCursor: string | null;
}

interface GraphqlEnvelope<T> {
  data?: T | null;
  errors?: { message?: string; type?: string }[];
}

interface GqlRepoNode {
  id: string;
  name: string;
  nameWithOwner: string;
  description: string | null;
  url: string;
  homepageUrl: string | null;
  stargazerCount: number;
  forkCount: number;
  isArchived: boolean;
  isFork: boolean;
  isPrivate: boolean;
  isTemplate: boolean;
  updatedAt: string | null;
  pushedAt: string | null;
  openGraphImageUrl: string | null;
  primaryLanguage: { name: string; color: string | null } | null;
  owner: { login: string; avatarUrl: string };
  repositoryTopics: { nodes: { topic: { name: string } }[] };
}

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException ? error.name === 'AbortError' : false;
}

/** 统一处理 HTTP 层错误，把 GitHub 的错误翻译成可读文案。 */
async function readErrorResponse(response: Response): Promise<never> {
  const remaining = response.headers.get('x-ratelimit-remaining');
  let detail = '';
  try {
    const body = (await response.json()) as { message?: string };
    detail = body?.message ?? '';
  } catch {
    /* 忽略非 JSON 响应 */
  }

  if (response.status === 401) {
    throw new GitHubError('GitHub Token 无效或已过期，请在设置中更新后重试。', 'auth', 401);
  }
  if (response.status === 403 && remaining === '0') {
    throw new GitHubError(
      'GitHub API 请求额度已用完。匿名访问限制为 60 次/小时，填写 Token 后可大幅提升限额。',
      'rate-limit',
      403,
    );
  }
  if (response.status === 403) {
    throw new GitHubError(`GitHub 拒绝了本次请求：${detail || '权限不足'}`, 'auth', 403);
  }
  if (response.status === 404) {
    throw new GitHubError('找不到请求的 GitHub 资源，请检查用户名或 Token 权限。', 'not-found', 404);
  }
  throw new GitHubError(
    `GitHub 接口请求失败（HTTP ${response.status}）${detail ? `：${detail}` : ''}`,
    'unknown',
    response.status,
  );
}

async function postGraphql<T>(
  token: string,
  query: string,
  variables: Record<string, unknown>,
  signal?: AbortSignal,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(GRAPHQL_ENDPOINT, {
      method: 'POST',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `bearer ${token.trim()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query, variables }),
      signal,
    });
  } catch (error) {
    if (isAbortError(error)) throw error;
    throw new GitHubError('无法连接 GitHub，请检查网络连接或代理设置。', 'network');
  }

  if (!response.ok) await readErrorResponse(response);

  const payload = (await response.json()) as GraphqlEnvelope<T>;
  if (payload.errors?.length) {
    const messages = payload.errors.map((item) => item.message).filter(Boolean).join('；');
    const type = payload.errors[0]?.type ?? '';
    if (type === 'RATE_LIMITED' || /rate limit/i.test(messages)) {
      throw new GitHubError('GitHub GraphQL 触发限流，请稍后重试。', 'rate-limit', response.status);
    }
    if (/Could not resolve to a User/i.test(messages)) {
      throw new GitHubError('找不到该 GitHub 用户，请检查设置中的用户名。', 'not-found', response.status);
    }
    if (/Bad credentials/i.test(messages)) {
      throw new GitHubError('GitHub Token 无效或已过期，请在设置中更新。', 'auth', response.status);
    }
    throw new GitHubError(`GitHub GraphQL 返回错误：${messages}`, 'graphql', response.status);
  }
  if (!payload.data) {
    throw new GitHubError('GitHub GraphQL 未返回任何数据，请稍后重试。', 'graphql', response.status);
  }
  return payload.data;
}

async function getRest<T>(path: string, accept: string, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${REST_BASE}${path}`, {
      headers: { Accept: accept },
      signal,
    });
  } catch (error) {
    if (isAbortError(error)) throw error;
    throw new GitHubError('无法连接 GitHub，请检查网络连接或代理设置。', 'network');
  }
  if (!response.ok) await readErrorResponse(response);
  return (await response.json()) as T;
}

function mapGraphqlRepo(node: GqlRepoNode, starredAt: string): StarredRepo {
  return {
    id: node.id,
    name: node.name,
    nameWithOwner: node.nameWithOwner,
    owner: node.owner.login,
    ownerAvatarUrl: node.owner.avatarUrl,
    description: node.description,
    url: node.url,
    homepageUrl: node.homepageUrl,
    stargazerCount: node.stargazerCount,
    forkCount: node.forkCount,
    language: node.primaryLanguage?.name ?? null,
    languageColor: node.primaryLanguage?.color ?? null,
    topics: node.repositoryTopics.nodes.map((item) => item.topic.name).filter(Boolean),
    starredAt,
    pushedAt: node.pushedAt,
    updatedAt: node.updatedAt,
    isArchived: node.isArchived,
    isFork: node.isFork,
    isPrivate: node.isPrivate,
    isTemplate: node.isTemplate,
    openGraphImageUrl: node.openGraphImageUrl,
    listSlugs: [],
  };
}

const REPO_FRAGMENT = `
fragment RepoFields on Repository {
  id
  name
  nameWithOwner
  description
  url
  homepageUrl
  stargazerCount
  forkCount
  isArchived
  isFork
  isPrivate
  isTemplate
  updatedAt
  pushedAt
  openGraphImageUrl
  primaryLanguage { name color }
  owner { login avatarUrl }
  repositoryTopics(first: 20) { nodes { topic { name } } }
}
`;

const STARRED_QUERY = `
query StarredPage($login: String!, $after: String) {
  user(login: $login) {
    starredRepositories(
      first: 100
      after: $after
      orderBy: { field: STARRED_AT, direction: DESC }
    ) {
      totalCount
      pageInfo { hasNextPage endCursor }
      edges { starredAt node { ...RepoFields } }
    }
  }
}
${REPO_FRAGMENT}`;

const PROFILE_QUERY = `
query Profile($login: String!) {
  user(login: $login) {
    login
    name
    avatarUrl
    bio
    starredRepositories(first: 1) { totalCount }
  }
}`;

const LISTS_QUERY = `
query ListsPage($login: String!, $after: String) {
  user(login: $login) {
    lists(first: 50, after: $after) {
      totalCount
      pageInfo { hasNextPage endCursor }
      nodes {
        id
        name
        slug
        description
        isPrivate
        lastAddedAt
        items(first: 1) { totalCount }
      }
    }
  }
}`;

const LIST_ITEMS_QUERY = `
query ListItems($id: ID!, $after: String) {
  node(id: $id) {
    ... on UserList {
      items(first: 100, after: $after) {
        pageInfo { hasNextPage endCursor }
        nodes { ... on Repository { id nameWithOwner } }
      }
    }
  }
}`;

const VIEWER_QUERY = `
query Viewer {
  viewer { login name avatarUrl }
}`;

// ---------- GraphQL ----------

export async function fetchViewer(token: string, signal?: AbortSignal): Promise<GitHubProfile> {
  const data = await postGraphql<{
    viewer: { login: string; name: string | null; avatarUrl: string; bio?: string | null };
  }>(token, VIEWER_QUERY, {}, signal);
  return {
    login: data.viewer.login,
    name: data.viewer.name,
    avatarUrl: data.viewer.avatarUrl,
    bio: data.viewer.bio ?? null,
    starredCount: null,
  };
}

export async function fetchUserProfile(
  token: string,
  login: string,
  signal?: AbortSignal,
): Promise<GitHubProfile> {
  const data = await postGraphql<{
    user: {
      login: string;
      name: string | null;
      avatarUrl: string;
      bio: string | null;
      starredRepositories: { totalCount: number };
    } | null;
  }>(token, PROFILE_QUERY, { login }, signal);

  if (!data.user) {
    throw new GitHubError(`找不到 GitHub 用户「${login}」。`, 'not-found', 404);
  }
  return {
    login: data.user.login,
    name: data.user.name,
    avatarUrl: data.user.avatarUrl,
    bio: data.user.bio,
    starredCount: data.user.starredRepositories.totalCount,
  };
}

export async function fetchStarredPage(
  token: string,
  login: string,
  after: string | null,
  signal?: AbortSignal,
): Promise<StarPageResult> {
  const data = await postGraphql<{
    user: {
      starredRepositories: {
        totalCount: number;
        pageInfo: { hasNextPage: boolean; endCursor: string | null };
        edges: { starredAt: string; node: GqlRepoNode }[];
      };
    } | null;
  }>(token, STARRED_QUERY, { login, after }, signal);

  const starred = data.user?.starredRepositories;
  return {
    repos: (starred?.edges ?? []).map((edge) => mapGraphqlRepo(edge.node, edge.starredAt)),
    totalCount: starred?.totalCount ?? null,
    hasNextPage: starred?.pageInfo.hasNextPage ?? false,
    endCursor: starred?.pageInfo.endCursor ?? null,
  };
}

export async function fetchListsPage(
  token: string,
  login: string,
  after: string | null,
  signal?: AbortSignal,
): Promise<ListsPageResult> {
  const data = await postGraphql<{
    user: {
      lists: {
        totalCount: number;
        pageInfo: { hasNextPage: boolean; endCursor: string | null };
        nodes: {
          id: string;
          name: string;
          slug: string;
          description: string | null;
          isPrivate: boolean;
          lastAddedAt: string | null;
          items: { totalCount: number };
        }[];
      };
    } | null;
  }>(token, LISTS_QUERY, { login, after }, signal);

  if (!data.user) {
    throw new GitHubError(`找不到 GitHub 用户「${login}」。`, 'not-found', 404);
  }
  const lists = data.user.lists;
  return {
    lists: lists.nodes.map((node) => ({
      id: node.id,
      slug: node.slug,
      name: node.name,
      description: node.description,
      isPrivate: node.isPrivate,
      itemCount: node.items.totalCount,
      lastAddedAt: node.lastAddedAt,
    })),
    totalCount: lists.totalCount,
    hasNextPage: lists.pageInfo.hasNextPage,
    endCursor: lists.pageInfo.endCursor,
  };
}

interface ListItemsResponse {
  node: {
    items: {
      pageInfo: { hasNextPage: boolean; endCursor: string | null };
      nodes: { id: string; nameWithOwner: string }[];
    };
  } | null;
}

/** 读取某个 Star List 的全部成员（自动翻页）。 */
export async function fetchListRepoRefs(
  token: string,
  listId: string,
  signal?: AbortSignal,
): Promise<{ id: string; nameWithOwner: string }[]> {
  const result: { id: string; nameWithOwner: string }[] = [];
  let after: string | null = null;
  for (let page = 0; page < 50; page += 1) {
    const data: ListItemsResponse = await postGraphql<ListItemsResponse>(
      token,
      LIST_ITEMS_QUERY,
      { id: listId, after },
      signal,
    );

    const items = data.node?.items;
    if (!items) break;
    for (const node of items.nodes) {
      if (node?.id) result.push({ id: node.id, nameWithOwner: node.nameWithOwner });
    }
    if (!items.pageInfo.hasNextPage) break;
    after = items.pageInfo.endCursor;
  }
  return result;
}

// ---------- REST（无 Token 时的公开回退） ----------

interface RestRepoNode {
  id: number;
  node_id: string;
  name: string;
  full_name: string;
  owner: { login: string; avatar_url: string };
  description: string | null;
  html_url: string;
  homepage: string | null;
  stargazers_count: number;
  forks_count: number;
  language: string | null;
  topics?: string[];
  pushed_at: string | null;
  updated_at: string | null;
  archived: boolean;
  fork: boolean;
  private: boolean;
  is_template: boolean;
}

interface RestStarredItem {
  starred_at: string;
  repo: RestRepoNode;
}

function mapRestRepo(repo: RestRepoNode, starredAt: string): StarredRepo {
  return {
    id: repo.node_id,
    name: repo.name,
    nameWithOwner: repo.full_name,
    owner: repo.owner.login,
    ownerAvatarUrl: repo.owner.avatar_url,
    description: repo.description,
    url: repo.html_url,
    homepageUrl: repo.homepage,
    stargazerCount: repo.stargazers_count,
    forkCount: repo.forks_count,
    language: repo.language,
    languageColor: null,
    topics: repo.topics ?? [],
    starredAt,
    pushedAt: repo.pushed_at,
    updatedAt: repo.updated_at,
    isArchived: repo.archived,
    isFork: repo.fork,
    isPrivate: repo.private,
    isTemplate: repo.is_template,
    openGraphImageUrl: null,
    listSlugs: [],
  };
}

export async function fetchRestStarredPage(
  login: string,
  page: number,
  signal?: AbortSignal,
): Promise<StarPageResult> {
  const items = await getRest<RestStarredItem[]>(
    `/users/${encodeURIComponent(login)}/starred?per_page=100&page=${page}&sort=created&direction=desc`,
    'application/vnd.github.star+json',
    signal,
  );
  return {
    repos: items.filter((item) => item?.repo).map((item) => mapRestRepo(item.repo, item.starred_at)),
    totalCount: null,
    hasNextPage: items.length === 100,
    endCursor: null,
  };
}

export async function fetchRestProfile(
  login: string,
  signal?: AbortSignal,
): Promise<GitHubProfile> {
  const user = await getRest<{
    login: string;
    name: string | null;
    avatar_url: string;
    bio: string | null;
  }>(`/users/${encodeURIComponent(login)}`, 'application/vnd.github+json', signal);
  return {
    login: user.login,
    name: user.name,
    avatarUrl: user.avatar_url,
    bio: user.bio,
    starredCount: null,
  };
}
