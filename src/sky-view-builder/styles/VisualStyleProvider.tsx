// styles/VisualStyleProvider.tsx

import React, { createContext, useContext, useMemo, ReactNode } from 'react';
import { defaultVisualStyle, colorUtils } from './visualStyles';
import type { VisualStyleConfig } from './visualStyles';
import { generateTypographyStyles } from './styleGenerator';
import { ProjectStyleContext, ProjectThemeContext } from './projectStyleContext';
import { projectThemeOverrideStyle } from './projectTheme';

/**
 * CONFIRMED via DevTools (Computed tab, "Show all" checked, on an actual
 * text-foreground element): --color-foreground computes to the DEFAULT
 * base-theme value (oklch(0.9842 ...)) regardless of what Font Color is
 * set to — proving Tailwind v4's `@theme` block resolves --color-X tokens
 * to FIXED values at CSS compile time, not as live `var(--X)` references.
 * Every compiled utility class (text-foreground, bg-card, border-border,
 * ...) reads --color-X directly — e.g. `.text-foreground { color:
 * var(--color-foreground) }`. Overriding the bare --X variable (an earlier
 * version of this file, based on a Tailwind v3-style assumption) has NO
 * effect, because nothing downstream ever reads --X at runtime — only
 * --color-X.
 *
 * Fix: override --color-X directly, inline, on this element's subtree.
 * A hex string is already a complete, valid CSS color — no conversion
 * needed for either variable naming scheme.
 */
function toCssColor(hex: string): string {
  return hex;
}

/** Drops undefined / null / '' so "not set" never overrides a lower layer. */
function defined<T extends object>(obj: T | undefined | null): Partial<T> {
  if (!obj) return {};
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== undefined && v !== null && v !== ''),
  ) as Partial<T>;
}

function mergeStyle(base: VisualStyleConfig, over?: Partial<VisualStyleConfig> | null): VisualStyleConfig {
  if (!over) return base;
  return {
    ...base,
    ...over,
    layout: { ...base.layout, ...defined(over.layout) },
    colors: {
      ...base.colors,
      ...defined(over.colors),
      text: { ...base.colors.text, ...defined(over.colors?.text) },
      accent: { ...base.colors.accent, ...defined(over.colors?.accent) },
    },
    typography: { ...base.typography, ...defined(over.typography) },
    shadows: { ...base.shadows, ...defined(over.shadows) },
    animations: { ...base.animations, ...(over.animations || {}) },
  } as VisualStyleConfig;
}

interface VisualStyleContextValue {
  style: VisualStyleConfig;
  className: string;
  inlineStyles: React.CSSProperties;
}

const VisualStyleContext = createContext<VisualStyleContextValue>({
  style: defaultVisualStyle,
  className: '',
  inlineStyles: {},
});

interface VisualStyleProviderProps {
  children: ReactNode;
  styleConfig?: Partial<VisualStyleConfig>;
}

export const VisualStyleProvider: React.FC<VisualStyleProviderProps> = ({
  children,
  styleConfig,
}) => {
  // Layers, lowest to highest: app default -> project theme -> this instance -> project theme again (only when "apply to all pages" is on).
  const projectStyle = useContext(ProjectStyleContext);
  // "Apply to all pages": the theme is applied once more on top, so it beats a page's own style.
  const projectTheme = useContext(ProjectThemeContext);
  const themeOverride = useMemo(() => projectThemeOverrideStyle(projectTheme), [projectTheme]);
  const style = useMemo(() => {
    const layered = mergeStyle(mergeStyle(defaultVisualStyle, projectStyle), styleConfig);
    return themeOverride ? mergeStyle(layered, themeOverride) : layered;
  }, [styleConfig, projectStyle, themeOverride]);

  const className = useMemo(() => {
    const classes: string[] = [];
    if (style.layout.variant) {
      classes.push(`style-variant-${style.layout.variant}`);
    }
    if (style.layout.borderRadius) {
      classes.push(`style-radius-${style.layout.borderRadius}`);
    }
    if (style.layout.spacing) {
      classes.push(`style-spacing-${style.layout.spacing}`);
    }
    return classes.join(' ');
  }, [style]);

const RADIUS_MAP: Record<string, string> = {
    none: '0px', sm: '4px', md: '8px', lg: '12px', xl: '16px', '2xl': '24px',
  };

const inlineStyles = useMemo(() => {
    const c = style.colors;
    const primaryFg = colorUtils.getContrastColor(c.accent.primary);
    const destructiveFg = colorUtils.getContrastColor(c.accent.error);

    const typography = generateTypographyStyles(style);

    return {
      backgroundColor: c.background,
      color: c.text.primary,
      fontFamily: style.typography.fontFamily,
      fontSize: typography.body.fontSize,
      borderRadius: RADIUS_MAP[style.layout.borderRadius] ?? '12px',

      // These are the ACTUAL tokens compiled Tailwind v4 utility classes
      // reference at runtime (--color-*), confirmed via DevTools.
      '--color-background': toCssColor(c.background),
      '--color-foreground': toCssColor(c.text.primary),
      '--color-card': toCssColor(c.surface),
      '--color-card-foreground': toCssColor(c.text.primary),
      '--color-popover': toCssColor(c.surface),
      '--color-popover-foreground': toCssColor(c.text.primary),
      // Independent background for floating dropdown/select option panels —
      // driven by colors.dropdownList (separate from --color-popover/
      // --color-card so a dropdown's list can diverge from the header/
      // toolbar color). See the "Dropdown List" field in
      // VisualStyleSettings and its use in Dropdown.tsx.
      '--dropdown-list-bg': toCssColor(c.dropdownList),
      '--color-secondary': toCssColor(c.surface),
      '--color-secondary-foreground': toCssColor(c.text.primary),
      '--color-muted': toCssColor(c.surface),
      // Deliberately driven by the SAME Font Color (c.text.primary) as
      // --color-foreground, not the separate c.text.muted value — by
      // request, every text token (including previously-dimmed
      // "secondary" text like table headers, IDs, subtitles) now follows
      // Font Color uniformly instead of keeping an independent muted tone.
      '--color-muted-foreground': toCssColor(c.text.primary),
      '--color-border': toCssColor(c.border),
      '--color-input': toCssColor(c.border),
      '--color-primary': toCssColor(c.accent.primary),
      '--color-primary-foreground': toCssColor(primaryFg),
      '--color-accent': toCssColor(c.accent.secondary),
      '--color-accent-foreground': toCssColor(c.text.primary),
      '--color-destructive': toCssColor(c.accent.error),
      '--color-destructive-foreground': toCssColor(destructiveFg),
      '--color-ring': toCssColor(c.accent.primary),
    } as React.CSSProperties;
  }, [style]);

  return (
    <VisualStyleContext.Provider value={{ style, className, inlineStyles }}>
      {children}
    </VisualStyleContext.Provider>
  );
};

export const useVisualStyle = () => {
  const context = useContext(VisualStyleContext);
  if (!context) {
    throw new Error('useVisualStyle must be used within a VisualStyleProvider');
  }
  return context;
};