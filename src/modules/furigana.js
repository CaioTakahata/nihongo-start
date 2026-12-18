/** Ruby / furigana helpers for beginner-friendly UI labels. */
import { tx } from './state.js'

export function ruby(kanji, reading) {
  return `<ruby>${kanji}<rp>(</rp><rt>${reading}</rt><rp>)</rp></ruby>`
}

/** Common N5 area labels with furigana above the kanji. */
export const FURI = {
  get goi() {
    return `${ruby('語彙', 'ごい')} ${tx('Vocabulário', 'Vocabulary')}`
  },
  get bunpou() {
    return `${ruby('文法', 'ぶんぽう')} ${tx('Gramática', 'Grammar')}`
  },
  get joshi() {
    return `${ruby('助詞', 'じょし')} ${tx('Partículas', 'Particles')}`
  },
  get choukai() {
    return `${ruby('聴解', 'ちょうかい')} ${tx('Audição', 'Listening')}`
  },
  get dokkai() {
    return `${ruby('読解', 'どっかい')} ${tx('Leitura', 'Reading')}`
  },
  kanji: `${ruby('漢字', 'かんじ')} Kanji`,
  areas: `${ruby('語彙', 'ごい')}・${ruby('文法', 'ぶんぽう')}・${ruby('聴解', 'ちょうかい')}・${ruby('読解', 'どっかい')}・${ruby('漢字', 'かんじ')}`,
}
