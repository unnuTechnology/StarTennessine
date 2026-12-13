/**
 * 用 Material 取色盘从种子色生成全部调色方案，输出到 src/assets/styles/schemes.css。
 *
 * 取色盘是 `material` 自带的动态取色系统（`material/theme`，与 Material Color Utilities
 * 同一套 HCT / 动态方案引擎），不需要额外的取色库依赖。生成结果与官方主题样式表
 * （`material/themes/*.css`）使用同样的角色集合。
 *
 * 用法：
 *   node scripts/generate-theme.mjs            # 使用下面的默认种子色
 *   node scripts/generate-theme.mjs "#006a6a"   # 临时换一个种子色试试
 *
 * 生成物需要提交到仓库；改动种子色或方案列表后重新运行。
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as colorSystem from 'material/theme';
import { THEME_ROLES } from 'material/core/theme';

/** 种子色：当前的暖金色主色。后续支持在设置里选择种子色时，改成读取设置即可。 */
const DEFAULT_SEED = '#725c0c';

/**
 * 可选的调色方案。`factory` 是 `material/theme` 公开导出的方案工厂；
 * Fruit Salad 与 Rainbow 没有公开工厂，用同一套引擎的变体编号生成。
 */
const SCHEMES = [
  { id: 'fruit-salad', label: 'Fruit Salad', variant: 'FRUIT_SALAD' },
  { id: 'tonal-spot', label: 'Tonal Spot', factory: 'tonalSpot' },
  { id: 'neutral', label: 'Neutral', factory: 'neutral' },
  { id: 'vibrant', label: 'Vibrant', factory: 'vibrant' },
  { id: 'expressive', label: 'Expressive', factory: 'expressive' },
  { id: 'fidelity', label: 'Fidelity', factory: 'fidelity' },
  { id: 'content', label: 'Content', factory: 'content' },
  { id: 'monochrome', label: 'Monochrome', factory: 'monochrome' },
  { id: 'rainbow', label: 'Rainbow', variant: 'RAINBOW' },
];

/** 动态方案引擎的变体编号（`DynamicScheme` 的 `variant`）。 */
const VARIANTS = {
  MONOCHROME: 0,
  NEUTRAL: 1,
  TONAL_SPOT: 2,
  VIBRANT: 3,
  EXPRESSIVE: 4,
  FIDELITY: 5,
  CONTENT: 6,
  RAINBOW: 7,
  FRUIT_SALAD: 8,
};

const { createScheme, applyScheme, Hct } = colorSystem;

/** `material/theme` 只以类型形式导出 `DynamicScheme`，这里从公开工厂创建的实例上取它的构造函数。 */
const DynamicScheme = createScheme(DEFAULT_SEED, { variant: colorSystem.tonalSpot }).constructor;

const toHex = (argb) =>
  '#' +
  [(argb >>> 16) & 255, (argb >>> 8) & 255, argb & 255]
    .map((value) => value.toString(16).padStart(2, '0'))
    .join('');

const toCamel = (role) => role.replace(/-(\w)/g, (_, letter) => letter.toUpperCase());

function createSchemeFor(scheme, seed, dark) {
  const source = Hct.fromInt(Number.parseInt(seed.replace('#', ''), 16) | 0xff000000);
  const factory = scheme.factory ? colorSystem[scheme.factory] : undefined;
  if (typeof factory === 'function') return factory(source, dark, 0);
  return new DynamicScheme({
    sourceColorHct: source,
    variant: VARIANTS[scheme.variant],
    isDark: dark,
    contrastLevel: 0,
  });
}

/** 取一个方案在亮/暗模式下的全部颜色角色（`--mtrl-sys-color-*` → 十六进制）。 */
function tokensFor(scheme, seed, dark) {
  const generated = createSchemeFor(scheme, seed, dark);
  const sink = {
    props: {},
    setProperty(name, value) {
      this.props[name] = value;
    },
  };
  // applyScheme 写入 41 个角色（含与主色协调的 success / warning / info）
  applyScheme(generated, { style: sink });

  // 补上 applyScheme 不写、但组件会读取的 *-fixed* 角色
  for (const role of THEME_ROLES) {
    const property = `--mtrl-sys-color-${role}`;
    if (sink.props[property] !== undefined) continue;
    const argb = generated[toCamel(role)];
    if (typeof argb !== 'number') throw new Error(`方案 ${scheme.id} 缺少颜色角色 ${role}`);
    sink.props[property] = toHex(argb);
  }

  return sink.props;
}

function block(selector, tokens) {
  const declarations = Object.entries(tokens)
    .map(([property, value]) => `  ${property}: ${value};`)
    .join('\n');
  return `${selector} {\n${declarations}\n}\n`;
}

const seed = process.argv[2] ?? DEFAULT_SEED;
if (!/^#[\da-f]{6}$/i.test(seed)) {
  throw new Error(`种子色需要是 #rrggbb 形式，收到：${seed}`);
}

const outFile = join(dirname(fileURLToPath(import.meta.url)), '../src/assets/styles/schemes.css');

let css = `/*
 * 由 scripts/generate-theme.mjs 生成，请勿手改。
 * 种子色 ${seed} · Material 动态取色（material/theme）· 标准对比度
 *
 * 每个方案两段：亮色与 :root[data-theme='dark'] 下的暗色。
 * 页面上的 data-scheme 由首帧脚本与 useTheme 写入。
 */

`;

for (const scheme of SCHEMES) {
  const light = tokensFor(scheme, seed, false);
  const dark = tokensFor(scheme, seed, true);
  css += `/* ${scheme.label} */\n`;
  css += block(`:root[data-scheme='${scheme.id}']`, light);
  css += block(`:root[data-scheme='${scheme.id}'][data-theme='dark']`, dark);
  console.log(
    `${scheme.label.padEnd(11)} primary ${light['--mtrl-sys-color-primary']} / ${dark['--mtrl-sys-color-primary']}` +
      `  surface ${light['--mtrl-sys-color-surface']} / ${dark['--mtrl-sys-color-surface']}` +
      `  (${Object.keys(light).length} 个角色)`,
  );
}

writeFileSync(outFile, css);
console.log(`\n已写入 ${outFile}（${SCHEMES.length} 个方案，种子色 ${seed}）`);
