/**
 * Revisão espaçada (Leitner) dos erros. Chave própria `nh-srs`: não toca no progresso da trilha.
 * Item: { k, q, a, w, e, s, box, due }  — `w` = alternativas erradas.
 */
const KEY = 'nh-srs'
const DAY = 86400000
/** Intervalo após acertar estando na caixa N (dias). */
const INTERVALS = [1, 3, 7, 14, 30, 60]
const MAX_ITEMS = 600

function load() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]')
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}

function save(items) {
  try {
    localStorage.setItem(KEY, JSON.stringify(items))
  } catch {
    /* quota / private mode */
  }
}

export const srsKey = (q) => [q.q, q.a, q.s || ''].join('|')

/** Errou: entra (ou volta) na caixa 0, já disponível para revisar. */
export function srsAdd(q, now = Date.now()) {
  if (!q || q.q == null || q.a == null) return
  const items = load()
  const k = srsKey(q)
  const cur = items.find((x) => x.k === k)
  if (cur) {
    cur.box = 0
    cur.due = now
  } else {
    items.push({ k, q: q.q, a: q.a, w: (q.o || []).filter((o) => o !== q.a), e: q.e || '', s: q.s || '', box: 0, due: now })
    // Mantém os mais recentes se lotar.
    if (items.length > MAX_ITEMS) items.splice(0, items.length - MAX_ITEMS)
  }
  save(items)
}

/** Resultado de uma revisão: acerto sobe de caixa, erro volta para 0. */
export function srsGrade(k, ok, now = Date.now()) {
  const items = load()
  const cur = items.find((x) => x.k === k)
  if (!cur) return
  if (ok) {
    cur.due = now + INTERVALS[Math.min(cur.box, INTERVALS.length - 1)] * DAY
    cur.box = Math.min(cur.box + 1, INTERVALS.length - 1)
  } else {
    cur.box = 0
    cur.due = now
  }
  save(items)
}

export function srsDue(now = Date.now()) {
  return load().filter((x) => x.due <= now)
}

export function srsStats(now = Date.now()) {
  const items = load()
  return {
    due: items.filter((x) => x.due <= now).length,
    total: items.length,
    learned: items.filter((x) => x.box >= 3).length,
  }
}
