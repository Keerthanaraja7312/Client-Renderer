// styles/projectStyleContext.ts
//
// Carries the current project's theme (already converted to a style) down to
// every VisualStyleProvider beneath it. Kept in its own file so
// VisualStyleProvider and ProjectThemeScope can both import it without a cycle.

import { createContext } from 'react';
import type { VisualStyleConfig } from './visualStyles';
import type { ProjectTheme } from './projectTheme';

export const ProjectStyleContext = createContext<Partial<VisualStyleConfig> | null>(null);

/** The raw theme, for plugins that style themselves (Top Nav, Sidebar). Null = no theme. */
export const ProjectThemeContext = createContext<ProjectTheme | null>(null);