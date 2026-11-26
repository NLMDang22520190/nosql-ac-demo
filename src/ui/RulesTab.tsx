import type { Dataset } from '../core/dataset'
import { useState } from 'react'
import { actionVi, describeRule, ruleJson, tupleRows } from '../core/rules'
import type { Action, Rule } from '../core/types'
import { ACTIONS, nodeLabel } from './util'

export interface Draft {
  subjectAttrs: string[]
  subjectLeaf?: string
  objectAttrs: string[]
  objectLeaf?: string
  actions: Action[]
  note: string
}
export const emptyDraft = (): Draft => ({ subjectAttrs: [], objectAttrs: [], actions: ['read'], note: '' })

const TUPLE_FORMULA = '{ database, thuộc tính chủ thể, nút lá chủ thể?, thuộc tính đối tượng, nút lá đối tượng?, hành động, quyền }'

/** Một luật viết lại đúng thứ tự phần tử tuple của bài (mục 3.2.2). */
function TupleView({ rule, lab }: { rule: Rule; lab: (id: string) => string }) {
  const rows = tupleRows(rule, lab)
  return (
    <table className="tuple">
      <thead><tr><th>#</th><th>Phần tử của tuple</th><th>Trong bài (3.2.2)</th><th>Giá trị</th></tr></thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={r.key}>
            <td>{i + 1}</td>
            <td>{r.vi}{r.optional && <small> (tùy chọn)</small>}</td>
            <td className="mono">{r.paper}</td>
            <td>{r.values.length ? r.values.map((v) => <code key={v} className="tv">{v}</code>) : <span className="hint">{r.optional ? 'bỏ trống' : r.key === 'database' ? 'không có (graph)' : 'bỏ trống = mọi nút'}</span>}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** Cùng luật đó dưới dạng JSON: đúng khuôn của `rules` trong samples/*.json, nên dán thẳng vào được. */
function JsonView({ rule }: { rule: Rule }) {
  const [copied, setCopied] = useState(false)
  const text = ruleJson(rule)
  const copy = () => {
    try { void navigator.clipboard.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500) }) } catch { /* không có clipboard: bỏ qua */ }
  }
  return (
    <div className="json-box">
      <div className="row between">
        <small className="hint">JSON, cùng khuôn với <code>rules</code> trong <code>samples/*.json</code> (nút trong luật ghi bằng id)</small>
        <button className="btn small" onClick={copy}>{copied ? 'Đã chép' : 'Sao chép JSON'}</button>
      </div>
      <pre className="tuple-json" tabIndex={0} aria-label={'JSON của luật ' + rule.id}>{text}</pre>
    </div>
  )
}

interface Props {
  ds: Dataset
  rules: Rule[]
  setRules: (r: Rule[]) => void
  draft: Draft
  setDraft: (d: Draft) => void
  side: 'subject' | 'object'
  setSide: (s: 'subject' | 'object') => void
  focusRule?: string
  setFocusRule: (id?: string) => void
  resetRules: () => void
}

export function RulesTab({ ds, rules, setRules, draft, setDraft, side, setSide, focusRule, setFocusRule, resetRules }: Props) {
  const lab = (id: string) => nodeLabel(ds, id)
  const database = ds.tree?.rootId
  const preview: Rule = { id: 'mới', ...draft, permission: 'allow', database }
  const empty = !draft.subjectAttrs.length && !draft.subjectLeaf && !draft.objectAttrs.length && !draft.objectLeaf
  const create = () => {
    const n = rules.length ? Math.max(...rules.map((r) => Number(/(\d+)$/.exec(r.id)?.[1] ?? 0))) + 1 : 1
    const prefix = ds.graph ? 'G' : 'R'
    setRules([...rules, { ...draft, id: `${prefix}${n}`, permission: 'allow', database, note: draft.note.trim() || undefined }])
    setDraft(emptyDraft())
  }
  const chips = (ids: string[], leaf: string | undefined, kind: 'subject' | 'object') => (
    <div className="chips">
      {ids.map((id) => (
        <button key={id} className={'chip ' + kind} onClick={() => setDraft({ ...draft, [kind + 'Attrs']: ids.filter((x) => x !== id) })} title="Bấm để bỏ">{lab(id)} ×</button>
      ))}
      {leaf && <button className={'chip leaf ' + kind} onClick={() => setDraft({ ...draft, [kind + 'Leaf']: undefined })} title="Nút lá, bấm để bỏ">{lab(leaf)} (nút lá) ×</button>}
      {!ids.length && !leaf && <span className="hint">Chưa chọn nút nào = áp dụng cho mọi {kind === 'subject' ? 'chủ thể' : 'đối tượng'}.</span>}
    </div>
  )
  return (
    <div className="stack">
      <section>
        <h3>Chọn nút trên hình để dựng luật</h3>
        <p className="hint">Chọn nút nào cũng được, chỉ cần một nút mỗi bên. Quyền gán ở nút cha tự kế thừa xuống mọi nút con (mục 3.2.2).</p>
        <div className="seg" role="group" aria-label="Phía đang chọn">
          <button className={side === 'subject' ? 'on subject' : ''} onClick={() => setSide('subject')}>Đang chọn chủ thể</button>
          <button className={side === 'object' ? 'on object' : ''} onClick={() => setSide('object')}>Đang chọn đối tượng</button>
        </div>
        <div className="slot">
          <h4>Thuộc tính chủ thể</h4>
          {chips(draft.subjectAttrs, draft.subjectLeaf, 'subject')}
        </div>
        <div className="slot">
          <h4>Thuộc tính đối tượng</h4>
          {chips(draft.objectAttrs, draft.objectLeaf, 'object')}
        </div>
      </section>
      <section>
        <div className="row wrap">
          <fieldset className="field">
            <legend>Hành động</legend>
            {ACTIONS.map((a) => (
              <label key={a.id} className="check">
                <input type="checkbox" checked={draft.actions.includes(a.id)} onChange={(e) => setDraft({ ...draft, actions: e.target.checked ? [...draft.actions, a.id] : draft.actions.filter((x) => x !== a.id) })} />
                {a.vi}
              </label>
            ))}
          </fieldset>
        </div>
        <details className="tuple-box" open={!empty}>
          <summary>Xem tuple và JSON của luật đang dựng</summary>
          <p className="hint mono">{TUPLE_FORMULA}</p>
          <TupleView rule={preview} lab={lab} />
          <JsonView rule={preview} />
        </details>
        <p className="sentence">{empty ? 'Chọn ít nhất một nút để thấy câu luật.' : describeRule(ds.tree ?? ((id) => id), preview)}</p>
        <button className="btn primary" disabled={empty || !draft.actions.length} onClick={create}>Tạo luật</button>
      </section>
      <section>
        <div className="row between">
          <h3>Luật hiện có ({rules.length})</h3>
          <button className="btn small" onClick={resetRules}>Khôi phục luật mẫu</button>
        </div>
        {ds.graph && <p className="hint">Các cạnh <code>can read</code> / <code>can write</code> / <code>can delete</code> trong đồ thị cũng là luật cho phép, hệ thống tự thêm vào khi kiểm tra.</p>}
        <ul className="rule-list">
          {[...ds.edgeRules, ...rules].map((r) => {
            const isEdge = r.id.startsWith('edge:')
            return (
              <li key={r.id} className={focusRule === r.id ? 'focus' : undefined}>
                <button className="rule-main" onClick={() => setFocusRule(focusRule === r.id ? undefined : r.id)}>
                  <span className="rid">{isEdge ? 'cạnh' : r.id}</span>
                  <span className="rtext">{describeRule(ds.tree ?? ((id) => id), r)}</span>
                  {r.note && <small>{r.note}</small>}
                  <small className="mono">{r.actions.map(actionVi).join(', ')}</small>
                </button>
                <details className="tuple-box rule-tuple"><summary>Xem tuple và JSON</summary><TupleView rule={r} lab={lab} /><JsonView rule={r} /></details>
                {!isEdge && <button className="x" aria-label={`Xóa luật ${r.id}`} onClick={() => setRules(rules.filter((x) => x.id !== r.id))}>Xóa</button>}
              </li>
            )
          })}
        </ul>
        <p className="hint">Bấm một luật để chỉ tô riêng luật đó trên hình. Viền xanh dương: nút chủ thể. Viền cam: nút đối tượng. Nền lục: nút của luật cho phép. Nút con kế thừa được tô nhạt hơn.</p>
      </section>
    </div>
  )
}
