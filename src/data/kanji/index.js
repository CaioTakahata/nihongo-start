/** Kanji catalogs by JLPT level (generated). */
import { KANJI_N5 } from './n5.js'
import { KANJI_N4 } from './n4.js'
import { KANJI_N3 } from './n3.js'
import { KANJI_N2 } from './n2.js'
import { KANJI_N1 } from './n1.js'
import { PT_N4 } from './pt-n4.js'
import { PT_N3 } from './pt-n3.js'
import { PT_N2 } from './pt-n2.js'
import { PT_N1A } from './pt-n1a.js'
import { PT_N1B } from './pt-n1b.js'
import { PT_N1C } from './pt-n1c.js'

/** Os arquivos gerados trazem `pt` em inglês para N4–N1; aplica a tradução revisada. */
const PT = { ...PT_N4, ...PT_N3, ...PT_N2, ...PT_N1A, ...PT_N1B, ...PT_N1C }
const withPt = (rows) => rows.map((r) => (PT[r.c] ? { ...r, pt: PT[r.c] } : r))

export const KANJI_BY_LEVEL = {
  n5: KANJI_N5,
  n4: withPt(KANJI_N4),
  n3: withPt(KANJI_N3),
  n2: withPt(KANJI_N2),
  n1: withPt(KANJI_N1),
}

export const KANJI_LEVEL_IDS = ['n5', 'n4', 'n3', 'n2', 'n1']

/** Convert catalog row to legacy tuple shape used by the UI. */
export function toLegacyTuple(row) {
  const t = [row.c, row.pt, row.en, row.es, row.on, row.kun]
  t.cat = 0
  t.strokes = row.strokes
  t.level = row.level
  return t
}

export function getKanjiList(levelId = 'n5') {
  return (KANJI_BY_LEVEL[levelId] || []).map(toLegacyTuple)
}
