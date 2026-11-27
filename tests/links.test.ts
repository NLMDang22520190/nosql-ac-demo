import { describe, it, expect } from 'vitest'
import { ruleLinksGraph } from '../src/ui/marks'
import type { Rule } from '../src/core/types'

const g1: Rule = { id: 'G1', subjectAttrs: ['NhomKiemToan'], objectAttrs: ['BoPhanTaiChinh'], actions: ['read'], permission: 'allow' }
const g2: Rule = { id: 'G2', subjectAttrs: ['PhongNhanSu', 'VaiTro'], subjectLeaf: 'Dung', objectAttrs: ['KhoNhanSu'], actions: ['read', 'write'], permission: 'allow' }
const edgeRule: Rule = { id: 'edge:NhomThue-[can read]->baocao_Q3.pdf', subjectAttrs: ['NhomThue'], objectAttrs: ['baocao_Q3.pdf'], actions: ['read'], permission: 'allow' }
const anyone: Rule = { id: 'G4', subjectAttrs: [], objectAttrs: ['BoPhanTaiChinh'], actions: ['read'], permission: 'allow' }

describe('ruleLinksGraph (a rule drawn as dashed links from subject nodes to object nodes)', () => {
  it('gives one link per subject node and object node of a rule, labelled with rule id and actions', () => {
    expect(ruleLinksGraph([g1])).toEqual([{ ruleId: 'G1', from: 'NhomKiemToan', to: 'BoPhanTaiChinh', label: 'G1: đọc' }])
    const l = ruleLinksGraph([g2])
    expect(l.map((x) => x.from).sort()).toEqual(['Dung', 'PhongNhanSu', 'VaiTro'])
    expect(l.every((x) => x.to === 'KhoNhanSu' && x.label === 'G2: đọc, ghi')).toBe(true)
  })

  it('skips rules that already live in the graph as an edge, and rules with an empty side', () => {
    expect(ruleLinksGraph([edgeRule, anyone])).toEqual([])
  })

  it('draws no link when subject node and object node are the same node', () => {
    const self: Rule = { id: 'G9', subjectAttrs: ['PhongNhanSu'], objectAttrs: ['PhongNhanSu'], actions: ['read'], permission: 'allow' }
    expect(ruleLinksGraph([self])).toEqual([])
  })

  it('draws only the focused rule when one is given', () => {
    expect(ruleLinksGraph([g1, g2], 'G1').map((x) => x.ruleId)).toEqual(['G1'])
    expect(ruleLinksGraph([g1, g2], 'nope')).toEqual([])
  })
})
