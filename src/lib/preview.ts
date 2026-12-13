import type { StarredRepo } from './types';

/**
 * 仓库主在仓库设置里上传的自定义 Social preview 托管在这个域名下。
 * GitHub 为几乎所有公开仓库自动生成的默认 OpenGraph 卡片（opengraph.githubassets.com）
 * 不算仓库自己的社交媒体预览。
 */
const CUSTOM_PREVIEW_HOSTS = new Set(['repository-images.githubusercontent.com']);

/**
 * 识别仓库是否真的有社交媒体预览，返回可用的预览图地址。
 *
 * 只有仓库主上传过自定义 Social preview 时才返回地址；没有预览（匿名 REST 同步、
 * GitHub 自动生成的默认卡片）时返回 null，卡片不应显示 Banner。
 */
export function getSocialPreviewUrl(repo: Pick<StarredRepo, 'openGraphImageUrl'>): string | null {
  const url = repo.openGraphImageUrl;
  if (!url) return null;

  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' || !CUSTOM_PREVIEW_HOSTS.has(parsed.hostname)) return null;
    return parsed.href;
  } catch {
    return null;
  }
}
