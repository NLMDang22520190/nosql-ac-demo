import { describe, it, expect } from 'vitest'
import { tupleRows, ruleJson } from '../src/core/rules'
import type { Rule } from '../src/core/types'

// NIST IR 8504, 3.2.2: {database, non-tree nodes of attributes for subjects, leaf node for the subject (optional),
// non-tree nodes of attributes for objects, leaf node for the object (optional), actions, permission}
const ORDER = ['database', 'subjectAttrs', 'subjectLeaf', 'objectAttrs', 'objectLeaf', 'actions', 'permission']
const id = (x: string) => x

const full: Rule = {
  id: 'R2',
  database: 'CongTyA',
  subjectAttrs: ['nhom_kiemtoan'],
  objectAttrs: ['chinhanh_HN'],
  objectLeaf: 'baocao_Q3.pdf',
  actions: ['read', 'write'],
  permission: 'allow',
}

describe('tupleRows (the rule as the paper tuple)', () => {
  it('lists the seven tuple elements in the order of the paper', () => {
    expect(tupleRows(full, id).map((r) => r.key)).toEqual(ORDER)
  })

  it('fills each element from the rule and runs node ids through the label function', () => {
    const rows = Object.fromEntries(tupleRows(full, (x) => x.toUpperCase()).map((r) => [r.key, r.values]))
    expect(rows.database).toEqual(['CongTyA'])
    expect(rows.subjectAttrs).toEqual(['NHOM_KIEMTOAN'])
    expect(rows.subjectLeaf).toEqual([])
    expect(rows.objectAttrs).toEqual(['CHINHANH_HN'])
    expect(rows.objectLeaf).toEqual(['BAOCAO_Q3.PDF'])
    expect(rows.actions).toEqual(['read', 'write'])
    expect(rows.permission).toEqual(['allow'])
  })

  it('marks the optional elements and gives every row a paper name and a Vietnamese name', () => {
    const rows = tupleRows(full, id)
    const optional = rows.filter((r) => r.optional).map((r) => r.key)
    expect(optional).toEqual(['subjectLeaf', 'objectLeaf'])
    for (const r of rows) {
      expect(r.paper.length).toBeGreaterThan(0)
      expect(r.vi.length).toBeGreaterThan(0)
    }
  })

  it('a graph rule has no database element value', () => {
    const g: Rule = { id: 'G1', subjectAttrs: ['VaiTro_TruongPhong'], objectAttrs: ['BoPhanTaiChinh'], actions: ['read'], permission: 'allow' }
    expect(tupleRows(g, id)[0]).toMatchObject({ key: 'database', values: [] })
  })
})

describe('ruleJson (the rule as JSON, same shape as samples/*.json)', () => {
  it('is valid JSON that round-trips to the rule without undefined fields', () => {
    const r: Rule = { ...full, note: 'ghi chú' }
    expect(JSON.parse(ruleJson(r))).toEqual(r)
    expect(JSON.parse(ruleJson({ id: 'G1', subjectAttrs: ['A'], objectAttrs: ['B'], actions: ['read'], permission: 'allow' }))).toEqual({
      id: 'G1', subjectAttrs: ['A'], objectAttrs: ['B'], actions: ['read'], permission: 'allow',
    })
  })

  it('lists the keys in the order of the paper tuple, id first, note last', () => {
    const keys = Object.keys(JSON.parse(ruleJson({ ...full, subjectLeaf: 'An', note: 'x' })))
    expect(keys).toEqual(['id', 'database', 'subjectAttrs', 'subjectLeaf', 'objectAttrs', 'objectLeaf', 'actions', 'permission', 'note'])
  })

  it('is indented over several lines', () => {
    expect(ruleJson(full).split(String.fromCharCode(10)).length).toBeGreaterThan(5)
  })
})
