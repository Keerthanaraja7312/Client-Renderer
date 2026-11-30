// styles/themePresets.ts
//
// READY-MADE THEME PACKAGES. Each one is a complete look for a project:
// fonts, page colors, corner radius, the sidebar and the top navigation bar.
// Picking one in "Project theme" copies it into the project's theme, where it
// can be edited freely (the copy is independent of this list).

import type { ProjectTheme } from './projectTheme';

export interface ThemePreset {
  id: string;
  name: string;
  description: string;
  theme: ProjectTheme;
}

const stack = {
  inter: 'Inter, system-ui, sans-serif',
  poppins: "'Poppins', system-ui, sans-serif",
  roboto: "'Roboto', system-ui, sans-serif",
  dmSans: "'DM Sans', system-ui, sans-serif",
  nunito: "'Nunito', system-ui, sans-serif",
  workSans: "'Work Sans', system-ui, sans-serif",
  sourceSans: "'Source Sans 3', system-ui, sans-serif",
  montserrat: "'Montserrat', system-ui, sans-serif",
  playfair: "'Playfair Display', Georgia, serif",
  merriweather: "'Merriweather', Georgia, serif",
};

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'midnight',
    name: 'Midnight',
    description: 'The classic dark look with a mint accent.',
    theme: {
      version: 1, mode: 'dark',
      colors: { primary: '#34d399', secondary: '#60a5fa', background: '#12151c', surface: '#1a1f2b', text: '#f1f5f9', border: '#2a3140' },
      bodyFont: stack.inter, radius: 'lg',
      sidebar: { background: '#0e1117', text: '#e2e8f0', accent: '#34d399', border: '#232a38' },
      topNav: { background: '#0e1117', text: '#f1f5f9', accent: '#34d399', border: '#232a38' },
    },
  },
  {
    id: 'clean-light',
    name: 'Clean Light',
    description: 'Bright, neutral and easy to read. Blue accent.',
    theme: {
      version: 1, mode: 'light',
      colors: { primary: '#2563eb', secondary: '#0ea5e9', background: '#ffffff', surface: '#f8fafc', text: '#0f172a', border: '#e2e8f0' },
      bodyFont: stack.inter, radius: 'lg',
      sidebar: { background: '#f8fafc', text: '#0f172a', accent: '#2563eb', border: '#e2e8f0' },
      topNav: { background: '#ffffff', text: '#0f172a', accent: '#2563eb', border: '#e2e8f0' },
    },
  },
  {
    id: 'ocean',
    name: 'Ocean',
    description: 'Deep navy with sky-blue highlights.',
    theme: {
      version: 1, mode: 'dark',
      colors: { primary: '#38bdf8', secondary: '#6366f1', background: '#0b1220', surface: '#111c33', text: '#e6edf7', border: '#1f2d4a' },
      bodyFont: stack.dmSans, headingFont: stack.poppins, radius: 'xl',
      sidebar: { background: '#08101e', text: '#cbd9ee', accent: '#38bdf8', border: '#1a2742' },
      topNav: { background: '#08101e', text: '#e6edf7', accent: '#38bdf8', border: '#1a2742' },
    },
  },
  {
    id: 'sunset',
    name: 'Sunset',
    description: 'Warm cream pages, a deep brown sidebar, orange accent.',
    theme: {
      version: 1, mode: 'light',
      colors: { primary: '#ea580c', secondary: '#db2777', background: '#fffaf5', surface: '#fff1e6', text: '#3b2417', border: '#f3d9c4' },
      bodyFont: stack.nunito, headingFont: stack.playfair, radius: 'xl',
      sidebar: { background: '#3b2417', text: '#ffeede', accent: '#fb923c', border: '#573523' },
      topNav: { background: '#fffaf5', text: '#3b2417', accent: '#ea580c', border: '#f3d9c4' },
    },
  },
  {
    id: 'forest',
    name: 'Forest',
    description: 'Fresh greens with a serif heading.',
    theme: {
      version: 1, mode: 'light',
      colors: { primary: '#16a34a', secondary: '#0d9488', background: '#f6faf6', surface: '#eaf3ec', text: '#14281d', border: '#cfe3d4' },
      bodyFont: stack.sourceSans, headingFont: stack.merriweather, radius: 'md',
      sidebar: { background: '#14532d', text: '#ecfdf5', accent: '#86efac', border: '#1d6b3b' },
      topNav: { background: '#14532d', text: '#ecfdf5', accent: '#86efac', border: '#1d6b3b' },
    },
  },
  {
    id: 'royal-purple',
    name: 'Royal Purple',
    description: 'Dark violet with a soft pink secondary.',
    theme: {
      version: 1, mode: 'dark',
      colors: { primary: '#a78bfa', secondary: '#f472b6', background: '#140f24', surface: '#1d1536', text: '#ede9fe', border: '#2e2250' },
      bodyFont: stack.poppins, headingFont: stack.montserrat, radius: '2xl',
      sidebar: { background: '#100b1e', text: '#ddd6fe', accent: '#a78bfa', border: '#271c46' },
      topNav: { background: '#100b1e', text: '#ede9fe', accent: '#a78bfa', border: '#271c46' },
    },
  },
  {
    id: 'corporate',
    name: 'Corporate',
    description: 'Navy sidebar, light workspace, compact corners.',
    theme: {
      version: 1, mode: 'light',
      colors: { primary: '#1d4ed8', secondary: '#0891b2', background: '#f1f5f9', surface: '#ffffff', text: '#1e293b', border: '#cbd5e1' },
      bodyFont: stack.roboto, headingFont: stack.roboto, radius: 'sm',
      sidebar: { background: '#0f172a', text: '#e2e8f0', accent: '#60a5fa', border: '#1e293b' },
      topNav: { background: '#0f172a', text: '#f8fafc', accent: '#60a5fa', border: '#1e293b' },
    },
  },
  {
    id: 'editorial',
    name: 'Editorial',
    description: 'Black and white, square corners, serif headings.',
    theme: {
      version: 1, mode: 'light',
      colors: { primary: '#111111', secondary: '#525252', background: '#ffffff', surface: '#f5f5f5', text: '#111111', border: '#e5e5e5' },
      bodyFont: stack.workSans, headingFont: stack.playfair, radius: 'none',
      sidebar: { background: '#111111', text: '#fafafa', accent: '#ffffff', border: '#2a2a2a' },
      topNav: { background: '#ffffff', text: '#111111', accent: '#111111', border: '#e5e5e5' },
    },
  },
];

export function getPreset(id: string | undefined | null): ThemePreset | undefined {
  return THEME_PRESETS.find((p) => p.id === id);
}

/** A fresh, editable copy of a preset, tagged with where it came from. */
export function presetToTheme(preset: ThemePreset): ProjectTheme {
  const t = JSON.parse(JSON.stringify(preset.theme)) as ProjectTheme;
  t.presetId = preset.id;
  return t;
}