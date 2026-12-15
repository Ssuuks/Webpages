// Test Lab only. Reuse V1 sprites, camera and product controls.
import { createVDMap } from '../assets/vd04map.js';

const plane = document.querySelector('.first-camp');
const pins = plane.querySelectorAll('.camp-pin');
const close = new URLSearchParams(location.search).get('map') === 'vd04-close';
const host = document.createElement('div');
host.style.cssText = close
  ? 'position:absolute;width:128%;height:128%;left:-8%;top:-20%'
  : 'position:absolute;inset:0';
plane.style.overflow = 'hidden';
plane.prepend(host);
plane.style.width = 'min(100%, 56.25dvh)';
plane.style.setProperty('--art', 'none');
for (const light of plane.querySelectorAll('.camp-workshop,.camp-light')) light.style.display = 'none';

// Center each label above its roof. Keep the tap area over the building.
const roofs = [[669, 1131], [381, 1067]];
const map = createVDMap(host, {
  onFrame({ left, top, scale }) {
    roofs.forEach(([x, y], i) => {
      const button = pins[i];
      const px = host.offsetLeft + (x - left) * scale;
      button.style.left = Math.max(57, px) + 'px';
      button.style.top = host.offsetTop + (y - top) * scale - 32 + 'px';
      button.style.width = '108px';
      button.style.height = Math.max(76, 32 + scale * 124) + 'px';
    });
  }
});
await map.setStage(1);
