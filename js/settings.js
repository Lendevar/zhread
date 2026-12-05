/* Reader settings: theme, font family, font scale. */
import { getSettings, setSetting } from "./store.js";

export const FONT_SCALES = [0.9, 1, 1.15, 1.3, 1.5];

export const THEMES = [
  { id: "light", label: "Светлая" },
  { id: "sepia", label: "Сепия" },
  { id: "dark", label: "Тёмная" },
];

export const FONTS = [
  { id: "serif", label: "Noto Serif" },
  { id: "sans", label: "Noto Sans" },
  { id: "kai", label: "Ma Shan Zheng" },
  { id: "xiao", label: "ZCOOL XiaoWei" },
];

const DEFAULTS = {
  theme: "light",
  fontScale: 1,
  fontFamily: "serif",
};

const THEME_COLORS = {
  light: "#f6f2e9",
  sepia: "#efe4cf",
  dark: "#171411",
};

let current = { ...DEFAULTS };

export function getCurrentSettings() {
  return current;
}

function normalize(settings) {
  const theme = THEMES.some((item) => item.id === settings.theme) ? settings.theme : DEFAULTS.theme;
  const fontFamily = FONTS.some((item) => item.id === settings.fontFamily)
    ? settings.fontFamily
    : DEFAULTS.fontFamily;
  const scale = Number(settings.fontScale);
  const fontScale = FONT_SCALES.includes(scale) ? scale : DEFAULTS.fontScale;
  return { theme, fontFamily, fontScale };
}

export function applySettings(settings = current) {
  current = normalize({ ...current, ...settings });
  const root = document.documentElement;
  root.dataset.theme = current.theme;
  root.dataset.readingFont = current.fontFamily;
  root.style.setProperty("--reader-font-scale", String(current.fontScale));

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", THEME_COLORS[current.theme]);
}

export async function initSettings() {
  const saved = await getSettings(DEFAULTS);
  applySettings(saved);
  return current;
}

export async function updateSetting(key, value) {
  applySettings({ [key]: value });
  await setSetting(key, value);
}

export function stepFontScale(direction) {
  const index = FONT_SCALES.indexOf(current.fontScale);
  const next = Math.min(FONT_SCALES.length - 1, Math.max(0, index + direction));
  return FONT_SCALES[next];
}
