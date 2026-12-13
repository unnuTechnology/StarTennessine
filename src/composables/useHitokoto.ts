import { onMounted, ref } from 'vue';
import { DEFAULT_QUOTE, FALLBACK_QUOTES } from '@/lib/types';

export interface Quote {
  text: string;
  from: string;
}

// 仅取「诗词」分类（c=i），替换原先的默认混合分类。
const ENDPOINT = 'https://v1.hitokoto.cn/?c=i&encode=json';
const TIMEOUT_MS = 6000;

function pickFallback(previous?: string): Quote {
  const pool = FALLBACK_QUOTES.filter((item) => item.text !== previous);
  const source = pool.length ? pool : FALLBACK_QUOTES;
  const picked = source[Math.floor(Math.random() * source.length)];
  return picked ?? DEFAULT_QUOTE;
}

/** 一言：优先联网获取，失败或超时则回退到本地语句。 */
export function useHitokoto() {
  const quote = ref<Quote>(DEFAULT_QUOTE);
  const loading = ref(false);
  let controller: AbortController | null = null;

  async function refresh(): Promise<void> {
    controller?.abort();
    controller = new AbortController();
    const current = controller;
    const timer = setTimeout(() => current.abort(), TIMEOUT_MS);
    loading.value = true;
    try {
      const response = await fetch(ENDPOINT, {
        signal: current.signal,
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = (await response.json()) as {
        hitokoto?: string;
        from?: string;
        from_who?: string;
      };
      const text = data.hitokoto?.trim();
      if (!text) throw new Error('empty quote');
      const source = [data.from, data.from_who].filter(Boolean).join(' · ');
      quote.value = { text, from: source || '佚名' };
    } catch {
      quote.value = pickFallback(quote.value.text);
    } finally {
      clearTimeout(timer);
      loading.value = false;
    }
  }

  onMounted(() => {
    void refresh();
  });

  return { quote, loading, refresh };
}
