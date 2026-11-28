import { actionVi } from '../core/rules'
import { decide } from '../core/rules'
import type { Action, Decision, GraphModel, Rule, Space, TreeModel } from '../core/types'
import type { NodeState } from '../core/view'

export const COLORS = { subject: '#2447D0', object: '#D9650B', allow: '#0E9F6E', focus: '#F2B01E', ink: '#17202E' }

export interface Mark { ring?: string; tint?: string; tintOpacity?: number; bold?: boolean; tag?: string; dim?: boolean; dash?: boolean }
export type Marks = Record<string, Mark>

function descendants(m: TreeModel, id: string, out: string[] = []): string[] {
  for (const c of m.nodes[id]?.children ?? []) { out.push(c); descendants(m, c, out) }
  return out
}

const sideNodes = (a: string[], leaf?: string) => [...a, ...(leaf ? [leaf] : [])]

/** A7: nút bị luật tác động tô đậm, nút con kế thừa tô nhạt. `only` = chỉ vẽ một luật. */
export function ruleMarksTree(m: TreeModel, rules: Rule[], only?: string): Marks {
  const marks: Marks = {}
  for (const r of rules) {
    if (only && r.id !== only) continue
    const tint = COLORS.allow
    const sides: [string[], string][] = [
      [sideNodes(r.subjectAttrs, r.subjectLeaf), COLORS.subject],
      [sideNodes(r.objectAttrs, r.objectLeaf), COLORS.object],
    ]
    for (const [ids, ring] of sides) {
      for (const id of ids) {
        for (const d of descendants(m, id)) if (!marks[d]?.tint) marks[d] = { ...marks[d], tint, tintOpacity: 0.22 }
        marks[id] = { ...marks[id], ring, tint, tintOpacity: 0.6, tag: r.id }
      }
    }
  }
  return marks
}

/** A8: đường đi của quyết định: chuỗi tổ tiên hai phía và nút của luật khớp. */
export function decisionMarksTree(d: Decision, subject: string, object: string): Marks {
  const marks: Marks = {}
  for (const id of d.subjectChain) marks[id] = { ring: COLORS.subject }
  for (const id of d.objectChain) marks[id] = { ...marks[id], ring: COLORS.object }
  for (const m of d.matched) {
    const tint = COLORS.allow
    for (const id of [...m.subjectVia, ...m.objectVia]) marks[id] = { ...marks[id], tint, tintOpacity: 0.7, bold: true, tag: m.ruleId }
  }
  marks[subject] = { ...marks[subject], bold: true }
  marks[object] = { ...marks[object], bold: true }
  return marks
}

export interface GMarks { nodes: Marks; edges: Record<string, string>; dimEdges?: Set<string> }
export const edgeKey = (a: string, b: string) => `${a}->${b}`

export function ruleMarksGraph(g: GraphModel, rules: Rule[], only?: string): GMarks {
  const nodes: Marks = {}
  const edges: Record<string, string> = {}
  for (const r of rules) {
    if (only && r.id !== only) continue
    const tint = COLORS.allow
    for (const id of sideNodes(r.subjectAttrs, r.subjectLeaf)) nodes[id] = { ring: COLORS.subject, tint, tintOpacity: 0.45, tag: r.id }
    for (const id of sideNodes(r.objectAttrs, r.objectLeaf)) nodes[id] = { ring: COLORS.object, tint, tintOpacity: 0.45, tag: r.id }
  }
  for (const e of g.edges) {
    if (e.action && (!only || only === `edge:${e.from}-[${e.label}]->${e.to}`)) edges[edgeKey(e.from, e.to)] = COLORS.allow
  }
  return { nodes, edges }
}

export function decisionMarksGraph(d: Decision, subject: string, object: string): GMarks {
  const nodes: Marks = {}
  const edges: Record<string, string> = {}
  const walk = (paths: string[][], color: string) => {
    for (const p of paths) for (let i = 0; i < p.length; i++) {
      nodes[p[i]] = { ...nodes[p[i]], ring: color }
      if (i > 0) edges[edgeKey(p[i - 1], p[i])] = color
    }
  }
  for (const m of d.matched) {
    walk(m.subjectPath, COLORS.subject)
    walk(m.objectPath, COLORS.object)
    const tint = COLORS.allow
    for (const id of [...m.subjectVia, ...m.objectVia]) nodes[id] = { ...nodes[id], tint, tintOpacity: 0.6, bold: true, tag: m.ruleId.startsWith('edge:') ? undefined : m.ruleId }
    const mm = /^edge:(.+)-\[.*\]->(.+)$/.exec(m.ruleId)
    if (mm) edges[edgeKey(mm[1], mm[2])] = tint
  }
  nodes[subject] = { ...nodes[subject], bold: true, ring: COLORS.subject }
  nodes[object] = { ...nodes[object], bold: true, ring: COLORS.object }
  return { nodes, edges }
}

export interface RuleLink { ruleId: string; from: string; to: string; label: string }

/** Luật không nằm sẵn trong cạnh của đồ thị được vẽ thành nét đứt từ từng nút chủ thể tới từng nút đối tượng (Fig. 10: một chuỗi liên kết là một luật). */
export function ruleLinksGraph(rules: Rule[], only?: string): RuleLink[] {
  const out: RuleLink[] = []
  for (const r of rules) {
    if (r.id.startsWith('edge:') || (only && r.id !== only)) continue
    const label = `${r.id}: ${r.actions.map(actionVi).join(', ')}`
    for (const from of sideNodes(r.subjectAttrs, r.subjectLeaf)) {
      for (const to of sideNodes(r.objectAttrs, r.objectLeaf)) if (to !== from) out.push({ ruleId: r.id, from, to, label })
    }
  }
  return out
}

// Trang so sánh: màu nền theo trạng thái truy cập (đậm = được hết, nhạt = một phần, xám = chưa cấp).
const NONE_TINT = '#8A96AB'
const stateMark = (st: NodeState): Mark =>
  st === 'all' ? { tint: COLORS.allow, tintOpacity: 0.62 } : st === 'some' ? { tint: COLORS.allow, tintOpacity: 0.24 } : { tint: NONE_TINT, tintOpacity: 0.3 }

export interface CompareOpts {
  subject: string
  /** Nút đối tượng đang được hỏi (viền cam). */
  asked?: string
  /** Chủ thể được khoanh viền xanh theo truy vấn ngược: được hết (nét liền), một phần (nét đứt). */
  rings?: { all: string[]; some: string[] }
}

function ringMarks(marks: Marks, o: CompareOpts): Marks {
  for (const s of o.rings?.some ?? []) marks[s] = { ...marks[s], ring: COLORS.subject, dash: true }
  for (const s of o.rings?.all ?? []) marks[s] = { ...marks[s], ring: COLORS.subject }
  if (o.subject) marks[o.subject] = { ...marks[o.subject], ring: COLORS.subject, dash: false, bold: true }
  if (o.asked) marks[o.asked] = { ...marks[o.asked], ring: COLORS.object, bold: true }
  return marks
}

/** Cây bên trái: mức database, mọi nút phía đối tượng được coi là được hết. */
export function compareMarksDb(states: Record<string, NodeState>, o: CompareOpts): Marks {
  const marks: Marks = {}
  for (const id of Object.keys(states)) marks[id] = stateMark('all')
  return ringMarks(marks, o)
}

/** Cây bên phải: màu theo accessStates, kèm tên luật (R1...) ở nút mà luật cho phép gắn vào. */
export function compareMarksTuple(states: Record<string, NodeState>, space: Space, rules: Rule[], subject: string, action: Action, objects: string[], o: CompareOpts): Marks {
  const marks: Marks = {}
  for (const [id, st] of Object.entries(states)) marks[id] = stateMark(st)
  const tags: Record<string, Set<string>> = {}
  if (subject) {
    for (const ob of objects) {
      for (const m of decide(space, rules, subject, action, ob).matched) {
        if (m.ruleId.startsWith('edge:')) continue
        for (const via of m.objectVia) (tags[via] ??= new Set()).add(m.ruleId)
      }
    }
  }
  for (const [id, set] of Object.entries(tags)) if (marks[id]) marks[id] = { ...marks[id], tag: [...set].join(', ') }
  return ringMarks(marks, o)
}

/** Đồ thị: chỉ các nút tệp được tô. */
export function compareMarksGraph(states: Record<string, NodeState>, o: CompareOpts): GMarks {
  const nodes: Marks = {}
  for (const [id, st] of Object.entries(states)) nodes[id] = stateMark(st)
  return { nodes: ringMarks(nodes, o), edges: {} }
}
