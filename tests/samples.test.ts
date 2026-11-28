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

const P = 'CSDL_NoiBo/CongTyA'
const DOCLIKE = ['document', 'wide-column'] as const

describe('AC1/AC2 document and wide-column follow the paper tree (Database > Collection > Document > Field > Value)', () => {
  for (const id of DOCLIKE) {
    describe(id, () => {
      const s = byId(id)
      const ds = makeDataset(s.data, s.kind, s.subjectRoots, s.objectRoots)
      const tree = ds.tree!
      it('root is the database CSDL_NoiBo at level 1', () => {
        expect(tree.rootId).toBe('CSDL_NoiBo')
        expect(tree.nodes['CSDL_NoiBo'].level).toBe(1)
        expect(tree.nodes['CSDL_NoiBo'].levelName).toBe('Database')
      })
      it('has exactly one level-2 child, CongTyA (the company)', () => {
        expect(tree.nodes['CSDL_NoiBo'].children).toEqual([P])
        expect(tree.nodes[P].level).toBe(2)
        expect(tree.nodes[P].levelName).toBe(id === 'document' ? 'Collection' : 'Column family')
      })
      it('level 3 are the departments and divisions together, nothing else', () => {
        expect([...tree.nodes[P].children].sort()).toEqual(['bophan_NhanSu', 'bophan_TaiChinh', 'phong_KeToan', 'phong_NhanSu'].map((x) => `${P}/${x}`).sort())
        for (const c of tree.nodes[P].children) expect(tree.nodes[c].levelName).toBe(id === 'document' ? 'Document' : 'Row')
      })
      it('levels 4 and 5 are Field/Column ID and Value', () => {
        const f = tree.nodes[`${P}/phong_KeToan`].children[0]
        expect(tree.nodes[f].level).toBe(4)
        expect(tree.nodes[f].levelName).toBe(id === 'document' ? 'Field' : 'Column ID')
        const v = tree.nodes[f].children[0]
        expect(tree.nodes[v].level).toBe(5)
        expect(tree.nodes[v].levelName).toBe('Value')
      })
      it('every rule names database CSDL_NoiBo', () => {
        expect(s.rules.length).toBeGreaterThan(0)
        for (const r of s.rules) expect(r.database, r.id).toBe('CSDL_NoiBo')
      })
      it('subject roots are the two phong_* nodes and object roots the two bophan_* nodes', () => {
        expect([...(s.subjectRoots ?? [])].sort()).toEqual([`${P}/phong_KeToan`, `${P}/phong_NhanSu`])
        expect([...(s.objectRoots ?? [])].sort()).toEqual([`${P}/bophan_NhanSu`, `${P}/bophan_TaiChinh`])
      })
      it('subjects and objects are the people and files of the sample (wide-column has one value per column, so no Binh and no ngansach)', () => {
        const subj = id === 'document' ? ['An', 'Binh', 'Chi', 'Dung'] : ['An', 'Chi', 'Dung']
        const objs = id === 'document' ? ['baocao_HCM_Q3.pdf', 'baocao_Q3.pdf', 'luong_T10.xlsx', 'ngansach_2027.xlsx'] : ['baocao_HCM_Q3.pdf', 'baocao_Q3.pdf', 'luong_T10.xlsx']
        expect(ds.subjects.map((x) => tree.nodes[x].label).sort()).toEqual(subj)
        expect(ds.objects.map((x) => tree.nodes[x].label).sort()).toEqual(objs)
      })
      it('every node id starts with the database root', () => {
        for (const n of Object.keys(tree.nodes)) expect(n === 'CSDL_NoiBo' || n.startsWith('CSDL_NoiBo/'), n).toBe(true)
      })
    })
  }

  const BAOCAO = `${P}/bophan_TaiChinh/chinhanh_HN/baocao_Q3.pdf`
  const NGANSACH = `${P}/bophan_TaiChinh/chinhanh_HN/ngansach_2027.xlsx`
  const HCM = `${P}/bophan_TaiChinh/chinhanh_HCM/baocao_HCM_Q3.pdf`
  const LUONG = `${P}/bophan_NhanSu/chinhanh_HN/luong_T10.xlsx`
  const AN = `${P}/phong_KeToan/nhom_thue/An`
  const BINH = `${P}/phong_KeToan/nhom_thue/Binh`
  const CHI = `${P}/phong_KeToan/nhom_kiemtoan/Chi`
  const DUNG = `${P}/phong_NhanSu/nhom_tuyendung/Dung`
  const canOf = (id: string) => {
    const s = byId(id)
    const ds = makeDataset(s.data, s.kind, s.subjectRoots, s.objectRoots)
    return (sub: string, act: 'read' | 'write' | 'delete', obj: string) => decide(ds.space, s.rules, sub, act, obj).allowed
  }

  describe('document rules keep their meaning (decide on concrete pairs)', () => {
    const can = canOf('document')
    it('R1: nhom_thue reads baocao_Q3.pdf only', () => {
      expect(can(AN, 'read', BAOCAO)).toBe(true)
      expect(can(BINH, 'read', BAOCAO)).toBe(true)
      expect(can(AN, 'read', NGANSACH)).toBe(false)
      expect(can(AN, 'write', BAOCAO)).toBe(false)
      expect(can(AN, 'read', LUONG)).toBe(false)
    })
    it('R2: nhom_kiemtoan reads and writes the HN branch of bophan_TaiChinh, not HCM', () => {
      for (const o of [BAOCAO, NGANSACH]) {
        expect(can(CHI, 'read', o)).toBe(true)
        expect(can(CHI, 'write', o)).toBe(true)
      }
      expect(can(CHI, 'read', HCM)).toBe(false)
      expect(can(CHI, 'delete', BAOCAO)).toBe(false)
    })
    it('R3: phong_NhanSu reads bophan_NhanSu, not the finance division and not write', () => {
      expect(can(DUNG, 'read', LUONG)).toBe(true)
      expect(can(DUNG, 'write', LUONG)).toBe(false)
      expect(can(DUNG, 'read', BAOCAO)).toBe(false)
      expect(can(CHI, 'read', LUONG)).toBe(false)
    })
  })

  describe('wide-column rules keep their meaning (decide on concrete pairs)', () => {
    const can = canOf('wide-column')
    it('W1: nhom_thue reads the whole bophan_TaiChinh row (HN and HCM)', () => {
      expect(can(AN, 'read', BAOCAO)).toBe(true)
      expect(can(AN, 'read', HCM)).toBe(true)
      expect(can(AN, 'read', LUONG)).toBe(false)
    })
    it('W3: nhom_kiemtoan reads only the HN column', () => {
      expect(can(CHI, 'read', BAOCAO)).toBe(true)
      expect(can(CHI, 'read', HCM)).toBe(false)
    })
    it('W2: phong_NhanSu reads bophan_NhanSu only', () => {
      expect(can(DUNG, 'read', LUONG)).toBe(true)
      expect(can(DUNG, 'read', HCM)).toBe(false)
      expect(can(DUNG, 'write', LUONG)).toBe(false)
    })
  })
})

describe('AC3 key-value and graph samples keep their shape', () => {
  it('key-value is still rooted at CongTyA', () => {
    const s = byId('key-value')
    expect(makeDataset(s.data, s.kind, s.subjectRoots, s.objectRoots).tree!.rootId).toBe('CongTyA')
    expect(detectKind(s.data).kind).toBe('key-value')
  })
  it('graph still has no database root', () => {
    const s = byId('graph')
    expect(makeDataset(s.data, s.kind).tree).toBeUndefined()
    expect(detectKind(s.data).kind).toBe('graph')
  })
})
