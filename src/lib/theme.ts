/**
 * 运行时主题：用 Material 动态取色（`material/theme`）从种子色生成整套颜色角色，
 * 写到 `document.documentElement` 的内联样式（`--mtrl-sys-color-*`）。
 *
 * 构建期由 scripts/generate-theme.mjs 生成的 schemes.css 仍作为首帧兜底；
 * 运行时按用户在设置里选择的种子色重新生成并以内联样式覆盖（内联优先级更高）。
 */
import {
  applyScheme,
  content,
  createScheme,
  expressive,
  fidelity,
  Hct,
  monochrome,
  neutral,
  tonalSpot,
  vibrant,
} from 'material/theme';
import { THEME_ROLES } from 'material/core/theme';
import type { ColorSchemeId } from '@/lib/types';

type Scheme = ReturnType<typeof createScheme>;
type SchemeFactory = (source: Hct, dark: boolean, contrastLevel: number) => Scheme;

/** 有公开工厂的方案。 */
const FACTORIES: Partial<Record<ColorSchemeId, SchemeFactory>> = {
  'tonal-spot': tonalSpot,
  vibrant,
  expressive,
  fidelity,
  content,
  neutral,
  monochrome,
};

/** rainbow / fruit-salad 没有公开工厂，直接用动态方案引擎的变体编号构造。 */
const VARIANTS: Partial<Record<ColorSchemeId, number>> = {
  rainbow: 7,
  'fruit-salad': 8,
};

const DynamicScheme = createScheme('#000000', { variant: tonalSpot }).constructor as unknown as new (args: {
  sourceColorHct: Hct;
  variant: number;
  isDark: boolean;
  contrastLevel: number;
}) => Scheme;

const toHex = (argb: number): string =>
  '#' +
  [(argb >>> 16) & 255, (argb >>> 8) & 255, argb & 255]
    .map((value) => value.toString(16).padStart(2, '0'))
    .join('');

const toCamel = (role: string): string =>
  role.replace(/-(\w)/g, (_match, letter: string) => letter.toUpperCase());

function createSchemeFor(seed: string, schemeId: ColorSchemeId, dark: boolean): Scheme {
  const source = Hct.fromInt(Number.parseInt(seed.replace('#', ''), 16) | 0xff000000);
  const factory = FACTORIES[schemeId];
  if (factory) return factory(source, dark, 0);
  return new DynamicScheme({
    sourceColorHct: source,
    variant: VARIANTS[schemeId] ?? 2,
    isDark: dark,
    contrastLevel: 0,
  });
}

/** 生成某个种子色 + 方案在某模式下全部颜色角色（含 applyScheme 不写的 *-fixed）。 */
export function schemeTokens(
  seed: string,
  schemeId: ColorSchemeId,
  dark: boolean,
): Record<string, string> {
  const generated = createSchemeFor(seed, schemeId, dark);
  const props: Record<string, string> = {};

  // applyScheme 只写一部分角色，先收集到 sink 里。
  applyScheme(generated, {
    style: {
      setProperty(name: string, value: string): void {
        props[name] = value;
      },
    },
  } as unknown as Element);

  // 补上组件会读取、但 applyScheme 未写入的 *-fixed 角色。
  for (const role of THEME_ROLES) {
    const property = `--mtrl-sys-color-${role}`;
    if (props[property] !== undefined) continue;
    const argb = (generated as unknown as Record<string, number>)[toCamel(role)];
    if (typeof argb !== 'number') throw new Error(`方案 ${schemeId} 缺少颜色角色 ${role}`);
    props[property] = toHex(argb);
  }

  return props;
}

/** 把主题令牌写到 `:root` 的内联样式，覆盖静态 schemes.css。 */
export function applySchemeTokens(seed: string, schemeId: ColorSchemeId, dark: boolean): void {
  const root = document.documentElement;
  for (const [property, value] of Object.entries(schemeTokens(seed, schemeId, dark))) {
    root.style.setProperty(property, value);
  }
}
