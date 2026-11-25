import type { Dataset } from '../core/dataset'

/** Tên đầy đủ để người dùng chọn: đường đi bỏ tên database. */
export function nodeLabel(ds: Dataset, id: string): string {
  if (!ds.tree) return id
  const n = ds.tree.nodes[id]
  if (!n) return id
  const parts: string[] = []
  for (let cur: string | null = id; cur; cur = ds.tree.nodes[cur].parentId) parts.unshift(ds.tree.nodes[cur].label)
  return parts.slice(1).join(' › ') || n.label
}

export const shortLabel = (ds: Dataset, id: string) => ds.tree?.nodes[id]?.label ?? id

export const pretty = (v: unknown) => JSON.stringify(v, null, 2)
export const ACTIONS = [
  { id: 'read', vi: 'Đọc' },
  { id: 'write', vi: 'Ghi' },
  { id: 'delete', vi: 'Xóa' },
] as const
