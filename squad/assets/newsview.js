/* 마을 소식 목록: 알림 띠를 누르면 공통 안내 창에 쌓인 소식을 한 번에 보여 준다.
   읽기 전용이다. 이동과 확인 저장은 부르는 쪽(main.js)이 한다. */
import { newsLines } from './village.js';

/* 엔진 목적지(br.newsAction) → 지금 있는 마을 화면과 단추 글. 여기 없는 목적지는 읽기만 한다. */
export const NEWS_ROUTES = Object.freeze({
  mate: { opens: 'daily', label: '이야기' },
  quests: { opens: 'quests', label: '의뢰' },
  radio: { opens: 'pet', label: '파견' },
  lab: { opens: 'lab', label: '연구' },
});
/* 밤 행렬이나 파손으로 엔진이 마을로 돌려도(town) 그 화면은 열어 볼 수 있다. */
const HOME = { quest: 'quests', send: 'radio', lab: 'lab' };
const ICON = { quest: 'map', send: 'map', lab: 'lab', fest: 'gear', unlock: 'gear' };

/* 열 화면이 없고 판마다 쌓이는 소식은 종류마다 한 줄로 묶어 합계를 보여 준다. */
const FOLD = {
  fest: (list) => ({ title: list.length > 1 ? `마을 축제 ${list.length}번` : '마을 축제', desc: `부품 +${list.reduce((sum, n) => sum + n.parts, 0)}` }),
  mig: (list) => ({ title: '새 이주민', desc: `${list.reduce((sum, n) => sum + n.n, 0)}명이 마을에 왔어요` }),
};

/* 그 화면이 곧 도착지인 소식. 열어 보면 끝난 일이다. */
const SEEN_AT = { quest: 'scrQuests', send: 'scrPet', lab: 'scrLab' };
/** 이 화면을 열면 끝난 것으로 치고 지울 소식들. 인연 소식은 모닥불을 열기만 해서는 남고, 그 이야기를 봐야 지워진다(waiting: 아직 볼 이야기인지). */
export const newsSeenAt = (rows, screen, waiting = () => true) => rows
  .filter(({ news }) => news.k === 'bond' ? screen === 'scrSocial' && !waiting(news.id, news.lv) : SEEN_AT[news.k] === screen).map((x) => x.token);
/** 목록을 여는 것만으로 다 본 소식들. 갈 화면이 있는 소식은 거기 갈 때까지 남긴다. */
export const newsReadByList = (rows, feed) => {
  const kept = new Set(feed.filter((x) => x.route).map((x) => x.token));
  return rows.filter((x) => !kept.has(x.token)).map((x) => x.token);
};

/* 새 소식부터. 글이 없는 옛 소식은 뺀다(목록을 열면 함께 지워진다). */
export function newsFeed(rows, actionOf, canOpen) {
  const out = [], folded = {};
  for (const { token, news } of rows.slice().reverse()) {
    const lines = newsLines(news);
    if (!lines) continue;
    if (Object.hasOwn(FOLD, news.k)) {
      if (folded[news.k]) folded[news.k].list.push(news);
      else out.push(folded[news.k] = { token, kind: news.k, mate: null, route: null, list: [news] });
      continue;
    }
    const to = actionOf(token)?.destination;
    const target = NEWS_ROUTES[to === 'town' ? HOME[news.k] : to];
    const route = target && canOpen(target.opens) ? target : null;
    out.push({ token, kind: news.k, mate: news.k === 'bond' || news.k === 'send' ? news.id : null, ...lines, route });
  }
  for (const row of Object.values(folded)) Object.assign(row, FOLD[row.kind](row.list));
  return out.map(({ list, ...row }) => row);
}

const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
};
/** 마을 소식 목록 화면을 만든다. */
export function renderNewsList(feed, { faceEl, onOpen }) {
  const frame = el('div', 'ld-window ld-list news-list'), scroll = el('div', 'ssd-scroll');
  for (const item of feed) {
    const row = el(item.route ? 'button' : 'div', 'ssd-item' + (item.read ? ' is-read' : ''));
    if (item.route) { row.type = 'button'; row.addEventListener('click', () => onOpen(item)); }
    row.dataset.news = item.kind;
    const face = item.mate && faceEl(item.mate);
    const lead = el('span', face ? 'ssd-face' : 'ssd-icon ssd-icon-' + (ICON[item.kind] || 'crew'));
    lead.setAttribute('aria-hidden', 'true');
    if (face) lead.append(face);
    const body = el('span', 'ssd-gap');
    body.append(el('b', '', item.title));
    if (item.desc) body.append(el('small', '', item.desc));
    row.append(lead, body);
    if (item.route) row.append(el('span', 'ssd-end', item.route.label));
    scroll.append(row);
  }
  frame.append(scroll);
  return { frame, scroll };
}
