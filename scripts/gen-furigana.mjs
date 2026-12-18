// Gera src/data/levels-content/furi.js: leituras (furigana) dos textos N4–N1 via kuromoji.
// Rodar de novo sempre que mudar frases em levels-content: node scripts/gen-furigana.mjs
import fs from 'node:fs'
import kuromoji from 'kuromoji'
import { LEVEL_CONTENT } from '../src/data/levels-content/index.js'
import { alignRuby } from '../src/modules/practice/furi-text.js'

const strs = new Set()
for (const C of Object.values(LEVEL_CONTENT)) {
  for (const g of C.grammar) [g.jp, g.s, g.s.replace('＿＿', g.a), g.a, ...g.w].forEach((x) => strs.add(x))
  for (const d of C.dokkai) [d.t, ...d.q.flatMap(([q, a, w]) => [q, a, ...w.split(',')])].forEach((x) => strs.add(x))
  for (const c of C.choukai) [c.s, c.q, c.a, ...c.w].forEach((x) => strs.add(x))
}
const tk = await new Promise((ok, no) => kuromoji.builder({ dicPath: 'node_modules/kuromoji/dict' }).build((e, t) => (e ? no(e) : ok(t))))
// Correções onde o dicionário erra a leitura no contexto.
const FIX = [
  ['{日本|にっぽん}', '{日本|にほん}'],
  ['{日本人|にっぽんじん}', '{日本人|にほんじん}'],
  ['{七|なな}{時|じ}', '{七|しち}{時|じ}'],
  ['{日|にち}{中|ちゅう}', '{日|にち}{中|じゅう}'],
  ['{何|なに}です', '{何|なん}です'],
]
const out = {}
for (const s of strs) {
  if (!/[\u4e00-\u9fff]/.test(s)) continue
  out[s] = FIX.reduce((x, [a, b]) => x.split(a).join(b), tk.tokenize(s).map((t) => alignRuby(t.surface_form, t.reading)).join(''))
}
fs.writeFileSync('src/data/levels-content/furi.js', `/** Gerado por scripts/gen-furigana.mjs — não editar à mão. */\nexport const FURI_TEXT = ${JSON.stringify(out, null, 0).replace(/","/g, '",\n"')}\n`)
console.log(Object.keys(out).length, 'textos')
