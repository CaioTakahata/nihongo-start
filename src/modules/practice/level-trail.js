/**
 * Trilhas N4–N1: fases de 10 kanji (estudar → exercício) + revisão a cada 5 fases.
 * Progresso salvo como `tr["n4:3"]` na mesma estrutura da trilha N5 (não colide com índices numéricos).
 */
import { KANJI_BY_LEVEL } from '../../data/kanji/index.js'
import { say } from '../audio.js'
import { addXp, getTrailBest, notifyXp, renderXpBar, setTrailBest, xpOnce } from '../progress.js'
import { state, hooks, render, sh, tx } from '../state.js'
import { Q } from './exercises.js'

const CHUNK = 10
const REVIEW_EVERY = 5

const cache = {}
export function levelPhases(lv) {
  if (cache[lv]) return cache[lv]
  const list = KANJI_BY_LEVEL[lv] || []
  const ph = []
  for (let i = 0, n = 0; i < list.length; i += CHUNK) {
    ph.push({ t: `Kanji ${i + 1}–${Math.min(i + CHUNK, list.length)}`, k: list.slice(i, i + CHUNK) })
    if (++n % REVIEW_EVERY === 0) {
      const from = Math.max(0, i + CHUNK - CHUNK * REVIEW_EVERY)
      ph.push({ t: `Revisão ${from + 1}–${i + CHUNK}`, tEn: `Review ${from + 1}–${i + CHUNK}`, k: list.slice(from, i + CHUNK), review: true })
    }
  }
  return (cache[lv] = ph)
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

export function ltQuestions(lv, i) {
  const P = levelPhases(lv)[i]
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

const key = (lv, i) => `${lv}:${i}`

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
  const cards = P.k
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
    <p class="sub" style="text-align:center">${P.review ? tx('Revise os kanji abaixo. O exercício sorteia 16 deles.', 'Review the kanji below. The exercise picks 16 of them.') : tx('Aprenda significado, leituras e traços. Depois vem o exercício.', 'Learn meaning, readings and strokes. Then comes the exercise.')}</p>
    <div class="klearn-grid">${cards}</div>
    <div class="duo-footer"><button type="button" class="duo-cta" onclick="ltGo('${lv}',${i})">${tx('COMEÇAR EXERCÍCIO', 'START EXERCISE')}</button></div>
  </div>`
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

/** Lista de fases do nível, agrupada em blocos de 10 fases. */
export function levelTrailView(lv, tabsHtml, srsHtml) {
  const ph = levelPhases(lv)
  const done = (i) => (getTrailBest(key(lv, i)) || 0) >= 70
  const doneN = ph.filter((_, i) => done(i)).length
  const next = ph.findIndex((_, i) => !done(i))
  const groups = []
  for (let g = 0; g < ph.length; g += 10) {
    const items = ph.slice(g, g + 10).map((p, j) => {
      const i = g + j
      const best = getTrailBest(key(lv, i))
      return `<button type="button" style="display:block;width:100%;text-align:left;margin:4px 0" onclick="ltStart('${lv}',${i})">${done(i) ? '⭐' : p.review ? '🔁' : '漢'} ${i + 1}. ${tx(p.t, p.tEn || p.t)} <small class="sub">${p.k.map((k) => k.c).join('').slice(0, 10)}${best != null ? ` · ${best}%` : ''}</small></button>`
    })
    const gDone = ph.slice(g, g + 10).filter((_, j) => done(g + j)).length
    const open = next >= g && next < g + 10
    groups.push(`<details ${open ? 'open' : ''}><summary><b>${tx('Fases', 'Stages')} ${g + 1}–${Math.min(g + 10, ph.length)}</b> <span class="sub">${gDone}/${Math.min(10, ph.length - g)} ★</span></summary>${items.join('')}</details>`)
  }
  const total = (KANJI_BY_LEVEL[lv] || []).length
  return `<div class="panel" style="text-align:left">
    <p style="margin:0 0 10px">${tabsHtml}</p>
    <b>${tx('Trilha', 'Path')} ${lv.toUpperCase()} · ${total} kanji</b>
    <p class="sub">${doneN}/${ph.length} ${tx('fases', 'stages')} ★ · ${tx('Cada fase: estudar 10 kanji (significado, 音/訓, traços) → exercício. Erros vão para a revisão espaçada.', 'Each stage: study 10 kanji (meaning, 音/訓, strokes) → exercise. Mistakes go to spaced review.')}</p>
    ${srsHtml}
    ${next >= 0 ? `<p style="margin:0 0 10px"><button type="button" onclick="ltStart('${lv}',${next})" style="background:var(--ac);color:#fff">▶ ${tx('Continuar fase', 'Continue stage')} ${next + 1}</button></p>` : `<p>🎉 ${tx('Trilha completa!', 'Path complete!')}</p>`}
    ${groups.join('')}
  </div>`
}
