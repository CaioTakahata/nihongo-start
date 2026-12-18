import { LS, PQ, GQ, LQ, RQ } from '../../data/index.js'
import { requiresSatisfied, pickWithRepeat } from '../../data/known-lexemes.js'
import { say } from '../audio.js'
import { saveResume, clearResume, getResume } from '../progress.js'
import { state, hooks, render, sh, uq, xp, tx } from '../state.js'
import { srsAdd, srsDue, srsGrade, srsKey, srsStats } from '../srs.js'

const MODES = 'vlkpgm'
const PARTICLES = ['は', 'の', 'を', 'に', 'で', 'と', 'も', 'が', 'から']

export const Q = (q, a, w, e, s) => ({ q, a, o: sh([a, ...w]), e, s })

const rowsOf = (a, b) =>
  LS.slice(a, b)
    .flatMap((l) => l.v.split(';').map((x) => x.split('|')))
    .filter((r) => r.length > 2 && r[0])

export function mkV(a, b, lis, n) {
  const pool = rowsOf(a, b)
  return sh(pool)
    .slice(0, n)
    .map((r) => {
      const ot = pool.filter((x) => x[2] !== r[2] && x[0] !== r[0])
      if (lis)
        return Q(
          tx('🔊 Ouça e escolha', '🔊 Listen and choose'),
          r[0],
          uq(sh(ot).map((x) => x[0])).slice(0, 3),
          r[0] + ' (' + r[1] + ') = ' + r[2],
          r[0],
        )
      return Q(r[0], r[2], uq(sh(ot).map((x) => x[2])).slice(0, 3), r[0] + ' (' + r[1] + ')')
    })
}

function particleRaw(item) {
  return typeof item === 'string' ? item : item?.s
}

function particleRequires(item) {
  return typeof item === 'string' ? null : item?.requires
}

const particleQ = (item) => {
  const s = particleRaw(item)
  if (!s) return null
  const parts = s.split('|')
  // q|a|wrong1,wrong2,wrong3|explain  OR  legacy q|a|explain
  if (parts.length >= 4) {
    const [q, a, w, e] = parts
    const wrong = w
      .split(',')
      .map((x) => x.trim())
      .filter((x) => x && x !== a)
      .slice(0, 3)
    while (wrong.length < 3) {
      const pad = sh(PARTICLES.filter((x) => x !== a && !wrong.includes(x)))[0]
      if (!pad) break
      wrong.push(pad)
    }
    return Q(q, a, wrong, e)
  }
  const [q, a, e] = parts
  return Q(q, a, sh(PARTICLES.filter((x) => x !== a)).slice(0, 3), e)
}
const grammarQ = (s) => {
  const [q, a, w, e] = s.split('|')
  return Q(q, a, w.split(','), e)
}

export const mkP = (n) => sh(PQ).slice(0, n).map(particleQ).filter(Boolean)
export const mkG = (n) => sh(GQ).slice(0, n).map(grammarQ)
export const mkPs = (r, known) => {
  const slice = PQ.slice(r[0], r[1])
  if (!known) return sh(slice).map(particleQ).filter(Boolean)
  const eligible = slice.filter((item) => {
    const req = particleRequires(item)
    if (!req) return true
    return requiresSatisfied(req, known)
  })
  return pickWithRepeat(eligible.length ? eligible : slice.filter((i) => !particleRequires(i)), slice.length || 1, sh)
    .map(particleQ)
    .filter(Boolean)
}
export const mkGs = (r) => sh(GQ.slice(r[0], r[1])).map(grammarQ)

function choukaiLine(item) {
  return typeof item === 'string' ? item : item?.s
}

function choukaiRequires(item) {
  return typeof item === 'string' ? null : item?.requires
}

function dokkaiFields(item) {
  if (Array.isArray(item)) return { text: item[0], q: item[1], a: item[2], w: item[3], requires: null }
  return { text: item.text, q: item.q, a: item.a, w: item.w, requires: item.requires }
}

/** @param {number} n @param {Set<string>|null} [known] */
export const mkS = (n, known = null) => {
  const eligible = known
    ? LQ.filter((item) => requiresSatisfied(choukaiRequires(item), known))
    : LQ
  const picked = known ? pickWithRepeat(eligible, n, sh) : sh([...eligible]).slice(0, n)
  return picked.map((item) => {
    const s = choukaiLine(item)
    const [j, a, w] = s.split('|')
    const prompt = item?.q ? `🔊 ${item.q}` : tx('🔊 O que você ouviu?', '🔊 What did you hear?')
    return Q(prompt, a, w.split(','), j + ' = ' + a, j)
  })
}

/** @param {number} n @param {Set<string>|null} [known] */
export const mkR = (n, known = null) => {
  const eligible = known
    ? RQ.filter((item) => requiresSatisfied(dokkaiFields(item).requires, known))
    : RQ
  const picked = known ? pickWithRepeat(eligible, n, sh) : sh([...eligible]).slice(0, n)
  return picked.map((item) => {
    const r = dokkaiFields(item)
    return Q(
      `<span style="display:block;font-size:1.05rem;text-align:left;line-height:1.7;margin-bottom:8px">${r.text}</span><b style="font-size:1rem">${r.q}</b>`,
      r.a,
      String(r.w).split(','),
      tx('Resposta: ', 'Answer: ') + r.a,
    )
  })
}

/** Lições: 0–35 base, 36–38 kanji, 39 plano, 40+ pacotes N5 (verbos/adj/substantivos). */
const VOCAB_END = 36
const KANJI_START = 36
const KANJI_END = 39
const PACK_START = 40
const PACK_END = 59

function buildExList(i) {
  const m = MODES[i]
  const n = 15
  if (m === 'v')
    return sh([...mkV(0, VOCAB_END, 0, 10), ...mkV(PACK_START, PACK_END, 0, 10)]).slice(0, n)
  if (m === 'l')
    return sh([...mkV(0, VOCAB_END, 1, 8), ...mkV(PACK_START, PACK_END, 1, 8)]).slice(0, n)
  if (m === 'k') return mkV(KANJI_START, KANJI_END, 0, n)
  if (m === 'p') return mkP(n)
  if (m === 'g') return mkG(n)
  return sh([
    ...mkV(0, VOCAB_END, 0, 6),
    ...mkV(PACK_START, PACK_END, 0, 4),
    ...mkV(0, VOCAB_END, 1, 4),
    ...mkV(KANJI_START, KANJI_END, 0, 4),
    ...mkP(6),
    ...mkG(6),
  ])
}

const EX_LABELS = () => [
  tx('語彙 Vocabulário', '語彙 Vocabulary'),
  tx('聴解 Ouvir', '聴解 Listening'),
  '漢字 Kanji',
  tx('は Partículas', 'は Particles'),
  tx('文法 Gramática', '文法 Grammar'),
  tx('Simulado misto', 'Mixed mock exam'),
]

const SRS_SESSION = 20

/** Revisão espaçada: até 20 itens vencidos (os mais atrasados primeiro). */
export function srsStart() {
  const due = srsDue().sort((x, y) => x.due - y.due).slice(0, SRS_SESSION)
  if (!due.length) return
  const l = sh(due).map((x) => ({ ...Q(x.q, x.a, x.w, x.e, x.s), k: x.k }))
  state.ex = { mi: -1, srs: true, l, i: 0, s: 0, w: [], a: false, c: -1 }
  state.tab = 'ex'
  render()
  if (l[0]?.s) say(l[0].s)
}

/** Cartão “Revisão de hoje” (usado no menu de exercícios e na trilha). */
export function srsCardHtml() {
  const { due, total, learned } = srsStats()
  if (!total) {
    return `<div class="srs-card"><b>🔁 ${tx('Revisão espaçada', 'Spaced review')}</b><p class="sub" style="margin:4px 0 0">${tx('Cada questão que você errar volta aqui em 1, 3, 7, 14 e 30 dias até fixar.', 'Every question you miss comes back here after 1, 3, 7, 14 and 30 days until it sticks.')}</p></div>`
  }
  return `<div class="srs-card"><b>🔁 ${tx('Revisão de hoje', "Today's review")}</b><p class="sub" style="margin:4px 0 8px">${due} ${tx('para revisar', 'to review')} · ${learned}/${total} ${tx('fixados', 'learned')}</p>${
    due
      ? `<button type="button" onclick="srsStart()" style="background:var(--ac);color:#fff">▶ ${tx('Revisar', 'Review')} ${Math.min(due, SRS_SESSION)}</button>`
      : `<span class="sub">${tx('Tudo em dia ✓ Volte amanhã.', 'All caught up ✓ Come back tomorrow.')}</span>`
  }</div>`
}

export function exStart(i, fromQ = 0) {
  const l = buildExList(i)
  const start = Math.max(0, Math.min(fromQ, l.length - 1))
  state.ex = { mi: i, l, i: start, s: 0, w: [], a: false, c: -1 }
  saveResume({ tab: 'ex', exMi: i, qIndex: start, kind: 'exercises' })
  render()
  if (l[start]?.s) say(l[start].s)
}

/** Resume N5 exercise session saved in this browser. */
export function exContinue() {
  const r = getResume()
  if (!r || r.kind !== 'exercises' || r.exMi == null) return
  exStart(r.exMi, r.qIndex || 0)
}

export function exAns(j) {
  const ex = state.ex
  if (!ex || ex.a) return
  const q = ex.l[ex.i]
  ex.a = true
  ex.c = j
  const ok = q.o[j] === q.a
  if (ok) {
    ex.s++
    xp(ex.tr != null ? 8 : 6)
  } else ex.w.push(q)
  if (ex.srs) {
    srsGrade(q.k || srsKey(q), ok)
    render()
    return
  }
  if (!ok) srsAdd(q)
  if (ex.lt) {
    render()
    return
  }
  if (ex.tr != null) saveResume({ tab: 'trail', phase: ex.tr, qIndex: ex.i, kind: 'trail' })
  else saveResume({ tab: 'ex', exMi: ex.mi, qIndex: ex.i, kind: 'exercises' })
  render()
}

export function exNext() {
  const ex = state.ex
  if (!ex) return
  ex.i++
  ex.a = false
  ex.c = -1
  const finished = ex.i >= ex.l.length
  if (finished && ex.s >= ex.l.length * 0.7) xp(ex.tr != null ? 35 : 30)
  if (finished && ex.s === ex.l.length) xp(25)
  render()
  if (ex.srs || ex.lt) {
    if (finished && ex.lt && !ex.saved) {
      hooks.ltSave()
      render()
    } else if (ex.l[ex.i]?.s) say(ex.l[ex.i].s)
    return
  }
  if (finished && ex.tr != null && !ex.saved) {
    hooks.trSave()
    clearResume()
    render()
  } else if (!finished) {
    if (ex.tr != null) saveResume({ tab: 'trail', phase: ex.tr, qIndex: ex.i, kind: 'trail' })
    else saveResume({ tab: 'ex', exMi: ex.mi, qIndex: ex.i, kind: 'exercises' })
  } else if (finished) clearResume()
  const q = ex.l[ex.i]
  if (q && q.s) say(q.s)
}

export function exQuit() {
  const ex = state.ex
  if (ex && ex.tr != null && ex.i > 0 && ex.i < ex.l.length) {
    saveResume({ tab: 'trail', phase: ex.tr, qIndex: ex.i, kind: 'trail', score: ex.s })
  }
  state.ex = null
  render()
}

/** Replay audio of current question (rate 1 = normal, 0.5 = slow). */
export function exSay(rate) {
  const ex = state.ex
  if (ex && ex.l[ex.i] && ex.l[ex.i].s) say(ex.l[ex.i].s, rate)
}

export function exView() {
  const ex = state.ex
  const st = 'text-align:left'
  if (!ex) {
    const resume = getResume()
    let cont = ''
    if (resume && resume.kind === 'exercises' && resume.exMi != null) {
      const label = EX_LABELS()[resume.exMi] || tx('exercício', 'exercise')
      cont = `<div style="margin:0 0 12px;padding:10px;border:1px solid var(--bd);border-radius:12px;background:var(--bg)"><b>${tx('Continuar de onde parou', 'Continue where you left off')}</b><p class="sub" style="margin:4px 0 8px">${label} · ${tx('questão', 'question')} ${(resume.qIndex || 0) + 1}</p><button type="button" onclick="exContinue()" style="background:var(--ac);color:#fff">▶ ${tx('Continuar', 'Continue')}</button></div>`
    }
    return (
      `<div class='panel' style='${st}'><b>${tx('Exercícios N5', 'N5 Exercises')}</b><p class='sub'>${tx('Escolha um tipo de prática. Cada sessão tem 15 questões (o simulado misto tem 30). Progresso e XP ficam salvos neste navegador. +XP a cada acerto.', 'Pick a practice type. Each session has 15 questions (the mixed mock exam has 30). Progress and XP are saved in this browser. +XP for each correct answer.')}</p>${srsCardHtml()}${cont}` +
      [
        tx('語彙 Vocabulário N5 (15)', '語彙 N5 Vocabulary (15)'),
        tx('聴解 Ouvir e escolher (15)', '聴解 Listen and choose (15)'),
        tx('漢字 Kanji: significado (15)', '漢字 Kanji: meaning (15)'),
        tx('は Partículas (15)', 'は Particles (15)'),
        tx('文法 Gramática N5 (15)', '文法 N5 Grammar (15)'),
        tx('🎯 Simulado misto (30)', '🎯 Mixed mock exam (30)'),
      ]
        .map(
          (x, i) =>
            `<button style='display:block;width:100%;text-align:left;margin:6px 0' onclick='exStart(${i})'>${x}</button>`,
        )
        .join('') +
      '</div>'
    )
  }
  if (ex.i >= ex.l.length)
    return (
      `<div class='panel' style='${st}'><h2 style='margin:0 0 8px'>${tx('Resultado', 'Result')}: ${ex.s}/${ex.l.length}</h2>${
        ex.w.length ? `<b>${tx('Para revisar:', 'To review:')}</b>` : `<p>${tx('Perfeito! 🎉', 'Perfect! 🎉')}</p>`
      }` +
      ex.w.map((q) => `<p>${q.q} → <b>${q.a}</b><br><small>${q.e}</small></p>`).join('') +
      `${ex.srs ? (srsStats().due ? `<button onclick='srsStart()'>${tx('Revisar mais', 'Review more')}</button>` : '') : `<button onclick='exStart(${ex.mi})'>${tx('Refazer', 'Redo')}</button>`} <button onclick='exQuit()'>Menu</button></div>`
    )
  const q = ex.l[ex.i]
  const pct = Math.round((100 * ex.i) / Math.max(1, ex.l.length))
  const answeredOk = ex.a && q.o[ex.c] === q.a
  const footClass = ex.a ? (answeredOk ? 'ok-bg' : 'no-bg') : ''
  return (
    `<div class="duo-lesson">
      <div class="duo-lesson-top">
        <button type="button" class="duo-x" onclick="exQuit()" aria-label="Sair">✕</button>
        <div class="duo-bar" aria-hidden="true"><i style="width:${pct}%"></i></div>
        <span class="sub" style="margin:0;white-space:nowrap">${ex.s} ✓</span>
      </div>
      <div class="duo-prompt">
        <div class="big" style="font-size:${q.q.replace(/<rt>.*?<\/rt>|<[^>]+>/g, '').length > 6 ? '1.55rem' : '3.6rem'}">${q.q}</div>
        ${q.s ? `<p><button type="button" onclick="exSay(1)">🔊</button> <button type="button" onclick="exSay(0.5)">🐢</button></p>` : ''}
      </div>
      <div class="duo-opts-stack">` +
    q.o
      .map(
        (o, j) =>
          `<button type="button" class="${ex.a ? (o === q.a ? 'ok' : j === ex.c ? 'no' : '') : ''}" ${
            ex.a ? 'disabled' : ''
          } onclick="exAns(${j})">${o}</button>`,
      )
      .join('') +
    `</div>
      <div class="duo-footer ${footClass}">
        ${
          ex.a
            ? `<p class="duo-feedback"><b>${answeredOk ? tx('Correto!', 'Correct!') : tx('Quase…', 'Not quite…')}</b> ${q.e}</p>
               <button type="button" class="duo-cta" onclick="exNext()">${ex.i + 1 < ex.l.length ? tx('CONTINUAR', 'CONTINUE') : tx('VER RESULTADO', 'SEE RESULT')}</button>`
            : `<p class="sub" style="text-align:center;margin:0">${tx('Escolha a resposta', 'Choose the answer')}</p>`
        }
      </div>
    </div>`
  )
}
