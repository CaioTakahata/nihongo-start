// Checa o choukai N5: formato 'áudio|certa|3 erradas' e léxico de `requires` existente na trilha.
import assert from 'node:assert'
import { knownLexemes } from '../src/data/known-lexemes.js'
import { PH } from '../src/data/phases-n5.js'
import { LQ } from '../src/data/quiz-banks.js'

const all = knownLexemes(PH.length - 1)
for (const c of LQ) {
  const p = c.s.split('|')
  assert.ok(p.length === 3 && p[2].split(',').length === 3 && !p[2].split(',').includes(p[1]), `formato: ${c.s.slice(0, 30)}`)
  c.requires.forEach((t) => assert.ok(all.has(t), `requires desconhecido "${t}" em ${c.s.slice(0, 20)}`))
}
console.log('n5 choukai ok:', LQ.length)
