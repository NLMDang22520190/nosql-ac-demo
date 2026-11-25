import { describe, it, expect } from 'vitest'
import { SAMPLES } from '../src/core/samples'
import { detectKind } from '../src/core/detect'
import { makeDataset } from '../src/core/dataset'
import { decide } from '../src/core/rules'
import type { Rule } from '../src/core/types'

const byId = (id: string) => SAMPLES.find((s) => s.id === id)!
const nodesOf = (r: Rule) => [...r.subjectAttrs, ...r.objectAttrs, ...(r.subjectLeaf ? [r.subjectLeaf] : []), ...(r.objectLeaf ? [r.objectLeaf] : [])]

describe('bundled samples', () => {
  it('AC8 has five samples: four NoSQL kinds plus the federation graph', () => {
    expect(SAMPLES.map((s) => s.id).sort()).toEqual(['document', 'federation', 'graph', 'key-value', 'wide-column'])
    expect(SAMPLES.map((s) => s.kind).sort()).toEqual(['document', 'graph', 'graph', 'key-value', 'wide-column'])
    expect(byId('federation')?.kind).toBe('graph')
  })
  for (const s of SAMPLES) {
    describe(s.id, () => {
      const ds = makeDataset(s.data, s.kind, s.subjectRoots, s.objectRoots)
      it('is detected as its own kind', () => {
        expect(detectKind(s.data).kind).toBe(s.kind)
      })
      it('every rule node exists in the model', () => {
        const known = (id: string) => (ds.tree ? !!ds.tree.nodes[id] : ds.graph!.nodes.some((n) => n.id === id))
        for (const r of s.rules) for (const id of nodesOf(r)) expect(known(id), `${s.id}/${r.id}: ${id}`).toBe(true)
      })
      it('has subjects and objects', () => {
        expect(ds.subjects.length).toBeGreaterThan(0)
        expect(ds.objects.length).toBeGreaterThan(0)
      })
      it('AC9 every rule is a permitted rule without condition', () => {
        for (const r of s.rules) {
          expect(r.permission, `${s.id}/${r.id}`).toBe('allow')
          expect('condition' in r, `${s.id}/${r.id} condition`).toBe(false)
        }
      })
      it('AC9 scenarios carry no ctx and expect allow or not-granted, matching decide()', () => {
        for (const sc of s.scenarios) {
          expect(['allow', 'not-granted'], sc.title).toContain(sc.expect)
          expect('ctx' in sc, `${sc.title} ctx`).toBe(false)
          const d = decide(ds.space, [...ds.edgeRules, ...s.rules], sc.subject, sc.action, sc.object)
          expect(d.outcome, sc.title).toBe(sc.expect)
        }
      })
      if (s.kind !== 'graph') {
        it('AC1/AC9 every rule names the database (tree root id)', () => {
          expect(s.rules.length).toBeGreaterThan(0)
          for (const r of s.rules) expect(r.database, `${s.id}/${r.id}`).toBe(ds.tree!.rootId)
        })
        it('AC9 has at least one allowed and one not-granted scenario', () => {
          expect(s.scenarios.some((x) => x.expect === 'allow')).toBe(true)
          expect(s.scenarios.some((x) => x.expect === 'not-granted')).toBe(true)
        })
      }
    })
  }
})

describe('AC5 graph samples have no cannot edges', () => {
  for (const s of SAMPLES.filter((x) => x.kind === 'graph')) {
    it(s.id, () => {
      const edges = (s.data as { edges: { label: string }[] }).edges
      for (const e of edges) expect(e.label.trim().toLowerCase().startsWith('cannot'), e.label).toBe(false)
    })
  }
})

describe('AC7 RBAC role layer in the graph sample', () => {
  const s = byId('graph')
  const data = s.data as { nodes: { id: string; type?: string }[]; edges: { from: string; to: string; label: string }[] }
  const ds = makeDataset(s.data, s.kind, s.subjectRoots, s.objectRoots)
  const roles = data.nodes.filter((n) => n.type === 'role').map((n) => n.id)
  it('has role nodes and has-role edges pointing to them', () => {
    expect(roles.length).toBeGreaterThan(0)
    const hasRole = data.edges.filter((e) => e.label === 'has role')
    expect(hasRole.length).toBeGreaterThan(0)
    for (const e of hasRole) expect(roles).toContain(e.to)
  })
  it('a rule names a role as subject attribute', () => {
    expect(s.rules.some((r) => r.subjectAttrs.some((a) => roles.includes(a)))).toBe(true)
  })
  it('some scenario is allowed only through a role', () => {
    const all = [...ds.edgeRules, ...s.rules]
    const withoutRoleRules = all.filter((r) => ![...r.subjectAttrs, ...(r.subjectLeaf ? [r.subjectLeaf] : [])].some((a) => roles.includes(a)))
    const viaRole = s.scenarios.filter((sc) => {
      if (sc.expect !== 'allow') return false
      if (!data.edges.some((e) => e.label === 'has role' && e.from === sc.subject)) return false
      return decide(ds.space, withoutRoleRules, sc.subject, sc.action, sc.object).outcome === 'not-granted'
    })
    expect(viaRole.length).toBeGreaterThan(0)
  })
})

describe('AC8 federation sample (Appendix A, view only)', () => {
  const fed = () => byId('federation')
  const data = () => fed()?.data as { nodes: { id: string; type?: string }[]; edges: { from: string; to: string; label: string }[] }
  it('has resource provider, manager and consumer nodes', () => {
    const types = new Set(data().nodes.map((n) => n.type))
    for (const t of ['rp', 'rm', 'rc']) expect(types.has(t), t).toBe(true)
  })
  it('has credential, replace, reference and mediation edges', () => {
    const labels = new Set(data().edges.map((e) => e.label))
    for (const l of ['credential', 'replace', 'reference', 'mediation']) expect(labels.has(l), l).toBe(true)
  })
  it('has no rules and no scenarios', () => {
    expect(fed().rules).toEqual([])
    expect(fed().scenarios).toEqual([])
  })
})
