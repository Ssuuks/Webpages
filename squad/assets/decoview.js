/* 생활 시설 · 수집 보상 — 오브젝트 배치 UI 폐지. 기존 자동 성장과 수집 경제만 표시한다. */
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

  function render() {
    const d = ctx.data();
    const info = decoInfo(d), joy = joyInfo(d);
    $('decoJoy').textContent = '만족도 · ' + joy.name;
    $('decoJoyDetail').textContent = '만족도 점수 ' + num(joy.score) + ' · 캠페인 코인 +' + joy.coin + '% · 보유 ' + num(d.coins) + '코인';
    const lives = $('decoLife');
    lives.replaceChildren();
    for (const shop of joy.shops.filter((x) => x.lv > 0 || x.scar)) {
      lives.append(el('span', 'deco-life' + (shop.scar ? ' damaged' : ''), shop.name + ' · ' + (shop.scar ? '수리 필요' : shop.lv + '단계')));
    }
    lives.hidden = lives.childElementCount === 0;

    const inventory = $('decoInventory');
    inventory.replaceChildren();
    for (const item of info.owned) {
      const row = el('article', 'deco-shop-item');
      const copy = el('span', 'deco-preview-copy');
      copy.append(el('b', '', item.name), el('small', '', item.from + ' · 수집 ' + item.n));
      row.append(preview(item.id), copy);
      inventory.append(row);
    }
    if (!inventory.childElementCount) inventory.append(el('p', 'muted', '아직 수집한 보상이 없어요. 진행하거나 파견으로 획득할 수 있어요.'));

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

  return {
    open() { ctx.sfx.click(); render(); ctx.open('deco', 'scrDeco'); $('decoBody').scrollTop = 0; },
  };
}
