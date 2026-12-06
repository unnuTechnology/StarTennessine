<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import AppIcon from '@/components/AppIcon.vue';
import { formatCount, formatDateTime, formatRelativeTime, highlightSegments } from '@/lib/format';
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

watch(
  () => props.repo.openGraphImageUrl,
  () => {
    imageFailed.value = false;
    shouldLoadImage.value = false;
  },
);

// 预览图来自 GitHub 的 OpenGraph 服务，一次请求过多会触发 429。
// 仅在卡片接近视口时才真正加载图片，其余保持占位图形。
onMounted(() => {
  if (!props.repo.openGraphImageUrl) return;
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
});

onBeforeUnmount(() => {
  observer?.disconnect();
  observer = null;
});

const showImage = computed(
  () => Boolean(props.repo.openGraphImageUrl) && shouldLoadImage.value && !imageFailed.value,
);
const monogram = computed(() => (props.repo.owner[0] ?? '?').toUpperCase());
const nameSegments = computed(() => highlightSegments(props.repo.name, props.query ?? ''));
const descSegments = computed(() =>
  highlightSegments(props.repo.description ?? '', props.query ?? ''),
);
</script>

<template>
  <a class="card" :href="repo.url" target="_blank" rel="noopener noreferrer">
    <header class="card__header">
      <span class="card__avatar">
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
        <span v-else class="card__monogram">{{ monogram }}</span>
      </span>
      <span class="card__titles">
        <span class="card__name">
          <template v-for="(segment, index) in nameSegments" :key="index">
            <mark v-if="segment.match">{{ segment.text }}</mark>
            <template v-else>{{ segment.text }}</template>
          </template>
        </span>
        <span class="card__owner">
          {{ repo.owner }}
          <span v-if="repo.language" class="card__lang">
            <i :style="{ backgroundColor: repo.languageColor || 'var(--md-sys-color-outline)' }"></i>
            {{ repo.language }}
          </span>
        </span>
      </span>
      <span v-if="repo.isArchived" class="card__badge" title="已归档" aria-label="已归档">
        <AppIcon name="archive" :size="18" />
      </span>
      <span v-else-if="repo.isPrivate" class="card__badge" title="私有仓库" aria-label="私有仓库">
        <AppIcon name="lock" :size="18" />
      </span>
    </header>

    <div ref="mediaEl" class="card__media">
      <img
        v-if="showImage"
        :src="repo.openGraphImageUrl ?? undefined"
        alt=""
        loading="lazy"
        decoding="async"
        @error="imageFailed = true"
      />
      <svg v-else class="card__placeholder" viewBox="0 0 160 120" aria-hidden="true">
        <path
          d="M74 18c5-7 15-6 18 3l10 24c3 8-3 17-11 17H69c-9 0-15-10-11-18l16-26z"
          fill="currentColor"
        />
        <path
          d="M46 62l5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2 5-10z"
          fill="currentColor"
        />
        <rect x="82" y="64" width="34" height="32" rx="7" fill="currentColor" />
      </svg>
    </div>

    <div class="card__body">
      <p class="card__desc">
        <template v-if="repo.description">
          <template v-for="(segment, index) in descSegments" :key="index">
            <mark v-if="segment.match">{{ segment.text }}</mark>
            <template v-else>{{ segment.text }}</template>
          </template>
        </template>
        <span v-else class="card__desc-empty">暂无描述</span>
      </p>
      <div class="card__chips">
        <span class="chip" :title="`${repo.stargazerCount} 个 Star`">
          <AppIcon name="star" :filled="true" :size="18" />
          <span>{{ formatCount(repo.stargazerCount) }}</span>
        </span>
        <span class="chip" :title="`Star 于 ${formatDateTime(repo.starredAt)}`">
          <AppIcon name="schedule" :size="18" />
          <span>{{ formatRelativeTime(repo.starredAt) }}</span>
        </span>
      </div>
    </div>
  </a>
</template>

<style scoped>
.card {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--st-card-border);
  border-radius: var(--md-sys-shape-corner-medium);
  background-color: var(--st-card-bg);
  color: inherit;
  transition:
    transform var(--md-sys-motion-duration-medium) var(--md-sys-motion-easing-emphasized),
    box-shadow var(--md-sys-motion-duration-medium) var(--md-sys-motion-easing-emphasized),
    border-color var(--md-sys-motion-duration-short) var(--md-sys-motion-easing-emphasized);
}

.card:hover {
  transform: translateY(-3px);
  border-color: var(--md-sys-color-outline);
  box-shadow:
    0 3px 6px rgba(0, 0, 0, 0.16),
    0 12px 24px rgba(0, 0, 0, 0.14);
}

.card__header {
  display: flex;
  align-items: center;
  gap: 16px;
  min-height: 72px;
  padding: 12px 12px 12px 16px;
}

.card__avatar {
  position: relative;
  flex: none;
  width: 40px;
  height: 40px;
  overflow: hidden;
  border-radius: var(--md-sys-shape-corner-full);
  background-color: var(--md-sys-color-primary-container);
}

.card__avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.card__monogram {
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

.card__titles {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.card__name {
  overflow: hidden;
  font-size: var(--md-sys-typescale-title-medium-size);
  font-weight: 500;
  line-height: var(--md-sys-typescale-title-medium-line-height);
  letter-spacing: 0.15px;
  color: var(--md-sys-color-on-surface);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card__owner {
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

.card__lang {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex: none;
  color: var(--md-sys-color-outline);
  font-size: var(--md-sys-typescale-label-small-size);
}

.card__lang i {
  width: 8px;
  height: 8px;
  border-radius: var(--md-sys-shape-corner-full);
}

.card__badge {
  display: inline-flex;
  flex: none;
  color: var(--md-sys-color-outline);
}

.card__media {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 188px;
  overflow: hidden;
  background-color: var(--st-card-media-bg);
}

.card__media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.card__placeholder {
  width: 160px;
  height: 120px;
  color: var(--md-sys-color-outline-variant);
  opacity: 0.9;
}

.card__body {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 16px;
  padding: 16px;
}

.card__desc {
  display: -webkit-box;
  min-height: 40px;
  margin: 0;
  overflow: hidden;
  font-size: var(--md-sys-typescale-body-medium-size);
  line-height: var(--md-sys-typescale-body-medium-line-height);
  letter-spacing: 0.25px;
  color: var(--md-sys-color-on-surface-variant);
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.card__desc-empty {
  font-style: italic;
  opacity: 0.6;
}

.card__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: auto;
}

.chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 32px;
  padding: 6px 16px 6px 8px;
  border-radius: var(--md-sys-shape-corner-small);
  background-color: var(--st-chip-bg);
  box-shadow:
    0 1px 2px rgba(0, 0, 0, 0.24),
    0 1px 3px rgba(0, 0, 0, 0.14);
  color: var(--md-sys-color-on-surface);
  font-family: var(--st-font-mono);
  font-size: var(--md-sys-typescale-label-small-size);
  font-weight: 500;
  line-height: var(--md-sys-typescale-label-small-line-height);
  letter-spacing: 0.5px;
  white-space: nowrap;
}

.chip :deep(.app-icon) {
  color: var(--md-sys-color-primary);
}

mark {
  padding: 0 2px;
  border-radius: 3px;
  background-color: var(--md-sys-color-primary-container);
  color: var(--md-sys-color-on-primary-container);
}
</style>
