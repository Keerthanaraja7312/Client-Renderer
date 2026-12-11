import React, { useEffect, useMemo, useState } from 'react';
import { registry } from '@/sky-view-builder/core/registry';
import type { ComponentInstance } from '@/sky-view-builder/core/plugin';
import { ensureLayoutsForInstances } from '@/sky-view-builder/ui/gridLayout';
import { useNavVisibleInstances, NavEmbedContext, AppShellContext, isAppShellPage } from '@/sky-view-builder/core/navigation';

interface Props {
  instances: ComponentInstance[];
  layouts: any;
  onChange: (updater: (prev: ComponentInstance[]) => ComponentInstance[]) => void;
}

// Same default heights the builder uses for a widget with no saved layout row.
const DEFAULT_ROWS = 3;

/** Width/height of an element, kept up to date (callback ref so late-mounting elements work). */
function useElementSize<T extends HTMLElement>() {
  const [el, ref] = useState<T | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    if (!el) return;
    const update = () =>
      setSize((prev) =>
        prev.width === el.clientWidth && prev.height === el.clientHeight
          ? prev
          : { width: el.clientWidth, height: el.clientHeight },
      );
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [el]);
  return [ref, size] as const;
}

/**
 * Read-only page canvas. Mirrors the builder's Live Preview: a plain 12-column CSS
 * grid (x / w from the saved layout) where a Page sizes to its content and every
 * other widget keeps its saved height; one stacked column on narrow windows.
 * No selection, drag, resize, delete or palette - those are builder-only.
 */
export const PageCanvas: React.FC<Props> = ({ instances, layouts, onChange }) => {
  const [flowRef, flowSize] = useElementSize<HTMLDivElement>();

  // Sidebar navigation: pages linked from a sidebar show one at a time.
  const { visible, templateIds, embeds } = useNavVisibleInstances(instances, true);
  // App-shell mode: a lone Page holding a top bar / sidebar fills the window and only its content area scrolls.
  const shellInstance = visible.length === 1 && isAppShellPage(visible[0]) ? visible[0] : null;

  const baseLayouts = useMemo(() => {
    const base = ensureLayoutsForInstances(layouts, visible);
    if (!templateIds.size) return base;
    // A saved page opened from the sidebar has no grid slot: put it beside the sidebar.
    const COLS: Record<string, number> = { lg: 12, md: 10, sm: 6, xs: 4, xxs: 2 };
    const sidebar = instances.find((i) => i.pluginId === 'sidebar');
    const out: typeof base = { ...base };
    for (const [bp, items] of Object.entries(base)) {
      const cols = COLS[bp] ?? 12;
      const sb = sidebar ? items.find((it) => it.i === sidebar.id) : undefined;
      const x = sb ? Math.min(sb.x + sb.w, cols - 1) : 0;
      const y = sb ? sb.y : 0;
      out[bp] = items.map((it) => (templateIds.has(it.i) ? { ...it, x, y, w: Math.max(1, cols - x), minW: 1 } : it));
    }
    return out;
  }, [layouts, visible, templateIds, instances]);

  const renderInstance = (inst: ComponentInstance) => {
    const plugin = registry.getPlugin(inst.pluginId);
    if (!plugin) {
      return <div className="text-xs italic text-muted-foreground">Unknown widget "{inst.pluginId}"</div>;
    }
    const Component = plugin.previewRender ?? plugin.canvas.element;
    return (
      <Component
        id={inst.id}
        configs={inst.configs}
        componentDataSchema={inst.componentDataSchema}
        query={inst.query}
        dataSourceId={inst.dataSourceId}
        type={inst.type}
        isPreview
        stateIO={inst.state}
        selectedId={null}
        onSelect={noop}
        onDeleteSelf={noop}
        updateConfigs={(partial: any) =>
          onChange((current) =>
            current.map((i) =>
              i.id === inst.id
                ? { ...i, configs: { ...i.configs, ...(typeof partial === 'function' ? partial(i.configs) : partial) } }
                : i,
            ),
          )
        }
      />
    );
  };

  const lg = baseLayouts.lg ?? [];
  const stacked = flowSize.width > 0 && flowSize.width < 768;
  const ordered = visible
    .map((inst, idx) => {
      const it = lg.find((l: any) => l.i === inst.id) ?? { i: inst.id, x: 0, y: 1e6 + idx, w: 12, h: DEFAULT_ROWS };
      return { inst, idx, it };
    })
    .sort((a, b) => a.it.y - b.it.y || a.it.x - b.it.x || a.idx - b.idx);

  if (shellInstance) {
    return (
      <main className="min-h-0 min-w-0 flex-1 overflow-hidden">
        <NavEmbedContext.Provider value={{ embeds, render: renderInstance }}>
          <AppShellContext.Provider value={true}>
            <div className="h-full w-full min-h-0">{renderInstance(shellInstance)}</div>
          </AppShellContext.Provider>
        </NavEmbedContext.Provider>
      </main>
    );
  }

  return (
    <main className="min-w-0 flex-1 overflow-y-auto overflow-x-hidden">
      <NavEmbedContext.Provider value={{ embeds, render: renderInstance }}>
        <div
          ref={flowRef}
          className="w-full min-w-0"
          style={{
            display: 'grid',
            gridTemplateColumns: stacked ? 'minmax(0, 1fr)' : 'repeat(12, minmax(0, 1fr))',
            gap: 5,
            alignItems: 'start',
            opacity: flowSize.width > 0 ? 1 : 0,
          }}
        >
          {ordered.map(({ inst, it }) => {
            const isPage = inst.pluginId === 'page-plugin';
            const x = Math.min(Math.max(it.x, 0), 11);
            const w = Math.max(1, Math.min(it.w, 12 - x));
            return (
              <div
                key={inst.id}
                className="min-w-0"
                style={{
                  display: 'grid',
                  gridColumn: stacked ? '1 / -1' : `${x + 1} / span ${w}`,
                  // Pages size to their (scaled) content; everything else keeps its saved height.
                  minHeight: isPage ? undefined : it.h * 100 + (it.h - 1) * 5,
                }}
              >
                <div className="group relative border border-transparent">
                  <div className="relative h-full w-full overflow-visible p-1">{renderInstance(inst)}</div>
                </div>
              </div>
            );
          })}
        </div>
      </NavEmbedContext.Provider>
    </main>
  );
};

function noop() {}