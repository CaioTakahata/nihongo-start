/** Furigana em texto marcado como `{漢字|かんじ}`: só vira <ruby> se tiver kanji que a pessoa ainda não aprendeu. */
const KANJI = /[\u4e00-\u9fff々]/

const kata2hira = (s) => s.replace(/[\u30a1-\u30f6]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))

/** Alinha palavra e leitura: 取り消す + とりけす → {取|と}り{消|け}す. Sem kanji → texto puro. */
export function alignRuby(surface, reading) {
  if (!KANJI.test(surface)) return surface
  const r = kata2hira(reading || '')
  const parts = surface.match(/[\u4e00-\u9fff々]+|[^\u4e00-\u9fff々]+/g)
  const re = new RegExp('^' + parts.map((p) => (KANJI.test(p) ? '(.+?)' : kata2hira(p).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))).join('') + '$')
  const m = r && r.match(re)
  if (!m) return r ? `{${surface}|${r}}` : surface
  let g = 1
  return parts.map((p) => (KANJI.test(p) ? `{${p}|${m[g++]}}` : p)).join('')
}

/** Converte a marcação em HTML; `known` é um Set de kanji já aprendidos. */
export const renderFuri = (s, known) =>
  String(s).replace(/\{([^|}]+)\|([^}]+)\}/g, (_, k, r) =>
    [...k].every((c) => !KANJI.test(c) || known.has(c)) ? k : `<ruby>${k}<rt>${r}</rt></ruby>`,
  )
