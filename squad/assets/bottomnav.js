/* 전 화면 공통 하단 네 칸: 마을 · 작전본부 · 훈련소 · 모닥불.
   마을 홈과 기능군 화면이 같은 마크업 · 같은 CSS(.village-groups)를 써서 크기와 위치가 같다(상단 topbar.js와 같은 방식). */
import { markAlert } from './alerts.js';
/* alertOf(group): 그 기능군에 남은 알림 종류. 지금 있는 칸에도 남겨 둔다 — 들어왔다고 꺼지면 어디를 볼지 알 수 없다. */
export function fillBottomNav(nav, groups, current, onPick, alertOf = () => '') {
  nav.classList.add('village-groups');
  nav.setAttribute('aria-label', '마을 기능군');
  nav.replaceChildren(...groups.map((group) => {
    const button = document.createElement('button'), icon = document.createElement('i'), here = group.id === current;
    button.type = 'button';
    button.dataset.navGroup = group.id;
    icon.className = 'village-group-icon';
    icon.setAttribute('aria-hidden', 'true');
    button.append(icon, group.name);
    button.setAttribute('aria-current', here ? 'page' : 'false');
    markAlert(button, alertOf(group));
    if (!here) button.addEventListener('click', () => onPick(group));
    return button;
  }));
}
