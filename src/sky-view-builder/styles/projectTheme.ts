// styles/projectTheme.ts
//
// PROJECT THEME - the font + color + shape defaults of one project.
//
// Precedence, lowest to highest:
//   1. defaultVisualStyle              (visualStyles.ts)
//   2. the project's theme             (this file; edited in "Project theme")
//   3. a component's own visualStyle   (Settings -> Visual Style, per instance)
//   4. the project's theme AGAIN, when `overridePages` is on (the default):
//      "apply to all pages" - the theme's palette / fonts / radius then win over
//      what a page or component set for itself (see projectThemeOverrideStyle).
//
// A component with an empty `visualStyle` (the default) follows its project
// automatically. With `overridePages: false` anything set on the component wins.
//
// The theme is deliberately a small, flat, JSON-safe object so it can be
// stored per project on the server, cached in localStorage, and embedded in a
// published page document without translation.

import { themes, colorUtils, type VisualStyleConfig } from './visualStyles';

export type ThemeMode = 'dark' | 'light';
export type ThemeColorKey = 'primary' | 'secondary' | 'background' | 'surface' | 'text' | 'border';
export type FontScale = VisualStyleConfig['typography']['scale'];
export type RadiusToken = VisualStyleConfig['layout']['borderRadius'];

/** Colors of a navigation surface (sidebar or top bar). Missing keys are derived from the page colors. */
export type PanelColorKey = 'background' | 'text' | 'accent' | 'border';
export type PanelColors = Partial<Record<PanelColorKey, string>>;
export const PANEL_COLOR_KEYS: PanelColorKey[] = ['background', 'text', 'accent', 'border'];

/** Areas whose text size can be set on its own (px), on top of the body text size. */
export type TextAreaKey = 'heading' | 'sidebarHeading' | 'sidebarMenu' | 'topNav';
export type TextAreaSizes = Partial<Record<TextAreaKey, number>>;
export const TEXT_AREAS: { key: TextAreaKey; label: string; hint: string; fallback: number }[] = [
  { key: 'heading',        label: 'Page headings',   hint: 'Page and section titles', fallback: 18 },
  { key: 'sidebarHeading', label: 'Sidebar heading', hint: 'Title at the top of the sidebar', fallback: 14 },
  { key: 'sidebarMenu',    label: 'Sidebar menus',   hint: 'Menu and sub-menu items', fallback: 14 },
  { key: 'topNav',         label: 'Top navigation',  hint: 'Everything in the top bar', fallback: 14 },
];
export const MIN_AREA_SIZE = 8;
export const MAX_AREA_SIZE = 48;

export interface ProjectTheme {
  version: 1;
  /** Id of the theme package this started from (themePresets.ts). Informational only. */
  presetId?: string;
  /** Base palette. Individual `colors` below override it. */
  mode: ThemeMode;
  /** Hex overrides (#rrggbb). Missing key = use the palette of `mode`. */
  colors: Partial<Record<ThemeColorKey, string>>;
  /** CSS font-family stack for body text, e.g. "'Poppins', system-ui, sans-serif". */
  bodyFont?: string;
  /** CSS font-family stack for headings. Missing = same as body. */
  headingFont?: string;
  scale?: FontScale;
  /** Custom base text size in px (MIN_FONT_SIZE..MAX_FONT_SIZE). Scales all text; missing = default (14). */
  fontSize?: number;
  /** Own text size (px) for headings, sidebar heading, sidebar menus and top nav. Missing = follows the body size. */
  fontSizes?: TextAreaSizes;
  radius?: RadiusToken;
  /** Sidebar plugin colors. */
  sidebar?: PanelColors;
  /** Top Nav plugin colors. */
  topNav?: PanelColors;
  /**
   * Apply the theme to ALL pages of the project, even where a page / component has its own
   * colors or fonts. Missing = on. Only `false` is stored (page styles then win again).
   */
  overridePages?: boolean;
}

export const THEME_COLOR_KEYS: ThemeColorKey[] = ['primary', 'secondary', 'background', 'surface', 'text', 'border'];

export const DEFAULT_FONT_SIZE = 14;
export const MIN_FONT_SIZE = 10;
export const MAX_FONT_SIZE = 24;

export const DEFAULT_PROJECT_THEME: ProjectTheme = { version: 1, mode: 'dark', colors: {} };

// ─── Validation ──────────────────────────────────────────────────────────────
// Themes arrive from the server, localStorage and published documents, so
// everything is checked before it is allowed near a style attribute.

const HEX = /^#[0-9a-f]{6}$/i;
const FONT_STACK = /^[\w\s,'"\-]{1,200}$/;
const SCALES: FontScale[] = ['xs', 'sm', 'md', 'lg', 'xl'];
const RADII: RadiusToken[] = ['none', 'sm', 'md', 'lg', 'xl', '2xl'];

export function normalizeProjectTheme(raw: unknown): ProjectTheme | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, any>;

  const colors: ProjectTheme['colors'] = {};
  for (const key of THEME_COLOR_KEYS) {
    const v = r.colors?.[key];
    if (typeof v === 'string' && HEX.test(v)) colors[key] = v.toLowerCase();
  }
  const panel = (raw: any): PanelColors | undefined => {
    const out: PanelColors = {};
    for (const key of PANEL_COLOR_KEYS) {
      const v = raw?.[key];
      if (typeof v === 'string' && HEX.test(v)) out[key] = v.toLowerCase();
    }
    return Object.keys(out).length ? out : undefined;
  };
  const font = (v: unknown) => (typeof v === 'string' && FONT_STACK.test(v) ? v.trim() : undefined);

  return {
    version: 1,
    presetId: typeof r.presetId === 'string' && /^[\w-]{1,40}$/.test(r.presetId) ? r.presetId : undefined,
    mode: r.mode === 'light' ? 'light' : 'dark',
    colors,
    sidebar: panel(r.sidebar),
    topNav: panel(r.topNav),
    bodyFont: font(r.bodyFont),
    headingFont: font(r.headingFont),
    scale: SCALES.includes(r.scale) ? r.scale : undefined,
    fontSize: (() => {
      const n = Number(r.fontSize);
      return Number.isFinite(n) && n >= MIN_FONT_SIZE && n <= MAX_FONT_SIZE ? Math.round(n * 2) / 2 : undefined;
    })(),
    fontSizes: (() => {
      const out: TextAreaSizes = {};
      for (const { key } of TEXT_AREAS) {
        const n = Number(r.fontSizes?.[key]);
        if (Number.isFinite(n) && n >= MIN_AREA_SIZE && n <= MAX_AREA_SIZE) out[key] = Math.round(n * 2) / 2;
      }
      return Object.keys(out).length ? out : undefined;
    })(),
    radius: RADII.includes(r.radius) ? r.radius : undefined,
    overridePages: r.overridePages === false ? false : undefined,
  };
}

/** True when the theme changes nothing compared to the built-in dark default. */
/**
 * The part of the theme that must WIN over a page's / component's own style
 * ("apply to all pages"). Only what the theme really sets is included, so a page
 * keeps everything the theme says nothing about (layout variant, spacing, shadows...).
 *   colors      the theme's whole palette, but only when the theme sets colors or is light
 *   typography  body / heading font, text scale and size, when set in the theme
 *   layout      corner radius, when set in the theme
 * null = nothing to force (no theme, default theme, or "apply to all pages" switched off).
 */
export function projectThemeOverrideStyle(theme: ProjectTheme | null | undefined): Partial<VisualStyleConfig> | null {
  if (!theme || isDefaultTheme(theme) || theme.overridePages === false) return null;
  const full = projectThemeToStyle(theme);
  const out: Record<string, any> = {};
  if (Object.keys(theme.colors).length > 0 || theme.mode === 'light') out.colors = full.colors;
  const typography: Record<string, any> = {};
  if (theme.bodyFont) typography.fontFamily = theme.bodyFont;
  if (theme.headingFont) typography.headingFontFamily = theme.headingFont;
  if (theme.scale) typography.scale = theme.scale;
  if (theme.fontSize) typography.fontSize = theme.fontSize;
  if (Object.keys(typography).length) out.typography = typography;
  if (theme.radius) out.layout = { borderRadius: theme.radius };
  return Object.keys(out).length ? (out as Partial<VisualStyleConfig>) : null;
}

export function isDefaultTheme(theme: ProjectTheme | null | undefined): boolean {
  if (!theme) return true;
  return (
    theme.mode === 'dark' &&
    Object.keys(theme.colors).length === 0 &&
    !theme.bodyFont && !theme.headingFont && !theme.scale && !theme.fontSize && !theme.fontSizes && !theme.radius &&
    !theme.sidebar && !theme.topNav
  );
}

// ─── Theme -> VisualStyleConfig ──────────────────────────────────────────────

export function projectThemeToStyle(theme: ProjectTheme | null | undefined): Partial<VisualStyleConfig> {
  if (!theme) return {};
  const base = themes[theme.mode] ?? themes.dark;
  const c = theme.colors;

  return {
    layout: { ...base.layout, ...(theme.radius ? { borderRadius: theme.radius } : {}) },
    colors: {
      ...base.colors,
      background: c.background ?? base.colors.background,
      surface: c.surface ?? base.colors.surface,
      border: c.border ?? base.colors.border,
      // Floating option lists follow the surface (or the page) unless the palette says otherwise.
      dropdownList: c.surface ?? c.background ?? base.colors.dropdownList,
      text: { ...base.colors.text, ...(c.text ? { primary: c.text } : {}) },
      accent: {
        ...base.colors.accent,
        ...(c.primary ? { primary: c.primary } : {}),
        ...(c.secondary ? { secondary: c.secondary } : {}),
      },
    },
    typography: {
      ...base.typography,
      ...(theme.bodyFont ? { fontFamily: theme.bodyFont } : {}),
      ...(theme.headingFont ? { headingFontFamily: theme.headingFont } : {}),
      ...(theme.scale ? { scale: theme.scale } : {}),
      ...(theme.fontSize ? { fontSize: theme.fontSize } : {}),
    },
  };
}

// ─── Fonts ───────────────────────────────────────────────────────────────────

export interface FontOption {
  label: string;
  /** Full CSS font-family stack, stored in the theme as-is. */
  stack: string;
  /** "Whole app" entries: choosing one sets the body AND heading font to it, so nothing mixes. */
  all?: boolean;
}

// The first eight stacks match the ones the per-component Visual Style panel
// has always offered, so values saved earlier still select correctly.
export const FONT_OPTIONS: FontOption[] = [
  // One family kind for the entire app (body, headings, sidebar, forms, tables).
  { label: 'All Sans (whole app)', stack: "system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif", all: true },
  { label: 'All Serif (whole app)', stack: "Georgia, Cambria, 'Times New Roman', Times, serif", all: true },
  { label: 'Inter', stack: 'Inter, system-ui, sans-serif' },
  { label: 'Helvetica', stack: "'Helvetica Neue', Helvetica, Arial, sans-serif" },
  { label: 'Georgia (Serif)', stack: "Georgia, 'Times New Roman', serif" },
  { label: 'Courier (Mono)', stack: "'Courier New', Courier, monospace" },
  { label: 'Poppins', stack: "'Poppins', system-ui, sans-serif" },
  { label: 'Roboto', stack: "'Roboto', system-ui, sans-serif" },
  { label: 'Playfair Display', stack: "'Playfair Display', Georgia, serif" },
  { label: 'System Default', stack: 'system-ui, -apple-system, sans-serif' },
  { label: 'Open Sans', stack: "'Open Sans', system-ui, sans-serif" },
  { label: 'Lato', stack: "'Lato', system-ui, sans-serif" },
  { label: 'Montserrat', stack: "'Montserrat', system-ui, sans-serif" },
  { label: 'Nunito', stack: "'Nunito', system-ui, sans-serif" },
  { label: 'DM Sans', stack: "'DM Sans', system-ui, sans-serif" },
  { label: 'Work Sans', stack: "'Work Sans', system-ui, sans-serif" },
  { label: 'Source Sans 3', stack: "'Source Sans 3', system-ui, sans-serif" },
  { label: 'Merriweather', stack: "'Merriweather', Georgia, serif" },
  { label: 'JetBrains Mono', stack: "'JetBrains Mono', ui-monospace, monospace" },
];

/** First family of a CSS stack, without quotes: "'Open Sans', sans-serif" -> "Open Sans". */
export function primaryFamily(stack: string): string {
  return stack.split(',')[0].trim().replace(/^['"]|['"]$/g, '');
}

/** Builds a stack for a font typed in by name (any Google Fonts family). */
export function customFontStack(name: string): string | undefined {
  const clean = name.replace(/[^A-Za-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
  return clean ? `'${clean}', system-ui, sans-serif` : undefined;
}

// Families that ship with the OS / browser: never fetched.
const LOCAL_FAMILIES = new Set([
  'system-ui', '-apple-system', 'sans-serif', 'serif', 'monospace', 'ui-monospace', 'ui-sans-serif',
  'helvetica', 'helvetica neue', 'arial', 'georgia', 'times new roman', 'courier', 'courier new', 'segoe ui',
]);

/**
 * Makes sure the first family of `stack` is available in the page by adding a
 * Google Fonts stylesheet (once per family). System families are skipped.
 * If the family has no 400-700 weights the request is retried without the
 * weight list; if the name is not a Google font the fallback stack is used.
 */
export function ensureFontLoaded(stack?: string): void {
  if (!stack || typeof document === 'undefined') return;
  const family = primaryFamily(stack);
  if (!family || LOCAL_FAMILIES.has(family.toLowerCase())) return;

  const id = `svb-font-${family.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  if (document.getElementById(id)) return;

  const q = encodeURIComponent(family).replace(/%20/g, '+');
  const link = document.createElement('link');
  link.id = id;
  link.rel = 'stylesheet';
  link.href = `https://fonts.googleapis.com/css2?family=${q}:wght@400;500;600;700&display=swap`;
  link.onerror = () => {
    if (link.dataset.retried) return;
    link.dataset.retried = '1';
    link.href = `https://fonts.googleapis.com/css2?family=${q}&display=swap`;
  };
  document.head.appendChild(link);
}

// ─── Navigation surfaces (sidebar / top nav) and shadcn tokens ───────────────

type ResolvedPanel = Record<PanelColorKey, string>;

/** Colors of the sidebar or top nav: the theme's own, else derived from the page palette. */
export function resolvePanel(theme: ProjectTheme, group: 'sidebar' | 'topNav'): ResolvedPanel {
  const page = projectThemeToStyle(theme).colors ?? themes.dark.colors;
  const own = theme[group] ?? {};
  return {
    background: own.background ?? page.surface,
    text: own.text ?? page.text.primary,
    accent: own.accent ?? page.accent.primary,
    border: own.border ?? page.border,
  };
}

/** Colors for the Top Nav plugin, or null when there is no active theme (plugin keeps its own look). */
export function resolveNavColors(theme: ProjectTheme | null | undefined) {
  if (!theme || isDefaultTheme(theme)) return null;
  const p = resolvePanel(theme, 'topNav');
  return {
    background: p.background,
    text: p.text,
    muted: `color-mix(in srgb, ${p.text} 72%, transparent)`,
    border: p.border,
    accent: p.accent,
  };
}

const AREA_VARS: [TextAreaKey, string][] = [
  ['heading', '--fs-heading'],
  ['sidebarHeading', '--fs-sidebar-heading'],
  ['sidebarMenu', '--fs-sidebar-menu'],
  ['topNav', '--fs-top-nav'],
];

/** data-fs-* attributes for the themed region: they switch on the per-area CSS rules in index.css. */
export function projectThemeDataAttrs(theme: ProjectTheme | null | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!theme || isDefaultTheme(theme)) return out;
  for (const [key] of AREA_VARS) {
    if (theme.fontSizes?.[key]) out[`data-fs-${key.replace(/[A-Z]/g, c => '-' + c.toLowerCase())}`] = '';
  }
  return out;
}

const RADIUS_PX: Record<RadiusToken, number> = { none: 0, sm: 4, md: 8, lg: 12, xl: 16, '2xl': 24 };

/** Names of the sidebar tokens a theme drives (used to hand them back when a sidebar opts out). */
export const SIDEBAR_TOKENS = [
  '--color-sidebar', '--color-sidebar-foreground', '--color-sidebar-primary',
  '--color-sidebar-primary-foreground', '--color-sidebar-accent',
  '--color-sidebar-accent-foreground', '--color-sidebar-border', '--color-sidebar-ring',
] as const;

/**
 * CSS custom properties for the parts of the UI that are NOT built on the
 * Visual Style system: the shadcn Sidebar tokens and the corner radius scale.
 * (The page colors themselves are emitted by VisualStyleProvider.)
 *
 * Tailwind's tokens are resolved where they are defined (`--color-sidebar` is
 * `var(--sidebar)` computed at :root), so overriding `--sidebar` inside a
 * region does nothing; the resolved `--color-*` tokens must be set directly.
 */
export function projectThemeCssVars(theme: ProjectTheme | null | undefined): Record<string, string> {
  if (!theme || isDefaultTheme(theme)) return {};
  const sb = resolvePanel(theme, 'sidebar');
  const vars: Record<string, string> = {
    '--color-sidebar': sb.background,
    '--color-sidebar-foreground': sb.text,
    '--color-sidebar-primary': sb.accent,
    '--color-sidebar-primary-foreground': colorUtils.getContrastColor(sb.accent),
    '--color-sidebar-accent': `color-mix(in srgb, ${sb.accent} 16%, ${sb.background})`,
    '--color-sidebar-accent-foreground': sb.accent,
    '--color-sidebar-border': sb.border,
    '--color-sidebar-ring': sb.accent,
  };
  // Chart series colors: primary, secondary, then blends, so charts follow the theme.
  const acc = projectThemeToStyle(theme).colors?.accent;
  const p1 = acc?.primary ?? '#3b82f6';
  const p2 = acc?.secondary ?? '#22c55e';
  const tx = theme.colors.text ?? '#888888';
  const mix = (a: string, b: string, pct: number) => `color-mix(in srgb, ${a} ${pct}%, ${b})`;
  [p1, p2, mix(p1, p2, 50), mix(p1, tx, 60), mix(p2, tx, 60), mix(p1, '#ffffff', 55), mix(p2, '#ffffff', 55), mix(p1, p2, 25)]
    .forEach((c, i) => { vars[`--theme-chart-${i + 1}`] = c; });
  // Custom base text size: Tailwind's text-xs/sm/base/lg/... read these tokens, so every
  // plugin using them scales together (14px = unchanged).
  if (theme.fontSize && theme.fontSize !== DEFAULT_FONT_SIZE) {
    const r = theme.fontSize / DEFAULT_FONT_SIZE;
    vars['--fs-scale'] = String(r);   // multiplies fixed-px sizes (text-[10px] …) — see index.css
    const TEXT_REM: Record<string, number> = {
      xs: 0.75, sm: 0.875, base: 1, lg: 1.125, xl: 1.25, '2xl': 1.5, '3xl': 1.875, '4xl': 2.25,
    };
    for (const [name, rem] of Object.entries(TEXT_REM)) {
      vars[`--text-${name}`] = `${(rem * r).toFixed(4)}rem`;
    }
  }
  // Per-area sizes (see index.css: the rules apply only where the matching data-fs-* attribute is set)
  for (const [key, cssName] of AREA_VARS) {
    const n = theme.fontSizes?.[key];
    if (n) vars[cssName] = `${n}px`;
  }
  if (theme.radius) {
    const base = RADIUS_PX[theme.radius];
    vars['--radius'] = `${base}px`;
    for (const [name, k] of [['sm', 0.6], ['md', 0.8], ['lg', 1], ['xl', 1.4], ['2xl', 1.8], ['3xl', 2.2], ['4xl', 2.6]] as const) {
      vars[`--radius-${name}`] = `${Math.round(base * k)}px`;
    }
  }
  return vars;
}