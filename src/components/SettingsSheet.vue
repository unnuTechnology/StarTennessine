<script setup lang="ts">
import { nextTick, ref, watch } from 'vue';
import { useSettings } from '@/composables/useSettings';
import { useSync } from '@/composables/useSync';
import { clearLocalData } from '@/lib/db';
import { fetchViewer } from '@/lib/github';
import {
  COLOR_SCHEMES,
  SEARCH_ENGINES,
  SEED_COLORS,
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

const draft = ref<Settings>({ ...settings.value });
const showToken = ref(false);
const verifying = ref(false);
const tokenStatus = ref<{ text: string; isError: boolean } | null>(null);
const confirmClear = ref(false);
const usernameInput = ref<HTMLInputElement | null>(null);

const themeOptions: { value: ThemeMode; label: string; icon: string }[] = [
  { value: 'system', label: '跟随系统', icon: 'brightness_auto' },
  { value: 'light', label: '浅色', icon: 'light_mode' },
  { value: 'dark', label: '深色', icon: 'dark_mode' },
];

const relatedLinks = [
  { label: 'GitHub 仓库', href: 'https://github.com/unnuTechnology/StarTennessine' },
  { label: 'Material 3 指南', href: 'https://m3.material.io/' },
  { label: 'M3E 组件库', href: 'https://matraic.github.io/m3e/' },
];

function openLink(href: string): void {
  window.open(href, '_blank', 'noopener,noreferrer');
}

watch(
  () => props.open,
  async (open) => {
    if (!open) return;
    draft.value = { ...settings.value };
    tokenStatus.value = null;
    confirmClear.value = false;
    await nextTick();
    setTimeout(() => usernameInput.value?.focus(), 0);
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

function onThemeChange(event: Event): void {
  const value = (event.currentTarget as HTMLElement & { value: string | string[] | null }).value;
  if (value === 'system' || value === 'light' || value === 'dark') {
    draft.value.theme = value;
  }
}

function onEngineChange(event: Event): void {
  const value = (event.currentTarget as HTMLElement & { value: string | null }).value;
  if (value && SEARCH_ENGINES.some((engine) => engine.id === value)) {
    draft.value.engine = value as SearchEngineId;
  }
}

function onSchemeChange(event: Event): void {
  const value = (event.currentTarget as HTMLElement & { value: string | null }).value;
  if (value && COLOR_SCHEMES.some((scheme) => scheme.id === value)) {
    draft.value.scheme = value as ColorSchemeId;
  }
}

function onSeedChange(event: Event): void {
  const value = (event.currentTarget as HTMLElement & { value: string | string[] | null }).value;
  if (typeof value === 'string' && SEED_COLORS.some((item) => item.value === value)) {
    draft.value.seed = value;
  }
}

function onQuoteChange(event: Event): void {
  draft.value.quoteEnabled = (event.currentTarget as HTMLElement & { checked: boolean }).checked;
}
</script>

<template>
  <m3e-dialog
    class="settings"
    :open="open"
    dismissible
    close-label="关闭设置"
    aria-label="设置"
    @closed="emit('close')"
  >
    <span slot="header" class="settings__title">设置</span>

    <div class="settings__body">
      <!-- 同步 -->
      <section class="group">
        <h3 class="group__title">同步</h3>

        <m3e-list class="settings__list" variant="segmented">
          <m3e-list-item>
            <m3e-icon slot="leading" name="person" variant="rounded"></m3e-icon>
            GitHub 账号
            <div slot="supporting-text" class="item__details">
              <p class="item__desc">要浏览其 Star 的 GitHub 账号，填写任意公开用户即可。</p>
              <div class="item__control">
                <m3e-form-field variant="outlined">
                  <label slot="label" for="settings-username">用户名</label>
                  <input
                    id="settings-username"
                    ref="usernameInput"
                    v-model="draft.username"
                    type="text"
                    placeholder="例如 MacroMeng"
                    autocomplete="off"
                    autocapitalize="off"
                    spellcheck="false"
                  />
                </m3e-form-field>
                <div class="field">
                  <m3e-form-field class="field__input" variant="outlined">
                    <label slot="label" for="settings-token">Personal Access Token（可选）</label>
                    <input
                      id="settings-token"
                      v-model="draft.token"
                      :type="showToken ? 'text' : 'password'"
                      placeholder="ghp_… 或 github_pat_…"
                      autocomplete="off"
                      spellcheck="false"
                    />
                    <m3e-icon-button
                      slot="suffix"
                      size="small"
                      :aria-label="showToken ? '隐藏 Token' : '显示 Token'"
                      @click="showToken = !showToken"
                    >
                      <m3e-icon
                        :name="showToken ? 'visibility_off' : 'visibility'"
                        variant="rounded"
                      ></m3e-icon>
                    </m3e-icon-button>
                  </m3e-form-field>
                  <m3e-button
                    class="field__action"
                    variant="tonal"
                    :disabled="!draft.token.trim() || verifying"
                    @click="verifyToken"
                  >
                    {{ verifying ? '验证中……' : '验证' }}
                  </m3e-button>
                </div>
                <p class="help">
                  GraphQL 读取 Star 列表需要 Token；留空时回退到匿名 REST（限流更严，且读不到 Star
                  列表）。Token 只保存在本机浏览器。
                </p>
                <p v-if="tokenStatus" class="status" :class="{ 'is-error': tokenStatus.isError }">
                  {{ tokenStatus.text }}
                </p>
              </div>
            </div>
          </m3e-list-item>

          <m3e-list-item>
            <m3e-icon slot="leading" name="sync" variant="rounded"></m3e-icon>
            同步 Star 列表
            <div slot="supporting-text" class="item__details">
              <p class="item__desc">
                全量同步读取全部 Star 并清理已取消记录；快速刷新只读最新两页。
              </p>
              <div class="item__control">
                <div class="row row--wrap">
                  <m3e-button
                    variant="tonal"
                    :disabled="busy || !settings.username.trim()"
                    @click="run('full')"
                  >
                    <m3e-icon
                      slot="icon"
                      name="sync"
                      variant="rounded"
                      :class="{ 'is-spinning': busy }"
                    ></m3e-icon>
                    全量同步
                  </m3e-button>
                  <m3e-button
                    variant="text"
                    :disabled="busy || !settings.username.trim()"
                    @click="run('quick')"
                  >
                    快速刷新
                  </m3e-button>
                </div>
                <m3e-linear-progress-indicator
                  v-if="busy"
                  mode="indeterminate"
                  variant="wavy"
                  aria-label="同步进度"
                ></m3e-linear-progress-indicator>
                <p v-if="busy" class="status">{{ progress?.message ?? '正在同步……' }}</p>
                <p v-else-if="error" class="status is-error">{{ error }}</p>
              </div>
            </div>
          </m3e-list-item>

          <m3e-list-item>
            <m3e-icon slot="leading" name="delete" variant="rounded"></m3e-icon>
            清除本地数据
            <div slot="supporting-text" class="item__details">
              <p class="item__desc">删除本机保存的全部 Star 与列表，不影响 GitHub 上的 Star。</p>
              <div class="item__control">
                <div class="row row--wrap">
                  <m3e-button
                    v-if="!confirmClear"
                    variant="text"
                    class="is-danger"
                    @click="confirmClear = true"
                  >
                    清除本地数据
                  </m3e-button>
                  <template v-else>
                    <span class="help">确认删除全部本地 Star 仓库与列表？</span>
                    <m3e-button variant="filled" class="is-danger is-danger--filled" @click="clearAll">
                      确认清除
                    </m3e-button>
                    <m3e-button variant="text" @click="confirmClear = false">取消</m3e-button>
                  </template>
                </div>
              </div>
            </div>
          </m3e-list-item>
        </m3e-list>
      </section>

      <!-- 外观 -->
      <section class="group">
        <h3 class="group__title">外观</h3>

        <m3e-list class="settings__list" variant="segmented">
          <m3e-list-item>
            <m3e-icon slot="leading" name="palette" variant="rounded"></m3e-icon>
            调色板
            <div slot="supporting-text" class="item__details">
              <p class="item__desc">选择配色方案，颜色由种子色经 Material 动态取色生成。</p>
              <div class="item__control">
                <m3e-form-field variant="outlined">
                  <label slot="label" for="settings-scheme">调色方案</label>
                  <m3e-select id="settings-scheme" :value="draft.scheme" @change="onSchemeChange">
                    <m3e-option v-for="scheme in COLOR_SCHEMES" :key="scheme.id" :value="scheme.id">
                      {{ scheme.label }}
                    </m3e-option>
                  </m3e-select>
                </m3e-form-field>
              </div>
            </div>
          </m3e-list-item>

          <m3e-list-item>
            <m3e-icon slot="leading" name="light_mode" variant="rounded"></m3e-icon>
            色彩模式
            <div slot="supporting-text" class="item__details">
              <p class="item__desc">跟随系统，或固定为浅色 / 深色。</p>
              <div class="item__control">
                <m3e-segmented-button
                  class="segmented"
                  aria-label="色彩模式"
                  @change="onThemeChange"
                >
                  <m3e-button-segment
                    v-for="item in themeOptions"
                    :key="item.value"
                    :value="item.value"
                    :checked="draft.theme === item.value"
                  >
                    <m3e-icon slot="icon" :name="item.icon" variant="rounded"></m3e-icon>
                    {{ item.label }}
                  </m3e-button-segment>
                </m3e-segmented-button>
              </div>
            </div>
          </m3e-list-item>

          <m3e-list-item>
            <m3e-icon slot="leading" name="tune" variant="rounded"></m3e-icon>
            种子色彩
            <div slot="supporting-text" class="item__details">
              <p class="item__desc">整套配色由此种子色生成，保存后应用到界面。</p>
              <div class="item__control">
                <!-- 窄窗口下保持标签完整，允许色板横向滚动 -->
                <div class="segmented-scroll">
                  <m3e-segmented-button
                    class="segmented segmented--seed"
                    aria-label="种子色彩"
                    @change="onSeedChange"
                  >
                    <m3e-button-segment
                      v-for="item in SEED_COLORS"
                      :key="item.value"
                      :value="item.value"
                      :checked="draft.seed === item.value"
                    >
                      <span
                        slot="icon"
                        class="swatch"
                        :style="{ backgroundColor: item.value }"
                        aria-hidden="true"
                      ></span>
                      {{ item.label }}
                    </m3e-button-segment>
                  </m3e-segmented-button>
                </div>
              </div>
            </div>
          </m3e-list-item>

          <m3e-list-item>
            <m3e-icon slot="leading" name="format_quote" variant="rounded"></m3e-icon>
            显示一言
            <span slot="supporting-text">在搜索栏上方显示一句随机摘录。</span>
            <m3e-switch
              slot="trailing"
              :checked="draft.quoteEnabled"
              aria-label="显示一言"
              @change="onQuoteChange"
            ></m3e-switch>
          </m3e-list-item>
        </m3e-list>
      </section>

      <!-- 搜索 -->
      <section class="group">
        <h3 class="group__title">搜索</h3>

        <m3e-list class="settings__list" variant="segmented">
          <m3e-list-item>
            <m3e-icon slot="leading" name="public" variant="rounded"></m3e-icon>
            搜索引擎
            <div slot="supporting-text" class="item__details">
              <p class="item__desc">选择搜索时使用的引擎，结果在搜索后打开。</p>
              <div class="item__control">
                <m3e-form-field variant="outlined">
                  <label slot="label" for="settings-engine">默认搜索引擎</label>
                  <m3e-select id="settings-engine" :value="draft.engine" @change="onEngineChange">
                    <m3e-option v-for="engine in SEARCH_ENGINES" :key="engine.id" :value="engine.id">
                      {{ engine.label }}
                    </m3e-option>
                  </m3e-select>
                </m3e-form-field>
              </div>
            </div>
          </m3e-list-item>
        </m3e-list>
      </section>

      <!-- 关于 -->
      <section class="group">
        <h3 class="group__title">关于</h3>

        <m3e-list class="settings__list" variant="segmented">
          <m3e-list-item>
            <m3e-icon slot="leading" name="info" variant="rounded"></m3e-icon>
            关于星鿬
            <span slot="supporting-text">Material 3 Expressive 风格的 GitHub Stars 新标签页。</span>
          </m3e-list-item>

          <m3e-list-item>
            <m3e-icon slot="leading" name="open_in_new" variant="rounded"></m3e-icon>
            相关链接
            <div slot="supporting-text" class="item__details">
              <p class="item__desc">查看项目源码，或了解 Material 3 设计规范。</p>
              <div class="item__control">
                <div class="row row--wrap">
                  <m3e-button
                    v-for="link in relatedLinks"
                    :key="link.href"
                    variant="text"
                    @click="openLink(link.href)"
                  >
                    <m3e-icon slot="icon" name="open_in_new" variant="rounded"></m3e-icon>
                    {{ link.label }}
                  </m3e-button>
                </div>
              </div>
            </div>
          </m3e-list-item>
        </m3e-list>
      </section>
    </div>

    <div slot="actions" class="settings__actions">
      <m3e-button variant="text" @click="emit('close')">取消</m3e-button>
      <m3e-button variant="filled" @click="save">保存</m3e-button>
    </div>
  </m3e-dialog>
</template>

<style scoped>
.settings {
  /* 窄窗口下也要留出两侧边距；M3E 的 --m3e-dialog-max-width 会覆盖其自带的视口上限 */
  --m3e-dialog-max-width: min(680px, calc(100vw - 32px));
  --m3e-dialog-max-height: calc(100vh - 32px);
  --m3e-dialog-shape: var(--md-sys-shape-corner-extra-large);
}

.settings__title {
  font-size: var(--md-sys-typescale-headline-small-font-size, 24px);
  font-weight: 500;
}

.settings__body {
  display: flex;
  flex-direction: column;
  gap: 28px;
}

.group {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

/* 分组标题退为轻量说明文字：不与主标题抢层级，也不和 primary 色按钮混在一起。 */
.group__title {
  padding-inline: 4px;
  font-size: var(--md-sys-typescale-label-large-font-size);
  font-weight: 600;
  line-height: var(--md-sys-typescale-label-large-line-height);
  letter-spacing: 0.1px;
  color: var(--md-sys-color-on-surface-variant);
}

/* 每个设置项是一个 List item；描述和控件都放在 supporting-text 区块内，与标题左对齐。
   分段列表项默认是纯 surface 白块，这里改为比对话框底色更深一档的容器色，形成清晰的组块。 */
.settings__list {
  --m3e-segmented-list-segment-gap: 6px;
  --m3e-segmented-list-container-shape: var(--st-shape-group);
  --m3e-segmented-list-item-container-shape: var(--md-sys-shape-corner-large);
  --m3e-segmented-list-item-hover-container-shape: var(--md-sys-shape-corner-large);
  --m3e-segmented-list-item-focus-container-shape: var(--md-sys-shape-corner-large);
  --m3e-segmented-list-item-selected-container-shape: var(--md-sys-shape-corner-large);
  --m3e-segmented-list-item-container-color: var(--md-sys-color-surface-container-low);
}

.item__details {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}

.item__control {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}

.item__control > m3e-form-field,
.item__control m3e-form-field {
  width: 100%;
  /* m3e-form-field 默认固定 270px 宽，窄对话框里会溢出；改为跟随容器。 */
  --m3e-form-field-width: 100%;
  min-width: 0;
}

.item__control > .segmented {
  align-self: flex-start;
  max-width: 100%;
}

.segmented-scroll {
  display: flex;
  max-width: 100%;
  overflow-x: auto;
}

.segmented-scroll > .segmented {
  max-width: none;
}

/* 种子色分段同时带色块和文字；收紧内边距，避免放在列表项的内容列里时被省略号截断 */
.segmented--seed {
  --m3e-segmented-button-padding-start: 8px;
  --m3e-segmented-button-padding-end: 8px;
  --m3e-segmented-button-with-icon-padding-start: 8px;
  --m3e-segmented-button-spacing: 4px;
}

.swatch {
  display: inline-block;
  width: 18px;
  height: 18px;
  border-radius: var(--md-sys-shape-corner-full);
  border: 1px solid var(--md-sys-color-outline-variant);
}

.field {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}

.field__input {
  flex: 1 1 auto;
  min-width: 0;
  --m3e-form-field-width: 100%;
}

.field__action {
  flex: none;
  /* 与文本框（56px）等高 */
  margin-top: 4px;
}

.help {
  font-size: var(--md-sys-typescale-body-medium-font-size);
  line-height: var(--md-sys-typescale-body-medium-line-height);
  color: var(--md-sys-color-on-surface-variant);
}

.status {
  font-size: var(--md-sys-typescale-body-medium-font-size);
  line-height: var(--md-sys-typescale-body-medium-line-height);
  color: var(--md-sys-color-primary);
}

.status.is-error {
  color: var(--md-sys-color-error);
}

.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: var(--md-sys-typescale-body-large-font-size);
}

.row--wrap {
  flex-wrap: wrap;
  justify-content: flex-start;
}

.settings__actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  width: 100%;
}

.is-danger {
  color: var(--md-sys-color-error);
}

.is-danger--filled {
  background-color: var(--md-sys-color-error);
  color: var(--md-sys-color-on-error);
}

.is-spinning {
  animation: settings-spin 900ms linear infinite;
}

@keyframes settings-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .is-spinning {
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

  /* 窄窗口下种子色分段可横向滚动，给滚动条留出空间 */
  .segmented-scroll {
    padding-bottom: 8px;
  }
}
</style>
