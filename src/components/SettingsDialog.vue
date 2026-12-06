<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import AppIcon from '@/components/AppIcon.vue';
import { useSettings } from '@/composables/useSettings';
import { useSync } from '@/composables/useSync';
import { clearLocalData } from '@/lib/db';
import { fetchViewer } from '@/lib/github';
import { SEARCH_ENGINES, type Settings, type ThemeMode } from '@/lib/types';

const props = defineProps<{ open: boolean }>();

const emit = defineEmits<{
  (event: 'close'): void;
  (event: 'saved'): void;
}>();

const { settings, update } = useSettings();
const { progress, error, busy, run } = useSync();

const draft = ref<Settings>({ ...settings.value });
const showToken = ref(false);
const verifying = ref(false);
const tokenStatus = ref<{ text: string; isError: boolean } | null>(null);
const confirmClear = ref(false);
const usernameEl = ref<HTMLInputElement | null>(null);

const themeOptions: { value: ThemeMode; label: string; icon: string }[] = [
  { value: 'system', label: '跟随系统', icon: 'auto-awesome' },
  { value: 'light', label: '浅色', icon: 'light-mode' },
  { value: 'dark', label: '深色', icon: 'dark-mode' },
];

watch(
  () => props.open,
  async (open) => {
    if (!open) return;
    draft.value = { ...settings.value };
    tokenStatus.value = null;
    confirmClear.value = false;
    await nextTick();
    usernameEl.value?.focus();
  },
);

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && props.open) emit('close');
}

onMounted(() => {
  document.addEventListener('keydown', onKeydown);
});

onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown);
});

async function verifyToken(): Promise<void> {
  const token = draft.value.token.trim();
  if (!token || verifying.value) return;
  verifying.value = true;
  tokenStatus.value = null;
  try {
    const viewer = await fetchViewer(token);
    tokenStatus.value = { text: `Token 有效，身份：${viewer.login}`, isError: false };
  } catch (cause) {
    tokenStatus.value = {
      text: cause instanceof Error ? cause.message : String(cause),
      isError: true,
    };
  } finally {
    verifying.value = false;
  }
}

async function save(): Promise<void> {
  const next: Settings = {
    ...draft.value,
    username: draft.value.username.replace(/^@/, '').trim(),
    token: draft.value.token.trim(),
  };
  await update(next);
  emit('saved');
  emit('close');
}

async function clearAll(): Promise<void> {
  await clearLocalData();
  confirmClear.value = false;
  tokenStatus.value = { text: '本地 Star 数据已清除。', isError: false };
}
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="scrim" @click.self="emit('close')">
      <div
        class="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        @click.stop
      >
        <header class="dialog__header">
          <h2 id="settings-title">设置</h2>
          <button type="button" class="icon-button" aria-label="关闭设置" @click="emit('close')">
            <AppIcon name="close" :size="24" />
          </button>
        </header>

        <div class="dialog__body">
          <section class="group">
            <h3>GitHub 账号</h3>

            <label class="text-field">
              <span class="text-field__label">用户名</span>
              <input
                ref="usernameEl"
                v-model="draft.username"
                type="text"
                placeholder="例如 MacroMeng"
                autocomplete="off"
                autocapitalize="off"
                spellcheck="false"
              />
              <span class="text-field__help">
                要浏览其 Star 的 GitHub 账号，填写任意公开用户即可。
              </span>
            </label>

            <div class="text-field">
              <label class="text-field__label" for="settings-token">
                Personal Access Token（可选）
              </label>
              <div class="text-field__row">
                <input
                  id="settings-token"
                  v-model="draft.token"
                  :type="showToken ? 'text' : 'password'"
                  placeholder="ghp_… 或 github_pat_…"
                  autocomplete="off"
                  spellcheck="false"
                />
                <button
                  type="button"
                  class="icon-button"
                  :aria-label="showToken ? '隐藏 Token' : '显示 Token'"
                  @click="showToken = !showToken"
                >
                  <AppIcon :name="showToken ? 'visibility-off' : 'visibility'" :size="20" />
                </button>
                <button
                  type="button"
                  class="button button--tonal button--small"
                  :disabled="!draft.token.trim() || verifying"
                  @click="verifyToken"
                >
                  {{ verifying ? '验证中……' : '验证' }}
                </button>
              </div>
              <span class="text-field__help">
                GitHub 的 Star 列表接口（GraphQL）需要 Token；留空时回退到匿名 REST
                接口（限流 60 次/小时，且无法读取 Star 列表与私有 Star）。Token
                只保存在本机浏览器，不会发送给任何第三方。请使用最小权限的 fine-grained token。
              </span>
              <p v-if="tokenStatus" class="dialog__status" :class="{ 'is-error': tokenStatus.isError }">
                {{ tokenStatus.text }}
              </p>
            </div>
          </section>

          <section class="group">
            <h3>外观</h3>

            <div class="segmented" role="radiogroup" aria-label="主题">
              <button
                v-for="item in themeOptions"
                :key="item.value"
                type="button"
                role="radio"
                class="segmented__item md-state-layer"
                :class="{ 'is-selected': draft.theme === item.value }"
                :aria-checked="draft.theme === item.value"
                @click="draft.theme = item.value"
              >
                <AppIcon :name="item.icon" :size="18" />
                <span>{{ item.label }}</span>
              </button>
            </div>

            <div class="row">
              <span>在搜索栏上方显示一言</span>
              <button
                type="button"
                role="switch"
                class="switch"
                :class="{ 'is-on': draft.quoteEnabled }"
                :aria-checked="draft.quoteEnabled"
                aria-label="在搜索栏上方显示一言"
                @click="draft.quoteEnabled = !draft.quoteEnabled"
              >
                <span class="switch__thumb"></span>
              </button>
            </div>

            <label class="text-field">
              <span class="text-field__label">默认搜索引擎</span>
              <select v-model="draft.engine">
                <option v-for="engine in SEARCH_ENGINES" :key="engine.id" :value="engine.id">
                  {{ engine.label }}
                </option>
              </select>
            </label>
          </section>

          <section class="group">
            <h3>同步与本地数据</h3>

            <div class="row row--wrap">
              <button
                type="button"
                class="button button--tonal"
                :disabled="busy || !settings.username.trim()"
                @click="run('full')"
              >
                <AppIcon name="sync" :size="20" :class="{ 'is-spinning': busy }" />
                <span>全量同步</span>
              </button>
              <button
                type="button"
                class="button button--text"
                :disabled="busy || !settings.username.trim()"
                @click="run('quick')"
              >
                快速刷新
              </button>
            </div>

            <p v-if="busy" class="dialog__status">{{ progress?.message ?? '正在同步……' }}</p>
            <p v-else-if="error" class="dialog__status is-error">{{ error }}</p>
            <p v-else class="text-field__help">
              全量同步会读取全部 Star 仓库并清理已取消 Star 的记录；快速刷新只读取最新两页。
            </p>

            <div class="row row--wrap">
              <template v-if="!confirmClear">
                <button type="button" class="button button--text button--danger" @click="confirmClear = true">
                  清除本地数据
                </button>
              </template>
              <template v-else>
                <span class="text-field__help">确认删除全部本地 Star 仓库与列表？</span>
                <button type="button" class="button button--filled button--danger" @click="clearAll">
                  确认清除
                </button>
                <button type="button" class="button button--text" @click="confirmClear = false">
                  取消
                </button>
              </template>
            </div>
          </section>
        </div>

        <footer class="dialog__footer">
          <button type="button" class="button button--text" @click="emit('close')">取消</button>
          <button type="button" class="button button--filled" @click="save">保存</button>
        </footer>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.scrim {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background-color: color-mix(in srgb, var(--md-sys-color-scrim) 36%, transparent);
}

.dialog {
  display: flex;
  flex-direction: column;
  width: min(560px, 100%);
  max-height: calc(100vh - 48px);
  overflow: hidden;
  border-radius: 28px;
  background-color: var(--md-sys-color-surface-container-high);
  color: var(--md-sys-color-on-surface);
  box-shadow:
    0 4px 8px rgba(0, 0, 0, 0.2),
    0 16px 40px rgba(0, 0, 0, 0.24);
}

.dialog__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24px 24px 8px;
}

.dialog__header h2 {
  font-size: var(--md-sys-typescale-headline-medium-size);
  font-weight: 500;
  line-height: var(--md-sys-typescale-headline-medium-line-height);
}

.dialog__body {
  display: flex;
  flex-direction: column;
  gap: 24px;
  padding: 8px 24px 16px;
  overflow-y: auto;
}

.dialog__footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  padding: 12px 24px 20px;
}

.group {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.group h3 {
  font-size: var(--md-sys-typescale-title-medium-size);
  font-weight: 500;
  line-height: var(--md-sys-typescale-title-medium-line-height);
  color: var(--md-sys-color-primary);
}

.text-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.text-field__label {
  font-size: var(--md-sys-typescale-label-large-size);
  font-weight: 500;
  color: var(--md-sys-color-on-surface-variant);
}

.text-field input,
.text-field select {
  width: 100%;
  height: 48px;
  padding: 0 14px;
  border: 1px solid var(--md-sys-color-outline);
  border-radius: var(--md-sys-shape-corner-small);
  outline: none;
  background-color: var(--md-sys-color-surface-container-lowest);
  color: var(--md-sys-color-on-surface);
  font-size: var(--md-sys-typescale-body-large-size);
  transition: border-color var(--md-sys-motion-duration-short)
    var(--md-sys-motion-easing-emphasized);
}

.text-field input:focus,
.text-field select:focus {
  border-color: var(--md-sys-color-primary);
  box-shadow: inset 0 0 0 1px var(--md-sys-color-primary);
}

.text-field__row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.text-field__row input {
  flex: 1 1 auto;
  min-width: 0;
}

.text-field__help {
  font-size: var(--md-sys-typescale-body-medium-size);
  line-height: var(--md-sys-typescale-body-medium-line-height);
  color: var(--md-sys-color-on-surface-variant);
}

.dialog__status {
  margin: 0;
  font-size: var(--md-sys-typescale-body-medium-size);
  line-height: var(--md-sys-typescale-body-medium-line-height);
  color: var(--md-sys-color-primary);
}

.dialog__status.is-error {
  color: var(--md-sys-color-error);
}

.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: var(--md-sys-typescale-body-large-size);
}

.row--wrap {
  flex-wrap: wrap;
  justify-content: flex-start;
}

.segmented {
  display: flex;
  overflow: hidden;
  border: 1px solid var(--md-sys-color-outline);
  border-radius: var(--md-sys-shape-corner-full);
}

.segmented__item {
  display: flex;
  flex: 1 1 0;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 44px;
  padding: 0 12px;
  color: var(--md-sys-color-on-surface);
  font-size: var(--md-sys-typescale-label-large-size);
  font-weight: 500;
  white-space: nowrap;
}

.segmented__item + .segmented__item {
  border-left: 1px solid var(--md-sys-color-outline);
}

.segmented__item.is-selected {
  background-color: var(--md-sys-color-secondary-container);
  color: var(--md-sys-color-on-secondary-container);
}

.switch {
  position: relative;
  flex: none;
  width: 52px;
  height: 32px;
  padding: 4px;
  border: 2px solid var(--md-sys-color-outline);
  border-radius: var(--md-sys-shape-corner-full);
  background-color: var(--md-sys-color-surface-container-highest);
  transition:
    background-color var(--md-sys-motion-duration-short) var(--md-sys-motion-easing-emphasized),
    border-color var(--md-sys-motion-duration-short) var(--md-sys-motion-easing-emphasized);
}

.switch__thumb {
  display: block;
  width: 16px;
  height: 16px;
  border-radius: var(--md-sys-shape-corner-full);
  background-color: var(--md-sys-color-outline);
  transition:
    transform var(--md-sys-motion-duration-medium) var(--md-sys-motion-easing-emphasized),
    width var(--md-sys-motion-duration-short) var(--md-sys-motion-easing-emphasized),
    background-color var(--md-sys-motion-duration-short) var(--md-sys-motion-easing-emphasized);
}

.switch.is-on {
  border-color: var(--md-sys-color-primary);
  background-color: var(--md-sys-color-primary);
}

.switch.is-on .switch__thumb {
  width: 24px;
  transform: translateX(16px);
  background-color: var(--md-sys-color-on-primary);
}

.icon-button {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: var(--md-sys-shape-corner-full);
  color: var(--md-sys-color-on-surface-variant);
}

.icon-button:hover {
  background-color: color-mix(in srgb, currentColor 10%, transparent);
}

.button {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 44px;
  padding: 0 24px;
  border-radius: var(--md-sys-shape-corner-full);
  font-size: var(--md-sys-typescale-label-large-size);
  font-weight: 500;
  letter-spacing: 0.1px;
  white-space: nowrap;
}

.button--small {
  height: 40px;
  padding: 0 16px;
}

.button--filled {
  background-color: var(--md-sys-color-primary);
  color: var(--md-sys-color-on-primary);
}

.button--tonal {
  background-color: var(--md-sys-color-secondary-container);
  color: var(--md-sys-color-on-secondary-container);
}

.button--text {
  color: var(--md-sys-color-primary);
}

.button--danger {
  color: var(--md-sys-color-error);
}

.button--filled.button--danger {
  background-color: var(--md-sys-color-error);
  color: var(--md-sys-color-on-error);
}

.button:disabled {
  opacity: 0.45;
  cursor: default;
}

:deep(.is-spinning) {
  animation: settings-spin 900ms linear infinite;
}

@keyframes settings-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 560px) {
  .scrim {
    padding: 12px;
  }

  .segmented__item {
    padding: 0 8px;
  }
}
</style>
