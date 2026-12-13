import { onBeforeUnmount, ref, type Ref } from 'vue';

/**
 * 响应式媒体查询。新标签页只在浏览器里运行，因此在 setup 阶段就同步取一次初始值，
 * 避免首帧渲染成另一种布局后再切换。
 */
export function useMediaQuery(query: string): Ref<boolean> {
  const mediaQuery = window.matchMedia(query);
  const matches = ref(mediaQuery.matches);

  function onChange(event: MediaQueryListEvent): void {
    matches.value = event.matches;
  }

  mediaQuery.addEventListener('change', onChange);
  onBeforeUnmount(() => mediaQuery.removeEventListener('change', onChange));

  return matches;
}
