// Anchors in percent of the 711 × 1536 painting. Keep the art and hit targets
// on one aspect-ratio plane even when a tall phone crops its sides.

export function createFirstCamp(root, buildings, open, closePanels) {
  const plane = root.querySelector('.first-camp');
  const spots = [['hq', '작전본부', 71, 41], ['camp', '훈련·정비', 38, 62]];
  const pins = spots.map(([id, title, x, y]) => {
    const b = buildings.find(item => item.id === id);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'camp-pin';
    button.dataset.campId = id;
    button.style.left = x + '%';
    button.style.top = y + '%';
    const label = document.createElement('span');
    label.textContent = title;
    button.append(label);
    button.addEventListener('click', () => open({ ...b, only: '' }));
    plane.append(button);
    return button;
  });
  plane.addEventListener('pointerdown', closePanels);
  const reply = plane.querySelector('output');
  let timer;
  return {
    say(text) {
      reply.textContent = text;
      clearTimeout(timer);
      timer = setTimeout(() => { reply.textContent = ''; }, 5000);
    },
    render(dots, upgrades, low) {
      plane.classList.toggle('low', !!low);
      const levels = upgrades.map(({name, lv}) => name + ' ' + lv + '단계').join(' · ');
      const workshop = plane.querySelector('.camp-workshop');
      workshop.hidden = !upgrades.some(({lv}) => lv > 0);
      pins[1].title = levels;
      pins[1].setAttribute('aria-label', spots[1][1] + ' · ' + levels + (dots.camp ? ' · 새 소식' : ''));
      pins[1].firstChild.classList.toggle('novel', !!dots.camp);
    },
  };
}
