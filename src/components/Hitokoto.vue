<script setup lang="ts">
import AppIcon from '@/components/AppIcon.vue';
import { useHitokoto } from '@/composables/useHitokoto';

const { quote, loading, refresh } = useHitokoto();
</script>

<template>
  <figure class="hitokoto">
    <blockquote class="hitokoto__text">{{ quote.text }}</blockquote>
    <figcaption class="hitokoto__footer">
      <span class="hitokoto__from">—— {{ quote.from }}</span>
      <button
        type="button"
        class="hitokoto__refresh md-state-layer"
        :disabled="loading"
        aria-label="换一句"
        title="换一句"
        @click="refresh"
      >
        <AppIcon name="refresh" :size="18" :class="{ 'is-spinning': loading }" />
      </button>
    </figcaption>
  </figure>
</template>

<style scoped>
.hitokoto {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  margin: 0;
}

.hitokoto__text {
  margin: 0;
  font-family: var(--st-font-serif);
  font-size: clamp(22px, 3.2vw, var(--md-sys-typescale-display-small-size));
  font-weight: 700;
  line-height: 1.3;
  color: var(--md-sys-color-on-surface);
  text-wrap: pretty;
}

.hitokoto__footer {
  display: flex;
  align-items: center;
  gap: 12px;
}

.hitokoto__from {
  font-family: var(--st-font-serif);
  font-size: clamp(15px, 1.8vw, 24px);
  font-weight: 300;
  line-height: 1.4;
  color: var(--md-sys-color-on-surface-variant);
}

.hitokoto__refresh {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: var(--md-sys-shape-corner-full);
  color: var(--md-sys-color-outline);
  opacity: 0.55;
  transition: opacity var(--md-sys-motion-duration-short)
    var(--md-sys-motion-easing-emphasized);
}

.hitokoto__refresh:hover,
.hitokoto__refresh:focus-visible {
  opacity: 1;
}

.hitokoto__refresh:disabled {
  cursor: default;
}

:deep(.is-spinning) {
  animation: hitokoto-spin 900ms linear infinite;
}

@keyframes hitokoto-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  :deep(.is-spinning) {
    animation: none;
  }
}
</style>
