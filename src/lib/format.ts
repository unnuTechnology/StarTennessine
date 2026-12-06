/** 展示层格式化与搜索工具。 */

const relativeTime = new Intl.RelativeTimeFormat('zh-CN', { numeric: 'auto' });
const fullDate = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium' });
const absoluteDateTime = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'medium', timeStyle: 'short' });

/** Star 数：超过一万用「万」，超过一千用 k。 */
export function formatCount(count: number): string {
  if (!Number.isFinite(count) || count < 0) return '0';
  if (count >= 10_000) return `${trimZero(count / 10_000)} 万`;
  if (count >= 1_000) return `${trimZero(count / 1_000)}k`;
  return String(count);
}

function trimZero(value: number): string {
  return value.toFixed(1).replace(/\.0$/, '');
}

/** 相对时间，例如「3 天前」「2 个月前」。 */
export function formatRelativeTime(iso: string | null | undefined): string {
  if (!iso) return '未知';
  const time = new Date(iso).getTime();
  if (Number.isNaN(time)) return '未知';

  const diff = time - Date.now();
  const abs = Math.abs(diff);
  if (abs < 60_000) return '刚刚';

  if (abs < 3_600_000) return relativeTime.format(Math.round(diff / 60_000), 'minute');
  if (abs < 86_400_000) return relativeTime.format(Math.round(diff / 3_600_000), 'hour');
  if (abs < 2_592_000_000) return relativeTime.format(Math.round(diff / 86_400_000), 'day');
  if (abs < 31_536_000_000) return relativeTime.format(Math.round(diff / 2_592_000_000), 'month');
  return relativeTime.format(Math.round(diff / 31_536_000_000), 'year');
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '未知';
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '未知' : fullDate.format(date);
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '尚未同步';
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '尚未同步' : absoluteDateTime.format(date);
}

export interface TextSegment {
  text: string;
  match: boolean;
}

/** 把文本按搜索关键词切分，供高亮渲染使用。 */
export function highlightSegments(text: string, query: string): TextSegment[] {
  const keyword = query.trim();
  if (!keyword || !text) return [{ text, match: false }];

  const lowerText = text.toLowerCase();
  const lowerKeyword = keyword.toLowerCase();
  const segments: TextSegment[] = [];
  let cursor = 0;

  for (;;) {
    const index = lowerText.indexOf(lowerKeyword, cursor);
    if (index === -1) break;
    if (index > cursor) segments.push({ text: text.slice(cursor, index), match: false });
    segments.push({ text: text.slice(index, index + keyword.length), match: true });
    cursor = index + keyword.length;
  }
  if (cursor < text.length) segments.push({ text: text.slice(cursor), match: false });
  return segments.length ? segments : [{ text, match: false }];
}

/** 把查询串拆成多个关键词（空格分隔）。 */
export function splitKeywords(query: string): string[] {
  return query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
}
