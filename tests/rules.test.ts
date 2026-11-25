import { describe, it, expect } from 'vitest'
import { buildTree, buildGraph } from '../src/core/build'
import { decide, treeSpace, graphSpace, graphEdgeRules, describeRule } from '../src/core/rules'
import type { Rule } from '../src/core/types'
import { DOC, GRAPH } from './fixtures'

const m = buildTree(DOC, 'document')
const space = treeSpace(m)
const AN = 'CongTyA/nhanvien/phong_KeToan/nhom_thue/An'
const CHI = 'CongTyA/nhanvien/phong_KeToan/nhom_kiemtoan/Chi'
const BAOCAO = 'CongTyA/tailieu/bophan_TaiChinh/chinhanh_HN/baocao_Q3.pdf'
const BAOCAO_HCM = 'CongTyA/tailieu/bophan_TaiChinh/chinhanh_HCM/baocao_HCM_Q3.pdf'
const LUONG = 'CongTyA/tailieu/bophan_NhanSu/chinhanh_HN/luong_T10.xlsx'

const grant: Rule = {
  id: 'R1',
  subjectAttrs: ['CongTyA/nhanvien/phong_KeToan/nhom_thue'],
  objectAttrs: ['CongTyA/tailieu/bophan_TaiChinh'],
  actions: ['read'],
  permission: 'allow',
}

describe('decide on a tree', () => {
  it('AC3 no matching rule gives outcome not-granted', () => {
    const d = decide(space, [], AN, 'read', BAOCAO)
    expect(d.allowed).toBe(false)
    expect(d.outcome).toBe('not-granted')
    expect(d.matched).toEqual([])
    expect(d.trace.length).toBeGreaterThan(0)
  })
  it('AC3 a matching rule gives outcome allow', () => {
    const d = decide(space, [grant], AN, 'read', BAOCAO)
    expect(d.allowed).toBe(true)
    expect(d.outcome).toBe('allow')
    expect(d.matched.every((x) => x.permission === 'allow')).toBe(true)
  })
  it('AC3 a rule that matches the nodes but not the action stays not-granted', () => {
    expect(decide(space, [grant], AN, 'write', BAOCAO).outcome).toBe('not-granted')
  })
  it('one node on each side is enough, rights inherit to descendants', () => {
    expect(decide(space, [grant], AN, 'read', BAOCAO).allowed).toBe(true)
    expect(decide(space, [grant], AN, 'read', BAOCAO_HCM).allowed).toBe(true)
    const d = decide(space, [grant], AN, 'read', BAOCAO)
    expect(d.matched[0].ruleId).toBe('R1')
    expect(d.matched[0].subjectVia).toEqual(['CongTyA/nhanvien/phong_KeToan/nhom_thue'])
  })
  it('does not leak to other subjects, objects or actions', () => {
    expect(decide(space, [grant], CHI, 'read', BAOCAO).allowed).toBe(false)
    expect(decide(space, [grant], AN, 'read', LUONG).allowed).toBe(false)
    expect(decide(space, [grant], AN, 'write', BAOCAO).allowed).toBe(false)
  })
  it('all attributes of a side must hold; leaf narrows to one subject', () => {
    const r: Rule = { ...grant, subjectLeaf: AN }
    expect(decide(space, [r], AN, 'read', BAOCAO).allowed).toBe(true)
    const binh = 'CongTyA/nhanvien/phong_KeToan/nhom_thue/Binh'
    expect(decide(space, [r], binh, 'read', BAOCAO).allowed).toBe(false)
    const two: Rule = { ...grant, subjectAttrs: [grant.subjectAttrs[0], 'CongTyA/nhanvien/phong_NhanSu'] }
    expect(decide(space, [two], AN, 'read', BAOCAO).allowed).toBe(false)
  })
  it('wildcard action * covers all actions', () => {
    const all: Rule = { ...grant, actions: ['*'] }
    expect(decide(space, [all], AN, 'delete', BAOCAO).allowed).toBe(true)
  })
  it('trace explains the decision in plain text', () => {
    const d = decide(space, [grant], AN, 'read', BAOCAO)
    expect(d.trace.length).toBeGreaterThan(1)
    expect(d.subjectChain[0]).toBe(AN)
  })
  it('describeRule renders a sentence naming the nodes', () => {
    const s = describeRule(m, grant)
    expect(s).toContain('nhom_thue')
    expect(s).toContain('bophan_TaiChinh')
    expect(s).toMatch(/đọc/)
    expect(s).toMatch(/cho phép|được/i)
  })
})

describe('AC1 rule.database (tuple element of 3.2.2)', () => {
  const root = m.rootId
  it('treeSpace exposes the root id used for database matching', () => {
    expect(root).toBe('CongTyA')
    expect(space.rootId).toBe(root)
  })
  it('matches when database equals the tree root id', () => {
    const r: Rule = { ...grant, database: root }
    expect(decide(space, [r], AN, 'read', BAOCAO).outcome).toBe('allow')
  })
  it('does not match another database', () => {
    const r: Rule = { ...grant, database: 'CongTyB' }
    const d = decide(space, [r], AN, 'read', BAOCAO)
    expect(d.outcome).toBe('not-granted')
    expect(d.matched).toEqual([])
  })
  it('omitted database matches any tree', () => {
    expect(grant.database).toBeUndefined()
    expect(decide(space, [grant], AN, 'read', BAOCAO).outcome).toBe('allow')
  })
  it('database is matched per rule, other rules still apply', () => {
    const wrong: Rule = { ...grant, id: 'R9', database: 'CongTyB' }
    const d = decide(space, [wrong, grant], AN, 'read', BAOCAO)
    expect(d.matched.map((x) => x.ruleId)).toEqual(['R1'])
  })
  it('describeRule mentions the database only when set', () => {
    expect(describeRule(m, { ...grant, database: root })).toContain('CongTyA')
    expect(describeRule(m, grant)).not.toContain('CongTyA')
  })
})

describe('decide on a graph', () => {
  const g = buildGraph(GRAPH)
  const gs = graphSpace(g)
  const edgeRules = graphEdgeRules(g)
  it('closure follows outgoing non-action edges and records paths', () => {
    const c = gs.closure('An')
    expect([...c.keys()].sort()).toEqual(['An', 'CongTyA', 'NhomThue', 'PhongKeToan'])
    expect(c.get('CongTyA')).toEqual(['An', 'NhomThue', 'PhongKeToan', 'CongTyA'])
  })
  it('the edge itself is the permission (Fig 10 style)', () => {
    const d = decide(gs, edgeRules, 'An', 'read', 'baocao_Q3.pdf')
    expect(d.allowed).toBe(true)
    expect(d.matched[0].ruleId).toMatch(/NhomThue/)
    expect(decide(gs, edgeRules, 'Chi', 'read', 'baocao_Q3.pdf').allowed).toBe(false)
    expect(decide(gs, edgeRules, 'An', 'write', 'baocao_Q3.pdf').allowed).toBe(false)
  })
  it('AC5 only can read|write|delete edges become rules, all allow', () => {
    const g3 = buildGraph({
      ...GRAPH,
      edges: [
        ...GRAPH.edges,
        { from: 'An', to: 'baocao_Q3.pdf', label: 'can write' },
        { from: 'Chi', to: 'baocao_Q3.pdf', label: 'can delete' },
        { from: 'An', to: 'BoPhanTaiChinh', label: 'cannot read' },
      ],
    })
    const rules = graphEdgeRules(g3)
    expect(rules.every((r) => r.permission === 'allow')).toBe(true)
    expect(rules.map((r) => r.actions[0]).sort()).toEqual(['delete', 'read', 'write'])
    expect(rules.some((r) => /cannot/.test(r.id))).toBe(false)
  })
  it('AC5 edges carry no deny field', () => {
    const g3 = buildGraph({ ...GRAPH, edges: [...GRAPH.edges, { from: 'An', to: 'baocao_Q3.pdf', label: 'cannot read' }] })
    for (const e of g3.edges) expect('deny' in e).toBe(false)
    expect(g3.edges.find((e) => e.label === 'cannot read')?.action).toBeUndefined()
  })
  it('explicit attribute-chain rules work on graphs', () => {
    const r: Rule = {
      id: 'G1', subjectAttrs: ['NhomKiemToan'], objectAttrs: ['BoPhanTaiChinh'],
      actions: ['read'], permission: 'allow',
    }
    expect(decide(gs, [...edgeRules, r], 'Chi', 'read', 'baocao_Q3.pdf').allowed).toBe(true)
  })
  it('terminates on cycles', () => {
    const cyc = buildGraph({
      nodes: [{ id: 'a' }, { id: 'b' }],
      edges: [{ from: 'a', to: 'b', label: 'x' }, { from: 'b', to: 'a', label: 'y' }],
    })
    expect([...graphSpace(cyc).closure('a').keys()].sort()).toEqual(['a', 'b'])
  })
})
