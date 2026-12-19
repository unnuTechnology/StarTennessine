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
      <!-- 全部内容放进 content 插槽：由卡片自己控制圆角，内部统一 16px 内边距，Banner 可以通栏。 -->
      <div slot="content" class="repo-card__body">
        <div class="repo-card__header">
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

        <div class="repo-card__content">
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
            <span class="repo-card__stat" :title="`${repo.stargazerCount} 个 Star`">
              <m3e-icon name="star" variant="rounded" filled></m3e-icon>
              {{ formatCount(repo.stargazerCount) }}
            </span>
            <span class="repo-card__stat" :title="`Star 于 ${formatDateTime(repo.starredAt)}`">
              <m3e-icon name="schedule" variant="rounded"></m3e-icon>
              {{ formatRelativeTime(repo.starredAt) }}
            </span>
          </div>
        </div>
      </div>
    </m3e-card>
  </article>
</template>

<style scoped>
.repo-card {
  display: flex;
  color: inherit;
  border-radius: var(--st-shape-card);
}

.repo-card__card {
  --m3e-card-shape: var(--st-shape-card);
  --m3e-card-padding: 0px;
  /* 亮色下用最浅容器色（纯白）与页面底色拉开层次；深色下避免纯黑，改用 low 容器色。 */
  --m3e-elevated-card-container-color: light-dark(
    var(--md-sys-color-surface-container-lowest),
    var(--md-sys-color-surface-container-low)
  );

  flex: 1 1 auto;
  min-width: 0;
  width: 100%;
  display: block;
  transition: transform var(--md-sys-motion-spring-fast-spatial);
}

@media (hover: hover) {
  .repo-card__card:hover {
    transform: translateY(-2px);
  }
}

.repo-card__body {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-width: 0;
}

.repo-card__header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 16px 12px;
}

.repo-card__avatar {
  display: block;
  flex: none;
  width: 44px;
  height: 44px;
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
  font-size: 18px;
  font-weight: 600;
  letter-spacing: 0.1px;
}

.repo-card__titles {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.repo-card__name {
  display: block;
  overflow: hidden;
  font-size: var(--md-sys-typescale-title-medium-font-size);
  font-weight: 600;
  line-height: 22px;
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
  font-size: var(--md-sys-typescale-body-medium-font-size);
  line-height: var(--md-sys-typescale-body-medium-line-height);
  letter-spacing: 0.25px;
  color: var(--md-sys-color-on-surface-variant);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.repo-card__lang {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex: none;
  color: var(--md-sys-color-outline);
  font-size: var(--md-sys-typescale-label-small-font-size);
  line-height: var(--md-sys-typescale-label-small-line-height);
}

.repo-card__lang i {
  width: 8px;
  height: 8px;
  border-radius: var(--md-sys-shape-corner-full);
}

.repo-card__badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 28px;
  height: 28px;
  border-radius: var(--md-sys-shape-corner-full);
  background-color: var(--md-sys-color-surface-container-high);
  color: var(--md-sys-color-on-surface-variant);
  --m3e-icon-size: 18px;
}

/* GitHub 的社交媒体预览图是 2:1，通栏铺满卡片宽度 */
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
  gap: 12px;
  padding: 12px 16px 16px;
}

.repo-card__desc {
  display: -webkit-box;
  min-height: 40px;
  overflow: hidden;
  font-size: var(--md-sys-typescale-body-medium-font-size);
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
  align-items: center;
  gap: 16px;
  margin-top: auto;
  padding-top: 4px;
}

/* 元信息用轻量图标 + 文字，不再用可点击观感的 Chip 堆在卡片底部。 */
.repo-card__stat {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: var(--md-sys-typescale-label-medium-font-size, 12px);
  font-weight: 500;
  line-height: var(--md-sys-typescale-label-medium-line-height, 16px);
  color: var(--md-sys-color-on-surface-variant);
  font-variant-numeric: tabular-nums;
}

.repo-card__stat m3e-icon {
  --m3e-icon-size: 16px;
  color: var(--md-sys-color-primary);
}

.repo-card__stat + .repo-card__stat m3e-icon {
  color: var(--md-sys-color-outline);
}

mark {
  padding: 0 2px;
  border-radius: var(--md-sys-shape-corner-extra-small);
  background-color: var(--md-sys-color-primary-container);
  color: var(--md-sys-color-on-primary-container);
}

@media (prefers-reduced-motion: reduce) {
  .repo-card__card {
    transition: none;
  }

  .repo-card__card:hover {
    transform: none;
  }
}
</style>
