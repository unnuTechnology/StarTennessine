import {
  Hct,
  argbFromHex,
  hexFromArgb,
} from '@material/material-color-utilities';

// 由 Figma 实际色值反推各色板的 hue/chroma，再按 M3 音阶映射生成完整亮/暗色板。
const palettes = {
  primary: '#725c0c',
  secondary: '#87521b',
  tertiary: '#904b3c',
  neutral: '#1e1b13',
  neutralVariant: '#4c4639',
  error: '#ba1a1a',
};

const hct = Object.fromEntries(
  Object.entries(palettes).map(([name, hex]) => {
    const c = Hct.fromInt(argbFromHex(hex));
    return [name, { hue: c.hue, chroma: c.chroma }];
  }),
);

const tone = (name, t) => {
  const { hue, chroma } = hct[name];
  return hexFromArgb(Hct.from(hue, chroma, t).toInt());
};

function scheme(dark) {
  const P = 'primary';
  const S = 'secondary';
  const T = 'tertiary';
  const N = 'neutral';
  const NV = 'neutralVariant';
  const E = 'error';
  if (dark) {
    return {
      primary: tone(P, 80), onPrimary: tone(P, 20), primaryContainer: tone(P, 30), onPrimaryContainer: tone(P, 90),
      secondary: tone(S, 80), onSecondary: tone(S, 20), secondaryContainer: tone(S, 30), onSecondaryContainer: tone(S, 90),
      tertiary: tone(T, 80), onTertiary: tone(T, 20), tertiaryContainer: tone(T, 30), onTertiaryContainer: tone(T, 90),
      error: tone(E, 80), onError: tone(E, 20), errorContainer: tone(E, 30), onErrorContainer: tone(E, 90),
      background: tone(N, 6), onBackground: tone(N, 90),
      surface: tone(N, 6), onSurface: tone(N, 90),
      surfaceVariant: tone(NV, 30), onSurfaceVariant: tone(NV, 80),
      outline: tone(NV, 60), outlineVariant: tone(NV, 30),
      shadow: '#000000', scrim: '#000000',
      inverseSurface: tone(N, 90), inverseOnSurface: tone(N, 20), inversePrimary: tone(P, 40),
      surfaceDim: tone(N, 6), surfaceBright: tone(N, 24),
      surfaceContainerLowest: tone(N, 4), surfaceContainerLow: tone(N, 10),
      surfaceContainer: tone(N, 12), surfaceContainerHigh: tone(N, 17),
      surfaceContainerHighest: tone(N, 22),
    };
  }
  return {
    primary: tone(P, 40), onPrimary: tone(P, 100), primaryContainer: tone(P, 90), onPrimaryContainer: tone(P, 30),
    secondary: tone(S, 40), onSecondary: tone(S, 100), secondaryContainer: tone(S, 90), onSecondaryContainer: tone(S, 30),
    tertiary: tone(T, 40), onTertiary: tone(T, 100), tertiaryContainer: tone(T, 90), onTertiaryContainer: tone(T, 30),
    error: tone(E, 40), onError: tone(E, 100), errorContainer: tone(E, 90), onErrorContainer: tone(E, 30),
    background: tone(N, 98), onBackground: tone(N, 10),
    surface: tone(N, 98), onSurface: tone(N, 10),
    surfaceVariant: tone(NV, 90), onSurfaceVariant: tone(NV, 30),
    outline: tone(NV, 50), outlineVariant: tone(NV, 80),
    shadow: '#000000', scrim: '#000000',
    inverseSurface: tone(N, 20), inverseOnSurface: tone(N, 95), inversePrimary: tone(P, 80),
    surfaceDim: tone(N, 87), surfaceBright: tone(N, 98),
    surfaceContainerLowest: tone(N, 100), surfaceContainerLow: tone(N, 96),
    surfaceContainer: tone(N, 94), surfaceContainerHigh: tone(N, 92),
    surfaceContainerHighest: tone(N, 90),
  };
}

// Figma 设计稿中的实际色值（用于校验反推质量）
const figma = {
  primary: '#725C0C', onPrimary: '#FFFFFF', primaryContainer: '#FFE086', onPrimaryContainer: '#574500',
  secondary: '#87521B', onSecondary: '#FFFFFF', secondaryContainer: '#FFDCC0', onSecondaryContainer: '#6B3B03',
  tertiary: '#904B3C', onTertiary: '#FFFFFF', tertiaryContainer: '#FFDAD3', onTertiaryContainer: '#733426',
  error: '#BA1A1A', onError: '#FFFFFF', errorContainer: '#FFDAD6', onErrorContainer: '#93000A',
  background: '#FFF8F0', onBackground: '#1E1B13', surface: '#FFF8F0', onSurface: '#1E1B13',
  surfaceVariant: '#EBE2CF', onSurfaceVariant: '#4C4639', outline: '#7D7667', outlineVariant: '#CEC6B4',
  inverseSurface: '#343027', inverseOnSurface: '#F8F0E2', inversePrimary: '#E1C46D',
  surfaceDim: '#E1D9CC', surfaceBright: '#FFF8F0',
  surfaceContainerLowest: '#FFFFFF', surfaceContainerLow: '#FBF3E5', surfaceContainer: '#F5EDDF',
  surfaceContainerHigh: '#EFE7DA', surfaceContainerHighest: '#E9E2D4',
};

const light = scheme(false);
const dark = scheme(true);
let mismatches = 0;
for (const [role, expected] of Object.entries(figma)) {
  const actual = light[role];
  if (actual.toLowerCase() !== expected.toLowerCase()) {
    mismatches++;
    console.log(`light.${role}: generated ${actual} vs figma ${expected}`);
  }
}
console.log(`\nlight mismatches: ${mismatches}/${Object.keys(figma).length}\n`);
console.log(JSON.stringify({ light, dark }, null, 2));
