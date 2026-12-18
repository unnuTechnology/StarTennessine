<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { formatCount, formatDateTime, formatRelativeTime, highlightSegments } from '@/lib/format';
import { getSocialPreviewUrl } from '@/lib/preview';
import type { StarredRepo } from '@/lib/types';

const props = defineProps<{
  repo: StarredRepo;
  /** 搜索关键词，用于高亮仓库名与描述。 */
  query?: string;
}>();

const imageFailed = ref(false);
const avatarFailed = ref(false);
const shouldLoadImage = ref(false);
const mediaEl = ref<HTMLElement | null>(null);
let observer: IntersectionObserver | null = null;

/** 仓库自己的社交媒体预览图；没有预览时为 null，卡片不显示 Banner。 */
const previewUrl = computed(() => getSocialPreviewUrl(props.repo));
/** 图片加载失败同样视为没有可用预览。 */
const showBanner = computed(() => previewUrl.value !== null && !imageFailed.value);
const showImage = computed(() => showBanner.value && shouldLoadImage.value);

const monogram = computed(() => (props.repo.owner[0] ?? '?').toUpperCase());
const nameSegments = computed(() => highlightSegments(props.repo.name, props.query ?? ''));
const descSegments = computed(() =>
  highlightSegments(props.repo.description ?? '', props.query ?? ''),
);

// 预览图来自 GitHub 的图片服务，一次请求过多会触发 429。
// 仅在卡片接近视口时才真正加载图片。
function observeMedia(): void {
  observer?.disconnect();
  observer = null;
  if (!previewUrl.value) return;

  if (typeof IntersectionObserver === 'undefined') {
    shouldLoadImage.value = true;
    return;
  }

  observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      shouldLoadImage.value = true;
      observer?.disconnect();
      observer = null;
    },
    { rootMargin: '200px 0px' },
  );
  if (mediaEl.value) observer.observe(mediaEl.value);
}

onMounted(observeMedia);

watch(previewUrl, async () => {
  imageFailed.value = false;
  shouldLoadImage.value = false;
  await nextTick();
  observeMedia();
});

onBeforeUnmount(() => {
  observer?.disconnect();
  observer = null;
});
</script>

<template>
  <article class="repo-card">
    <m3e-card
      class="repo-card__card"
      variant="elevated"
      actionable
      :href="repo.url"
      target="_blank"
      rel="noopener noreferrer"
    >
      <div slot="header" class="repo-card__header">
        <span class="repo-card__avatar">
          <!-- 头像直接用 GitHub 的 avatar 服务；失败时回退为首字母圆标 -->
          <img
            v-if="!avatarFailed"
            :src="repo.ownerAvatarUrl"
            alt=""
            loading="lazy"
            decoding="async"
            referrerpolicy="no-referrer"
            @error="avatarFailed = true"
          />
          <span v-else class="repo-card__monogram">{{ monogram }}</span>
        </span>
        <span class="repo-card__titles">
          <span class="repo-card__name">
            <template v-for="(segment, index) in nameSegments" :key="index">
              <mark v-if="segment.match">{{ segment.text }}</mark>
              <template v-else>{{ segment.text }}</template>
            </template>
          </span>
          <span class="repo-card__owner">
            {{ repo.owner }}
            <span v-if="repo.language" class="repo-card__lang">
              <i :style="{ backgroundColor: repo.languageColor || 'var(--md-sys-color-outline)' }"></i>
              {{ repo.language }}
            </span>
          </span>
        </span>
        <span
          v-if="repo.isArchived || repo.isPrivate"
          class="repo-card__badge"
          role="img"
          :title="repo.isArchived ? '已归档' : '私有仓库'"
          :aria-label="repo.isArchived ? '已归档' : '私有仓库'"
        >
          <m3e-icon :name="repo.isArchived ? 'archive' : 'lock'" variant="rounded"></m3e-icon>
        </span>
      </div>

      <!-- 只有仓库真的设置了社交媒体预览时才显示 Banner -->
      <div v-if="showBanner" ref="mediaEl" class="repo-card__media">
        <img
          v-if="showImage"
          :src="previewUrl ?? undefined"
          alt=""
          loading="lazy"
          decoding="async"
          @error="imageFailed = true"
        />
      </div>

      <div slot="content" class="repo-card__content">
        <p class="repo-card__desc">
          <template v-if="repo.description">
            <template v-for="(segment, index) in descSegments" :key="index">
              <mark v-if="segment.match">{{ segment.text }}</mark>
              <template v-else>{{ segment.text }}</template>
            </template>
          </template>
          <span v-else class="repo-card__desc-empty">暂无描述</span>
        </p>
        <div class="repo-card__meta">
          <m3e-chip variant="elevated" :title="`${repo.stargazerCount} 个 Star`">
            <m3e-icon slot="icon" name="star" variant="rounded" filled></m3e-icon>
            {{ formatCount(repo.stargazerCount) }}
          </m3e-chip>
          <m3e-chip variant="elevated" :title="`Star 于 ${formatDateTime(repo.starredAt)}`">
            <m3e-icon slot="icon" name="schedule" variant="rounded"></m3e-icon>
            {{ formatRelativeTime(repo.starredAt) }}
          </m3e-chip>
        </div>
      </div>
    </m3e-card>
  </article>
</template>

<style scoped>
.repo-card {
  display: flex;
  color: inherit;
  border-radius: var(--md-sys-shape-corner-medium);
}

.repo-card__card {
  flex: 1 1 auto;
  min-width: 0;
  width: 100%;
  display: block;
}

.repo-card__header {
  display: flex;
  align-items: center;
  gap: 16px;
  min-height: 72px;
  padding: 12px 12px 12px 16px;
}

.repo-card__avatar {
  display: block;
  flex: none;
  width: 40px;
  height: 40px;
  overflow: hidden;
  border-radius: var(--md-sys-shape-corner-full);
  background-color: var(--md-sys-color-primary-container);
}

.repo-card__avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.repo-card__monogram {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  color: var(--md-sys-color-on-primary-container);
  font-size: 16px;
  font-weight: 500;
  letter-spacing: 0.1px;
}

.repo-card__titles {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.repo-card__name {
  display: block;
  overflow: hidden;
  font-size: var(--md-sys-typescale-title-medium-size);
  font-weight: 500;
  line-height: var(--md-sys-typescale-title-medium-line-height);
  letter-spacing: 0.15px;
  color: var(--md-sys-color-on-surface);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.repo-card__owner {
  display: flex;
  align-items: center;
  gap: 8px;
  overflow: hidden;
  font-size: var(--md-sys-typescale-body-medium-size);
  line-height: var(--md-sys-typescale-body-medium-line-height);
  letter-spacing: 0.25px;
  color: var(--md-sys-color-on-surface-variant);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.repo-card__lang {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex: none;
  color: var(--md-sys-color-outline);
  font-size: var(--md-sys-typescale-label-small-size);
}

.repo-card__lang i {
  width: 8px;
  height: 8px;
  border-radius: var(--md-sys-shape-corner-full);
}

.repo-card__badge {
  display: inline-flex;
  flex: none;
  color: var(--md-sys-color-outline);
}

/* GitHub 的社交媒体预览图是 2:1 */
.repo-card__media {
  aspect-ratio: 2 / 1;
  background-color: var(--md-sys-color-surface-container-high);
}

.repo-card__media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.repo-card__content {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 16px;
}

.repo-card__desc {
  display: -webkit-box;
  min-height: 40px;
  overflow: hidden;
  font-size: var(--md-sys-typescale-body-medium-size);
  line-height: var(--md-sys-typescale-body-medium-line-height);
  letter-spacing: 0.25px;
  color: var(--md-sys-color-on-surface-variant);
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.repo-card__desc-empty {
  font-style: italic;
  opacity: 0.6;
}

.repo-card__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: auto;
  padding-top: 16px;
}

.repo-card__meta m3e-chip {
  --m3e-chip-label-text-font-family: var(--st-font-mono);
  --m3e-chip-label-text-font-size: var(--md-sys-typescale-label-small-size);
  --m3e-chip-label-text-font-weight: 500;
}

.repo-card__meta m3e-icon {
  color: var(--md-sys-color-primary);
}

mark {
  padding: 0 2px;
  border-radius: 3px;
  background-color: var(--md-sys-color-primary-container);
  color: var(--md-sys-color-on-primary-container);
}
</style>
