import { useEffect, useState } from 'react';
import { fetchProjectTheme, putProjectTheme, ThemeEndpointMissing } from '../../api/projectThemeApi';
import { isDefaultTheme, normalizeProjectTheme, type ProjectTheme } from '../styles/projectTheme';

// ─── Project themes ──────────────────────────────────────────────────────────
// One theme per project (see styles/projectTheme.ts for what it holds).
//
//   • The backend is the source of truth when it has the route
//     (GET/PUT /projects/{id}/theme).
//   • localStorage keeps a copy so the theme shows instantly, survives a
//     reload, and still works when the route is not deployed yet.
//   • Publishing embeds the theme in the page document (core/pageDocument), so
//     the client app never has to call the API to draw a published page.
//
// A project with no (or a default) theme resolves to `null`, which the
// renderer treats as "leave everything exactly as it was".

const STORAGE_PREFIX = 'svb_project_theme:';
const CHANGE_EVENT = 'skiode-project-theme-changed';

const cache = new Map<string, ProjectTheme | null>();
const serverChecked = new Set<string>();
const inflight = new Map<string, Promise<void>>();

function readLocal(projectId: string): ProjectTheme | null {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + projectId);
    return raw ? normalizeProjectTheme(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

function writeLocal(projectId: string, theme: ProjectTheme | null) {
  try {
    if (theme) localStorage.setItem(STORAGE_PREFIX + projectId, JSON.stringify(theme));
    else localStorage.removeItem(STORAGE_PREFIX + projectId);
  } catch { /* storage blocked */ }
}

function notify(projectId: string) {
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: projectId }));
}

/** Current theme of a project (null = none). Synchronous: cache, then localStorage. */
export function getProjectTheme(projectId: string | null | undefined): ProjectTheme | null {
  if (!projectId) return null;
  if (!cache.has(projectId)) cache.set(projectId, readLocal(projectId));
  return cache.get(projectId) ?? null;
}

/**
 * Pulls the project's theme from the server (once per project per page load).
 * Never throws: a missing route or an offline server just keeps the local copy.
 */
export function loadProjectThemeFromServer(projectId: string): Promise<void> {
  if (serverChecked.has(projectId)) return Promise.resolve();
  const running = inflight.get(projectId);
  if (running) return running;

  const p = fetchProjectTheme(projectId)
    .then((theme) => {
      serverChecked.add(projectId);
      // The server wins when it has a theme; an empty answer keeps what we have locally.
      if (theme) {
        cache.set(projectId, theme);
        writeLocal(projectId, theme);
        notify(projectId);
      }
    })
    .catch((e) => {
      // A missing route is permanent for this session; other errors may be retried.
      if (e instanceof ThemeEndpointMissing) serverChecked.add(projectId);
    })
    .finally(() => { inflight.delete(projectId); });

  inflight.set(projectId, p);
  return p;
}

export interface SaveThemeResult {
  /** True when the server stored it; false = only this browser has it. */
  synced: boolean;
  /** Why it was not synced, when it was not. */
  reason?: string;
}

/** Saves (or, with null / a default theme, clears) a project's theme. */
export async function saveProjectTheme(projectId: string, theme: ProjectTheme | null): Promise<SaveThemeResult> {
  const next = theme && !isDefaultTheme(theme) ? theme : null;
  cache.set(projectId, next);
  writeLocal(projectId, next);
  notify(projectId);

  try {
    await putProjectTheme(projectId, next);
    serverChecked.add(projectId);
    return { synced: true };
  } catch (e: any) {
    return {
      synced: false,
      reason: e instanceof ThemeEndpointMissing
        ? 'The server has no /projects/{id}/theme route yet.'
        : (e?.message ?? 'Server unavailable.'),
    };
  }
}

/** Live theme of a project; also fetches the server copy the first time it is asked for. */
export function useProjectTheme(projectId: string | null | undefined): ProjectTheme | null {
  const [, bump] = useState(0);

  useEffect(() => {
    const handler = (e: Event) => {
      const changed = (e as CustomEvent<string>).detail;
      if (!projectId || changed === projectId) bump((v) => v + 1);
    };
    window.addEventListener(CHANGE_EVENT, handler);
    if (projectId) loadProjectThemeFromServer(projectId);
    return () => window.removeEventListener(CHANGE_EVENT, handler);
  }, [projectId]);

  return getProjectTheme(projectId);
}