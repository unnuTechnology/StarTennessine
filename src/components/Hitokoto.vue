<script setup lang="ts">
import { useHitokoto } from '@/composables/useHitokoto';

const { quote, loading, refresh } = useHitokoto();
</script>

<template>
  <figure class="hitokoto">
    <blockquote class="hitokoto__text">{{ quote.text }}</blockquote>
    <figcaption class="hitokoto__footer">
      <span class="hitokoto__from">—— {{ quote.from }}</span>
      <m3e-icon-button
        id="hitokoto-refresh"
        class="hitokoto__refresh"
        size="extra-small"
        :disabled="loading"
        aria-label="换一句"
        @click="refresh"
      >
        <m3e-icon name="refresh" variant="rounded" :class="{ 'is-spinning': loading }"></m3e-icon>
      </m3e-icon-button>
      <m3e-tooltip for="hitokoto-refresh">换一句</m3e-tooltip>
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
  font-size: clamp(22px, 3.2vw, var(--md-sys-typescale-display-small-font-size));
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
  color: var(--md-sys-color-outline);
}

.hitokoto__refresh .is-spinning {
  animation: hitokoto-spin 900ms linear infinite;
}

@keyframes hitokoto-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .hitokoto__refresh .is-spinning {
    animation: none;
  }
}
</style>
