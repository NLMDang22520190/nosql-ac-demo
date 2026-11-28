import { describe, it, expect } from 'vitest'
import { buildTree } from '../src/core/build'
import { treeSpace } from '../src/core/rules'
import { leaves, whoCan, accessMatrix, leavesUnder, accessStates, subjectSummary, whoCanNode } from '../src/core/view'
import type { Rule } from '../src/core/types'

// Fixture in the shape of the paper's Fig. 8: Database > Collection (company) > Documents (phong ban / bo phan) > Fields > Values
const DATA = {
  CSDL_NoiBo: {
    CongTyA: [
      { _id: 'phong_KeToan', nhom_thue: ['An', 'Binh'], nhom_kiemtoan: ['Chi'] },
      { _id: 'phong_NhanSu', nhom_tuyendung: ['Dung'] },
      { _id: 'bophan_TaiChinh', chinhanh_HN: ['baocao_Q3.pdf', 'ngansach_2027.xlsx'], chinhanh_HCM: ['baocao_HCM_Q3.pdf'] },
      { _id: 'bophan_NhanSu', chinhanh_HN: ['luong_T10.xlsx'] },
    ],
  },
}
const m = buildTree(DATA, 'document')
const space = treeSpace(m)

const DB = 'CSDL_NoiBo'
const CO = `${DB}/CongTyA`
const KT = `${CO}/phong_KeToan`
const NS = `${CO}/phong_NhanSu`
const TC = `${CO}/bophan_TaiChinh`
const TC_HN = `${TC}/chinhanh_HN`
const TC_HCM = `${TC}/chinhanh_HCM`
const BAOCAO = `${TC_HN}/baocao_Q3.pdf`
const NGANSACH = `${TC_HN}/ngansach_2027.xlsx`
const BAOCAO_HCM = `${TC_HCM}/baocao_HCM_Q3.pdf`
const NS_DOC = `${CO}/bophan_NhanSu`
const NS_HN = `${NS_DOC}/chinhanh_HN`
const LUONG = `${NS_HN}/luong_T10.xlsx`
const AN = `${KT}/nhom_thue/An`
const BINH = `${KT}/nhom_thue/Binh`
const CHI = `${KT}/nhom_kiemtoan/Chi`
const DUNG = `${NS}/nhom_tuyendung/Dung`

const subjectRoots = [KT, NS]
const objectRoots = [TC, NS_DOC]
const subjects = leaves(m, subjectRoots)
const objects = leaves(m, objectRoots)

const base = { permission: 'allow' as const, database: DB, subjectAttrs: [] as string[], objectAttrs: [] as string[] }
// Field-level rule: audit group reads branch HN of Tai chinh
const RA: Rule = { ...base, id: 'RA', subjectAttrs: [`${KT}/nhom_kiemtoan`], objectAttrs: [TC_HN], actions: ['read'] }
// Value-leaf-only rule: tax group reads exactly one file
const RC: Rule = { ...base, id: 'RC', subjectAttrs: [`${KT}/nhom_thue`], objectLeaf: BAOCAO, actions: ['read'] }
// Document-level rule: NhanSu department reads the whole NhanSu division document
const RB: Rule = { ...base, id: 'RB', subjectAttrs: [NS], objectAttrs: [NS_DOC], actions: ['read'] }
// Collection-level rule: KeToan reads everything of the company
const RALL: Rule = { ...base, id: 'RALL', subjectAttrs: [KT], objectAttrs: [CO], actions: ['read'] }

describe('fixture sanity (new paper shape)', () => {
  it('has the 4-file object side and 4 subjects', () => {
    expect(objects).toEqual([BAOCAO, NGANSACH, BAOCAO_HCM, LUONG])
    expect(subjects).toEqual([AN, BINH, CHI, DUNG])
    expect(m.nodes[DB].level).toBe(1)
    expect(m.nodes[TC_HN].levelName).toBe('Field')
  })
})

describe('AC4 leavesUnder', () => {
  it('a leaf gives itself', () => {
    expect(leavesUnder(m, BAOCAO, objects)).toEqual([BAOCAO])
  })
  it('a middle node (Field) gives its object leaves in tree order', () => {
    expect(leavesUnder(m, TC_HN, objects)).toEqual([BAOCAO, NGANSACH])
  })
  it('a Document node gives all leaves beneath it', () => {
    expect(leavesUnder(m, TC, objects)).toEqual([BAOCAO, NGANSACH, BAOCAO_HCM])
  })
  it('the root gives every object, in tree order', () => {
    expect(leavesUnder(m, DB, objects)).toEqual(objects)
  })
  it('the collection node gives only object leaves, not subject leaves', () => {
    expect(leavesUnder(m, CO, objects)).toEqual(objects)
  })
  it('a node without object leaves gives an empty list (subject side)', () => {
    expect(leavesUnder(m, KT, objects)).toEqual([])
    expect(leavesUnder(m, AN, objects)).toEqual([])
  })
  it('only returns leaves that are in the given objects list', () => {
    expect(leavesUnder(m, TC, [NGANSACH])).toEqual([NGANSACH])
    expect(leavesUnder(m, TC, [LUONG])).toEqual([])
  })
})

describe('AC4 accessStates', () => {
  it('rule at a Field node: its leaves are all, the document above is some, others none', () => {
    const st = accessStates(space, [RA], CHI, 'read', m, objects)
    expect(st[TC_HN]).toBe('all')
    expect(st[BAOCAO]).toBe('all')
    expect(st[NGANSACH]).toBe('all')
    expect(st[TC]).toBe('some')
    expect(st[TC_HCM]).toBe('none')
    expect(st[BAOCAO_HCM]).toBe('none')
    expect(st[NS_DOC]).toBe('none')
    expect(st[NS_HN]).toBe('none')
    expect(st[LUONG]).toBe('none')
  })
  it('ancestors spanning allowed and not-allowed leaves (collection, root) are some', () => {
    const st = accessStates(space, [RA], CHI, 'read', m, objects)
    expect(st[CO]).toBe('some')
    expect(st[DB]).toBe('some')
  })
  it('rule at a Document node: the whole document subtree is all', () => {
    const st = accessStates(space, [RB], DUNG, 'read', m, objects)
    expect(st[NS_DOC]).toBe('all')
    expect(st[NS_HN]).toBe('all')
    expect(st[LUONG]).toBe('all')
    expect(st[TC]).toBe('none')
    expect(st[CO]).toBe('some')
  })
  it('rule at the Value leaf only: leaf all, its field and document some, sibling leaf none', () => {
    const st = accessStates(space, [RC], AN, 'read', m, objects)
    expect(st[BAOCAO]).toBe('all')
    expect(st[NGANSACH]).toBe('none')
    expect(st[TC_HN]).toBe('some')
    expect(st[TC]).toBe('some')
    expect(st[TC_HCM]).toBe('none')
  })
  it('a rule on the collection makes the root and collection all', () => {
    const st = accessStates(space, [RALL], AN, 'read', m, objects)
    expect(st[DB]).toBe('all')
    expect(st[CO]).toBe('all')
    expect(st[TC]).toBe('all')
    expect(st[LUONG]).toBe('all')
  })
  it('no rules: everything is none', () => {
    const st = accessStates(space, [], AN, 'read', m, objects)
    for (const id of [DB, CO, TC, TC_HN, TC_HCM, BAOCAO, NGANSACH, BAOCAO_HCM, NS_DOC, NS_HN, LUONG]) expect(st[id], id).toBe('none')
  })
  it('the action matters: a read rule gives none for write', () => {
    const st = accessStates(space, [RA], CHI, 'write', m, objects)
    expect(st[BAOCAO]).toBe('none')
    expect(st[TC_HN]).toBe('none')
  })
  it('the subject matters: a subject of another group gets none from the same rule', () => {
    const st = accessStates(space, [RA], AN, 'read', m, objects)
    expect(st[TC_HN]).toBe('none')
  })
  it('nodes without object leaves are absent', () => {
    const st = accessStates(space, [RA, RB, RC], CHI, 'read', m, objects)
    for (const id of [KT, NS, AN, BINH, CHI, DUNG, `${KT}/nhom_thue`]) expect(Object.prototype.hasOwnProperty.call(st, id), id).toBe(false)
  })
  it('every object leaf and every ancestor of an object leaf is present', () => {
    const st = accessStates(space, [], AN, 'read', m, objects)
    for (const id of [DB, CO, TC, TC_HN, TC_HCM, NS_DOC, NS_HN, ...objects]) expect(Object.prototype.hasOwnProperty.call(st, id), id).toBe(true)
  })
})

describe('AC4 subjectSummary', () => {
  it('Chi with the Field rule: 4 at database level, 2 by tuple, 2 over-granted', () => {
    expect(subjectSummary(space, [RA, RC, RB], CHI, 'read', objects)).toEqual({ total: 4, databaseLevel: 4, tuple: 2, overGranted: 2 })
  })
  it('An with the Value-leaf rule: 1 by tuple, 3 over-granted', () => {
    expect(subjectSummary(space, [RA, RC, RB], AN, 'read', objects)).toEqual({ total: 4, databaseLevel: 4, tuple: 1, overGranted: 3 })
  })
  it('Dung with the Document rule: 1 by tuple; no rules gives 0 by tuple and all over-granted', () => {
    expect(subjectSummary(space, [RA, RC, RB], DUNG, 'read', objects)).toEqual({ total: 4, databaseLevel: 4, tuple: 1, overGranted: 3 })
    expect(subjectSummary(space, [], DUNG, 'read', objects)).toEqual({ total: 4, databaseLevel: 4, tuple: 0, overGranted: 4 })
  })
  it('databaseLevel equals total and overGranted = databaseLevel - tuple', () => {
    for (const s of subjects) {
      const r = subjectSummary(space, [RA, RC, RB], s, 'read', objects)
      expect(r.total).toBe(objects.length)
      expect(r.databaseLevel).toBe(r.total)
      expect(r.overGranted).toBe(r.databaseLevel - r.tuple)
    }
  })
  it('agrees with accessMatrix on the tuple count over all subjects', () => {
    const rules = [RA, RC, RB]
    const sum = subjects.map((s) => subjectSummary(space, rules, s, 'read', objects).tuple).reduce((a, b) => a + b, 0)
    expect(sum).toBe(accessMatrix(space, rules, subjects, objects, 'read').tupleAllowed)
  })
  it('an empty object list gives zeros', () => {
    expect(subjectSummary(space, [RA], CHI, 'read', [])).toEqual({ total: 0, databaseLevel: 0, tuple: 0, overGranted: 0 })
  })
})

describe('AC4 whoCanNode', () => {
  const rules = [RA, RC, RB]
  const sorted = (a: string[]) => [...a].sort()
  it('splits subjects into all / some / none over the leaves of a Field node', () => {
    const r = whoCanNode(space, rules, subjects, 'read', [BAOCAO, NGANSACH])
    expect(sorted(r.all)).toEqual([CHI])
    expect(sorted(r.some)).toEqual(sorted([AN, BINH]))
    expect(sorted(r.none)).toEqual([DUNG])
  })
  it('a single leaf has only all and none (no some)', () => {
    const r = whoCanNode(space, rules, subjects, 'read', [BAOCAO])
    expect(sorted(r.all)).toEqual(sorted([AN, BINH, CHI]))
    expect(r.some).toEqual([])
    expect(sorted(r.none)).toEqual([DUNG])
  })
  it('over a Document node (3 leaves) the partial holders are some, nobody is all', () => {
    const r = whoCanNode(space, rules, subjects, 'read', leavesUnder(m, TC, objects))
    expect(r.all).toEqual([])
    expect(sorted(r.some)).toEqual(sorted([AN, BINH, CHI]))
    expect(sorted(r.none)).toEqual([DUNG])
  })
  it('partitions all subjects exactly once', () => {
    const r = whoCanNode(space, rules, subjects, 'read', objects)
    expect(sorted([...r.all, ...r.some, ...r.none])).toEqual(sorted(subjects))
  })
  it('empty leaves: everyone is in none', () => {
    const r = whoCanNode(space, rules, subjects, 'read', [])
    expect(r.all).toEqual([])
    expect(r.some).toEqual([])
    expect(sorted(r.none)).toEqual(sorted(subjects))
  })
  it('agrees with the existing whoCan on a single leaf', () => {
    const one = whoCan(space, rules, subjects, 'read', BAOCAO).allowed
    expect(sorted(whoCanNode(space, rules, subjects, 'read', [BAOCAO]).all)).toEqual(sorted(one))
  })
})
