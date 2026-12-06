/* 이야기 · 대사 한곳(PLAN.md 1절 — 한국어는 DOM에서만, 판 안(캔버스)에는 글이 없다). 글의 정본은 lore/(CHARACTERS.md · SCENARIO.md). 글과 조건만 — 셈은 chronicle.js, 화면은 storyview.js.
   단계 3: 동료의 '호출' 한 줄(그 동료의 신호를 처음 받을 때)과 5성 한 줄(공명이 열릴 때).
   단계 2: 장면(SCENES) · 말하는 사람(WHO) · 녹음 조각(TAPES) · 기억할 이름(GRAVES) · 주민 명부 풀(ROLL) · 레벨 카드 한 줄(CARD_LINES) · 장 끝 보상 띠 글(UNLOCK_ITEMS) */
import { CAPS } from './roster.js';
/* lore/CHARACTERS.md 3 · 5.2절 '호출(신호)' 그대로, star5는 같은 문서 5.3절 */
export const MATE_LINES = {
  mungchi: { call: '불렀어? 당연히 가지! 확성기 챙겼어!', star5: '우리 이제 눈빛만 봐도 알지? …나 지금 무슨 생각 해? 배고파!' },
  fox: { call: '불렀어요? 도시락 싸 갈게.', star5: '손발 다 맞았네. 수건은 안 던져요. 같이 끝까지.' },
  bori: { call: '부르면 가요. 구급 가방은 늘 싸 뒀어요.', star5: '이제 말 안 해도 알아요. 다치기 전에 부를게요.' },
  penguin: { call: '호출 수신! 방울, 출격합니다! 오버!', star5: '주파수 완전 일치! 지휘관님 숨소리까지 들려요, 오버!' },
  nabi: { call: '…무전 받았어. 깨우지 말랬는데. 간다.', star5: '…이제 안 깨워도 돼. 먼저 일어나 있을게.' },
  cat: { call: '호출 확인했습니다. 일정 비워 두겠습니다. …제 일정 원래 비었죠.', star5: '손발이 맞는다는 게 이런 거군요. 메모해 두겠습니다. 굵게.' },
  sprite: { call: '불렀어? 밧줄 챙겼어.', star5: '이제 네 손 굳은살 다 외웠어. 안 놔.' },
  newt: { call: '부르면 가야지! 영차!', star5: '허허, 박자가 딱 맞는구먼! 이 노래는 끝까지 같이 부르세!' },
  puppy: { call: '출장비는 외상으로 해 줄게요, 단골님~', star5: '단골님은 이제 평생 단골이에요. 할인은… 생각해 볼게요.' },
};
/* 처음 5성이 될 때 화면 글(STORY.md 4.5) */
export const RES_OPEN = '공명이 열렸어요 — 원정에서 함께 싸울수록 깊어져요.';


/* ---------- 말하는 사람 ----------
   face: 'hero' = renderer.portrait(id)(단계 4부터 동료 아홉 모두) · 'pet' = petFace(id) · '' = 얼굴 없음(이름 첫 글자 도장). style: 지문(narr) · 시스템 글(sys) · 소리(sfx) · 숫자가 지휘관의 목소리(cmd).
   동료 아홉의 30×30 얼굴은 단계 4에서 새로 온다 — 그때까지 대장 셋(뭉치 · 보리 · 나비)은 영웅 얼굴, 고개 길 여섯은 펫 얼굴을 빌린다 */
export const WHO = {
  narr: { name: '', style: 'narr' },
  sys: { name: '', style: 'sys' },
  sfx: { name: '', style: 'sfx' },
  cmd: { name: '지휘관', style: 'cmd', color: '#FFB347' },
  mungchi: { name: '뭉치', face: 'hero', color: '#FFB347' },
  bori: { name: '보리', face: 'hero', color: '#8FD3FF' },
  nabi: { name: '나비', face: 'hero', color: '#C9B8FF' },
  fox: { name: '모루', face: 'hero', color: '#FF8A5B' },
  penguin: { name: '방울', face: 'hero', color: '#7FE3FF' },
  cat: { name: '쪽지', face: 'hero', color: '#FFE38A' },
  sprite: { name: '이슬', face: 'hero', color: '#9BE36B' },
  newt: { name: '영차', face: 'hero', color: '#FF9F6B' },
  puppy: { name: '짤랑', face: 'hero', color: '#FF8FB8' },
  chief: { name: '촌장 할머니', color: '#E8D9B0' },
  click: { name: '딸깍', color: '#B8C4D6' },
  haru: { name: '하루', color: '#F7C6D9' },
  bcast: { name: '밤 방송', color: '#D6A8FF' },
  radio: { name: '무전', color: '#9FB4C8' },
  urak: { name: '우락이', color: '#E3B25C' },
  bingsu: { name: '빙수', color: '#BFE6FF' },
  jangchang: { name: '와장창', color: '#C9A27A' },
  bogeul: { name: '뽀글이', color: '#B58CE0' },
  hareuruk: { name: '화르륵', color: '#FF6B3D' },
  gomgom: { name: '곰곰이', color: '#E8A0C8' },
  goblin: { name: '꼬마 도깨비', color: '#9BD86B' },
  helmet: { name: '안전모', color: '#F2C14E' },   // 와장창이 놓고 간 안전모를 쓴 공사장 사람 — 방어 시설 · 복구(단계 6)
  folk: { name: '주민', color: '#E0D6C2' },
};

/* ---------- 녹음 조각 여섯(STORY.md 10.4 · lore/SCENARIO.md 4.3) ----------
   2회차 대왕을 그 회차에서 처음 깰 때마다 하나. 저장하지 않고 2회차 진행에서 셈한다. noise: 3장 끝(딸깍)까지는 잡음만 보인다 */
export const TAPES = [
  null,
  { id: 'tape1', noise: true, title: '녹음 조각 1 — 불꽃', lines: [
    { who: 'sfx', text: '환호 소리. 퍼레이드 음악.' },
    { who: 'sfx', text: '펑 — 불꽃이 엉뚱한 쪽으로 솟는다.' },
    { who: 'sfx', text: '환호가 비명으로 바뀐다. 퍼레이드 음악은 멈추지 않는다.' },
  ] },
  { id: 'tape2', noise: true, title: '녹음 조각 2 — 중계 기지', lines: [
    { who: 'radio', text: '공원 구조 신호. 화재, 정전.' },
    { who: 'radio', text: '대기하라. 규정상 출동 불가.' },
    { who: 'nabi', text: '…알았다, 대기한다.' },
  ] },
  { id: 'tape3', title: '녹음 조각 3 — 주출구', lines: [
    { who: 'radio', text: '주출구 임시 폐쇄. 손님은 완충 구역에 대기. 옆 출구로 나눠 보낸다.' },
    { who: 'bcast', text: '잠시만 기다려 주십시오.' },
  ] },
  { id: 'tape4', title: '녹음 조각 4 — 완충 구역', lines: [
    { who: 'sfx', text: '차고 앞 어둠 속, 누군가 수를 센다.' },
    { who: 'cmd', text: '…열하나, 열둘. 다 있어요. 같이 있으면 괜찮아요. 곧 문 열어 드릴게요.' },
  ] },
  { id: 'tape5', title: '녹음 조각 5 — 발전소', lines: [
    { who: 'radio', text: '20:41 과부하. 보호 장치 동작, 송전 차단.' },
    { who: 'sfx', text: '일지 메모 — 정기 점검: 축제 끝나고(본사).' },
    { who: 'sfx', text: '조각 1이 다르게 들린다. 불꽃 오발은 정전의 시작이었다.' },
  ] },
  { id: 'tape6', title: '녹음 조각 6 — 마지막', lines: [
    { who: 'haru', text: '가! 사람들 데리고 가!' },
    { who: 'sfx', text: '뭉치의 확성기가 울린다.' },
    { who: 'bcast', text: '아직 나가지 못한 손님이 계십니다… 돌아오—' },
  ] },
];

/* ---------- 장 끝 보상 띠(STORY.md 9절): 열린 것 · 처음 써 볼 곳. soon: 아직 없는 것(단계 7 · 8) — 띠에 오르지 않는다 ---------- */
export const UNLOCK_ITEMS = {
  cards2: { name: '무한모드 탄 효과', where: '무한모드에서 보스를 잡은 뒤 카드에 탄 효과가 나와요' },
  slot2: { name: '지원 칸 2', where: '동료 숙소 덱에서 지원 동료를 하나 더 태워요' },
  shock: { name: '전격탄', where: '무한모드 출격 준비의 탄종에서 골라요' },
  send: { name: '파견', soon: true },
  relic3: { name: '무한모드 유물', where: '무한모드 3구간(정예) · 6구간(대왕) 뒤에 유물을 골라요' },
  lab: { name: '연구소', soon: true },
  acid: { name: '부식탄', where: '무한모드 출격 준비의 탄종에서 골라요' },
  cure: { name: '치료탄', where: '무한모드 출격 준비의 탄종에서 골라요' },
  slot3: { name: '지원 칸 3', where: '동료 숙소 덱에서 지원 동료를 하나 더 태워요' },
  capFinal: { name: '최종 상한', where: `강화 ${CAPS.upgFinal}단계 · 대장 Lv${CAPS.heroFinal}까지 올려요` },
  flame: { name: '화염병', where: '무한모드 특수병 카드 · 철창에서 만나요' },
  relicAll: { name: '유물 전부', where: '무한모드 유물 고르기에 모든 유물이 나와요' },
  finPlus: { name: '최종 강화 +N', where: `강화 ${CAPS.upgFinal}단계 위로 +N을 끝없이 올려요` },
};
/* 장 c(1~5) 끝에 열리는 것의 이름표 순서(CHAPTER_UNLOCKS와 같은 차례) · 6 = 2회차 엔딩 */
export const BAND_ITEMS = [null, 