// Anchors in percent of the 941 × 1672 painting. Keep the art and hit targets
// on one aspect-ratio plane even when a tall phone crops its sides.

export function createFirstCamp(root, buildings, open, closePanels) {
  const plane = root.querySelector('.first-camp');
  const spots = [['hq', '작전본부', 38, 25], ['camp', '훈련·정비', 71, 42]];
  const pins = spots.map(([id, title, x, y]) => {
    const b = buildings.find(item => item.id === id);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'camp-pin';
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
    render(dots) {
      pins[1].firstChild.classList.toggle('novel', !!dots.camp);
    },
  };
}
