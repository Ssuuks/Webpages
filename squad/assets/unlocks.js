/* 1·2장 마을에서 열리는 기능. 해금 장면(narrative-condition의 feature-new)과 해금 안내(br.js)가 이 판정 하나를 함께 읽는다.
   open = 실제로 쓸 수 있다. new = 열렸지만 아직 쓰지 않았다(병과 미모집·시설 미건설). 판정은 읽기만 하며 해금 자체는 guard.js·defense.js가 정한다. */
import { CLASS, guardOn, classOpen } from './guard.js';
import { FAC, facLv, facUnlocked } from './defense.js';
export const VILLAGE_FEATURES = Object.freeze(['sniper', 'heavy', 'engineer', 'medic', 'scout', 'bell', 'lamp', 'infirmary', 'mg_tower', 'mortar', 'magazine']);
export const featureOpen = (d, id) => guardOn(d) && (CLASS[id] ? classOpen(d, id) : !!FAC[id] && facUnlocked(d, id));
/** 열렸지만 아직 써 보지 않은 병과 · 시설인지 본다. */
export const featureNew = (d, id) => featureOpen(d, id) && (CLASS[id] ? !d.guard.units.some((u) => u.cls === id) : !facLv(d, id));
