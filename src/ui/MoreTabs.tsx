import { useState } from 'react'
import type { Dataset } from '../core/dataset'
import { scanInjection } from '../core/guard'
import { decide, actionVi } from '../core/rules'
import type { Action, Rule } from '../core/types'
import type { Compare } from './ComparePanes'
import { ACTIONS, nodeLabel, shortLabel } from './util'

export interface AuditEntry { t: string; subject: string; action: Action; object: string; outcome: string; rules: string[] }

function ActionSeg({ action, setAction }: { action: Action; setAction: (a: Action) => void }) {
  return (
    <div className="seg" role="group" aria-label="Hành động">
      {ACTIONS.map((a) => <button key={a.id} className={action === a.id ? 'on' : ''} onClick={() => setAction(a.id)}>{a.vi}</button>)}
    </div>
  )
}

/** A9: cùng một CSDL, mỗi người dùng thấy một phần khác nhau. */
export function ViewTab({ ds, rules, user, setUser, action, setAction }: { ds: Dataset; rules: Rule[]; user: string; setUser: (s: string) => void; action: Action; setAction: (a: Action) => void }) {
  const ok = (o: string) => decide(ds.space, rules, user, action, o).allowed
  const renderNode = (id: string, depth = 0): JSX.Element => {
    const m = ds.tree!
    const n = m.nodes[id]
    if (n.children.length === 0) {
      const allowed = ok(id)
      return <li key={id} className={allowed ? 'leaf ok' : 'leaf masked'}>{allowed ? n.label : <span title="Bị che vì không có quyền">{'•'.repeat(Math.min(12, n.label.length))} <small>bị che</small></span>}</li>
    }
    return (
      <li key={id}>
        <span className="nname">{n.label} <small>{n.levelName}</small></span>
        <ul>{n.children.map((c) => renderNode(c, depth + 1))}</ul>
      </li>
    )
  }
  const visible = ds.objects.filter(ok).length
  return (
    <div className="stack wide">
      <section>
        <h3>Xem dữ liệu bằng mắt của một người dùng</h3>
        <p className="hint">Cùng một CSDL, nhưng chỉ phần được phép hiện ra. Phần còn lại bị che.</p>
        <div className="row wrap">
          <label className="field inline"><span>Người dùng</span>
            <select value={user} onChange={(e) => setUser(e.target.value)}>
              <option value="">Chọn người dùng</option>
              {ds.subjects.map((id) => <option key={id} value={id}>{nodeLabel(ds, id)}</option>)}
            </select>
          </label>
          <ActionSeg action={action} setAction={setAction} />
        </div>
      </section>
      {user && (
        <section>
          <p className="big-line"><b>{shortLabel(ds, user)}</b> {actionVi(action)} được <b>{visible}</b> / {ds.objects.length} đối tượng.</p>
          {ds.tree ? (
            <ul className="outline">{ds.objectRoots.map((r) => renderNode(r))}</ul>
          ) : (
            <ul className="outline">
              {ds.objects.map((o) => <li key={o} className={ok(o) ? 'leaf ok' : 'leaf masked'}>{ok(o) ? o : <>{'•'.repeat(10)} <small>bị che</small></>}</li>)}
            </ul>
          )}
        </section>
      )}
    </div>
  )
}

/** B1 + B2: so sánh mức database với tuple trên hình, và truy vấn ngược theo nút được bấm. */
export function CompareTab({ ds, rules, subject, setSubject, action, setAction, asked, cmp }: { ds: Dataset; rules: Rule[]; subject: string; setSubject: (s: string) => void; action: Action; setAction: (a: Action) => void; asked: string; cmp: Compare }) {
  if (ds.graph && rules.length === 0) {
    return (
      <div className="stack">
        <section>
          <h3>So sánh và truy vấn ngược</h3>
          <p className="hint">Mẫu này chỉ để xem (Phụ lục A của bài): chưa có luật hay kịch bản nên chưa có gì để so sánh. Hãy chọn một mẫu có luật như Document, Wide-column, Key-value hoặc Graph.</p>
        </section>
      </div>
    )
  }
  const { summary, who } = cmp
  const list = (title: string, ids: string[], cls: string) => (
    <div>
      <h4>{title} ({ids.length})</h4>
      <div className="chips">{ids.map((s) => <span key={s} className={'chip ' + cls}>{shortLabel(ds, s)}</span>)}{!ids.length && <span className="hint">Không ai.</span>}</div>
    </div>
  )
  return (
    <div className="stack">
      <section>
        <h3>So sánh và truy vấn ngược</h3>
        <p className="hint">
          Thực trạng (mục 3.3, 4.1): NoSQL thường chỉ phân quyền cả database, ai có vai trò thì thấy mọi thứ, như hình bên trái. Hình bên phải là kết quả khi dùng luật tuple trên cùng dữ liệu.
          Màu lục đậm: được hết. Lục nhạt: được một phần các tệp bên dưới. Xám: chưa được cấp. Viền xanh dương: chủ thể. Viền cam: nút đang hỏi.
        </p>
        <label className="field"><span>Chủ thể</span>
          <select value={subject} onChange={(e) => setSubject(e.target.value)}>
            {ds.subjects.map((id) => <option key={id} value={id}>{nodeLabel(ds, id)}</option>)}
          </select>
        </label>
        <ActionSeg action={action} setAction={setAction} />
        <p className="big-line">
          Mức database cho <b>{shortLabel(ds, subject)}</b> {summary.databaseLevel} / {summary.total} đối tượng, tuple cho <b>{summary.tuple}</b>, cấp thừa <b className="no-text">{summary.overGranted}</b>.
        </p>
      </section>
      <section>
        <h3>Ai được truy cập nút này?</h3>
        <p className="hint">Mục 3.2: trong NoSQL gốc rất khó trả lời câu này. Bấm một nút phía đối tượng (tệp, hoặc nút giữa như chi nhánh, bộ phận) trên một trong hai hình, hệ thống thử từng chủ thể trên các tệp nằm dưới nút đó.</p>
        {!cmp.askedOk || !who ? <p className="hint">Chưa chọn nút nào.</p> : (
          <>
            <p className="big-line">Nút đang hỏi: <b>{nodeLabel(ds, asked)}</b> ({cmp.askedLeaves.length} đối tượng, quyền {actionVi(action).toLowerCase()})</p>
            <div className="cmp-who">
              {list('Được hết', who.all, 'ok')}
              {list('Một phần', who.some, 'part')}
              {list('Chưa được cấp', who.none, 'no')}
            </div>
          </>
        )}
      </section>
    </div>
  )
}

const EXAMPLES = [
  { label: 'Chuỗi $where', text: '{"$where": "sleep(5000)"}' },
  { label: 'Hàm JavaScript', text: 'function(){ return true }' },
  { label: 'Chèn câu lệnh', text: "x'; return true; var y='" },
]

/** B3 + B4. */
export function SafetyTab({ audit, clear }: { audit: AuditEntry[]; clear: () => void }) {
  const [text, setText] = useState(EXAMPLES[0].text)
  const r = scanInjection(text)
  const exportJson = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(audit, null, 2)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'nhat-ky-kiem-tra-quyen.json'
    a.click()
    URL.revokeObjectURL(url)
  }
  return (
    <div className="stack wide">
      <section>
        <h3>Chặn chuỗi nguy hiểm khi nhập luật hay bộ lọc</h3>
        <p className="hint">Mục 4.2 của bài: nhiều NoSQL cho chạy JavaScript phía máy chủ (ví dụ <code>$where</code>), nên mọi chuỗi từ người dùng phải được quét trước khi dùng.</p>
        <div className="chips">{EXAMPLES.map((e) => <button key={e.label} className="chip" onClick={() => setText(e.text)}>{e.label}</button>)}</div>
        <textarea className="json short" value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} aria-label="Chuỗi cần quét" />
        {r.safe ? <p className="verdict-line ok">Chuỗi an toàn, được chấp nhận.</p> : (
          <div className="verdict-line no">
            <p>Đã chặn chuỗi này vì:</p>
            <ul>{r.findings.map((f, i) => <li key={i}>{f.reason}</li>)}</ul>
          </div>
        )}
      </section>
      <section>
        <div className="row between">
          <h3>Nhật ký kiểm tra quyền ({audit.length})</h3>
          <div className="row"><button className="btn small" onClick={exportJson} disabled={!audit.length}>Tải JSON</button><button className="btn small" onClick={clear} disabled={!audit.length}>Xóa nhật ký</button></div>
        </div>
        <p className="hint">Mục 4.6: hệ thống ghi lại mọi lượt kiểm tra ở tab "Kiểm tra quyền", để truy vết ai đã làm gì và vì sao được phép hay chưa được cấp.</p>
        {audit.length === 0 ? <p className="hint">Chưa có lượt nào. Vào "Kiểm tra quyền" và chạy vài lượt.</p> : (
          <div className="table-scroll">
            <table className="plain dense">
              <thead><tr><th>Giờ</th><th>Chủ thể</th><th>Hành động</th><th>Đối tượng</th><th>Kết quả</th><th>Luật</th></tr></thead>
              <tbody>
                {[...audit].reverse().map((a, i) => (
                  <tr key={i}>
                    <td>{a.t}</td><td>{a.subject}</td><td>{actionVi(a.action)}</td><td>{a.object}</td>
                    <td className={a.outcome === 'allow' ? 'ok-text' : 'no-text'}>{a.outcome === 'allow' ? 'Được phép' : 'Chưa được cấp'}</td>
                    <td>{a.rules.join(', ') || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
