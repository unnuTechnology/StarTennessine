<script setup lang="ts">
import { nextTick, ref, watch } from 'vue';
import {
  MButton,
  MButtonGroup,
  MButtonGroupItem,
  MBottomSheet,
  MDivider,
  MProgress,
  MSelect,
  MSelectOption,
  MSideSheet,
  MSwitch,
  MTextField,
  type Exposed,
} from 'material/vue';
import type { TextFieldElement } from 'material/elements';
import { useMediaQuery } from '@/composables/useMediaQuery';
import { useSettings } from '@/composables/useSettings';
import { useSync } from '@/composables/useSync';
import { clearLocalData } from '@/lib/db';
import { fetchViewer } from '@/lib/github';
import { iconMarkup } from '@/lib/icons';
import {
  COLOR_SCHEMES,
  SEARCH_ENGINES,
  type ColorSchemeId,
  type SearchEngineId,
  type Settings,
  type ThemeMode,
} from '@/lib/types';

const props = defineProps<{ open: boolean }>();

const emit = defineEmits<{
  (event: 'close'): void;
  (event: 'saved'): void;
}>();

const { settings, update } = useSettings();
const { progress, error, busy, run } = useSync();

/**
 * 宽屏用从右侧滑出的 Side Sheet，窄屏用底部上滑的 Bottom Sheet。
 * 两者共用同一份表单内容，避免维护两套设置界面。
 */
const isWide = useMediaQuery('(min-width: 900px)');

const draft = ref<Settings>({ ...settings.value });
const showToken = ref(false);
const verifying = ref(false);
const tokenStatus = ref<{ text: string; isError: boolean } | null>(null);
const confirmClear = ref(false);
const usernameField = ref<(InstanceType<typeof MTextField> & Exposed<TextFieldElement>) | null>(null);

const themeOptions: { value: ThemeMode; label: string; icon: string }[] = [
  { value: 'system', label: '跟随系统', icon: iconMarkup('auto-awesome') },
  { value: 'light', label: '浅色', icon: iconMarkup('light-mode') },
  { value: 'dark', label: '深色', icon: iconMarkup('dark-mode') },
];

const syncIcon = iconMarkup('sync');
const visibilityIcon = iconMarkup('visibility');
const visibilityOffIcon = iconMarkup('visibility-off');

watch(
  () => props.open,
  async (open) => {
    if (!open) return;
    draft.value = { ...settings.value };
    tokenStatus.value = null;
    confirmClear.value = false;

    // 抽屉打开时会自己把焦点放到第一个可聚焦元素（关闭按钮），并在下一帧确认一次，
    // 所以等这一帧的回调都跑完，再把焦点移到用户名输入框。
    await nextTick();
    requestAnimationFrame(() => {
      setTimeout(() => usernameField.value?.element?.focus(), 0);
    });
  },
);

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

function onThemeChange(event: CustomEvent<{ value: string | string[] | null }>): void {
  const value = event.detail.value;
  if (value === 'system' || value === 'light' || value === 'dark') {
    draft.value.theme = value;
  }
}

function onEngineChange(event: CustomEvent<{ value: string | null }>): void {
  const value = event.detail.value;
  if (value && SEARCH_ENGINES.some((engine) => engine.id === value)) {
    draft.value.engine = value as SearchEngineId;
  }
}

function onSchemeChange(event: CustomEvent<{ value: string | null }>): void {
  const value = event.detail.value;
  if (value && COLOR_SCHEMES.some((scheme) => scheme.id === value)) {
    draft.value.scheme = value as ColorSchemeId;
  }
}
</script>

<template>
  <component
    :is="isWide ? MSideSheet : MBottomSheet"
    class="settings"
    :open="open"
    variant="modal"
    headline="设置"
    aria-label="设置"
    :position="isWide ? 'end' : undefined"
    :width="isWide ? 400 : undefined"
    :max-width="isWide ? undefined : 640"
    :expanded="isWide ? undefined : open"
    @close="emit('close')"
  >
    <div class="settings__body">
      <section class="group">
        <h3>GitHub 账号</h3>

        <MTextField
          ref="usernameField"
          v-model="draft.username"
          variant="outlined"
          label="用户名"
          placeholder="例如 MacroMeng"
          supporting-text="要浏览其 Star 的 GitHub 账号，填写任意公开用户即可。"
          autocomplete="off"
        />

        <div class="field">
          <MTextField
            v-model="draft.token"
            class="field__input"
            variant="outlined"
            :type="showToken ? 'text' : 'password'"
            label="Personal Access Token（可选）"
            placeholder="ghp_… 或 github_pat_…"
            :trailing-icon="showToken ? visibilityOffIcon : visibilityIcon"
            :trailing-icon-label="showToken ? '隐藏 Token' : '显示 Token'"
            autocomplete="off"
            @trailing="showToken = !showToken"
          />
          <MButton
            class="field__action"
            variant="tonal"
            :disabled="!draft.token.trim() || verifying"
            @click="verifyToken"
          >
            {{ verifying ? '验证中……' : '验证' }}
          </MButton>
        </div>

        <p class="help">
          GitHub 的 Star 列表接口（GraphQL）需要 Token；留空时回退到匿名 REST
          接口（限流 60 次/小时，且无法读取 Star 列表与私有 Star）。Token
          只保存在本机浏览器，不会发送给任何第三方。请使用最小权限的 fine-grained token。
        </p>
        <p v-if="tokenStatus" class="status" :class="{ 'is-error': tokenStatus.isError }">
          {{ tokenStatus.text }}
        </p>
      </section>

      <MDivider />

      <section class="group">
        <h3>外观</h3>

        <MButtonGroup
          class="settings__themes"
          :model-value="draft.theme"
          kind="connected"
          selection="single"
          required
          size="m"
          aria-label="主题"
          @change="onThemeChange"
        >
          <MButtonGroupItem
            v-for="item in themeOptions"
            :key="item.value"
            :value="item.value"
            :label="item.label"
            :icon="item.icon"
          />
        </MButtonGroup>

        <div class="row">
          <span>在搜索栏上方显示一言</span>
          <MSwitch v-model="draft.quoteEnabled" aria-label="在搜索栏上方显示一言" />
        </div>

        <MSelect
          :model-value="draft.scheme"
          variant="outlined"
          label="调色方案"
          supporting-text="颜色由 Material 动态取色从种子色生成，保存后生效。"
          @change="onSchemeChange"
        >
          <MSelectOption
            v-for="scheme in COLOR_SCHEMES"
            :key="scheme.id"
            :value="scheme.id"
            :label="scheme.label"
          />
        </MSelect>

        <MSelect
          :model-value="draft.engine"
          variant="outlined"
          label="默认搜索引擎"
          @change="onEngineChange"
        >
          <MSelectOption
            v-for="engine in SEARCH_ENGINES"
            :key="engine.id"
            :value="engine.id"
            :label="engine.label"
          />
        </MSelect>
      </section>

      <MDivider />

      <section class="group">
        <h3>同步与本地数据</h3>

        <div class="row row--wrap">
          <MButton
            variant="tonal"
            :icon="syncIcon"
            :class="{ 'is-spinning': busy }"
            :disabled="busy || !settings.username.trim()"
            @click="run('full')"
          >
            全量同步
          </MButton>
          <MButton
            variant="text"
            :disabled="busy || !settings.username.trim()"
            @click="run('quick')"
          >
            快速刷新
          </MButton>
        </div>

        <MProgress v-if="busy" indeterminate shape="wavy" aria-label="同步进度" />
        <p v-if="busy" class="status">{{ progress?.message ?? '正在同步……' }}</p>
        <p v-else-if="error" class="status is-error">{{ error }}</p>
        <p v-else class="help">
          全量同步会读取全部 Star 仓库并清理已取消 Star 的记录；快速刷新只读取最新两页。
        </p>

        <div class="row row--wrap">
          <MButton
            v-if="!confirmClear"
            variant="text"
            class="is-danger"
            @click="confirmClear = true"
          >
            清除本地数据
          </MButton>
          <template v-else>
            <span class="help">确认删除全部本地 Star 仓库与列表？</span>
            <MButton variant="filled" class="is-danger is-danger--filled" @click="clearAll">
              确认清除
            </MButton>
            <MButton variant="text" @click="confirmClear = false">取消</MButton>
          </template>
        </div>
      </section>

      <footer class="settings__actions">
        <MButton variant="text" @click="emit('close')">取消</MButton>
        <MButton variant="filled" @click="save">保存</MButton>
      </footer>
    </div>
  </component>
</template>

<style scoped>
.settings__body {
  display: flex;
  flex-direction: column;
  gap: 24px;
  /* 抽屉的正文区自身可滚动，这里不再设置高度上限，让内容自然撑开并由外层滚动。 */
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
  color: var(--mtrl-sys-color-primary);
}

.field {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}

.field__input {
  flex: 1 1 auto;
  min-width: 0;
}

.field__action {
  flex: none;
  /* 与文本框（56px）等高 */
  margin-top: 4px;
}

.help {
  font-size: var(--md-sys-typescale-body-medium-size);
  line-height: var(--md-sys-typescale-body-medium-line-height);
  color: var(--mtrl-sys-color-on-surface-variant);
}

.status {
  font-size: var(--md-sys-typescale-body-medium-size);
  line-height: var(--md-sys-typescale-body-medium-line-height);
  color: var(--mtrl-sys-color-primary);
}

.status.is-error {
  color: var(--mtrl-sys-color-error);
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

.settings__themes {
  align-self: flex-start;
  max-width: 100%;
}

/* 页脚固定在抽屉正文的滚动区域内，始终可见；负外边距抵消抽屉内容区 24px 的内边距，做出通栏底色。 */
.settings__actions {
  position: sticky;
  bottom: -24px;
  z-index: 1;
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin: 8px -24px -24px;
  padding: 16px 24px calc(16px + env(safe-area-inset-bottom, 0px));
  background-color: var(--mtrl-sys-color-surface-container-low);
  border-top: 1px solid var(--mtrl-sys-color-outline-variant);
}

.is-danger::part(button) {
  color: var(--mtrl-sys-color-error);
}

.is-danger--filled::part(button) {
  background-color: var(--mtrl-sys-color-error);
  color: var(--mtrl-sys-color-on-error);
}

.is-spinning::part(icon) {
  animation: settings-spin 900ms linear infinite;
}

@keyframes settings-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .is-spinning::part(icon) {
    animation: none;
  }
}

@media (max-width: 560px) {
  .field {
    flex-direction: column;
    align-items: stretch;
  }

  .field__action {
    align-self: flex-end;
    margin-top: 0;
  }
}
</style>
