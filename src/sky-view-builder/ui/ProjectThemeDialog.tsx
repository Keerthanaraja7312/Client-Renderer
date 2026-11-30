import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, Loader2, Palette, Pencil, RotateCcw, X } from 'lucide-react';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { useCurrentProject } from '../core/projectStore';
import { saveProjectTheme, useProjectTheme } from '../core/projectThemeStore';
import { ProjectThemeScope } from '../styles/ProjectThemeScope';
import {
  DEFAULT_PROJECT_THEME, FONT_OPTIONS, customFontStack, ensureFontLoaded, isDefaultTheme, primaryFamily,
  projectThemeToStyle, resolvePanel, type PanelColorKey, type ProjectTheme, type ThemeColorKey,
} from '../styles/projectTheme';
import { THEME_PRESETS, getPreset, presetToTheme, type ThemePreset } from '../styles/themePresets';
import { themes } from '../styles/visualStyles';

const CUSTOM = '__custom__';
const SAME = '__same__';

// ─── small controls ──────────────────────────────────────────────────────────

const labelCls = 'mb-1 block text-[10px] text-muted-foreground/70';
const selectCls =
  'h-8 w-full rounded-lg border border-border bg-secondary px-2 text-xs outline-none focus:border-primary/60';
const sectionCls = 'text-[10px] font-bold uppercase tracking-widest text-muted-foreground';

const ColorRow: React.FC<{
  label: string;
  value: string | undefined;
  fallback: string;
  onChange: (hex: string | undefined) => void;
}> = ({ label, value, fallback, onChange }) => {
  const [text, setText] = useState(value ?? '');
  useEffect(() => setText(value ?? ''), [value]);
  const shown = value ?? fallback;

  return (
    <div>
      <label className={labelCls}>{label}</label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={shown}
          onChange={(e) => onChange(e.target.value)}
          aria-label={`${label} color`}
          className="h-8 w-9 shrink-0 cursor-pointer rounded border border-border bg-transparent p-0.5"
        />
        <input
          value={text}
          placeholder={fallback}
          onChange={(e) => {
            const v = e.target.value.trim();
            setText(v);
            if (/^#[0-9a-f]{6}$/i.test(v)) onChange(v.toLowerCase());
            else if (v === '') onChange(undefined);
          }}
          className="h-8 min-w-0 flex-1 rounded-lg border border-border bg-secondary px-2 font-mono text-xs outline-none focus:border-primary/60"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange(undefined)}
            title="Back to the theme default"
            aria-label={`Reset ${label}`}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};

/** Preset list + "Custom Google font…" for one font slot. */
const FontPicker: React.FC<{
  label: string;
  value: string | undefined;
  onChange: (stack: string | undefined) => void;
  /** Label of the "not set" entry (heading: "Same as body"; body: "Default (Inter)"). */
  unsetLabel: string;
}> = ({ label, value, onChange, unsetLabel }) => {
  const preset = FONT_OPTIONS.find((f) => f.stack === value);
  const isCustom = !!value && !preset;
  const [custom, setCustom] = useState(isCustom ? primaryFamily(value!) : '');
  const selectValue = !value ? SAME : preset ? preset.stack : CUSTOM;

  return (
    <div className="space-y-1.5">
      <label className={labelCls}>{label}</label>
      <select
        value={selectValue}
        className={selectCls}
        onChange={(e) => {
          const v = e.target.value;
          if (v === SAME) onChange(undefined);
          else if (v === CUSTOM) onChange(customFontStack(custom || 'Inter'));
          else onChange(v);
        }}
      >
        <option value={SAME}>{unsetLabel}</option>
        {FONT_OPTIONS.map((f) => (
          <option key={f.stack} value={f.stack}>{f.label}</option>
        ))}
        <option value={CUSTOM}>Custom Google font…</option>
      </select>
      {selectValue === CUSTOM && (
        <input
          value={custom}
          placeholder="Exact Google Fonts name, e.g. Space Grotesk"
          onChange={(e) => {
            setCustom(e.target.value);
            onChange(customFontStack(e.target.value));
          }}
          className="h-8 w-full rounded-lg border border-border bg-secondary px-2 text-xs outline-none focus:border-primary/60"
        />
      )}
    </div>
  );
};

// ─── theme package cards ─────────────────────────────────────────────────────

/** A miniature page drawn from the package's own colors and fonts. */
const PresetThumb: React.FC<{ theme: ProjectTheme }> = ({ theme }) => {
  const page = projectThemeToStyle(theme).colors!;
  const sb = resolvePanel(theme, 'sidebar');
  const nav = resolvePanel(theme, 'topNav');
  const body = theme.bodyFont ?? 'Inter, system-ui, sans-serif';
  const heading = theme.headingFont ?? body;
  const corner = { none: 0, sm: 2, md: 4, lg: 6, xl: 8, '2xl': 12 }[theme.radius ?? 'lg'];

  return (
    <div
      className="h-28 overflow-hidden rounded-lg border"
      style={{ background: page.background, color: page.text.primary, borderColor: page.border, fontFamily: body }}
    >
      <div
        className="flex h-5 items-center gap-1.5 px-2"
        style={{ background: nav.background, color: nav.text, borderBottom: `1px solid ${nav.border}` }}
      >
        <span className="h-1.5 w-1.5 rounded-full" style={{ background: nav.accent }} />
        <span className="text-[8px] font-bold" style={{ fontFamily: heading }}>Brand</span>
        <span className="ml-auto h-0.5 w-5 rounded" style={{ background: nav.text, opacity: 0.5 }} />
        <span className="h-0.5 w-5 rounded" style={{ background: nav.accent }} />
      </div>
      <div className="flex" style={{ height: 'calc(100% - 1.25rem)' }}>
        <div className="w-1/4 space-y-1 p-1.5" style={{ background: sb.background, borderRight: `1px solid ${sb.border}` }}>
          <div className="h-1.5 rounded" style={{ background: sb.accent }} />
          <div className="h-1.5 rounded" style={{ background: sb.text, opacity: 0.35 }} />
          <div className="h-1.5 rounded" style={{ background: sb.text, opacity: 0.35 }} />
        </div>
        <div className="flex-1 p-2">
          <div className="text-[13px] font-bold leading-none" style={{ fontFamily: heading }}>Aa Heading</div>
          <div className="mt-1 text-[8px] opacity-70">The quick brown fox jumps</div>
          <div
            className="mt-1.5 h-4 border"
            style={{ background: page.surface, borderColor: page.border, borderRadius: corner }}
          />
          <div className="mt-1.5 flex gap-1">
            <span className="h-2.5 w-8" style={{ background: page.accent.primary, borderRadius: corner }} />
            <span className="h-2.5 w-8" style={{ background: page.accent.secondary, borderRadius: corner }} />
          </div>
        </div>
      </div>
    </div>
  );
};

const fontLabel = (stack?: string) => (stack ? primaryFamily(stack) : 'Inter');

const PresetCard: React.FC<{
  preset: ThemePreset;
  selected: boolean;
  onSelect: () => void;
  onEdit: () => void;
}> = ({ preset, selected, onSelect, onEdit }) => (
  <div
    className={`group rounded-xl border p-2 transition ${
      selected ? 'border-primary ring-2 ring-primary/30' : 'border-border hover:border-primary/40'
    }`}
  >
    <button type="button" onClick={onSelect} className="block w-full text-left" aria-pressed={selected}>
      <PresetThumb theme={preset.theme} />
      <div className="mt-2 flex items-center gap-1.5 px-0.5">
        <span className="text-xs font-semibold">{preset.name}</span>
        {selected && <Check className="h-3.5 w-3.5 text-primary" />}
      </div>
      <p className="px-0.5 text-[10px] leading-snug text-muted-foreground">{preset.description}</p>
      <p className="px-0.5 pt-0.5 text-[10px] text-muted-foreground/70">
        {fontLabel(preset.theme.headingFont)}
        {preset.theme.headingFont ? ` + ${fontLabel(preset.theme.bodyFont)}` : ''}
      </p>
    </button>
    {selected && (
      <button
        type="button"
        onClick={onEdit}
        className="mt-2 inline-flex h-7 w-full items-center justify-center gap-1.5 rounded-lg bg-secondary text-[11px] font-semibold transition hover:bg-secondary/70"
      >
        <Pencil className="h-3 w-3" /> Edit this theme
      </button>
    )}
  </div>
);

// ─── dialog ──────────────────────────────────────────────────────────────────

const COLOR_FIELDS: { key: ThemeColorKey; label: string }[] = [
  { key: 'primary', label: 'Primary / accent' },
  { key: 'secondary', label: 'Secondary accent' },
  { key: 'background', label: 'Background' },
  { key: 'surface', label: 'Surface (cards, headers)' },
  { key: 'text', label: 'Text' },
  { key: 'border', label: 'Border' },
];

const PANEL_FIELDS: { key: PanelColorKey; label: string }[] = [
  { key: 'background', label: 'Background' },
  { key: 'text', label: 'Text' },
  { key: 'accent', label: 'Accent / active item' },
  { key: 'border', label: 'Border' },
];

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  projectName: string;
}

export const ProjectThemeDialog: React.FC<Props> = ({ open, onOpenChange, projectId, projectName }) => {
  const saved = useProjectTheme(projectId);
  const [draft, setDraft] = useState<ProjectTheme>(saved ?? DEFAULT_PROJECT_THEME);
  const [view, setView] = useState<'gallery' | 'edit'>('gallery');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Start from the stored theme, on the gallery, every time the dialog opens.
  useEffect(() => {
    if (open) {
      setDraft(saved ?? DEFAULT_PROJECT_THEME);
      setView('gallery');
      setMsg(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, projectId]);

  // The gallery shows every package in its own fonts.
  useEffect(() => {
    if (!open) return;
    THEME_PRESETS.forEach((p) => {
      ensureFontLoaded(p.theme.bodyFont);
      ensureFontLoaded(p.theme.headingFont);
    });
  }, [open]);

  // Fonts are fetched as soon as they are picked, so the preview is live.
  useEffect(() => {
    ensureFontLoaded(draft.bodyFont);
    ensureFontLoaded(draft.headingFont);
  }, [draft.bodyFont, draft.headingFont]);

  const set = (patch: Partial<ProjectTheme>) => setDraft((d) => ({ ...d, ...patch }));
  const setColor = (key: ThemeColorKey, hex: string | undefined) =>
    setDraft((d) => {
      const colors = { ...d.colors };
      if (hex) colors[key] = hex;
      else delete colors[key];
      return { ...d, colors };
    });
  const setPanelColor = (group: 'sidebar' | 'topNav', key: PanelColorKey, hex: string | undefined) =>
    setDraft((d) => {
      const panel = { ...(d[group] ?? {}) };
      if (hex) panel[key] = hex;
      else delete panel[key];
      return { ...d, [group]: Object.keys(panel).length ? panel : undefined };
    });

  // What each page color is when not overridden (the palette of the chosen mode).
  const base = useMemo(() => {
    const b = themes[draft.mode].colors;
    return {
      primary: b.accent.primary, secondary: b.accent.secondary, background: b.background,
      surface: b.surface, text: b.text.primary, border: b.border,
    } as Record<ThemeColorKey, string>;
  }, [draft.mode]);
  // What the sidebar / top nav colors are when not overridden (derived from the page).
  const sidebarFallback = useMemo(() => resolvePanel({ ...draft, sidebar: undefined }, 'sidebar'), [draft]);
  const navFallback = useMemo(() => resolvePanel({ ...draft, topNav: undefined }, 'topNav'), [draft]);

  const previewStyle = projectThemeToStyle(draft);
  const preset = getPreset(draft.presetId);
  const selectedId = isDefaultTheme(draft) ? undefined : draft.presetId;

  const save = async (next: ProjectTheme | null) => {
    setBusy(true);
    setMsg(null);
    const res = await saveProjectTheme(projectId, next);
    setBusy(false);
    setMsg(
      res.synced
        ? { ok: true, text: 'Applied to every page in this project. Republish a page to update its live version.' }
        : { ok: true, text: `Applied here, saved on this browser only. ${res.reason ?? ''}`.trim() },
    );
    if (!next) setDraft(DEFAULT_PROJECT_THEME);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {view === 'edit' ? (
              <button
                type="button"
                onClick={() => setView('gallery')}
                className="-ml-1 inline-flex h-7 items-center gap-1 rounded-md px-1.5 text-xs font-medium text-muted-foreground transition hover:bg-secondary hover:text-foreground"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> All themes
              </button>
            ) : (
              <Palette className="h-4 w-4 text-primary" />
            )}
            {view === 'edit' ? 'Edit theme' : 'Project theme'}
          </DialogTitle>
          <DialogDescription>
            {view === 'edit' ? (
              <>
                {preset ? <>Based on <b>{preset.name}</b>. </> : null}
                Changes apply to every page in <b>{projectName}</b> once you press Apply.
              </>
            ) : (
              <>
                Pick a ready-made package for <b>{projectName}</b>: fonts, colors, sidebar and top bar in one go.
                You can edit it afterwards.
              </>
            )}
          </DialogDescription>
        </DialogHeader>

        {view === 'gallery' ? (
          <div className="space-y-3">
            {!selectedId && !isDefaultTheme(draft) && (
              <p className="rounded-lg border border-dashed border-border px-3 py-2 text-xs text-muted-foreground">
                This project uses a custom theme.{' '}
                <button type="button" onClick={() => setView('edit')} className="font-semibold text-primary hover:underline">
                  Edit it
                </button>{' '}
                or pick a package to replace it.
              </p>
            )}
            {isDefaultTheme(draft) && (
              <p className="rounded-lg border border-dashed border-border px-3 py-2 text-xs text-muted-foreground">
                No theme applied: pages use the built-in look. Pick a package below, or{' '}
                <button type="button" onClick={() => setView('edit')} className="font-semibold text-primary hover:underline">
                  build your own
                </button>.
              </p>
            )}
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {THEME_PRESETS.map((p) => (
                <PresetCard
                  key={p.id}
                  preset={p}
                  selected={selectedId === p.id}
                  onSelect={() => { setDraft(presetToTheme(p)); setMsg(null); }}
                  onEdit={() => setView('edit')}
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-[1fr_16rem]">
            <div className="space-y-5">
              {/* Mode */}
              <div className="space-y-2">
                <div className={sectionCls}>Base palette</div>
                <div className="flex gap-2">
                  {(['dark', 'light'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => set({ mode: m })}
                      className={`flex-1 rounded-lg border px-3 py-2 text-xs font-semibold capitalize transition ${
                        draft.mode === m
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-border hover:bg-secondary/60'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {/* Typography */}
              <div className="space-y-2">
                <div className={sectionCls}>Typography</div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <FontPicker
                    label="Body font"
                    value={draft.bodyFont}
                    unsetLabel="Default (Inter)"
                    onChange={(bodyFont) => set({ bodyFont })}
                  />
                  <FontPicker
                    label="Heading font"
                    value={draft.headingFont}
                    unsetLabel="Same as body"
                    onChange={(headingFont) => set({ headingFont })}
                  />
                  <div>
                    <label className={labelCls}>Font size</label>
                    <select
                      value={draft.scale ?? ''}
                      onChange={(e) => set({ scale: (e.target.value || undefined) as ProjectTheme['scale'] })}
                      className={selectCls}
                    >
                      <option value="">Default (Medium)</option>
                      <option value="xs">Extra Small</option>
                      <option value="sm">Small</option>
                      <option value="md">Medium</option>
                      <option value="lg">Large</option>
                      <option value="xl">Extra Large</option>
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Corner radius</label>
                    <select
                      value={draft.radius ?? ''}
                      onChange={(e) => set({ radius: (e.target.value || undefined) as ProjectTheme['radius'] })}
                      className={selectCls}
                    >
                      <option value="">Default</option>
                      <option value="none">Square</option>
                      <option value="sm">Small</option>
                      <option value="md">Medium</option>
                      <option value="lg">Large</option>
                      <option value="xl">Extra large</option>
                      <option value="2xl">Pill-like</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Page colors */}
              <div className="space-y-2">
                <div className={sectionCls}>Page colors</div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {COLOR_FIELDS.map(({ key, label }) => (
                    <ColorRow
                      key={key}
                      label={label}
                      value={draft.colors[key]}
                      fallback={base[key]}
                      onChange={(hex) => setColor(key, hex)}
                    />
                  ))}
                </div>
              </div>

              {/* Sidebar */}
              <div className="space-y-2">
                <div className={sectionCls}>Sidebar</div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {PANEL_FIELDS.map(({ key, label }) => (
                    <ColorRow
                      key={key}
                      label={label}
                      value={draft.sidebar?.[key]}
                      fallback={sidebarFallback[key]}
                      onChange={(hex) => setPanelColor('sidebar', key, hex)}
                    />
                  ))}
                </div>
              </div>

              {/* Top nav */}
              <div className="space-y-2">
                <div className={sectionCls}>Top navigation bar</div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {PANEL_FIELDS.map(({ key, label }) => (
                    <ColorRow
                      key={key}
                      label={label}
                      value={draft.topNav?.[key]}
                      fallback={navFallback[key]}
                      onChange={(hex) => setPanelColor('topNav', key, hex)}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Live preview */}
            <div className="space-y-2 md:sticky md:top-0 md:self-start">
              <div className={sectionCls}>Preview</div>
              <PresetThumb theme={draft} />
              <div className="overflow-hidden rounded-xl border border-border">
                <ProjectThemeScope theme={draft} className="p-4">
                  <h3 className="text-lg font-semibold">Quarterly overview</h3>
                  <p className="mt-1 text-sm">The quick brown fox jumps over the lazy dog. 0123456789</p>
                  <div
                    className="mt-3 border p-3 text-xs"
                    style={{
                      background: previewStyle.colors?.surface,
                      borderColor: previewStyle.colors?.border,
                      borderRadius: { none: 0, sm: 4, md: 8, lg: 12, xl: 16, '2xl': 24 }[previewStyle.layout?.borderRadius ?? 'lg'],
                    }}
                  >
                    Card on the surface color
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button type="button" className="rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground">
                      Primary
                    </button>
                    <button type="button" className="rounded-md bg-accent px-3 py-1.5 text-xs font-semibold text-accent-foreground">
                      Secondary
                    </button>
                  </div>
                </ProjectThemeScope>
              </div>
            </div>
          </div>
        )}

        {msg && (
          <p role="status" className={`text-xs font-medium ${msg.ok ? 'text-green-600' : 'text-red-600'}`}>
            {msg.text}
          </p>
        )}

        <DialogFooter className="gap-2 sm:justify-between">
          <button
            type="button"
            disabled={busy}
            onClick={() => save(null)}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-xs text-muted-foreground transition hover:bg-secondary/50 hover:text-foreground disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Remove theme
          </button>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="h-9 rounded-lg border border-border px-4 text-xs font-semibold transition hover:bg-secondary/50"
            >
              Close
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => save(draft)}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-4 text-xs font-bold uppercase tracking-widest text-primary-foreground transition hover:opacity-90 disabled:opacity-50"
            >
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Apply theme
            </button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

/** Top-nav button (next to the project selector) that opens the dialog for the selected project. */
export const ProjectThemeButton: React.FC = () => {
  const { projectId, project } = useCurrentProject();
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={!projectId}
        title={projectId ? 'Themes, fonts and colors for this project' : 'Select a project to edit its theme'}
        aria-label="Project theme"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-secondary text-foreground/80 transition-all hover:bg-secondary/70 disabled:pointer-events-none disabled:opacity-40 sm:h-10 sm:w-10"
      >
        <Palette className="h-4 w-4" />
      </button>
      {projectId && (
        <ProjectThemeDialog
          open={open}
          onOpenChange={setOpen}
          projectId={projectId}
          projectName={project?.name?.trim() || `Project ${projectId}`}
        />
      )}
    </>
  );
};