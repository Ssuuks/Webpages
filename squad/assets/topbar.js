/* 전 화면 공통 상단 한 줄: 뒤로 · 화면 이름 · 자원(코인 · 부품 · 별).
   화면마다 따로 만들지 않는다. 뒤로 단추는 그 화면의 기존 [data-back]을 옮겨 와 명령과 목적지를 그대로 쓴다. */
const RESOURCES = [['coins', '코인'], ['parts', '부품'], ['stars', '별']];
/* 자원을 쓰지 않는 화면은 뒤로와 이름만 둔다. */
const NO_WALLET = new Set(['scrSet', 'scrBackup', 'scrNotes']);
const HEAD = ['h2', '.field-head', '.defense-head', '.log-head'].map((x) => ':scope > ' + x).join(',');

/** 모든 화면이 함께 쓰는 위쪽 줄(뒤로 · 제목 · 자원)을 만든다. */
export function createTopbar({ amounts, format }) {
  let wallet = null;   // 지금 보이는 화면의 자원 칸
  const make = (tag, cls) => { const node = document.createElement(tag); node.className = cls; return node; };
  function build(sheet, resources) {
    const bar = make('header', 'ssd-topbar'), title = make('b', 'ssd-topbar-title');
    title.setAttribute('aria-hidden', 'true');   // 읽어 주는 제목은 화면의 기존 h2
    const back = sheet.querySelector('[data-back]');
    if (back) bar.append(back);
    bar.append(title);
    if (resources) {
      const box = make('div', 'ssd-wallet');
      for (const [key] of RESOURCES) {
        const button = make('button', '');
        button.type = 'button'; button.dataset.resource = key;
        button.setAttribute('aria-controls', 'resourceHint'); button.setAttribute('aria-expanded', 'false');
        const icon = make('i', 'hud-art hud-' + key);
        icon.setAttribute('aria-hidden', 'true');
        button.append(icon, document.createElement('b'));
        box.append(button);
      }
      bar.append(box);
    }
    sheet.querySelector(HEAD)?.classList.add('ssd-sr');
    return bar;
  }
  function refresh() {
    if (!wallet) return;
    fill(false);
    const title = wallet.previousElementSibling;
    if (title.scrollWidth > title.clientWidth) fill(true);   // 이름은 자르지 않는다
  }
  function fill(tight) {
    const now = amounts();
    for (const [key, name] of RESOURCES) {
      const button = wallet.querySelector(`[data-resource="${key}"]`), n = now[key];
      button.hidden = n == null;   // 아직 나오지 않은 자원
      if (n == null) continue;
      button.querySelector('b').textContent = format(n, tight);
      button.setAttribute('aria-label', `${name} ${n} 설명`);
    }
  }
  return {
    refresh,
    /* name: 마을 기능군 이름. 없으면 화면 제목(h2)을 쓴다. */
    mount(screen, name = '') {
      const sheet = screen.querySelector(':scope > .sheet');
      let bar = sheet.querySelector(':scope > .ssd-topbar');
      if (!bar) bar = build(sheet, !NO_WALLET.has(screen.id));
      if (sheet.firstElementChild !== bar) sheet.prepend(bar);
      bar.querySelector('.ssd-topbar-title').textContent = name || screen.dataset.title || sheet.querySelector('h2').textContent.trim();
      wallet = bar.querySelector('.ssd-wallet');
      refresh();
    },
    leave() { wallet = null; },
  };
}
