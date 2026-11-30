import { registry } from '@/sky-view-builder/core/registry';
import { exposeSharedRuntime } from './sharedRuntime';

// The client has no widgets of its own. They live in the "plugin pack" that the
// builder repo builds (npm run build:plugins) and that you host anywhere.
// VITE_PLUGIN_MANIFEST_URL points at the pack's manifest.json:
//
//   { "version": "ab046c97b1", "js": "plugins.ab046c97b1.js", "css": "plugins.ab046c97b1.css" }
//
// The manifest is fetched fresh every time, so a new upload is picked up on the
// next page load with no client rebuild. js/css are resolved relative to it.

interface Manifest {
  version: string;
  js: string;
  css?: string | null;
}

let loading: Promise<void> | null = null;

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const el = document.createElement('script');
    el.src = src;
    el.async = true;
    el.onload = () => resolve();
    el.onerror = () => reject(new Error(`Could not load plugins (${src})`));
    document.head.appendChild(el);
  });
}

function loadCss(href: string): void {
  const el = document.createElement('link');
  el.rel = 'stylesheet';
  el.href = href;
  document.head.appendChild(el);
}

async function load(): Promise<void> {
  const manifestUrl = import.meta.env.VITE_PLUGIN_MANIFEST_URL;
  if (!manifestUrl) throw new Error('VITE_PLUGIN_MANIFEST_URL is not set.');

  const res = await fetch(manifestUrl, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Could not load the plugin manifest (${res.status}).`);
  const manifest = (await res.json()) as Manifest;
  const base = new URL(manifestUrl, window.location.href);

  exposeSharedRuntime();
  if (manifest.css) loadCss(new URL(manifest.css, base).href);
  await loadScript(new URL(manifest.js, base).href);

  const pack = (window as any).__SKY_PLUGIN_PACK__;
  if (!pack || !Array.isArray(pack.plugins)) throw new Error('The plugin pack did not register any plugins.');
  for (const plugin of pack.plugins) registry.register(plugin);
}

/** Loads the plugin pack once; every caller awaits the same promise. */
export function ensurePluginsLoaded(): Promise<void> {
  if (!loading) {
    loading = load().catch((err) => {
      loading = null; // allow a retry on the next attempt
      throw err;
    });
  }
  return loading;
}
