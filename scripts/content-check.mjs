// Checa formato dos dados N4–N1 (vocab, gramática, leitura, escuta).
import assert from 'node:assert'
import { FURI_TEXT } from '../src/data/levels-content/furi.js'
for (const lv of ['n4', 'n3', 'n2', 'n1']) {
  const m = await import(`../src/data/levels-content/${lv}.js`)
  const v = m.VOCAB.split('\n').map((l) => l.split('|'))
  v.forEach((r) => assert.equal(r.length, 4, `${lv} vocab: ${r.join('|')}`))
  assert.equal(new Set(v.map((r) => r[0])).size, v.length, `${lv} vocab duplicada`)
  const g = m.GRAMMAR.split('\n').map((l) => l.split('|'))
  g.forEach((r) => {
    assert.equal(r.length, 8, `${lv} grammar: ${r[0]}`)
    assert.ok(r[3].includes('＿＿'), `${lv} grammar sem ＿＿: ${r[0]}`)
    assert.ok(!r[5].split(',').includes(r[4]), `${lv} grammar certa nas erradas: ${r[0]}`)
  })
  m.DOKKAI.forEach((d) => d.q.forEach((q) => assert.ok(q.length === 3 && !q[2].split(',').includes(q[1]), `${lv} dokkai: ${q[0]}`)))
  const c = m.CHOUKAI.split('\n').map((l) => l.split('|'))
  c.forEach((r) => assert.ok(r.length === 6 && r[3].split(',').length === 3, `${lv} choukai: ${r[1]}`))
  for (const x of [...g.map((r) => r[3]), ...m.DOKKAI.map((d) => d.t), ...c.map((r) => r[0])])
    assert.ok(!/[\u4e00-\u9fff]/.test(x) || FURI_TEXT[x], `${lv} sem furigana (rode node scripts/gen-furigana.mjs): ${x.slice(0, 20)}`)
  console.log(lv, `vocab ${v.length} · gramática ${g.length} · leitura ${m.DOKKAI.length} · escuta ${c.length}`)
}
console.log('content ok')
