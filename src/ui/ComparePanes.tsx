import { useMemo } from 'react'
import type { Dataset } from '../core/dataset'
import { decide } from '../core/rules'
import type { Action, Rule } from '../core/types'
import { accessStates, leavesUnder, subjectSummary, whoCanNode, type NodeState } from '../core/view'
import { GraphView } from './GraphView'
import { compareMarksDb, compareMarksGraph, compareMarksTuple } from './marks'
import { TreeView } from './TreeView'

/** Mọi con số của trang so sánh, tính một lần để cả hình và bảng điều khiển dùng chung. */
export function useCompare(ds: Dataset, rules: Rule[], subject: string, action: Action, asked: string) {
  return useMemo(() => {
    const states: Record<string, NodeState> = {}
    if (ds.tree) Object.assign(states, accessStates(ds.space, rules, subject, action, ds.tree, ds.objects))
    else for (const o of ds.objects) states[o] = decide(ds.space, rules, subject, action, o).allowed ? 'all' : 'none'
    const dbStates: Record<string, NodeState> = {}
    for (const id of Object.keys(states)) dbStates[id] = 'all'
    const askedOk = !!asked && Object.hasOwn(states, asked)
    const askedLeaves = !askedOk ? [] : ds.tree ? leavesUnder(ds.tree, asked, ds.objects) : [asked]
    const who = askedOk ? whoCanNode(ds.space, rules, ds.subjects, action, askedLeaves) : null
    const summary = subjectSummary(ds.space, rules, subject, action, ds.objects)
    const opts = { subject, asked: askedOk ? asked : undefined, rings: who ? { all: who.all, some: who.some } : undefined }
    return { states, askedOk, askedLeaves, who, summary, opts, dbStates }
  }, [ds, rules, subject, action, asked])
}
export type Compare = ReturnType<typeof useCompare>

/** Hai hình cạnh nhau: mức database (thực trạng) và theo tuple, cùng một chủ thể và hành động. */
export function ComparePanes({ ds, rules, subject, action, asked, setAsked, cmp }: { ds: Dataset; rules: Rule[]; subject: string; action: Action; asked: string; setAsked: (id: string) => void; cmp: Compare }) {
  const select = (id: string) => { if (Object.hasOwn(cmp.states, id)) setAsked(id) }
  const dbTree = useMemo(() => (ds.tree ? compareMarksDb(cmp.dbStates, cmp.opts) : undefined), [ds, cmp])
  const tupleTree = useMemo(() => (ds.tree ? compareMarksTuple(cmp.states, ds.space, rules, subject, action, ds.objects, cmp.opts) : undefined), [ds, cmp, rules, subject, action])
  const dbGraph = useMemo(() => (ds.graph ? compareMarksGraph(cmp.dbStates, cmp.opts) : undefined), [ds, cmp])
  const tupleGraph = useMemo(() => (ds.graph ? compareMarksGraph(cmp.states, cmp.opts) : undefined), [ds, cmp])
  const pane = (title: string, sub: string, kind: 'db' | 'tuple') => (
    <section className="cmp-pane" aria-label={title}>
      <h3 className="cmp-title">{title} <small>{sub}</small></h3>
      {ds.tree ? (
        <TreeView model={ds.tree} marks={kind === 'db' ? dbTree : tupleTree} onSelect={select} subjectRoots={ds.subjectRoots} objectRoots={ds.objectRoots} />
      ) : (
        <GraphView graph={ds.graph!} marks={kind === 'db' ? dbGraph : tupleGraph} onSelect={select} />
      )}
    </section>
  )
  return (
    <div className="cmp-grid">
      {pane('Mức database (thực trạng)', 'ai có vai trò thì thấy hết', 'db')}
      {pane('Theo tuple', 'chỉ phần có luật cho phép', 'tuple')}
    </div>
  )
}
