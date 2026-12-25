/* BR5/6 save-only metadata. No SIM input, economy, or story state. */
import { MATE_IDS } from './roster.js';

const SOURCES = new Set(['progress', 'call', 'pick', 'signal', 'boss']);
const owns = (d, id) => MATE_IDS.includes(id) && !!d.mates?.[id];
let serial = 0;
const unique = () => globalThis.crypto?.randomUUID?.() || (Date.now().toString(36) + '-' + (++serial).toString(36));
const validToken = (x) => typeof x === 'string' && x.length > 0 && x.length <= 160;
const integer = (x) => Number.isSafeInteger(x) && x >= 0 ? x : 0;
function originOf(source, origin) {
  const x = { source };
  if (source === 'progress') {
    if (validToken(origin?.runId)) x.runId = origin.runId;
    if (integer(origin?.cycle)) x.cycle = origin.cycle;
    if (integer(origin?.L)) x.L = origin.L;
  }
  return x;
}
/* Called only at a real new ownership mutation, in the same save transaction. */
export function recordAcquisition(d, id, source, origin = {}) {
  if (!owns(d, id) || !SOURCES.has(source)) return null;
  if (!Array.isArray(d.acquisitions)) d.acquisitions = [];
  if (d.acquisitions.some(x => x.id === id)) return null;
  const receipt = { id, token: 'acq:' + id + ':' + unique(), ...originOf(source, origin), acknowledged: false, settled: false };
  d.acquisitions.push(receipt);
  return { ...receipt };
}
/** 가지고 있는 동료의 합류 기록을 복사해 돌려준다. */
export function acquisitions(d) {
  return (Array.isArray(d.acquisitions) ? d.acquisitions : []).filter(x => owns(d, x.id)).map(x => ({ ...x }));
}
/** 아직 확인하지 않은 합류 기록. */
export const pendingAcquisitions = d => acquisitions(d).filter(x => !x.acknowledged);
/** 합류는 확인했고 마을 정착 확인이 남은 기록. */
export const pendingSettlements = d => acquisitions(d).filter(x => x.acknowledged && !x.settled);
function exact(d, token) {
  return validToken(token) && Array.isArray(d.acquisitions) ? d.acquisitions.find(x => x.token === token && owns(d, x.id)) : null;
}
/** 합류 기록을 확인한 것으로 표시한다. */
export function acknowledgeAcquisition(d, token) {
  const x = exact(d, token);
  if (!x) return { ok: false, changed: false, why: 'stale' };
  if (x.acknowledged) return { ok: true, changed: false, id: x.id };
  x.acknowledged = true;
  return { ok: true, changed: true, id: x.id };
}
/** 마을 정착을 확인한 것으로 표시한다(합류 확인이 먼저). */
export function acknowledgeSettlement(d, token) {
  const x = exact(d, token);
  if (!x || !x.acknowledged) return { ok: false, changed: false, why: 'stale' };
  if (x.settled) return { ok: true, changed: false, id: x.id };
  x.settled = true;
  return { ok: true, changed: true, id: x.id };
}

/* Sidecar IDs preserve the original town.news payload/ordering. Monotonic in
   this save timeline; deterministic migration of legacy FIFO, never consume on read.
   Restore intentionally restores the FIFO identity at the backup point. */
export const NEWS_MAX = 16;
/* 알림함: 아직 할 일이 남은 소식(news) + 끝난 소식(newsLog). 합쳐서 이만큼만 남기고 오래된 것부터 버린다. */
export const INBOX_MAX = 20;
/* 없앤 기능의 소식(꾸미기)은 이미 쌓인 저장에서도 읽는 순간 빠진다. */
const RETIRED_NEWS = new Set(['deco']);
/** 마을 소식 목록을 정리한다(잘못된 것과 없앤 종류는 빼고 번호를 맞춘다). */
export function normalizedNews(t) {
  const raw = Array.isArray(t.news) ? t.news : [];
  const old = Array.isArray(t.newsIds) && t.newsIds.length === raw.length ? t.newsIds : [];
  let seq = integer(t.newsSerial);
  for (const id of old) seq = Math.max(seq, integer(id));
  const pairs = raw.map((n, i) => ({ n, id: integer(old[i]) })).filter(x => x.n && typeof x.n === 'object' && typeof x.n.k === 'string' && !RETIRED_NEWS.has(x.n.k)).slice(-NEWS_MAX);
  const used = new Set();
  // Recover invalid sidecar deterministically, without reusing live IDs.
  for (const x of pairs) {
    if (!x.id || used.has(x.id)) x.id = ++seq;
    used.add(x.id);
  }
  const log = [];
  for (const x of Array.isArray(t.newsLog) ? t.newsLog : []) {
    const id = integer(x?.id);
    if (!id || used.has(id) || !x.n || typeof x.n.k !== 'string' || RETIRED_NEWS.has(x.n.k)) continue;
    used.add(id); seq = Math.max(seq, id); log.push({ id, n: x.n });
  }
  const seen = (Array.isArray(t.newsSeen) ? t.newsSeen : []).map(integer).filter(id => used.has(id));
  return { news: pairs.map(x => x.n), ids: pairs.map(x => x.id), seq, log, seen };
}
function install(t, state) {
  t.news = state.news;
  if (state.ids.length) t.newsIds = state.ids; else delete t.newsIds;
  if (state.seq) t.newsSerial = state.seq; else delete t.newsSerial;
  const room = Math.max(0, INBOX_MAX - state.news.length);
  const log = room ? state.log.sort((a, b) => a.id - b.id).slice(-room) : [];
  const kept = new Set([...state.ids, ...log.map(x => x.id)]);
  const seen = [...new Set(state.seen)].filter(id => kept.has(id));
  if (log.length) t.newsLog = log; else delete t.newsLog;
  if (seen.length) t.newsSeen = seen; else delete t.newsSeen;
}
/** 마을 소식을 더하고 오래된 것부터 한도에 맞춰 버린다. */
export function appendNews(t, list) {
  const state = normalizedNews(t);
  for (const n of list) { state.news.push(n); state.ids.push(++state.seq); }
  const over = Math.max(0, state.news.length - NEWS_MAX);
  state.news.splice(0, over).forEach((n, i) => state.log.push({ id: state.ids[i], n }));
  state.ids.splice(0, over);
  install(t, state);
}
/* Drop rows by position; the remaining rows keep their IDs and order. */
export function dropNews(t, positions) {
  const state = normalizedNews(t), gone = new Set(positions), stay = (_, i) => !gone.has(i);
  // 지우는 것은 '끝남'이다: 알림함에는 본 것(회색)으로 남는다.
  state.news.forEach((n, i) => { if (gone.has(i)) { state.log.push({ id: state.ids[i], n }); state.seen.push(state.ids[i]); } });
  state.news = state.news.filter(stay); state.ids = state.ids.filter(stay);
  install(t, state);
}
/** 알림함 전체(새 것부터). unread: 아직 목록에서 보지 않은 것. */
export function inboxRows(d) {
  const { news, ids, log, seen } = normalizedNews(d.town || {}), read = new Set(seen);
  return [...news.map((n, i) => ({ id: ids[i], n, done: false })), ...log.map(x => ({ ...x, done: true }))]
    .sort((a, b) => b.id - a.id)
    .map(x => ({ id: x.id, news: structuredClone(x.n), done: x.done, unread: !read.has(x.id) }));
}
/** 목록에서 본 것으로 표시한다(지우지 않는다). */
export function seeNews(t, list) {
  const state = normalizedNews(t);
  state.seen.push(...list.map(integer));
  install(t, state);
}
/** 창으로 이미 보여 준 안내를 알림함에 남긴다(본 것으로). 같은 안내는 한 번만. */
export function logNews(t, list) {
  const state = normalizedNews(t);
  for (const n of list) {
    if (state.log.some(x => x.n.k === n.k && x.n.id === n.id)) continue;
    state.log.push({ id: ++state.seq, n }); state.seen.push(state.seq);
  }
  install(t, state);
}
/* Every pending row, oldest first. Read-only. */
export function newsRows(d) {
  const { news, ids } = normalizedNews(d.town || {});
  // Include the actual payload in the opaque identity, not just the ordinal.
  return news.map((n, i) => ({ token: 'news:' + ids[i] + ':' + JSON.stringify(n), news: structuredClone(n) }));
}
/** 맨 앞 소식 하나와 남은 소식 수(없으면 null). */
export function newsHead(d) {
  const rows = newsRows(d);
  return rows.length ? { ...rows[0], remaining: rows.length - 1 } : null;
}
