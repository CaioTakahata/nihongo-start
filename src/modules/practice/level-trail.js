/**
 * Trilhas N4–N1: fases de kanji (+ revisão a cada 5) intercaladas com vocabulário, gramática, leitura e escuta.
 * Progresso salvo como `tr["n4:<id>"]`: kanji usam o índice antigo (`n4:3`), o resto `n4:v0`, `n4:g0`, `n4:d0`, `n4:c0`.
 */
import { KANJI_BY_LEVEL } from '../../data/kanji/index.js'
import { LEVEL_CONTENT } from '../../data/levels-content/index.js'
import { FURI_TEXT } from '../../data/levels-content/furi.js'
import { alignRuby, renderFuri } from './furi-text.js'
import { say } from '../audio.js'
import { addXp, getTrailBest, notifyXp, renderXpBar, setTrailBest, xpOnce } from '../progress.js'
import { state, hooks, render, sh, tx } from '../state.js'
import { Q } from './exercises.js'
import { FURI } from '../furigana.js'

const CHUNK = 10
const REVIEW_EVERY = 5
const PRACTICE_EVERY = 6

/** tipo, itens por fase, prefixo do id, ícone, nome pt, nome en */
const EXTRA = [
  ['vocab', 10, 'v', '語', 'Vocabulário', 'Vocabulary'],
  ['grammar', 5, 'g', '文', 'Gramática', 'Grammar'],
  ['dokkai', 2, 'd', '読', 'Leitura', 'Reading'],
  ['choukai', 4, 'c', '聴', 'Escuta', 'Listening'],
]

const cache = {}
export function levelPhases(lv) {
  if (cache[lv]) return cache[lv]
  const list = KANJI_BY_LEVEL[lv] || []
  const ph = []
  for (let i = 0, n = 0; i < list.length; i += CHUNK) {
    ph.push({ type: 'kanji', id: String(ph.length), t: `Kanji ${i + 1}–${Math.min(i + CHUNK, list.length)}`, k: list.slice(i, i + CHUNK) })
    if (++n % REVIEW_EVERY === 0) {
      const from = Math.max(0, i + CHUNK - CHUNK * REVIEW_EVERY)
      ph.push({ type: 'kanji', id: String(ph.length), t: `Revisão ${from + 1}–${i + CHUNK}`, tEn: `Review ${from + 1}–${i + CHUNK}`, k: list.slice(from, i + CHUNK), review: true })
    }
  }
  const C = LEVEL_CONTENT[lv]
  const extras = []
  if (C)
    for (const [type, n, p, icon, pt, en] of EXTRA) {
      const m = Math.ceil(C[type].length / n)
      for (let j = 0; j < m; j++)
        extras.push({ type, id: p + j, icon, t: `${pt} ${j + 1}`, tEn: `${en} ${j + 1}`, items: C[type].slice(j * n, j * n + n), pos: (j + 0.5) / m })
    }
  extras.sort((a, b) => a.pos - b.pos)
  // Espalha os extras entre as fases de kanji; o primeiro vem antes do primeiro kanji.
  const out = []
  let e = 0
  ph.forEach((k, i) => {
    while (e < extras.length && e * ph.length <= i * extras.length) out.push(extras[e++])
    out.push(k)
  })
  while (e < extras.length) out.push(extras[e++])
  // A cada PRACTICE_EVERY fases, uma prática que mistura o que já foi estudado (e uma final no fim).
  const full = []
  let n = 0
  out.forEach((p, j) => {
    full.push(p)
    const last = j === out.length - 1
    if ((j + 1) % PRACTICE_EVERY === 0 || last) {
      n++
      full.push({ type: 'practice', id: 'p' + n, icon: '🎯', t: last ? 'Prática final' : `Prática ${n}`, tEn: last ? 'Final practice' : `Practice ${n}` })
    }
  })
  return (cache[lv] = full)
}

const split = (s) =>
  String(s || '')
    .split('・')
    .map((x) => x.trim())
    .filter((x) => x && x !== '—')
const meaning = (k) => String(tx(k.pt, k.en) || '').split(',').slice(0, 2).join(',').trim()
const reading = (k) => split(k.kun)[0] || split(k.on)[0] || ''
const readings = (k) => [...new Set([...split(k.on), ...split(k.kun)])].join(' · ')

/** 3 alternativas erradas, diferentes da certa e entre si. */
function wrong(right, pool) {
  return [...new Set(sh(pool).filter((x) => x && x !== right))].slice(0, 3)
}

/** Kanji já aprendidos: níveis anteriores + fases de kanji concluídas (★) deste nível. */
const ORDER = ['n5', 'n4', 'n3', 'n2', 'n1']
let known = new Set()
function setKnown(lv) {
  known = new Set()
  for (const l of ORDER.slice(0, ORDER.indexOf(lv))) KANJI_BY_LEVEL[l].forEach((k) => known.add(k.c))
  levelPhases(lv).forEach((p, i) => {
    if (p.type === 'kanji' && (getTrailBest(key(lv, i)) || 0) >= 70) p.k.forEach((k) => known.add(k.c))
  })
}
/** Texto com furigana só nos kanji ainda não aprendidos. */
const f = (s) => renderFuri(FURI_TEXT[s] ?? s, known)
const fv = (v) => renderFuri(alignRuby(v.w, v.r), known)

const vm = (v) => tx(v.pt, v.en)
const gm = (g) => tx(g.pt, g.en)
const gFull = (g) => g.s.replace('＿＿', g.a)

function vocabQs(lv, P) {
  const all = LEVEL_CONTENT[lv].vocab
  const allM = all.map(vm)
  const allW = all.map((v) => v.w)
  const allR = all.map((v) => v.r)
  const byW = Object.fromEntries(all.map((v) => [v.w, v]))
  const fw = (w) => fv(byW[w])
  const e = (v) => `${v.w}（${v.r}）= ${vm(v)}`
  const qMean = (v) => Q(fv(v), vm(v), wrong(vm(v), allM), e(v))
  const qRead = (v) => Q(`${v.w} — ${tx('leitura?', 'reading?')}`, v.r, wrong(v.r, allR), e(v))
  const qRev = (v) => Q(vm(v), fv(v), wrong(v.w, allW).map(fw), e(v))
  const qListen = (v) => Q(tx('🔊 Qual palavra você ouviu?', '🔊 Which word did you hear?'), fv(v), wrong(v.w, allW).map(fw), e(v), v.r)
  const ks = P.items
  // Perguntar a leitura só de palavras cujos kanji a pessoa já aprendeu (sem furigana).
  const readable = sh(ks.filter((v) => fv(v) === v.w)).slice(0, 4)
  return sh([...ks.map(qMean), ...readable.map(qRead), ...sh(ks).slice(0, 7 - readable.length).map(qRev), ...sh(ks).slice(0, 3).map(qListen)])
}

function grammarQs(lv, P) {
  const allM = LEVEL_CONTENT[lv].grammar.map(gm)
  const e = (g) => `<b>${f(g.jp)}</b> = ${gm(g)}<br>${f(gFull(g))}<br><small>${tx(g.tp, g.te)}</small>`
  const meanQ = (g) => Q(f(g.jp), gm(g), wrong(gm(g), allM), e(g))
  const fillQ = (g) => Q(`${f(g.s).replace('＿＿', '<u>　？　</u>')}<br><small class="sub">${tx(g.tp, g.te)}</small>`, f(g.a), g.w.map(f), e(g))
  return [...sh(P.items).map(meanQ), ...sh(P.items).map(fillQ)]
}

const dokkaiQs = (P) =>
  P.items.flatMap((d) => d.q.map(([q, a, w]) => Q(`<div class="lt-read">${f(d.t)}</div><div class="lt-q">${f(q)}</div>`, f(a), w.split(',').map(f), tx(d.pt, d.en))))

const choukaiQs = (P) =>
  sh(P.items).map((c) => Q(`<div class="lt-q">🔊 ${f(c.q)}</div>`, f(c.a), c.w.map(f), `${f(c.s)}<br><small>${tx(c.pt, c.en)}</small>`, c.s))

export function ltQuestions(lv, i) {
  setKnown(lv)
  const P = levelPhases(lv)[i]
  return P.type === 'practice' ? practiceQs(lv, i) : phaseQs(lv, P)
}

/** Prática: mais perguntas das últimas fases, algumas das antigas (todas já liberadas antes dela). */
function practiceQs(lv, i) {
  const prev = levelPhases(lv).slice(0, i).filter((p) => p.type !== 'practice')
  const recent = prev.slice(-PRACTICE_EVERY)
  const older = prev.slice(0, -PRACTICE_EVERY)
  const take = (ps, n) => sh(ps.flatMap((p) => sh(phaseQs(lv, p)).slice(0, p.type === 'dokkai' || p.type === 'choukai' ? 1 : 3))).slice(0, n)
  return sh([...take(recent, older.length ? 9 : 15), ...take(older, 6)])
}

function phaseQs(lv, P) {
  const ok = (l) => l.filter((q) => q.a && q.o.length >= 2)
  if (P.type === 'vocab') return ok(vocabQs(lv, P))
  if (P.type === 'grammar') return ok(grammarQs(lv, P))
  if (P.type === 'dokkai') return ok(dokkaiQs(P))
  if (P.type === 'choukai') return ok(choukaiQs(P))
  const all = KANJI_BY_LEVEL[lv]
  const allM = all.map(meaning)
  const allC = all.map((k) => k.c)
  const allR = all.map(reading)
  const e = (k) => `${k.c} = ${meaning(k)} · ${readings(k)}`
  const qMean = (k) => Q(k.c, meaning(k), wrong(meaning(k), allM), e(k))
  const qRev = (k) => Q(meaning(k), k.c, wrong(k.c, allC), e(k))
  const qRead = (k) => Q(`${k.c} — ${tx('leitura?', 'reading?')}`, reading(k), wrong(reading(k), allR), e(k), k.c)
  const qListen = (k) => Q(tx('🔊 Qual kanji tem esta leitura?', '🔊 Which kanji has this reading?'), k.c, wrong(k.c, allC), e(k), reading(k))
  const ks = P.review ? sh(P.k).slice(0, 16) : P.k
  const kinds = [qMean, qRead, qRev, qListen]
  const l = P.review
    ? ks.map((k, j) => kinds[j % kinds.length](k))
    : [...ks.map(qMean), ...sh(ks).slice(0, 4).map(qRead), ...sh(ks).slice(0, 3).map(qRev), ...sh(ks).slice(0, 3).map(qListen)]
  return sh(l.filter((q) => q.a && q.o.length >= 2))
}

const key = (lv, i) => `${lv}:${levelPhases(lv)[i].id}`

export function ltStart(lv, i) {
  state.ex = null
  state.ltLearn = { lv, i }
  state.tab = 'trail'
  render()
  scrollTo(0, 0)
}

export function ltGo(lv, i) {
  state.ltLearn = null
  const l = ltQuestions(lv, i)
  state.ex = { mi: -1, lt: { lv, i }, l, i: 0, s: 0, w: [], a: false, c: -1 }
  state.tab = 'trail'
  render()
  if (l[0]?.s) say(l[0].s)
}

function ltSave() {
  const { ex } = state
  const pct = Math.round((100 * ex.s) / ex.l.length)
  const k = key(ex.lt.lv, ex.lt.i)
  ex.saved = true
  setTrailBest(k, pct)
  notifyXp(addXp(Math.max(5, Math.round(pct / 5))))
  if (pct >= 70) notifyXp(xpOnce('ph' + k, 60))
  renderXpBar()
}
hooks.ltSave = ltSave

export function ltLearnView() {
  const { lv, i } = state.ltLearn
  const P = levelPhases(lv)[i]
  setKnown(lv)
  const cards = P.type !== 'kanji' ? extraLearnHtml(P) : P.k
    .map((k, j) => {
      const host = `lt-stroke-${j}`
      return `<div class="klearn-card">
        <div class="klearn-char">${k.c}</div>
        <div class="klearn-meta"><b>${meaning(k)}</b><small>音 ${split(k.on).join('・') || '—'}<br>訓 ${split(k.kun).join('・') || '—'}</small></div>
        <div class="klearn-actions">
          <button type="button" data-say="${encodeURIComponent(reading(k) || k.c)}">🔊</button>
          <button type="button" data-klearn-stroke="${encodeURIComponent(k.c)}" data-klearn-host="${host}">▶ ${tx('Traços', 'Strokes')}</button>
          <button type="button" data-klearn-write="${encodeURIComponent(k.c)}">✍ ${tx('Escrever', 'Write')}</button>
        </div>
        <div id="${host}" class="klearn-stroke"></div>
      </div>`
    })
    .join('')
  return `<div class="duo-lesson">
    <div class="duo-lesson-top">
      <button type="button" class="duo-x" onclick="ltClose()" aria-label="Voltar">✕</button>
      <div class="duo-bar"><i style="width:30%"></i></div>
    </div>
    <h2 style="margin:0;text-align:center">${lv.toUpperCase()} · ${tx(P.t, P.tEn || P.t)}</h2>
    <p class="sub" style="text-align:center">${P.type !== 'kanji' ? extraLearnSub(P) : P.review ? tx('Revise os kanji abaixo. O exercício sorteia 16 deles.', 'Review the kanji below. The exercise picks 16 of them.') : tx('Aprenda significado, leituras e traços. Depois vem o exercício.', 'Learn meaning, readings and strokes. Then comes the exercise.')}</p>
    <div class="klearn-grid">${cards}</div>
    <div class="duo-footer"><button type="button" class="duo-cta" onclick="ltGo('${lv}',${i})">${tx('COMEÇAR EXERCÍCIO', 'START EXERCISE')}</button></div>
  </div>`
}

const sayBtn = (t, label = '🔊') => `<button type="button" data-say="${encodeURIComponent(t)}">${label}</button>`

function extraLearnHtml(P) {
  if (P.type === 'vocab')
    return P.items
      .map((v) => `<div class="klearn-card"><div class="klearn-char" style="font-size:2rem"><ruby>${v.w}<rt>${v.r}</rt></ruby></div><div class="klearn-meta"><b>${vm(v)}</b></div><div class="klearn-actions">${sayBtn(v.r)}</div></div>`)
      .join('')
  if (P.type === 'grammar')
    return P.items
      .map((g) => `<div class="klearn-card"><div class="klearn-char" style="font-size:1.5rem">${f(g.jp)}</div><div class="klearn-meta"><b>${gm(g)}</b><small>${f(gFull(g))}<br>${tx(g.tp, g.te)}</small></div><div class="klearn-actions">${sayBtn(gFull(g), tx('🔊 Exemplo', '🔊 Example'))}</div></div>`)
      .join('')
  return ''
}

function extraLearnSub(P) {
  return {
    vocab: tx('Aprenda as palavras e a leitura. Toque em 🔊 para ouvir.', 'Learn the words and readings. Tap 🔊 to listen.'),
    grammar: tx('Leia cada ponto e o exemplo. No exercício você escolhe o significado e completa frases.', 'Read each point and example. In the exercise you pick meanings and complete sentences.'),
    dokkai: tx('Leia cada texto e responda em japonês, como na prova. A tradução aparece depois de responder.', 'Read each text and answer in Japanese, like the exam. The translation appears after you answer.'),
    practice: tx('Prática: perguntas das últimas fases e algumas das antigas, misturando kanji, vocabulário, gramática, leitura e escuta.', 'Practice: questions from the latest stages plus some older ones, mixing kanji, vocabulary, grammar, reading and listening.'),
    choukai: tx('Escute o áudio (🔊 repete, 🐢 mais devagar) e escolha a resposta, como na prova. O texto e a tradução aparecem depois de responder.', 'Listen to the audio (🔊 replay, 🐢 slower) and choose the answer, like the exam. The script and translation appear after you answer.'),
  }[P.type]
}

export function ltClose() {
  state.ltLearn = null
  render()
}

export function ltResult() {
  const { ex } = state
  const { lv, i } = ex.lt
  const pct = Math.round((100 * ex.s) / ex.l.length)
  const ok = pct >= 70
  const hasNext = i + 1 < levelPhases(lv).length
  return (
    `<div class="duo-lesson">
      <div class="duo-lesson-top"><button type="button" class="duo-x" onclick="exQuit()">✕</button><div class="duo-bar"><i style="width:100%"></i></div></div>
      <div class="duo-prompt">
        <div style="font-size:3rem">${ok ? '⭐' : '💪'}</div>
        <h2 style="margin:0">${ok ? tx('Lição concluída!', 'Lesson complete!') : tx('Quase lá', 'Almost there')}</h2>
        <p class="sub">${ex.s}/${ex.l.length} · ${pct}%${ok ? '' : tx(' · precisa 70% para ★', ' · need 70% for ★')}</p>
      </div>
      <div style="text-align:left">${ex.w.length ? tx('<b>Para revisar</b> (já foram para a revisão espaçada)', '<b>To review</b> (already added to spaced review)') : ''}` +
    ex.w.map((q) => `<p>${q.q} → <b>${q.a}</b><br><small>${q.e}</small></p>`).join('') +
    `</div>
      <div class="duo-footer">
        ${ok && hasNext ? `<button type="button" class="duo-cta" onclick="ltStart('${lv}',${i + 1})">${tx('PRÓXIMA LIÇÃO', 'NEXT LESSON')}</button>` : `<button type="button" class="duo-cta" onclick="ltStart('${lv}',${i})">${tx('REFAZER', 'REDO')}</button>`}
        <p style="text-align:center;margin:10px 0 0"><button type="button" onclick="exQuit()">${tx('Trilha', 'Path')}</button></p>
      </div>
    </div>`
  )
}

function preview(p) {
  if (p.k) return p.k.map((k) => k.c).join('').slice(0, 10)
  if (p.type === 'vocab') return p.items.slice(0, 3).map((v) => v.w).join('・')
  if (p.type === 'grammar') return p.items.slice(0, 2).map((g) => g.jp).join('・')
  return ''
}

/** Áreas da trilha, com as mesmas cores e ícones do N5. */
const SECS = [
  { id: 'goi', type: 'vocab', e: '語', get t() { return FURI.goi }, d: 'Estudar palavras → exercício', dEn: 'Study words → exercise', color: '#e0a04a' },
  { id: 'bunpou', type: 'grammar', e: '文', get t() { return FURI.bunpou }, d: 'Estudar regras → exercício', dEn: 'Study rules → exercise', color: '#c97bdb' },
  { id: 'choukai', type: 'choukai', e: '聴', get t() { return FURI.choukai }, d: 'Ouvir → responder', dEn: 'Listen → answer', color: '#4db8c4' },
  { id: 'dokkai', type: 'dokkai', e: '読', get t() { return FURI.dokkai }, d: 'Ler → responder', dEn: 'Read → answer', color: '#e07a6a' },
  { id: 'kanji', type: 'kanji', e: '漢', get t() { return FURI.kanji }, d: 'Significado, leituras, traços', dEn: 'Meaning, readings, strokes', color: '#d45b6a' },
  { id: 'pratica', type: 'practice', e: '🎯', t: 'Prática', tEn: 'Practice', d: 'Mistura do que você já estudou', dEn: 'Mix of what you studied', color: '#d4a84b' },
]

/** Trilha do nível no mesmo visual do N5: cartões por área + seções que abrem a lista de fases. */
export function levelTrailView(lv, tabsHtml, srsHtml) {
  const ph = levelPhases(lv)
  const done = (i) => (getTrailBest(key(lv, i)) || 0) >= 70
  const doneN = ph.filter((_, i) => done(i)).length
  const next = ph.findIndex((_, i) => !done(i))
  // Em ordem, como no N5: libera a fase quando a anterior tem ★.
  const isOpen = (i) => i === 0 || done(i) || done(i - 1)
  const openSecs = state.trailOpenSecs || {}
  const items = (sec) => ph.map((p, i) => ({ p, i })).filter(({ p }) => p.type === sec.type)

  const home = `<div class="home-grid">${SECS.map((s) => {
    const l = items(s)
    return `<button type="button" class="home-tile" data-trail-jump="${s.id}" style="--sec:${s.color}"><span class="big-ico">${s.e}</span><b>${tx(s.t, s.tEn || s.t)}</b><span>${l.filter(({ i }) => done(i)).length}/${l.length} ★ · ${tx(s.d, s.dEn)}</span></button>`
  }).join('')}</div>`

  const secs = SECS.map((s) => {
    const l = items(s)
    if (!l.length) return ''
    const body = l
      .map(({ p, i }) => {
        const best = getTrailBest(key(lv, i))
        const sub = [preview(p), best != null ? `${tx('melhor', 'best')}: ${best}%` : ''].filter(Boolean).join(' · ')
        const open = isOpen(i)
        return `<button type="button" class="trail-item" ${open ? `onclick="ltStart('${lv}',${i})"` : 'disabled style="opacity:.5"'}><span class="num">${i + 1}</span><span style="font-size:1.35rem;min-width:32px;text-align:center">${done(i) ? '⭐' : !open ? '🔒' : p.review ? '🔁' : s.e}</span><span><b>${tx(p.t, p.tEn || p.t)}</b><br><small style="color:var(--mu)">${sub}</small></span></button>`
      })
      .join('')
    return `<div class="trail-sec${openSecs[s.id] ? ' open' : ''}" data-sec="${s.id}" style="--sec:${s.color}"><button type="button" class="trail-sec-hd" data-trail-sec="${s.id}"><span style="font-size:1.4rem;color:var(--sec)">${s.e}</span><span><b>${tx(s.t, s.tEn || s.t)}</b><br><small style="color:var(--mu)">${l.filter(({ i }) => done(i)).length}/${l.length} ${tx('concluídas', 'done')} · ${tx(s.d, s.dEn)}</small></span><span class="chev">▸</span></button><div class="trail-sec-bd">${body}</div></div>`
  }).join('')

  const total = (KANJI_BY_LEVEL[lv] || []).length
  const C = LEVEL_CONTENT[lv]
  const cont =
    next >= 0
      ? `<div style="margin:0 0 12px;padding:10px;border:1px solid var(--bd);border-radius:12px;background:var(--bg)"><b>${tx('Próxima fase', 'Next stage')}</b><p class="sub" style="margin:4px 0 8px">${tx('Fase', 'Stage')} ${next + 1}: ${ph[next].icon || '漢'} ${tx(ph[next].t, ph[next].tEn || ph[next].t)}</p><button type="button" onclick="ltStart('${lv}',${next})" style="background:var(--ac);color:#fff">▶ ${tx('Continuar', 'Continue')}</button></div>`
      : `<p>🎉 ${tx('Trilha completa!', 'Path complete!')}</p>`
  return `<div class="panel" style="text-align:left">
    <p style="margin:0 0 10px">${tabsHtml}</p>
    <b>${tx('Trilha', 'Path')} ${lv.toUpperCase()}</b>
    <p class="sub">${doneN}/${ph.length} ${tx('fases', 'stages')} ★ · ${total} kanji${C ? ` · ${C.vocab.length} ${tx('palavras', 'words')} · ${C.grammar.length} ${tx('pontos de gramática', 'grammar points')}` : ''} (${FURI.areas}). ${tx('Siga em ordem: cada fase libera quando a anterior tem ★ (70%). A cada 6 fases vem uma 🎯 Prática que mistura o que você já estudou.', 'Go in order: each stage unlocks when the previous one has ★ (70%). Every 6 stages there is a 🎯 Practice mixing what you already studied.')}</p>
    ${srsHtml}
    ${cont}
    ${home}
    ${secs}
  </div>`
}
