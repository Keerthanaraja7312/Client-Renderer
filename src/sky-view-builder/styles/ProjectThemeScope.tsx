// styles/ProjectThemeScope.tsx
//
// Wraps a region (the builder canvas, a Live Preview, the client's page
// renderer) so everything inside follows the project's theme:
//
//   • loads the theme's web fonts,
//   • paints the region with the theme's background / text / body font,
//   • publishes the theme to every VisualStyleProvider below, which is how
//     each component picks it up as its default (a component's own
//     Visual Style still wins).
//
// With no theme (or a default one) it renders a plain pass-through <div>, so
// projects that never opened "Project theme" look exactly as before.

import React, { useContext, useEffect, useMemo } from 'react';
import { VisualStyleProvider, useVisualStyle } from './VisualStyleProvider';
import { ProjectStyleContext, ProjectThemeContext } from './projectStyleContext';
import {
  ensureFontLoaded, isDefaultTheme, projectThemeCssVars, projectThemeDataAttrs, projectThemeToStyle, type ProjectTheme,
} from './projectTheme';

interface ProjectThemeScopeProps {
  theme: ProjectTheme | null | undefined;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

const FILL = 'flex min-h-0 min-w-0 flex-1 flex-col';

const ThemedRegion: React.FC<{ className?: string; style?: React.CSSProperties; children: React.ReactNode }> = ({
  className = '',
  style,
  children,
}) => {
  const { style: resolved, inlineStyles } = useVisualStyle();
  const theme = useContext(ProjectThemeContext);
  const body = resolved.typography.fontFamily;
  const heading = resolved.typography.headingFontFamily || body;

  useEffect(() => {
    ensureFontLoaded(body);
    ensureFontLoaded(heading);
  }, [body, heading]);

  const css = {
    ...inlineStyles,
    // the region itself is not a rounded card
    borderRadius: undefined,
    // Tailwind's font-sans utility, and index.css's heading rule, read these.
    '--font-sans': body,
    '--font-heading': heading,
    // sidebar tokens + radius scale (components not built on Visual Style)
    ...projectThemeCssVars(theme),
    ...style,
  } as React.CSSProperties;

  return (
    <div data-project-theme="" {...projectThemeDataAttrs(theme)} className={`${FILL} ${className}`} style={css}>
      {children}
    </div>
  );
};

/**
 * Passes the project's theme down WITHOUT painting anything: no wrapper
 * element, no background, no fonts. Components that use Visual Style (Page,
 * Table, ...) pick it up as their default; everything outside them (the
 * builder's board, empty state, toolbars) keeps the app's own look.
 *
 * Use this around the canvas / around a published page's renderer.
 */
export const ProjectThemeProvider: React.FC<{ theme: ProjectTheme | null | undefined; children: React.ReactNode }> = ({
  theme,
  children,
}) => {
  const projectStyle = useMemo(
    () => (isDefaultTheme(theme) ? null : projectThemeToStyle(theme)),
    [theme],
  );
  if (!projectStyle) return <>{children}</>;
  return (
    <ProjectThemeContext.Provider value={theme ?? null}>
      <ProjectStyleContext.Provider value={projectStyle}>{children}</ProjectStyleContext.Provider>
    </ProjectThemeContext.Provider>
  );
};

/**
 * Sits INSIDE a page. Adds what the page's own surface does not carry: the
 * font variables (body + heading), the sidebar tokens and the corner-radius
 * scale, so everything on the page (sidebar, top nav, tables, inputs) follows
 * the theme. It adds no box of its own (`display: contents`), so layout is
 * unchanged. Without an active theme it renders its children as they are.
 */
export const ProjectThemeVars: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const theme = useContext(ProjectThemeContext);
  const { style } = useVisualStyle();
  const body = style.typography.fontFamily;
  const heading = style.typography.headingFontFamily || body;
  const active = !!theme && !isDefaultTheme(theme);

  useEffect(() => {
    if (!active) return;
    ensureFontLoaded(body);
    ensureFontLoaded(heading);
  }, [active, body, heading]);

  if (!active) return <>{children}</>;

  const css = {
    // Set the font itself too (not only the variables): everything inside the page - sidebar, top nav,
    // tables, forms - inherits it, so the whole app follows the theme's body font.
    fontFamily: body,
    '--font-sans': body,
    '--font-heading': heading,
    ...projectThemeCssVars(theme),
  } as React.CSSProperties;

  return (
    <div data-project-theme="" {...projectThemeDataAttrs(theme)} className="contents" style={css}>
      {children}
    </div>
  );
};

/**
 * A fully painted themed region (background, text color, font) for places
 * that are not a Page: the live preview in the theme dialog, or a client
 * app that wants the whole viewport themed. Pass-through when there is no theme.
 */
export const ProjectThemeScope: React.FC<ProjectThemeScopeProps> = ({ theme, children, className = '', style }) => {
  if (isDefaultTheme(theme)) {
    return <div className={`${FILL} ${className}`} style={style}>{children}</div>;
  }
  return (
    <ProjectThemeProvider theme={theme}>
      <VisualStyleProvider>
        <ThemedRegion className={className} style={style}>{children}</ThemedRegion>
      </VisualStyleProvider>
    </ProjectThemeProvider>
  );
};