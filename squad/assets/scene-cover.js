/* 화면 가림막(공통 로딩): 화면이 바뀌는 동안 뒤에 깔린 전투 캔버스나 앞 화면이 비치지 않게 한 겹으로 덮고,
   다음 화면의 그림이 준비되면 걷는다. 표시 전용 — 저장·명령·판 진행을 모른다.
   - hold(): 덮고, 돌려준 함수를 부르면 놓는다. 겹쳐 잡을 수 있고 마지막 하나가 놓여야 걷힌다.
     놓은 뒤 두 프레임을 기다리므로, 이어지는 화면이 바로 다시 잡으면 틈이 생기지 않는다.
   - after(ms): 그 안에 끝나면 덮지 않는다(이미 준비된 전환은 그대로). 이미 덮여 있으면 바로 이어 잡는다.
   - cap(ms): 그림이 끝내 안 와도 화면을 붙잡지 않는다. */
export const COVER_HINT = 350, COVER_CAP = 8000, COVER_FADE = 160;

const twoFrames = (fn) => requestAnimationFrame(() => requestAnimationFrame(fn));

/** 화면이 바뀌는 동안 그림이 준비될 때까지 덮는 가림막을 만든다. */
export function createSceneCover(el, { frame = twoFrames, still = () => false } = {}) {
  const note = el.querySelector('[role="status"]');
  const shown = new Set();
  let turn = 0, hint = 0, fade = null;
  const open = () => !el.hidden && !el.classList.contains('leaving');

  function cover(label) {
    turn++;
    if (fade) { fade.onfinish = null; fade.cancel(); fade = null; }
    el.classList.remove('leaving');
    if (el.hidden) {
      el.hidden = false;
      el.classList.remove('waiting');
      clearTimeout(hint);
      hint = setTimeout(() => el.classList.add('waiting'), COVER_HINT);
    }
    if (label && note) note.textContent = label;
  }
  function gone() {
    clearTimeout(hint);
    fade = null;
    el.hidden = true;
    el.classList.remove('leaving', 'waiting');
  }
  function settle() {
    if (shown.size || el.hidden) return;
    const mine = ++turn;
    frame(() => {
      if (mine !== turn || shown.size) return;
      el.classList.add('leaving');   // 걷히는 동안에는 아래 화면을 바로 누를 수 있다
      fade = still() ? null : el.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: COVER_FADE, easing: 'ease-out' }) ?? null;
      if (fade) fade.onfinish = gone; else gone();
    });
  }
  function hold({ label = '불러오는 중…', after = 0, cap = COVER_CAP } = {}) {
    const key = {};
    let done = false, late = 0;
    const show = () => { shown.add(key); cover(label); };
    if (after > 0 && !open()) late = setTimeout(show, after); else show();
    const limit = setTimeout(release, cap);
    function release() {
      if (done) return;
      done = true;
      clearTimeout(late); clearTimeout(limit);
      if (shown.delete(key)) settle();
    }
    return release;
  }
  /* 준비가 끝나거나 cap이 지나면 걷는다. 돌려주는 약속은 실패하지 않는다: 준비됨 true · 시간 초과/실패 false */
  function during(task, { cap = COVER_CAP, ...opt } = {}) {
    const release = hold({ ...opt, cap });
    let limit;
    return Promise.race([
      Promise.resolve(task).then(() => true, () => false),
      new Promise((resolve) => { limit = setTimeout(resolve, cap, false); }),
    ]).then((ok) => { clearTimeout(limit); release(); return ok; });
  }
  return { hold, during, get open() { return open(); } };
}

/* 지금 보이는 요소가 실제로 쓰는 그림 주소(배경·테두리·마스크·img). 화면별 목록을 따로 두지 않는다. all: 아직 숨은 화면을 미리 받을 때 */
export function screenImages(root, { all = false } = {}) {
  const urls = new Set();
  const take = (value) => { for (const m of String(value || '').matchAll(/url\(["']?([^"')]+)["']?\)/g)) if (!/^(data|blob):|^#/.test(m[1])) urls.add(m[1]); };
  if (typeof getComputedStyle !== 'function') return [];
  for (const el of [root, ...root.querySelectorAll('*')]) {
    if (!all && !el.getClientRects?.().length) continue;
    for (const pseudo of [null, '::before', '::after']) {
      const s = getComputedStyle(el, pseudo);
      if (!s || (pseudo && (s.content === 'none' || s.content === 'normal'))) continue;
      take(s.backgroundImage); take(s.borderImageSource); take(s.maskImage || s.webkitMaskImage);
    }
    if (el.tagName === 'IMG' && el.src && !/^(data|blob):/.test(el.src)) urls.add(el.src);
  }
  return [...urls];
}
