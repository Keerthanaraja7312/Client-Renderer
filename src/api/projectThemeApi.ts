import { getToken } from './authApi';
import { normalizeProjectTheme, type ProjectTheme } from '../sky-view-builder/styles/projectTheme';

// Talks to the backend project-theme routes:
//
//   GET /projects/{id}/theme   -> { status: 'success', data: ProjectTheme | null }
//   PUT /projects/{id}/theme   body: ProjectTheme  -> { status: 'success', data: ProjectTheme }
//
// Same conventions as pagesApi.ts: absolute API_BASE, Bearer token, and a
// { status, data } envelope. The backend only has to store the JSON blob
// against the project (e.g. a nullable JSON `theme` column on `projects`).
const API_BASE = import.meta.env.VITE_DATASTORE_API_URL ?? 'http://127.0.0.1:8000';

function headers(): Record<string, string> {
  const token = getToken();
  return token
    ? { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }
    : { 'Content-Type': 'application/json' };
}

/** Distinguishes "the server has no such route yet" from a real failure. */
export class ThemeEndpointMissing extends Error {}

/** GET the stored theme. Resolves null when the project has none. */
export async function fetchProjectTheme(projectId: string): Promise<ProjectTheme | null> {
  const res = await fetch(`${API_BASE}/projects/${encodeURIComponent(projectId)}/theme`, { headers: headers() });
  if (res.status === 404 || res.status === 405) throw new ThemeEndpointMissing();
  if (!res.ok) throw new Error(`Failed to load project theme (${res.status})`);
  let body: any;
  try {
    body = await res.json();
  } catch {
    // An HTML reply = the dev server's SPA fallback, i.e. no such API route.
    throw new ThemeEndpointMissing();
  }
  return normalizeProjectTheme(body?.data ?? body);
}

/** PUT the theme (null clears it). */
export async function putProjectTheme(projectId: string, theme: ProjectTheme | null): Promise<void> {
  const res = await fetch(`${API_BASE}/projects/${encodeURIComponent(projectId)}/theme`, {
    method: 'PUT',
    headers: headers(),
    body: JSON.stringify(theme),
  });
  if (res.status === 404 || res.status === 405) throw new ThemeEndpointMissing();
  if (!res.ok) {
    let msg = `Failed to save project theme (${res.status})`;
    try {
      const body = await res.json();
      msg = body.message ?? (typeof body.detail === 'string' ? body.detail : msg);
    } catch { /* keep default */ }
    throw new Error(msg);
  }
}