// Garante que todo kanji N4–N1 tem significado em português: node scripts/kanji-pt-check.mjs
import assert from 'node:assert/strict'
import { KANJI_BY_LEVEL } from '../src/data/kanji/index.js'
const RAW = {
  n4: (await import('../src/data/kanji/n4.js')).KANJI_N4,
  n3: (await import('../src/data/kanji/n3.js')).KANJI_N3,
  n2: (await import('../src/data/kanji/n2.js')).KANJI_N2,
  n1: (await import('../src/data/kanji/n1.js')).KANJI_N1,
}
// Palavras que são iguais em português e inglês.
const SAME = new Set(['mosquito'])
const missing = []
for (const lv of Object.keys(RAW)) KANJI_BY_LEVEL[lv].forEach((k, i) => { if (k.pt === RAW[lv][i].en && !SAME.has(k.pt)) missing.push(lv + ' ' + k.c) })
assert.deepEqual(missing, [], 'sem tradução: ' + missing.join(', '))
console.log('kanji pt ok')
