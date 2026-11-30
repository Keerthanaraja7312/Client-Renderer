import type { ComponentInstance } from '@/sky-view-builder/core/plugin';
import { canViewSource } from '@/lib/permissions';

/**
 * Removes every widget bound to a table the signed-in user may not view,
 * at any depth (Page -> Block -> widget). A widget without its own data source
 * inherits its parent's, same as it does when drawn.
 */
export function pruneForbidden(
  list: ComponentInstance[],
  inherited: { id: string | number | null; type: string | null } = { id: null, type: null },
): ComponentInstance[] {
  const out: ComponentInstance[] = [];
  for (const inst of list ?? []) {
    if (!inst || typeof inst !== 'object') continue;
    const id = inst.dataSourceId ?? inherited.id ?? null;
    const type = inst.type ?? inherited.type ?? (id != null ? 'table' : null);
    if (!canViewSource(id, type)) continue;

    const c = inst.configs;
    if (c && (Array.isArray(c.blocks) || Array.isArray(c.components))) {
      const next = { id, type };
      out.push({
        ...inst,
        configs: {
          ...c,
          ...(Array.isArray(c.blocks) ? { blocks: pruneForbidden(c.blocks, next) } : {}),
          ...(Array.isArray(c.components) ? { components: pruneForbidden(c.components, next) } : {}),
        },
      });
    } else {
      out.push(inst);
    }
  }
  return out;
}
