/* 알림 점 한곳. 무엇을 하면 되는지(kind)와 거기까지 가는 길(path)을 지금 저장에서 셈한다. 새 저장 칸은 없다.
   화면은 path의 앞부분만 물어 아래 줄 → 탭 → 동료 이름 → 항목까지 같은 점을 이어 붙인다.
   점은 화면에 들어갔다고 꺼지지 않고, 그 일을 마치면 이 셈에서 빠져 저절로 꺼진다.
   kind: event = 주요 소식(둥근 점) · growth = 레벨업·강화처럼 재화로 할 수 있는 일(초록 화살표). 둘이 겹치면 event가 보인다. */
import { heroCost, finCost, LEAD_IDS, CALL, STAR_MAX, STAR_SIG, resCost } from './roster.js';
import { callOpen, capStage, upgLv, upgMaxAt, upgCost, finOpenFor, finLv, heroLvOf } from './store.js';
import { upgState, heroLimitOf } from './town.js';
import { canLead } from './mates.js';
import { campInfo } from './bond.js';
import { labInfo } from './lab.js';
import { newsRows } from './brstate.js';
import { canStrengthen } from './defense.js';

/* 갈 화면이 있는 소식. 그 화면을 열어 볼 때까지 남는다(newsview.newsSeenAt) */
const NEWS_PATH = { quest: ['operations', 'quests'], send: ['operations', 'pet'], lab: ['training', 'lab'] };
const alert = (kind, ...path) => ({ kind, path });

/** 이 강화를 지금 코인으로 올릴 수 있는지 본다(최종 강화 포함). */
export function canUpgrade(d, id) {
  if (finOpenFor(d, id) && upgLv(d, id) >= upgMaxAt(capStage(d))) return d.coins >= finCost(finLv(d, id));
  const st = upgState(d, id);
  return st.canBuy && d.coins >= upgCost(st.lv);
}
const canRaise = (d, id, cap) => canLead(d, id) && heroLvOf(d, id) < cap && d.coins >= heroCost(heroLvOf(d, id));
const canCall = (d) => (d.parts | 0) >= CALL.parts || !!(d.call && d.call.pick > 0)
  || Object.values(d.mates || {}).some((m) => (m.sig | 0) >= (m.star < STAR_MAX ? STAR_SIG[m.star - 1] : resCost(m.res | 0)));

/** 마을 메뉴의 알림. 출격 준비에서 하는 부대 강화·탄종·지원 자리는 넣지 않는다(prepAlerts).
    flags는 townFlags에 bonds([{id,lv}] 열렸지만 아직 안 본 인연 이야기)를 더한 것. */
export function villageAlerts(d, flags = {}) {
  if (!flags.settled) return [];
  const out = [], camp = campInfo(d), cap = heroLimitOf(d).cap;
  if (flags.guardOpen && flags.guardDot) out.push(alert('event', 'operations', 'guard'));
  if (flags.guardOpen && canStrengthen(d)) out.push(alert('growth', 'operations', 'guard'));
  for (const kind of new Set(newsRows(d).map((x) => x.news.k))) if (NEWS_PATH[kind]) out.push(alert('event', ...NEWS_PATH[kind]));
  if (callOpen(d) && canCall(d)) out.push(alert('growth', 'operations', 'pet'));
  if (flags.newHero) out.push(alert('event', 'training', 'hero'));
  if (labInfo(d).rows.some((r) => r.can && !r.pick)) out.push(alert('event', 'training', 'lab'));
  if (camp.due) out.push(alert('event', 'social', 'daily', camp.id, 'talk', 'camp'));
  for (const { id, lv } of flags.bonds || []) out.push(alert('event', 'social', 'daily', id, 'talk', 'bond:' + lv));
  for (const id of LEAD_IDS) if (canRaise(d, id, cap)) out.push(alert('growth', 'social', 'daily', id, 'grow'));
  return out;
}

/** 출격 준비의 알림: 강화 버튼과 출격 정비 창. rows는 새로 열린 것(br.prepNews)이다. */
export function prepAlerts(d, rows = []) {
  const out = ['start', 'fire', 'coin'].filter((id) => canUpgrade(d, id)).map((id) => alert('growth', 'upgrade', id));
  for (const x of rows) out.push(x.section === 'cardUpg' ? alert('event', 'upgrade', x.id) : alert('event', 'loadout', x.section, x.id));
  return out;
}

/** 이 자리(path)와 그 아래에 있는 알림의 종류. 없으면 ''. */
export function alertAt(alerts, ...path) {
  const under = alerts.filter((x) => path.every((step, i) => x.path[i] === step));
  return under.some((x) => x.kind === 'event') ? 'event' : under.length ? 'growth' : '';
}

export const ALERT_LABEL = Object.freeze({ event: '새 소식', growth: '레벨업·강화 가능' });
/* 버튼 이름 옆에 표시를 하나 붙인다. 그림은 ssd7.css의 .alert-mark, 화면 낭독기에는 글로 읽힌다. */
export function markAlert(host, kind) {
  host.querySelector(':scope > .alert-mark')?.remove();
  if (!kind) return host;
  const mark = document.createElement('i');
  mark.className = 'alert-mark';
  mark.dataset.alert = kind;
  mark.setAttribute('role', 'img');
  mark.setAttribute('aria-label', ALERT_LABEL[kind]);
  host.append(mark);
  return host;
}
/** 화면에 있는 마을 메뉴(기능군 탭 · 아래 줄)의 점을 지금 셈으로 고쳐 쓴다. 버튼은 그대로 두어 초점과 누름이 끊기지 않는다. */
export function paintMenuAlerts(root, group, alerts) {
  for (const tab of root.querySelectorAll('[data-village-tab]')) markAlert(tab, alertAt(alerts, group, tab.dataset.villageTab));
  for (const item of root.querySelectorAll('[data-nav-group]')) markAlert(item, alertAt(alerts, item.dataset.navGroup));
}
