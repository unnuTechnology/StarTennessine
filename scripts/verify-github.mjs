// 一次性校验脚本：用真实 GitHub API 验证 src/lib/github.ts 中的查询是否可用。
// 用法：$env:GH_TOKEN = (gh auth token); node scripts/verify-github.mjs
import { readFileSync } from 'node:fs';

const token = process.env.GH_TOKEN;
if (!token) {
  console.error('missing GH_TOKEN');
  process.exit(1);
}

const source = readFileSync(new URL('../src/lib/github.ts', import.meta.url), 'utf8');
const pick = (name) => {
  const match = source.match(new RegExp(`const ${name} = \`([\\s\\S]*?)\`;`));
  if (!match) throw new Error(`query ${name} not found`);
  // 源码里 STARRED_QUERY 通过模板插值引用 REPO_FRAGMENT，这里按运行时语义展开。
  return match[1].replace(/\$\{REPO_FRAGMENT\}/g, () => pick('REPO_FRAGMENT'));
};

async function graphql(name, variables) {
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `bearer ${token}`,
      'Content-Type': 'application/json',
      Accept: 'application/vnd.github+json',
    },
    body: JSON.stringify({ query: pick(name), variables }),
  });
  const payload = await response.json();
  if (payload.errors?.length) {
    throw new Error(`${name}: ${JSON.stringify(payload.errors.map((e) => e.message))}`);
  }
  return payload.data;
}

const login = process.argv[2] ?? 'MacroMeng';

const profile = await graphql('PROFILE_QUERY', { login });
console.log('PROFILE', profile.user.login, profile.user.starredRepositories.totalCount);

const starred = await graphql('STARRED_QUERY', { login, after: null });
const edges = starred.user.starredRepositories.edges;
console.log('STARRED', edges.length, 'hasNextPage', starred.user.starredRepositories.pageInfo.hasNextPage);
console.log('  sample', JSON.stringify(edges[0].node.nameWithOwner), edges[0].starredAt);
console.log(
  '  fields',
  Object.keys(edges[0].node).join(','),
  '| topics',
  edges[0].node.repositoryTopics.nodes.length,
  '| og',
  Boolean(edges[0].node.openGraphImageUrl),
);

const lists = await graphql('LISTS_QUERY', { login, after: null });
console.log('LISTS', lists.user.lists.totalCount, lists.user.lists.nodes.length);
const firstList = lists.user.lists.nodes[0];
console.log('  first', firstList.name, firstList.slug, 'items', firstList.items.totalCount);

const items = await graphql('LIST_ITEMS_QUERY', { id: firstList.id, after: null });
console.log('LIST_ITEMS', items.node.items.nodes.length, JSON.stringify(items.node.items.nodes[0]));

const viewer = await graphql('VIEWER_QUERY', {});
console.log('VIEWER', viewer.viewer.login);
