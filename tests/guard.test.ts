import { describe, it, expect } from 'vitest'
import { scanInjection } from '../src/core/guard'

describe('scanInjection', () => {
  it('blocks $where javascript (paper 4.2)', () => {
    const r = scanInjection('{"$where": "sleep(5000)"}')
    expect(r.safe).toBe(false)
    expect(r.findings[0].reason).toMatch(/\$where/)
  })
  it('blocks other server-side js and operators', () => {
    const bad = ['function(){return true}', "'; return true; var x='", '$function', 'eval(x)', '() => 1', '$accumulator']
    for (const s of bad) expect(scanInjection(s).safe, s).toBe(false)
  })
  it('lets ordinary text and simple conditions through', () => {
    for (const s of ['nhom_thue', 'gio <= 17', 'Kế toán và Tài chính']) expect(scanInjection(s).safe, s).toBe(true)
  })
})
