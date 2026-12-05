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
export const BAND_ITEMS = [null, ['cards2', 'slot2'], ['shock', 'send'], ['relic3', 'lab'], ['acid'], ['cure', 'slot3'], ['capFinal', 'flame', 'relicAll', 'finPlus']];

/* ---------- 레벨 카드 한 줄: 장의 첫 레벨 카드(lore/SCENARIO.md 3 · 4.3절) ---------- */
export const CARD_LINES = {
  1: [
    '', '표지판에 없는 마을 이름이 적혀 있다.', '경계등이 돈다. 아무도 없는데.', '양복 차림 좀비들이 무너진 벽돌을 다시 쌓는다. 밤마다.',
    '나무에서 누가 이름을 부른다. 아무도 대답하지 않는다.', '연료가 없는데 발전소가 돈다. 퇴근 종이 울리지 않는다.', '회전목마가 혼자 돈다. 객석은 비었는데 박수 소리가 난다.',
  ],
  2: [
    '', '그날 밤의 우락이 — 공원에 간 가족을 “아무도 못 돌아온다”며 정류장 줄에 묶는다.', '그날 밤의 빙수 — 구조 신호를 못 들은 척하는 경계가 돈다.',
    '그날 밤의 와장창 — “사상자 없음”을 세우는 공사가 한창이다.', '그날 밤의 뽀글이 — 추모비를 통째로 삼키려는 숲.', '그날 밤의 화르륵 — 20시 41분에 멈추는 심장.',
    '밤 방송이 기다린다 — 끝나지 않는 마지막 퍼레이드.',
  ],
};

/* ---------- 장면(STORY.md 3.4 · lore/SCENARIO.md) ----------
   { id, kind: 'scene' | 'tape' | 'band', grp(지난 이야기의 묶음 이름), title, when, lines }
   when(언제): { unlock: 'first' } 처음 실행(옛 꼴 — 지금 쓰는 장면은 없다) · { join: 동료id } 합류하는 순간(joinByProgress) · { cycle, L, clear: true } 그 레벨을 깬 직후 ·
               { cycle, L } 그 레벨 카드 앞 · { cycle, ending: true } 그 회차 엔딩 앞. 장 끝 대왕이면 기억할 이름(GRAVES)이 함께 적힌다(L = 10 · 장).
   lines: { who, text } · { tape: n }(그 녹음 조각의 줄이 그 자리에 들어간다). 순서가 이야기의 차례다 — 같은 때에 걸린 장면은 이 차례로 나온다.
   recall: true — 지난 일을 돌아보는 회상(화면이 다르게 보일 수 있다). 프롤로그는 첫 출격(L1)을 이긴 결과 뒤에 '첫 출격 직전'의 회상으로 나온다(PLAN.md 3.6a) */
export const SCENES = [
  { id: 'prologue', grp: '프롤로그', title: '수를 세는 사람', when: { cycle: 1, L: 1, clear: true }, recall: true, lines: [
    { who: 'narr', text: '회상 — 첫 출격 직전, 모래 고개 기슭의 피난 캠프. 아주 작은 목소리가 수를 센다.' },
    { who: 'cmd', text: '…서른아홉, 마흔, 마흔하나. …하나, 둘, 셋…' },
    { who: 'narr', text: '확성기 잡음.' },
    { who: 'mungchi', text: '일어나! 일어나라고! …오, 눈 떴다! 방금 뭐 셌어? 숫자? 좋아, 너 오늘부터 지휘관!' },
    { who: 'narr', text: '촌장 할머니가 지휘관을 오래 본다. 그러다 고개를 돌린다.' },
    { who: 'chief', text: '…자네, 어디서 본 얼굴인디.' },
    { who: 'chief', text: '길에 잠든 사람들이 천지여. 혼자 두지 마. 혼자 두면 먹혀.' },
    { who: 'mungchi', text: '많이 뭉칠수록 안 먹혀! 그래서 숫자부대야. 숫자부대, 돌격!' },
    { who: 'narr', text: '다시 지금. 첫 출격에서 돌아온 피난 캠프.' },
  ] },

  { id: 'join_mungchi', grp: '1회차 1장 · 모래 고개', title: '뭉치 합류 — 피난 캠프', when: { join: 'mungchi' }, lines: [
    { who: 'mungchi', text: '봤지? 숫자는 거짓말 안 해. 이제 내가 앞장선다!' },
  ] },
  // 밤 행렬(STORY.md 7 · lore/SCENARIO.md 5.1 — PLAN.md 단계 5): 첫 경보에 수비대가 생기는 순간(when.guard — 결과 화면 뒤 · 방어 시트 앞)
  { id: 'raid_form', grp: '1회차 1장 · 모래 고개', title: '첫 행렬 — 수비대 결성', when: { guard: true }, lines: [
    { who: 'narr', text: '밤. 고개 아래에서 북소리. 등불을 든 사람들이 줄지어 올라온다. 고깔을 쓰고, 웃고, 눈을 감고 있다.' },
    { who: 'bcast', text: '(멀리, 지지직) 손님 여러분~ 아직 대기 중인 분들을 모시러 갑니다~' },
    { who: 'chief', text: '마을 사람을 데려가려는 거여. 축제로. …혼자 자는 집부터.' },
    { who: 'mungchi', text: '부대는 방금 들어왔는데! 경비대! …경비대 있어?' },
    { who: 'narr', text: '주민들이 하나둘 손을 든다. 지휘관이 센다.' },
    { who: 'cmd', text: '…여덟, 아홉, 열.' },
    { who: 'mungchi', text: '좋아, 오늘부터 수비대! 총은 이쪽 끝이 앞이야!' },
  ] },
  { id: 'join_fox', grp: '1회차 1장 · 모래 고개', title: '모루 합류 — 무너진 휴게소', when: { join: 'fox' }, lines: [
    { who: 'narr', text: '무너진 휴게소. 솥에서 국밥 냄새가 난다.' },
    { who: 'fox', text: '…문 열어 줘서 고마워요. 배고프죠? 일단 먹고 얘기해요.' },
  ] },
  { id: 'join_bori', grp: '1회차 1장 · 모래 고개', title: '보리 합류 — 고개 보건소', when: { join: 'bori' }, lines: [
    { who: 'narr', text: '고개 보건소. 잠든 사람들 사이에서 누군가 고개를 든다.' },
    { who: 'bori', text: '쏘지 마요! …아니, 쏴요. 외피만 깨요. 이 사람들 아직 자는 거예요.' },
  ] },
  { id: 'dawn1_1', grp: '1회차 1장 · 모래 고개', title: '새벽 — 우락이', when: { cycle: 1, L: 10, clear: true }, lines: [
    { who: 'urak', text: '…지나가라. 다들, 지나가.' },
    { who: 'narr', text: '표지판과 한 몸이 된 할아버지가 모래로 무너진다.' },
    { who: 'bori', text: '이 사람은… 이름만 적어 둬요.' },
  ] },

  { id: 'join_penguin', grp: '1회차 2장 · 눈보라 기지', title: '방울 합류 — 기지 통신실', when: { join: 'penguin' }, lines: [
    { who: 'narr', text: '기지 통신실. 꺼진 줄 알았던 무전기에 불이 들어온다.' },
    { who: 'penguin', text: '수신, 수신! 진짜 사람 목소리다… 아, 울면 안 되는데. 오버!' },
  ] },
  { id: 'join_nabi', grp: '1회차 2장 · 눈보라 기지', title: '나비 합류 — 기지 경계탑', when: { join: 'nabi' }, lines: [
    { who: 'nabi', text: '…너희가 그 시끄러운 부대? 기지가 너무 조용해서. 대답하는 사람이 있는 데로 왔어.' },
    { who: 'nabi', text: '혼자면 먹혀.' },
  ] },
  { id: 'dawn1_2', grp: '1회차 2장 · 눈보라 기지', title: '새벽 — 빙수', when: { cycle: 1, L: 20, clear: true }, lines: [
    { who: 'bingsu', text: '교대 왔어? …그럼 이제 녹아도 돼?' },
    { who: 'narr', text: '레이더와 한 몸이 된 기지장이 새벽에도 자리를 떠나지 않고 함께 멈춘다.' },
  ] },

  { id: 'join_cat', grp: '1회차 3장 · 무너진 도시', title: '쪽지 합류 — 본사 사무실', when: { join: 'cat' }, lines: [
    { who: 'narr', text: '본사 사무실. 먼지 쌓인 책상 사이에서 누가 서류를 정리하고 있다.' },
    { who: 'cat', text: '안녕하세요. 오늘이 며칠인지… 마감이… 아, 회사가 없구나. 와.' },
  ] },
  { id: 'dawn1_3', grp: '1회차 3장 · 무너진 도시', title: '새벽 — 와장창', when: { cycle: 1, L: 30, clear: true }, lines: [
    { who: 'jangchang', text: '…원래대로는 안 되는구나.' },
    { who: 'narr', text: '너무 오래 ‘자재’였던 몇이 구조물에서 나오지 않는다. 송신탑 꼭대기에 불이 하나 켜진다.' },
  ] },

  { id: 'join_sprite', grp: '1회차 4장 · 버섯 숲', title: '이슬 합류 — 숲 속 추모비', when: { join: 'sprite' }, lines: [
    { who: 'narr', text: '숲 속 추모비. 균사에 덮인 비석을 누군가 천으로 닦고 있다.' },
    { who: 'sprite', text: '신호탄 보고 왔구나. 줄 하나 던져 줄래? …아니, 내가 당길게. 버티기만 해.' },
  ] },
  { id: 'dawn1_4', grp: '1회차 4장 · 버섯 숲', title: '새벽 — 뽀글이', when: { cycle: 1, L: 40, clear: true }, lines: [
    { who: 'bogeul', text: '…이름이 아파. 그래도 남겨 둘게.' },
    { who: 'narr', text: '이름을 불러 줄 사람이 남지 않은 이들이 균사와 함께 흩어진다.' },
  ] },

  { id: 'join_newt', grp: '1회차 5장 · 용암 협곡', title: '영차 합류 — 협곡 갱도', when: { join: 'newt' }, lines: [
    { who: 'narr', text: '협곡 갱도 입구. 어디선가 노랫소리가 들린다.' },
    { who: 'newt', text: '허허, 종소리 듣고 왔나! 어깨 좀 빌려 주게. 영차! …허리야.' },
  ] },
  { id: 'dawn1_5', grp: '1회차 5장 · 용암 협곡', title: '새벽 — 화르륵', when: { cycle: 1, L: 50, clear: true }, lines: [
    { who: 'hareuruk', text: '…멈춰도 되는구나.' },
    { who: 'narr', text: '발전소가 7년 만에 멈춘다. 기계와 너무 오래 붙어 있던 작업자 몇이 발전소와 함께 식는다.' },
  ] },

  { id: 'join_puppy', grp: '1회차 6장 · 한밤 놀이공원', title: '짤랑 합류 — 공원 매표소', when: { join: 'puppy' }, lines: [
    { who: 'narr', text: '공원 매표소. 불 꺼진 창구 안에서 누가 손을 흔든다.' },
    { who: 'puppy', text: '마지막 표예요~ …어머, 뭉치?' },
    { who: 'puppy', text: '퍼레이드 뭉치가 대장이 됐어? …표 있으세요? 농담이에요. 들어와요.' },
  ] },
  { id: 'confession', grp: '1회차 6장 · 한밤 놀이공원', title: '뭉치의 고백 — 모닥불', when: { cycle: 1, L: 56, clear: true }, lines: [
    { who: 'narr', text: '모닥불. 뭉치가 확성기를 무릎에 올려놓고 오래 말이 없다.' },
    { who: 'mungchi', text: '나 여기서 일했어. 퍼레이드 맨 앞, 곰곰이 옆에서.' },
    { who: 'mungchi', text: '곰곰이 탈 안에 하루가 있었어. 내가 퍼레이드 일 시작한 게 하루 때문이야.' },
    { who: 'mungchi', text: '약속했거든. 손님 다 보내고 나면, 우리 둘만 마지막 퍼레이드 하자고.' },
    { who: 'mungchi', text: '불이 났고, 하루가 가라고 했어. 사람들 데리고 가라고. …그래서 나만 나왔어.' },
    { who: 'mungchi', text: '이번엔 데리러 갈게. 지휘관, 같이 세어 줘. 하나도 빼먹지 않게.' },
  ] },
  { id: 'ending1', grp: '1회차 엔딩', title: '빈 탈', when: { cycle: 1, ending: true }, lines: [
    { who: 'narr', text: '금관이 부서진다. 곰곰이가 쓰러지고 탈이 열린다. 안은 비어 있다.' },
    { who: 'mungchi', text: '…없네. 안에 아무도 없어. 하하. 원래 없었나 봐.' },
    { who: 'narr', text: '고향 길 사람들이 고갯마을로 온다. 안전모가 무전탑을 세운다.' },
    { who: 'penguin', text: '무전탑 개통! 이제 트럭에서도 무전으로 도울 수 있어요. 오버!' },
    { who: 'puppy', text: '고개 너머 확실 경비 연락처도 받아 왔어요, 단골님. 비싸요.' },
    { who: 'narr', text: '놀이공원 하늘만 밝아지지 않는다. 불꽃이 하나 오르고 스피커가 지지직거린다.' },
    { who: 'bcast', text: '…아직 나가지 못한 손님이 계십니다~' },
    { who: 'narr', text: '불티가 길 너머 먼 땅으로 날아간다.' },
    { who: 'nabi', text: '저 너머에도 사람이 있어.' },
    { who: 'mungchi', text: '…그럼 가야지. 원정대, 결성!' },
    { who: 'sys', text: '고향 길을 되찾았어요. 원정이 열렸어요 — 길 너머 먼 땅으로.' },
  ] },

  /* ----- 2회차 '그날 밤' ----- */
  { id: 'prologue2', grp: '2회차 프롤로그', title: '첫 축제의 밤', when: { cycle: 2, L: 1 }, lines: [
    { who: 'narr', text: '고갯마을의 첫 축제. 등불, 무대, 빙수 가게 줄. 뭉치는 빈 곰곰이 탈을 광장에 걸어 두었다.' },
    { who: 'narr', text: '공원 하늘에서 불꽃이 한꺼번에 오른다. 끝도 없이.' },
    { who: 'bcast', text: '손님 여러분, 잠시만 기다려 주십시오~ 여기선 아무도 다치지 않았으니까요~' },
    { who: 'puppy', text: '저거… 그날 밤 그 방송이에요.' },
    { who: 'narr', text: '재가 길 전체에 내린다. 길 위에 퍼레이드 깃발과 드럼통이 선다. 광장의 빈 탈이 사라졌다.' },
    { who: 'narr', text: '마을 사람 몇이 “기다려야 해…” 하며 멈춰 선다.' },
    { who: 'bori', text: '옆 사람 이름 불러요! 크게!' },
    { who: 'radio', text: '…이번엔… 끝까지…' },
    { who: 'mungchi', text: '길이 그날 밤이 됐어. 숫자부대, 다시 돌격!' },
  ] },

  { id: 'tape1', kind: 'tape', tape: 1, grp: '2회차 1장 · 모래 고개', title: '녹음 조각 1', when: { cycle: 2, L: 10, clear: true }, lines: [{ tape: 1 }] },
  { id: 'dawn2_1', grp: '2회차 1장 · 모래 고개', title: '새벽 — 그날 밤의 우락이', when: { cycle: 2, L: 10, clear: true }, lines: [
    { who: 'urak', text: '…지나가라. 이번엔 진짜로.' },
    { who: 'narr', text: '줄이 풀린다. 몇은 끝까지 남는다 — 기다리는 사람이 돌아오지 않아서.' },
  ] },
  { id: 'band2_1', kind: 'band', n: 1, grp: '2회차 1장 · 모래 고개', title: '1장 끝', when: { cycle: 2, L: 10, clear: true } },

  { id: 'tape2', kind: 'tape', tape: 2, grp: '2회차 2장 · 눈보라 기지', title: '녹음 조각 2', when: { cycle: 2, L: 20, clear: true }, lines: [{ tape: 2 }] },
  { id: 'dawn2_2', grp: '2회차 2장 · 눈보라 기지', title: '새벽 — 그날 밤의 빙수', when: { cycle: 2, L: 20, clear: true }, lines: [
    { who: 'bingsu', text: '못 들은 게 아니라 안 들은 거야.' },
    { who: 'nabi', text: '…알아. 나도 거기 있었어.' },
  ] },
  { id: 'band2_2', kind: 'band', n: 2, grp: '2회차 2장 · 눈보라 기지', title: '2장 끝', when: { cycle: 2, L: 20, clear: true } },

  { id: 'deulkkak', grp: '2회차 3장 · 무너진 도시', title: '송신탑의 딸깍', when: { cycle: 2, L: 30, clear: true }, lines: [
    { who: 'narr', text: '송신탑 꼭대기 방송실. 7년 동안 꺼진 마이크 앞에 앉아 있던 사람이 고개를 든다.' },
    { who: 'click', text: '…그 방송, 제 목소리예요. 기다리라고 한 거.' },
    { who: 'click', text: '잡음 걷어 낼게요. …들을 준비 됐어요? 저는 안 됐어요.' },
    { tape: 1 }, { tape: 2 }, { tape: 3 },
    { who: 'narr', text: '광장에서 듣던 촌장이 등불을 내려놓는다. 아무 말 없이 집으로 들어간다.' },
    { who: 'click', text: '이번엔 끝까지 읽을게요. 끝까지 읽을 수 있게 해 주세요.' },
    { who: 'sys', text: '딸깍이 곁에 섰어요. 녹음 조각은 본부 ‘지난 이야기’에서 다시 들을 수 있어요.' },
  ] },
  { id: 'band2_3', kind: 'band', n: 3, grp: '2회차 3장 · 무너진 도시', title: '3장 끝', when: { cycle: 2, L: 30, clear: true } },

  { id: 'tape4', kind: 'tape', tape: 4, grp: '2회차 4장 · 버섯 숲', title: '녹음 조각 4', when: { cycle: 2, L: 40, clear: true }, lines: [{ tape: 4 }] },
  { id: 'lastline', grp: '2회차 4장 · 버섯 숲', title: '마지막 줄', when: { cycle: 2, L: 40, clear: true }, lines: [
    { who: 'narr', text: '균사가 걷힌 추모비. 이슬이 마지막 줄을 닦는다. 명단은 마흔두 줄이다.' },
    { who: 'sprite', text: '마흔한 줄은 그날 밤 돌아오지 못한 사람. 마지막 한 줄은… 찾지 못한 사람.' },
    { who: 'sfx', text: '조각 4가 다시 흐른다. “…열하나, 열둘. 다 있어요.” 보리가 고개를 든다. 그 목소리를 안다.' },
    { who: 'bori', text: '지휘관님… 이거, 지휘관님 이름이에요.' },
    { who: 'mungchi', text: '그래서 그렇게 셌구나. 7년 동안.' },
    { who: 'narr', text: '지휘관이 곁의 동료를 하나씩 센다. 화면에 숫자가 오른다. 촌장은 그 자리에 오지 않았다.' },
    { who: 'cmd', text: '하나, 둘, 셋, 넷…' },
  ] },
  { id: 'band2_4', kind: 'band', n: 4, grp: '2회차 4장 · 버섯 숲', title: '4장 끝', when: { cycle: 2, L: 40, clear: true } },

  { id: 'tape5', kind: 'tape', tape: 5, grp: '2회차 5장 · 용암 협곡', title: '녹음 조각 5', when: { cycle: 2, L: 50, clear: true }, lines: [{ tape: 5 }] },
  { id: 'dawn2_5', grp: '2회차 5장 · 용암 협곡', title: '새벽 — 그날 밤의 화르륵', when: { cycle: 2, L: 50, clear: true }, lines: [
    { who: 'hareuruk', text: '누가 있었어도 멈췄다. 네 탓이 아냐.' },
    { who: 'newt', text: '…아니. 도장 찍은 건 나야. 다음 점검은 안 미뤄.' },
  ] },
  { id: 'band2_5', kind: 'band', n: 5, grp: '2회차 5장 · 용암 협곡', title: '5장 끝', when: { cycle: 2, L: 50, clear: true } },

  { id: 'chief56', grp: '2회차 6장 · 한밤 놀이공원', title: '촌장 — 광장의 등불', when: { cycle: 2, L: 56, clear: true }, lines: [
    { who: 'narr', text: '밤. 촌장이 광장 한가운데 등불을 들고 선다. 마을 사람들이 모인다.' },
    { who: 'chief', text: '그날 출구를 닫으라 한 사람이 나여. 사람이 깔릴까 봐. 그게 맞다고 믿었어.' },
    { who: 'chief', text: '그래서 기다린 사람 마흔하나가 못 나왔어.' },
    { who: 'chief', text: '7년 동안, 다 내보냈다는 기억이랑 내가 문을 닫았다는 기억이 같이 있었어. 말하면 하나가 참이 될까 봐 안 했어. 이제 말해.' },
    { who: 'chief', text: '용서해 달라고는 안 해. 다 끝나면 그 이름들, 내가 읽을 거여.' },
    { who: 'click', text: '읽은 건 저예요.' },
    { who: 'mungchi', text: '두고 나온 건 나야.' },
    { who: 'narr', text: '지휘관이 세 사람 곁에 선다.' },
  ] },
  { id: 'parade', grp: '2회차 6장 · 한밤 놀이공원', title: '마지막 퍼레이드 — 경기장 앞', when: { cycle: 2, L: 60 }, lines: [
    { who: 'narr', text: '경기장 앞. 불붙은 꽃수레가 전구 얼굴로 웃는다. 머리에는 스피커 금관, 줄에 매달려 손을 흔드는 곰곰이 탈.' },
    { who: 'bcast', text: '손님 여러분~ 마지막 퍼레이드가 시작됩니다~ 아무도 나가지 마세요~' },
    { who: 'mungchi', text: '…하루 탈이야.' },
  ] },
  { id: 'tape6', kind: 'tape', tape: 6, grp: '2회차 6장 · 한밤 놀이공원', title: '녹음 조각 6', when: { cycle: 2, L: 60, clear: true }, lines: [{ tape: 6 }] },
  { id: 'ending2', grp: '2회차 엔딩', title: '폐장', when: { cycle: 2, ending: true }, lines: [
    { who: 'narr', text: '곰곰이 탈이 수레에서 떨어진다. 이번에는 안에서 목소리가 난다.' },
    { who: 'haru', text: '늦었잖아, 뭉치.' },
    { who: 'narr', text: '지휘관이 출구를 연다. 방송실에서 딸깍이 마이크를 켠다.' },
    { who: 'click', text: '안전 요원이 도착했습니다. 출구가 열렸습니다. 손님 여러분, 이제 집으로 돌아가십시오.' },
    { who: 'narr', text: '그날 밤 기다리던 손님들이 출구로 온다. 촌장이 명부를 펴고 이름을 하나씩 읽는다. 지휘관은 말없이 한 사람씩 센다.' },
    { who: 'cmd', text: '1, 2, 3… 41.' },
    { who: 'narr', text: '손님이 다 나간 광장. 뭉치가 확성기를 든다. 곰곰이 탈이 그 옆에 선다.' },
    { who: 'mungchi', text: '하루야. 손님 다 보냈어. 이제 우리 차례야.' },
    { who: 'narr', text: '둘만의 마지막 퍼레이드가 빈 거리를 한 바퀴 돈다. 출구 앞.' },
    { who: 'haru', text: '고마워. 이제 가.' },
    { who: 'narr', text: '탈이 가벼워진다. 뭉치 손에는 탈 머리만 남는다. 출구 밖은 아침이다.' },
    { who: 'bcast', text: '…기다리지 않으셔도 됩니다. 안전하게 돌아가십시오. 오늘의 영업을 모두 마쳤습니다.' },
    { who: 'narr', text: '스피커가 꺼지고 다시는 켜지지 않는다. 고갯마을 광장으로 추모비가 옮겨진다. 마흔두 줄 가운데 마지막 줄 — 지휘관의 이름에 줄이 그어지고, 그 이름은 주민 명부로 옮겨진다.' },
    { who: 'narr', text: '밤. 진짜 불꽃놀이. 뭉치와 부대 모두가 함께 불꽃을 본다.' },
    { who: 'sys', text: '모두가 돌아올 수는 없었다. 그래도 우리는 마지막 한 사람까지 세기로 했다.' },
  ] },
  { id: 'band2_6', kind: 'band', n: 6, grp: '2회차 엔딩', title: '2회차 엔딩', when: { cycle: 2, ending: true } },
];
export const SCENE_IDS = SCENES.map((s) => s.id);

/* ---------- 기억할 이름(STORY.md 6.4 — 장의 대왕을 깰 때 명부에 적힌다) ----------
   1회차: 장마다 돌아오지 못한 사람(6장은 빈 탈이라 없다) · 2회차: 그날 밤의 41명이 대왕마다 일곱씩(6장은 여섯). 이름은 이야기로 정한 것이다.
   GRAVES[회차][장] = [{ name, note }] — 이름 모름(anon)은 이름 대신 한 줄만 */
export const GRAVES = {
  1: [
    null,
    [{ name: '고만복', note: '표지판 곁에서 끝까지 기다리던 할아버지' }],
    [{ name: '마광수', note: '레이더 곁을 끝내 떠나지 않은 기지장' }],
    [{ name: '최동호', note: '벽돌을 쌓던 자재팀' }, { name: '윤재덕', note: '벽돌을 쌓던 자재팀' }, { name: '박말순', note: '결재 서류를 안고 있던 경리' }],
    [{ name: '', note: '이름을 불러 줄 사람이 남지 않은 이들 — 이슬이 이름 없이 적어 두었다' }],
    [{ name: '강두식', note: '발전소 작업자' }, { name: '노기태', note: '발전소 작업자' }],
    [],
  ],
  2: [
    null,
    [
      { name: '장미숙', note: '두 아이의 엄마' }, { name: '차민재', note: '곰 풍선을 든 아이' }, { name: '차예은', note: '오빠 손을 잡은 아이' },
      { name: '오순례', note: '손녀를 데려온 할머니' }, { name: '배영식', note: '퇴직한 국어 선생님' }, { name: '한지아', note: '혼자 온 대학생' }, { name: '도상철', note: '사진을 찍어 주던 아저씨' },
    ],
    [
      { name: '신혜진', note: '간호학과 학생' }, { name: '남궁현', note: '신혼여행 중이던 손님' }, { name: '이유나', note: '신혼여행 중이던 손님' },
      { name: '곽태환', note: '풍선 장수' }, { name: '마수경', note: '휠체어를 밀던 보호자' }, { name: '윤성호', note: '휠체어를 탄 손님' }, { name: '설다은', note: '생일 모자를 쓴 아이' },
    ],
    [
      { name: '구본길', note: '야간 근무 끝에 들른 손님' }, { name: '서진아', note: '친구들과 온 고등학생' }, { name: '민아린', note: '친구들과 온 고등학생' },
      { name: '피우람', note: '친구들과 온 고등학생' }, { name: '감영자', note: '단체 손님을 안내하던 분' }, { name: '추명환', note: '단체 손님' }, { name: '연보라', note: '사진을 좋아한 직장인' },
    ],
    [
      { name: '반태수', note: '아내와 함께 온 손님' }, { name: '고순옥', note: '남편과 함께 온 손님' }, { name: '지해강', note: '달리기를 좋아한 중학생' },
      { name: '석가영', note: '응원봉을 든 손님' }, { name: '국민석', note: '아이스크림을 사 주던 아빠' }, { name: '맹하윤', note: '아빠 손을 잡은 아이' }, { name: '용수연', note: '인형을 안은 아이' },
    ],
    [
      { name: '변광호', note: '마지막 열차를 놓친 손님' }, { name: '소혜원', note: '그림을 그리던 손님' }, { name: '팽성우', note: '기타를 멘 청년' },
      { name: '예서린', note: '노래를 부르던 청년' }, { name: '진덕기', note: '종이컵 커피를 든 손님' }, { name: '노금옥', note: '모자를 눌러쓴 할머니' }, { name: '길도현', note: '아이를 업은 아빠' },
    ],
    [
      { name: '천주희', note: '마지막 표를 산 손님' }, { name: '방세준', note: '마지막 표를 산 손님' }, { name: '탁은서', note: '곰곰이 인형을 안은 아이' },
      { name: '목재희', note: '퍼레이드를 보러 온 손님' }, { name: '부경태', note: '퍼레이드 맨 앞줄에 선 손님' }, { name: '하유리', note: '곰곰이 모자를 쓴 손님' },
    ],
  ],
};
/* 마흔두 번째 줄 — 찾지 못한 사람(지휘관). 이름은 끝까지 적지 않는다(lore/CHARACTERS.md 0절) */
export const LAST_LINE = { note: '마지막 줄 — 찾지 못한 사람', done: '지휘관 — 줄이 그어지고 이 명부로 옮겨졌어요' };

/* ---------- 주민 명부 풀(STORY.md 6.4) — 레벨 첫 클리어마다 이름 있는 주민 하나. 시드(회차 · 레벨)로 고른다 ---------- */
export const ROLL = {
  /* 이름 64 + 이름 모름의 별명 16 = 80 — 한 회차 60레벨이 서로 다르게 */
  names: [
    '한일순', '오남석', '정순자', '배덕수', '류미영', '조태식', '노경화', '서영철', '문점례', '백승구', '안옥희', '권도윤', '송미자', '임채원', '홍길상', '전수진',
    '황보람', '고은비', '허진수', '염정애', '방극태', '유석환', '채옥자', '심재웅', '공명숙', '탁상호', '지연화', '남기철', '현미란', '모세영', '선우진', '경봉수',
    '편수정', '도현우', '엄지숙', '위정호', '사공민', '제갈현', '어윤서', '봉순이', '왕해림', '피철민', '원소영', '맹구환', '손태이', '변영자', '추해진', '소지후',
    '라미숙', '간동수', '예보람', '옥진영', '성만길', '인은지', '두철환', '빈지수', '석봉자', '마루한', '구본철', '나경옥', '탁민영', '당서우', '복재철', '여아름',
  ],
  nicks: [
    '모자 아저씨', '고개 꼬마', '우산 할머니', '등대지기', '국밥집 막내', '신호등 아저씨', '자전거 소년', '쌍둥이 언니',
    '양말 장수', '기타 청년', '수염 아저씨', '줄넘기 소녀', '안경 할아버지', '빵집 누나', '우체부 아저씨', '털모자 아이',
  ],
  /* 발견한 곳 — 지역 · 소품 하나 */
  places: {
    desert: ['셔틀 정류장 ‘놀이공원 앞’', '표지판 아래', '마을 우물가', '길가 휴게소 뒤', '고개 보건소 앞'],
    snow: ['중계 기지 통신실', '경계탑 아래', '보급 막사', '레이더 곁', '기지 식당'],
    city: ['본사 사무실', '공사 가림막 안', '지하 주차장', '멈춘 엘리베이터 앞', '은행 창구'],
    forest: ['추모비 곁', '균사 터널', '약초밭', '산림 초소', '버섯 정자'],
    lava: ['갱도 입구', '발전소 휴게실', '용광로 앞', '작업반 탈의실', '퇴근 종탑 아래'],
    park: ['매표소 앞', '회전목마 곁', '퍼레이드 차고 앞', '기념품 가게', '관람차 승강장'],
  },
  /* 침식 단계(레벨 태그 — 정예 · 대왕이면 변이체 쪽) */
  state: { low: '몽유병자였어요', high: '변이체에서 돌아왔어요' },
  /* 깨운 길(그 판의 대장 결) — 대왕이면 금관을 부숴서 */
  way: { 운영: '불러서', 공격: '외피를 깨서', 방어: '치료해서', super: '금관을 부숴서' },
  /* 맡은 일(마을 건물 하나) */
  jobs: {
    hq: '본부에서 지도를 그려요', camp: '훈련소에서 호루라기를 불어요', forge: '대장간에서 풀무를 밟아요', depot: '보급창에서 상자를 세요',
    lodge: '동료 숙소에서 이불을 개요', armory: '무기고에서 탄을 닦아요', radio: '무전탑에서 안테나를 돌봐요',
  },
  /* 한 줄 — 그 사람이 기억하는 그날 밤 · 지금 하는 일 */
  lines: {
    desert: ['정류장에서 누굴 기다렸는데… 누구였더라. 이름이 안 떠올라요.', '지금은 우물가에서 물 길어요. 물맛이 그대로라 신기해요.', '일어나 보니 표지판에 이마를 대고 있었어요. 숫자는 세지 마세요, 아직 어지러워요.', '기다리는 게 일이었는데, 이제 기다릴 필요가 없다니 손이 심심해요.', '고개를 넘으면 집인 줄 알았어요. 넘어서 보니 여기가 집이래요.'],
    snow: ['교대 시간이 지나도 아무도 안 와서 계속 서 있었어요. 다리가 아직도 서 있어요.', '무전 소리가 들리면 자꾸 받으려고 손이 가요. 이제는 받아도 돼요.', '여기선 뜨거운 국물이 최고예요. 기지에서 배운 게 그거 하나라서요.', '경계등이 돌 때마다 인사를 해요. 습관이에요.', '대기하라는 말만 들렸어요. 이제 움직여도 되는 거죠?'],
    city: ['마감이 있었는데… 지금은 아무 마감도 없어요. 이상해요.', '벽돌을 쌓는 꿈을 오래 꿨어요. 이제는 한 장만 쌓고 쉬어요.', '엘리베이터가 서지 않는 층에서 깼어요. 계단이 이렇게 길 줄이야.', '서류에 도장 찍는 소리가 아직 들려요. 지금은 빵 굽는 소리가 더 커요.', '“문제없음”이라고 적는 손이 안 멈췄어요. 이제는 이름을 적어요.'],
    forest: ['이름을 부르는 소리를 따라갔어요. 이제는 내가 이름을 불러요.', '버섯을 보면 아직 말을 걸게 돼요. 대답은 이제 안 해도 돼요.', '추모비 옆에서 깼어요. 닦던 천이 손에 쥐여 있었어요.', '잊으면 안 아프다고 했는데, 잊으니까 더 외로웠어요.', '약초밭을 돌봐요. 쓴 것도 오래 두면 약이 돼요.'],
    lava: ['퇴근 종이 안 울려서 계속 일했어요. 지금은 해 지면 손을 놓아요.', '풀무 소리가 심장 소리 같아요. 천천히 뛰어도 괜찮대요.', '일지 마지막 칸을 채우다 깼어요. 오늘 날짜를 아직도 못 적겠어요.', '쉬는 날을 써 본 게 몇 년 만인지. 어색해서 일부러 일했어요.', '뜨거운 건 이제 국만으로 충분해요.'],
    park: ['표를 끊었는데 입장을 못 했어요. 이제는 마을 문으로 들어왔네요.', '회전목마가 도는 소리가 들리면 아직 심장이 먼저 뛰어요.', '박수를 쳐야 하는 줄 알고 계속 쳤어요. 손바닥이 얼얼해요.', '불꽃놀이가 끝나면 집에 간다고 했는데… 이제 집이 있어요.', '기념품 가게에서 곰 인형을 샀어요. 어디 뒀더라… 찾아봐야죠.'],
  },
};

/* ---------- 밤 행렬(STORY.md 7 · lore/SCENARIO.md 5 · lore/CHARACTERS.md 4.4 · 6) — 방어 시트 · 막사 · 결과 한 줄 ---------- */
export const RAID_LINES = {
  sheet: { who: 'mungchi', text: '마을 문 앞이다! 한 명도 못 데려가!' },
  won: { who: 'folk', text: '행렬에 우리 옆집 사람이 있었어요. 깨웠어요!' },
  lost: { who: 'bori', text: '잠든 사람 이름 불러 줘요. 크게.' },
  hurt: { who: 'folk', text: '괜찮아요, 두 밤만 쉬면 돼요. 보리 선생님이 그랬어요.' },
  barracks: { who: 'goblin', text: '훈련은 세게! 집엔 꼭 가!' },
  recruit: { who: 'goblin', text: '머릿수 늘었다! 숫자는 거짓말 안 해!' },
  // 단계 6(lore/CHARACTERS.md 4.4 · SCENARIO.md 5.2): 자동 · 위임 · 졌을 때 · 고쳤을 때 · 방어 시설
  auto: { who: 'goblin', text: '지휘관 없어도 한다! …있으면 더 좋고!' },
  hire: { who: 'puppy', text: '확실 경비 불렀어요, 단골님. 비싸요. 대신 확실해요. 아무도 안 구하고 쫓아내기만 하지만요.' },
  hired: { who: 'puppy', text: '확실 경비 왔다 갔어요. 아무도 안 구하고 쫓아내기만 했어요. 확실하죠?' },
  scar: { who: 'helmet', text: '덩굴 걷고 판자 댄다! 새로 짓자, 원래대로 말고!' },
  fixed: { who: 'helmet', text: '판자 댔다! 흉터는 남겨 둬. 그것도 마을 얘기니까.' },
  fort: { who: 'helmet', text: '울타리부터 세운다! 새로 짓자, 원래대로 말고!' },
  tower: { who: 'goblin', text: '감시탑 섰다! 이제 우리끼리도 막아 본다!' },
  // 지역(0 모래 고개 ~ 5 놀이공원)의 터줏대감이 행렬을 이끌고 하는 말
  boss: [
    { who: 'urak', text: '마을? 거기도 고개야. 다들 처음으로 돌아가!' },
    { who: 'bingsu', text: '보초가 모자라~ 마을 사람 전부 보초로 세워 주마!' },
    { who: 'jangchang', text: '이 마을 무허가! 철거 들어간다!' },
    { who: 'bogeul', text: '이 마을도 숲으로 덮자~ 그럼 아무도 안 아파~' },
    { who: 'hareuruk', text: '연료가 모자라! 마을에 사람 많다며?' },
    { who: 'gomgom', text: '퍼레이드 손님 모집 중~ 마을 사람 전원 초대!' },
  ],
};
