<script setup lang="ts">
import { MIconButton, MTooltip } from 'material/vue';
import { iconMarkup } from '@/lib/icons';
import { useHitokoto } from '@/composables/useHitokoto';

const { quote, loading, refresh } = useHitokoto();

const refreshIcon = iconMarkup('refresh');
</script>

<template>
  <figure class="hitokoto">
    <blockquote class="hitokoto__text">{{ quote.text }}</blockquote>
    <figcaption class="hitokoto__footer">
      <span class="hitokoto__from">—— {{ quote.from }}</span>
      <MIconButton
        id="hitokoto-refresh"
        class="hitokoto__refresh"
        :class="{ 'is-spinning': loading }"
        size="xs"
        :icon="refreshIcon"
        :disabled="loading"
        aria-label="换一句"
        @click="refresh"
      />
      <MTooltip for="hitokoto-refresh" text="换一句" />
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
  color: var(--mtrl-sys-color-on-surface);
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
  color: var(--mtrl-sys-color-on-surface-variant);
}

.hitokoto__refresh {
  color: var(--mtrl-sys-color-outline);
}

.hitokoto__refresh.is-spinning::part(icon) {
  animation: hitokoto-spin 900ms linear infinite;
}

@keyframes hitokoto-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .hitokoto__refresh.is-spinning::part(icon) {
    animation: none;
  }
}
</style>
