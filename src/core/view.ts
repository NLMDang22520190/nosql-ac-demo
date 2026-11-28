import { ancestorsOrSelf } from './build'
import { decide } from './rules'
import type { Action, Rule, Space, TreeModel } from './types'

/** Các nút lá nằm dưới một trong các gốc (dùng để liệt kê chủ thể và đối tượng). */
export function leaves(m: TreeModel, roots: string[]): string[] {
  return m.order.filter((id) => m.nodes[id].children.length === 0 && ancestorsOrSelf(m, id).some((a) => roots.includes(a)))
}

/** B2: "ai được truy cập nút này?" (bài nêu việc này khó trên NoSQL, mục 3.2). */
export function whoCan(space: Space, rules: Rule[], subjects: string[], action: Action, object: string) {
  const allowed: string[] = []
  const denied: string[] = []
  for (const s of subjects) (decide(space, rules, s, action, object).allowed ? allowed : denied).push(s)
  return { allowed, denied }
}

export interface Cell { subject: string; object: string; db: boolean; tuple: boolean }

/** B1: phân quyền mức database (ai có vai trò trên DB thì thấy hết) so với phân quyền theo tuple. */
export function accessMatrix(space: Space, rules: Rule[], subjects: string[], objects: string[], action: Action) {
  const cells: Cell[] = []
  for (const s of subjects) for (const o of objects) cells.push({ subject: s, object: o, db: true, tuple: decide(space, rules, s, action, o).allowed })
  const tupleAllowed = cells.filter((c) => c.tuple).length
  return { cells, tupleAllowed, overGranted: cells.filter((c) => c.db && !c.tuple).length }
}

export type NodeState = 'all' | 'some' | 'none'

/** Các đối tượng là chính nút này hoặc nằm dưới nó, theo thứ tự cây. */
export function leavesUnder(model: TreeModel, id: string, objects: string[]): string[] {
  return model.order.filter((o) => objects.includes(o) && ancestorsOrSelf(model, o).includes(id))
}

/** Trạng thái truy cập của từng nút phía đối tượng: all = mọi lá được phép, none = không lá nào, some = lẫn lộn. Nút không có lá đối tượng thì vắng mặt. */
export function accessStates(space: Space, rules: Rule[], subject: string, action: Action, model: TreeModel, objects: string[]): Record<string, NodeState> {
  const count: Record<string, { total: number; ok: number }> = {}
  for (const o of objects) {
    const ok = decide(space, rules, subject, action, o).allowed
    for (const a of ancestorsOrSelf(model, o)) {
      const c = (count[a] ??= { total: 0, ok: 0 })
      c.total++
      if (ok) c.ok++
    }
  }
  const out: Record<string, NodeState> = {}
  for (const [id, c] of Object.entries(count)) out[id] = c.ok === c.total ? 'all' : c.ok === 0 ? 'none' : 'some'
  return out
}

/** Số liệu cho một chủ thể: mức database cho mọi đối tượng, tuple chỉ cho phần decide() cho phép. */
export function subjectSummary(space: Space, rules: Rule[], subject: string, action: Action, objects: string[]) {
  const tuple = objects.filter((o) => decide(space, rules, subject, action, o).allowed).length
  return { total: objects.length, databaseLevel: objects.length, tuple, overGranted: objects.length - tuple }
}

/** Truy vấn ngược cho một nút: chủ thể được hết, một phần, hoặc không được lá nào. Không có lá thì mọi người nằm ở none. */
export function whoCanNode(space: Space, rules: Rule[], subjects: string[], action: Action, leafIds: string[]) {
  const all: string[] = []
  const some: string[] = []
  const none: string[] = []
  for (const s of subjects) {
    const n = leafIds.filter((l) => decide(space, rules, s, action, l).allowed).length
    ;(leafIds.length > 0 && n === leafIds.length ? all : n > 0 ? some : none).push(s)
  }
  return { all, some, none }
}
