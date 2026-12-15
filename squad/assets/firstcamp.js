// Anchors in percent of the 941 × 1672 painting. Keep the art and hit targets
// on one aspect-ratio plane even when a tall phone crops its sides.
import { TOWN_CAST, townCastTile } from './settlementart.js';

export function createFirstCamp(root, buildings, open, closePanels) {
  const plane = root.querySelector('.first-camp');
  const spots = [['hq', '작전본부', 38, 26], ['camp', '훈련·정비', 72, 43]];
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
    render(mates, dots) {
      pins[1].firstChild.classList.toggle('novel', !!dots.camp);
      const actors = plane.querySelector('.camp-actors');
      actors.replaceChildren();
      const anchors = [[54, 41], [60, 57], [48, 63]];
      mates.filter(townCastTile).slice(0, anchors.length).forEach((id, index) => {
        const [x, y, width, height] = townCastTile(id);
        const sprite = document.createElement('i');
        sprite.style.backgroundImage = 'url(' + TOWN_CAST + ')';
        sprite.style.backgroundPosition = (x / width * 50) + '% ' + (y / height * 50) + '%';
        sprite.style.left = anchors[index][0] + '%';
        sprite.style.top = anchors[index][1] + '%';
        actors.append(sprite);
      });
    },
  };
}
