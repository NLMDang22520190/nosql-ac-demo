import { ancestorsOrSelf } from './build'
import type { Action, Decision, GraphModel, Match, Rule, Space, TreeModel } from './types'

/** Cây: nút kế thừa quyền từ cha (mục 3.2.2), nên "closure" của một nút là chuỗi tổ tiên. */
export function treeSpace(m: TreeModel): Space {
  return {
    rootId: m.rootId,
    label: (id) => m.nodes[id]?.label ?? id,
    closure(id) {
      const out = new Map<string, string[]>()
      const chain = ancestorsOrSelf(m, id) // @rule:tree-closure
      chain.forEach((anc, i) => out.set(anc, chain.slice(0, i + 1)))
      return out
    },
  }
}

/** Graph: "thuộc tính" của một nút là mọi nút đi tới được qua cạnh có hướng, trừ cạnh mang quyền. */
export function graphSpace(g: GraphModel): Space {
  const out = new Map<string, string[]>()
  for (const e of g.edges) if (!e.action) (out.get(e.from) ?? out.set(e.from, []).get(e.from)!).push(e.to)
  return {
    label: (id) => id,
    closure(id) {
      const seen = new Map<string, string[]>([[id, [id]]])
      const queue = [id]
      while (queue.length) { // @rule:graph-closure
        const cur = queue.shift()!
        for (const nxt of out.get(cur) ?? []) {
          if (seen.has(nxt)) continue
          seen.set(nxt, [...seen.get(cur)!, nxt])
          queue.push(nxt)
        }
      }
      return seen
    },
  }
}

/** Graph Fig. 10: cạnh "can read/write/delete" chính là luật nhúng trong cơ sở dữ liệu. */
export function graphEdgeRules(g: GraphModel): Rule[] {
  return g.edges
    .filter((e) => e.action)
    .map((e) => ({
      id: `edge:${e.from}-[${e.label}]->${e.to}`,
      subjectAttrs: [e.from],
      objectAttrs: [e.to],
      actions: [e.action as Action],
      permission: 'allow' as const,
      note: 'Luật nằm trong cạnh của đồ thị',
    }))
}

const ACTION_VI: Record<string, string> = { read: 'đọc', write: 'ghi', delete: 'xóa', '*': 'mọi thao tác' }
export const actionVi = (a: string) => ACTION_VI[a] ?? a

export function describeRule(lab: TreeModel | ((id: string) => string), r: Rule): string {
  const name = (id: string) => (typeof lab === 'function' ? lab(id) : `${lab.nodes[id]?.label ?? id} (${lab.nodes[id]?.levelName ?? '?'})`)
  const side = (attrs: string[], leaf: string | undefined, any: string) => {
    const parts = [...attrs.map(name), ...(leaf ? [name(leaf)] : [])]
    return parts.length ? parts.join(' và ') : any
  }
  const verb = r.actions.map(actionVi).join(', ')
  const who = side(r.subjectAttrs, r.subjectLeaf, 'bất kỳ chủ thể nào')
  const what = side(r.objectAttrs, r.objectLeaf, 'bất kỳ đối tượng nào')
  const db = r.database ? ` trong database ${r.database}` : ''
  return `Cho phép chủ thể thuộc ${who} ${verb} đối tượng thuộc ${what}${db}.`
}

const covers = (r: Rule, a: Action) => r.actions.includes('*') || r.actions.includes(a)

export function decide(space: Space, rules: Rule[], subject: string, action: Action, object: string): Decision {
  const sc = space.closure(subject)
  const oc = space.closure(object)
  const trace: string[] = []
  const matched: Match[] = []
  const L = space.label
  trace.push(`Chủ thể "${L(subject)}" có các nút thuộc tính: ${[...sc.keys()].map(L).join(' → ')}.`)
  trace.push(`Đối tượng "${L(object)}" có các nút thuộc tính: ${[...oc.keys()].map(L).join(' → ')}.`)
  for (const r of rules) {
    if (!covers(r, action)) continue
    if (r.database !== undefined && r.database !== space.rootId) continue
    const sNeed = [...r.subjectAttrs, ...(r.subjectLeaf ? [r.subjectLeaf] : [])]
    const oNeed = [...r.objectAttrs, ...(r.objectLeaf ? [r.objectLeaf] : [])]
    if (!sNeed.every((n) => sc.has(n)) || !oNeed.every((n) => oc.has(n))) continue // @rule:match
    matched.push({
      ruleId: r.id, permission: r.permission, subjectVia: sNeed, objectVia: oNeed,
      subjectPath: sNeed.map((n) => sc.get(n)!), objectPath: oNeed.map((n) => oc.get(n)!),
    })
    trace.push(`Luật ${r.id} (cho phép) khớp: chủ thể qua ${sNeed.map(L).join(', ') || 'mọi chủ thể'}, đối tượng qua ${oNeed.map(L).join(', ') || 'mọi đối tượng'}.`)
  }
  const outcome: Decision['outcome'] = matched.length ? 'allow' : 'not-granted'
  if (matched.length) trace.push('Có luật cho phép khớp: CHO PHÉP.')
  else trace.push('Không có luật cho phép nào khớp, nên quyền này chưa được cấp (theo bài, chỉ có luật cho phép).') // @rule:not-granted
  return { allowed: outcome === 'allow', outcome, matched, trace, subjectChain: [...sc.keys()], objectChain: [...oc.keys()] }
}

export interface TupleRow {
  key: 'database' | 'subjectAttrs' | 'subjectLeaf' | 'objectAttrs' | 'objectLeaf' | 'actions' | 'permission'
  /** Tên phần tử trong bài (mục 3.2.2). */
  paper: string
  vi: string
  optional: boolean
  values: string[]
}

/** Luật viết lại thành tuple của bài (mục 3.2.2): đủ 7 phần tử, đúng thứ tự, phần tử bỏ trống có values rỗng. */
export function tupleRows(r: Rule, label: (id: string) => string): TupleRow[] {
  return [
    { key: 'database', paper: 'database', vi: 'Database chứa luật', optional: false, values: r.database ? [r.database] : [] },
    { key: 'subjectAttrs', paper: 'non-tree nodes of attributes for subjects', vi: 'Thuộc tính của chủ thể', optional: false, values: r.subjectAttrs.map(label) },
    { key: 'subjectLeaf', paper: 'leaf node for the subject (optional)', vi: 'Nút lá của chủ thể', optional: true, values: r.subjectLeaf ? [label(r.subjectLeaf)] : [] },
    { key: 'objectAttrs', paper: 'non-tree nodes of attributes for objects', vi: 'Thuộc tính của đối tượng', optional: false, values: r.objectAttrs.map(label) },
    { key: 'objectLeaf', paper: 'leaf node for the object (optional)', vi: 'Nút lá của đối tượng', optional: true, values: r.objectLeaf ? [label(r.objectLeaf)] : [] },
    { key: 'actions', paper: 'actions', vi: 'Hành động', optional: false, values: [...r.actions] },
    { key: 'permission', paper: 'permission', vi: 'Quyền', optional: false, values: [r.permission] },
  ]
}

/** Luật dưới dạng JSON, cùng khuôn với `rules` trong samples/*.json. Khóa theo thứ tự tuple của bài; bỏ trường không có. */
export function ruleJson(r: Rule): string {
  const o: Record<string, unknown> = {}
  const put = (k: string, v: unknown) => { if (v !== undefined) o[k] = v }
  put('id', r.id)
  put('database', r.database)
  put('subjectAttrs', r.subjectAttrs)
  put('subjectLeaf', r.subjectLeaf)
  put('objectAttrs', r.objectAttrs)
  put('objectLeaf', r.objectLeaf)
  put('actions', r.actions)
  put('permission', r.permission)
  put('note', r.note)
  return JSON.stringify(o, null, 2)
}
