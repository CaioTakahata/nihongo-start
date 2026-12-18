// Self-check da revisão espaçada: node scripts/srs-check.mjs
import assert from 'node:assert/strict'
const mem = {}
globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => (mem[k] = String(v)) }
const { srsAdd, srsGrade, srsDue, srsKey, srsStats } = await import('../src/modules/srs.js')
const DAY = 86400000
const q = { q: '水', a: 'água', o: ['fogo', 'água', 'árvore'], e: 'みず' }
srsAdd(q, 0)
assert.equal(srsDue(0).length, 1)
assert.deepEqual(srsDue(0)[0].w, ['fogo', 'árvore'])
srsGrade(srsKey(q), true, 0) // caixa 0 → 1 dia
assert.equal(srsDue(DAY - 1).length, 0)
assert.equal(srsDue(DAY).length, 1)
srsGrade(srsKey(q), true, DAY) // caixa 1 → +3 dias
assert.equal(srsDue(4 * DAY - 1).length, 0)
srsGrade(srsKey(q), false, 4 * DAY) // erro volta para caixa 0
assert.equal(srsDue(4 * DAY)[0].box, 0)
srsAdd(q, 5 * DAY) // duplicado não cria outro
assert.equal(srsStats(5 * DAY).total, 1)
console.log('srs ok')
