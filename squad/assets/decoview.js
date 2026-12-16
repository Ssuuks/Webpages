/* 꾸미기 · 생활 시설 · 상점 화면(7-U1) — 셈은 deco.js, 저장은 엔진 함수에 맡긴다. */
import { BUILDINGS } from './town.js';
import { decoInfo, joyInfo } from './deco.js';
import { decoRaster } from './pix/townprops.js';

const el = (tag, cls, text) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
};
const num = (n) => Math.max(0, n | 0).toLocaleString('ko');

export function createDecoView(ctx) {
  const $ = (id) => document.getElementById(id);
  const targets = [...BUILDINGS.map(({ id, name }) => ({ id, name })), { id: 'plaza', name: '광장' }];
  let target = 'plaza';
  let selected = '';
  let pending = false;
  // One UI action at a time. The M05 command remains the sole authority;
  // render the committed projection again even when the command is rejected.
  async function submit(command, onSuccess) {
    if (pending) return;
    pending = true;
    try {
      render();
      const result = await ctx.village(command);
      if (result.ok) onSuccess();
      else if (!result.storage) {
        ctx.sfx.deny();
        ctx.toast(result.why || '처리하지 못했어요. 상태를 확인하고 다시 시도하세요.');
      }
    } catch (error) {
      console.warn('deco command failed', error);
      ctx.sfx.deny();
      ctx.toast('처리하지 못했어요. 상태를 확인하고 다시 시도하세요.');
    } finally {
      pending = false;
      render();
    }
  }
  const previews = new Map();
  function preview(id) {
    if (!previews.has(id)) {
      const rr = decoRaster(id);
      previews.set(id, rr || null);
    }
    const rr = previews.get(id), box = el('span', 'deco-preview');
    box.setAttribute('aria-hidden', 'true');
    if (!rr) return box;
    const canvas = document.createElement('canvas');
    canvas.width = rr.w; canvas.height = rr.h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return box;
    for (let y=0;y<rr.h;y++) for (let x=0;x<rr.w;x++) {
      const color=rr.get(x,y);
      if (color) { ctx.fillStyle=color; ctx.fillRect(x,y,1,1); }
    }
    const k=Math.min(32/rr.w,32/rr.h);
    canvas.style.width=(rr.w*k)+'px'; canvas.style.height=(rr.h*k)+'px';
    box.append(canvas); return box;
  }

  function chooseTab(shop) {
    $('decoPlacePanel').hidden = shop;
    $('decoShopPanel').hidden = !shop;
    $('decoPlaceTab').setAttribute('aria-pressed', String(!shop));
    $('decoShopTab').setAttribute('aria-pressed', String(shop));
  }

  function render() {
    const d = ctx.data();
    const info = decoInfo(d), joy = joyInfo(d);
    $('decoJoy').textContent = '만족도 · ' + joy.name;
    $('decoJoyDetail').textContent = '만족도 점수 ' + num(joy.score) + ' · 캠페인 코인 +' + joy.coin + '% · 보유 ' + num(d.coins) + '코인';
    const lives = $('decoLife');
    lives.replaceChildren();
    for (const shop of joy.shops.filter((x) => x.lv > 0 || x.scar)) {
      lives.append(el('span', 'deco-life' + (shop.scar ? ' damaged' : ''), shop.name + ' · ' + (shop.scar ? '복구 필요' : shop.lv + '단계')));
    }
    lives.hidden = lives.childElementCount === 0;

    const targetList = $('decoTargets');
    targetList.replaceChildren();
    const openTargets = targets.filter((item) => (info.slots[item.id] || 0) > 0);
    if (!openTargets.some((item) => item.id === target)) { target = openTargets[0]?.id || 'plaza'; selected = ''; }
    for (const item of openTargets) {
      const button = el('button', 'btn small deco-target' + (target === item.id ? ' selected' : ''), item.name);
      button.type = 'button';
      button.disabled = pending;
      button.setAttribute('aria-pressed', String(target === item.id));
      button.addEventListener('click', () => { target = item.id; selected = ''; render(); });
      targetList.append(button);
    }

    const current = openTargets.find((x) => x.id === target) || targets.find((x) => x.id === 'plaza');
    $('decoPlaceTitle').textContent = current.name + ' · ' + (info.place[target] || []).length + '/' + (info.slots[target] || 0) + '칸';
    const slots = $('decoSlots');
    slots.replaceChildren();
    const placed = info.place[target] || [];
    const emptyN = Math.max(0, (info.slots[target] || 0) - placed.length);
    const itemById = new Map(info.owned.map((x) => [x.id, x]));
    const rawPlaced = (d.town && d.town.place && d.town.place[target]) || [];
    let rawStart = 0;
    placed.forEach((id) => {
      const item = itemById.get(id);
      let rawIndex = rawPlaced.indexOf(id, rawStart);
      if (rawIndex < 0) rawIndex = rawPlaced.indexOf(id);
      rawStart = rawIndex + 1;
      const button = el('button', 'deco-slot occupied', item ? item.name + ' · 빼기' : '꾸미기 · 빼기');
      button.type = 'button';
      button.disabled = pending;
      button.setAttribute('aria-label', (item ? item.name : '꾸미기') + ' 칸에서 빼기');
      button.prepend(preview(id));
      button.addEventListener('click', () => {
        void submit({ type: 'unplace-decor', building: target, index: rawIndex, expectedId: id }, () => {
          selected = '';
          ctx.sfx.click();
        });
      });
      slots.append(button);
    });
    for (let i = 0; i < emptyN; i++) {
      const free = selected && itemById.get(selected);
      const available = free ? Math.max(0, free.n - free.placed) : 0;
      const button = el('button', 'deco-slot empty', free && available ? free.name + ' 놓기' : '빈 칸');
      button.type = 'button';
      button.disabled = pending || !free || available <= 0;
      button.addEventListener('click', () => {
        void submit({ type: 'place-decor', building: target, id: selected }, () => {
          selected = '';
          ctx.sfx.click();
        });
      });
      slots.append(button);
    }
    if (!slots.childElementCount) slots.append(el('p', 'muted', '아직 놓을 칸이 없어요. 마을 단계가 오르면 칸이 열려요.'));

    const inventory = $('decoInventory');
    inventory.replaceChildren();
    for (const item of info.owned) {
      const available = Math.max(0, item.n - item.placed);
      const button = el('button', 'deco-item' + (selected === item.id ? ' selected' : ''));
      button.type = 'button';
      button.disabled = pending || available <= 0;
      button.setAttribute('aria-pressed', String(selected === item.id));
      const copy=el('span','deco-preview-copy');
      copy.append(el('b', '', item.name), el('small', '', item.from + ' · 가진 ' + item.n + ' · 놓음 ' + item.placed + ' · 남음 ' + available));
      button.append(preview(item.id),copy);
      button.addEventListener('click', () => { selected = selected === item.id ? '' : item.id; render(); });
      inventory.append(button);
    }
    if (!inventory.childElementCount) inventory.append(el('p', 'muted', '아직 가진 꾸미기가 없어요. 진행하거나 파견으로 모아 보세요.'));

    const shop = info.shop;
    const why = $('decoShopWhy');
    why.textContent = shop.why || '';
    why.hidden = !shop.why;
    const shopList = $('decoShopItems');
    shopList.replaceChildren();
    for (const item of shop.items) {
      const row = el('article', 'deco-shop-item');
      const detail = el('div');
      detail.append(el('b', '', item.name), el('small', '', num(item.price) + '코인 · ' + item.n + '/' + item.max + '개'));
      const unavailable = !shop.open || !!shop.why;
      const short = d.coins < item.price;
      const button = el('button', 'btn small', item.n >= item.max ? '다 샀어요' : unavailable ? '구매 불가' : short ? '코인 부족' : '사기');
      button.type = 'button';
      button.disabled = pending || unavailable || item.n >= item.max || short;
      button.addEventListener('click', () => {
        /* 재고(가진 개수)를 함께 보내 두 번 눌러도 한 번만 산다 */
        void submit({ type: 'buy-decor', id: item.id, expectedCount: item.n }, () => {
          ctx.sfx.buy(); ctx.toast(item.name + '을 샀어요');
        });
      });
      row.append(preview(item.id), detail, button);
      shopList.append(row);
    }
  }

  $('decoPlaceTab').addEventListener('click', () => chooseTab(false));
  $('decoShopTab').addEventListener('click', () => chooseTab(true));
  return {
    open() { ctx.sfx.click(); selected = ''; chooseTab(false); render(); ctx.open('deco', 'scrDeco'); $('decoBody').scrollTop = 0; },
  };
}
