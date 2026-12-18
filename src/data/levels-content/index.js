import * as n4 from './n4.js'
import * as n3 from './n3.js'
import * as n2 from './n2.js'
import * as n1 from './n1.js'

const rows = (s) => s.split('\n').map((l) => l.split('|'))

/** Conteúdo por nível já parseado: vocab, grammar, dokkai, choukai. */
export const LEVEL_CONTENT = Object.fromEntries(
  Object.entries({ n4, n3, n2, n1 }).map(([lv, m]) => [
    lv,
    {
      vocab: rows(m.VOCAB).map(([w, r, pt, en]) => ({ w, r, pt, en })),
      grammar: rows(m.GRAMMAR).map(([jp, pt, en, s, a, w, tp, te]) => ({ jp, pt, en, s, a, w: w.split(','), tp, te })),
      dokkai: m.DOKKAI,
      choukai: rows(m.CHOUKAI).map(([s, q, a, w, pt, en]) => ({ s, q, a, w: w.split(','), pt, en })),
    },
  ]),
)
