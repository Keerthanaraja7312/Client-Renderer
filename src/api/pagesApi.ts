import { getToken } from './authApi';

// The client only READS pages: GET /pages/{slug}/published.
// (Saving drafts and publishing are done by the builder app.)
const API_BASE = import.meta.env.VITE_DATASTORE_API_URL ?? 'http://127.0.0.1:8000';

export interface PublishedPage {
  slug: string;
  title: string;
  version: number;
  published_at: string | null;
  /** The page JSON the builder stored (see core/pageDocument.ts). */
  document: any;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function authHeaders(): Record<string, string> {
  const token = getToken();
  return token
    ? { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }
    : { 'Content-Type': 'application/json' };
}

async function unwrap<T>(res: Response, fallback: string): Promise<T> {
  if (!res.ok) {
    let msg = fallback;
    try {
      const body = await res.json();
      msg = body.message ?? (typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail)) ?? fallback;
    } catch {
      /* keep fallback */
    }
    throw new ApiError(msg || `${fallback} (${res.status})`, res.status);
  }
  const json = await res.json();
  if (json.status && json.status !== 'success') throw new ApiError(json.message ?? fallback, res.status);
  return json.data;
}

/**
 * GET /pages/{slug}/published - what the client renderer loads.
 * Sends the login token when there is one. The backend answers 401 (sign in
 * first), 403 (signed in but not allowed) or 404 (not published) as ApiError.
 */
export async function fetchPublishedPage(slug: string): Promise<PublishedPage> {
  const res = await fetch(`${API_BASE}/pages/${encodeURIComponent(slug)}/published`, {
    headers: authHeaders(),
  });
  return unwrap<PublishedPage>(res, 'Failed to load page');
}