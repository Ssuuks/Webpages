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
/* Loading/migrating ownership is not a new acquisition. Keep valid receipts only. */
export function normalizeAcquisitions(raw, d) {
  const out = [], ids = new Set(), tokens = new Set();
  for (const x of Array.isArray(raw) ? raw : []) {
    if (!x || !owns(d, x.id) || ids.has(x.id) || !validToken(x.token) || tokens.has(x.token) || !SOURCES.has(x.source)) continue;
    ids.add(x.id); tokens.add(x.token);
    const acknowledged = x.acknowledged === true;
    out.push({ id: x.id, token: x.token, ...originOf(x.source, x), acknowledged, settled: acknowledged && x.settled === true });
  }
  return out;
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
  return { news: pairs.map(x => x.n), ids: pairs.map(x => x.id), seq };
}
function install(t, state) {
  t.news = state.news;
  if (state.ids.length) t.newsIds = state.ids; else delete t.newsIds;
  if (state.seq) t.newsSerial = state.seq; else delete t.newsSerial;
}
export function normalizeNews(t) { install(t, normalizedNews(t)); return t; }
/** 마을 소식을 더하고 오래된 것부터 한도에 맞춰 버린다. */
export function appendNews(t, list) {
  const state = normalizedNews(t);
  for (const n of list) { state.news.push(n); state.ids.push(++state.seq); }
  state.news = state.news.slice(-NEWS_MAX); state.ids = state.ids.slice(-NEWS_MAX);
  install(t, state);
}
export function takeNews(t, max) {
  const state = normalizedNews(t);
  const out = state.news.slice(0, max);
  state.news = state.news.slice(max); state.ids = state.ids.slice(max);
  install(t, state);
  return out;
}
/* Drop rows by position; the remaining rows keep their IDs and order. */
export function dropNews(t, positions) {
  const state = normalizedNews(t), gone = new Set(positions), stay = (_, i) => !gone.has(i);
  state.news = state.news.filter(stay); state.ids = state.ids.filter(stay);
  install(t, state);
}
/* Every unread row, oldest first. Read-only. */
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
