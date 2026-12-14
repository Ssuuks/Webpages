import { levelAt } from './c1.js';
/* 이야기 · 대사 한곳(PLAN.md 1절 — 한국어는 DOM에서만, 판 안(캔버스)에는 글이 없다). 글의 정본은 lore/(CHARACTERS.md · SCENARIO.md). 글과 조건만 — 셈은 chronicle.js, 화면은 storyview.js.
   단계 3: 동료의 '호출' 한 줄(그 동료의 신호를 처음 받을 때)과 5성 한 줄(공명이 열릴 때).
   단계 2: 장면(SCENES) · 말하는 사람(WHO) · 녹음 조각(TAPES) · 기억할 이름(GRAVES) · 주민 명부 풀(ROLL) · 레벨 카드 한 줄(CARD_LINES) · 장 끝 보상 띠 글(UNLOCK_ITEMS) · 원정 새벽 띠(DAWN_BAND) */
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
  medic: { name: '의료 인력', color: '#8FD3FF' },
  resident: { name: '주민', color: '#D6C6A5' },
  p01Elder: { name: '할머니', color: '#E8D9B0' },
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
  send: { name: '파견', where: '무전탑에서 덱 밖 동료를 보내요. 출격 세 번 뒤 돌아와요' },
  relic3: { name: '무한모드 유물', where: '무한모드 3구간(정예) · 6구간(대왕) 뒤에 유물을 골라요' },
  lab: { name: '연구소', where: '연구소에서 현장 노트로 원정 갈래를 골라요. 변경은 무료예요' },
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
  // C1-P01: approved opening before L1, then Mungchi's lifecycle scene after the L1 grant.
  { id: 'prologue', grp: '프롤로그', title: '수를 세는 사람', when: { unlock: 'first' }, lines: [
    {"who":"cmd","text":"…서른아홉, 마흔, 마흔하나. …하나, 둘, 셋……."},
    {"who":"sfx","text":"확성기 잡음."},
    {"who":"mungchi","text":"일어나! 일어나라고!"},
    {"who":"mungchi","text":"오, 눈 떴다! 방금 숫자 셌어?"},
    {"who":"mungchi","text":"잘됐네! 사람 모으러 갈 건데, 네가 숫자 좀 세 줘!"},
    {"who":"mungchi","text":"좋아, 너 오늘부터 지휘관!"},
    {"who":"mungchi","text":"총은 우리가 쏠 테니까, 사람 많이 모이는 쪽으로 이끌어 줘!"},
    {"who":"mungchi","text":"숫자부대, 돌격!"},
    {"who":"narr","text":"사람들이 환호하며 달려 나간다."},
  ] },

  { id: 'join_mungchi', grp: '1회차 1장 · 모래 고개', title: '뭉치 합류', when: { join: 'mungchi' }, lines: [
    {"who":"narr","text":"전투가 끝나고 사람들이 모인다. 뭉치가 출발하려는데 지휘관이 손을 들어 멈춰 세운다."},
    {"who":"narr","text":"조금 떨어진 곳에서 뒤늦게 돌아오는 사람이 보인다."},
    {"who":"mungchi","text":"어? 한 명 더 있었어?"},
    {"who":"mungchi","text":"거기! 이리 와! 여기 자리 있어!"},
    {"who":"narr","text":"마지막 사람이 부대에 합류한다. 지휘관이 그 사람까지 포함해 숫자를 센다."},
    {"who":"mungchi","text":"오, 너 이런 거 잘한다?"},
    {"who":"mungchi","text":"좋아! 앞으로 너는 숫자를 세고, 내가 사람들을 부를게."},
    {"who":"mungchi","text":"아무도 빠뜨리지 말고 가자!"},
    {"who":"mungchi","text":"봤지? 숫자는 거짓말 안 해. 이제 내가 앞장선다!"},
    {"who":"mungchi","text":"힘들 땐 나한테 맡겨! 나도 한몫할 수 있거든!"},
  ] },
  // 밤 행렬(STORY.md 7 · lore/SCENARIO.md 5.1 — PLAN.md 단계 5): 첫 경보에 수비대가 생기는 순간(when.guard — 결과 화면 뒤 · 방어 시트 앞)
  { id: 'raid_form', grp: '1회차 2장 · 눈보라 기지', title: '첫 행렬 — 수비대 결성', when: { guard: true, minClear: levelAt(1, 5) }, lines: [
    {"who":"narr","text":"귀환한 마을. 저녁, 그릇 부딪치는 소리와 집마다 작은 등불. 고개 아래 북소리가 들리자 주민이 문밖으로 내다본다. 고깔을 쓰고 웃으며 눈을 감은 사람들이 등불을 들고 줄지어 올라온다."},
    {"who":"bcast","text":"손님 여러분~ 아직 대기 중인 분들을 모시러 갑니다~"},
    {"who":"resident","text":"저 사람들, 우리 집 쪽으로 오는데요?"},
    {"who":"resident","text":"길을 막아야 하는 거 아니에요?!"},
    {"who":"p01Elder","text":"잠깐! 아직 밖에 있는 사람은?"},
    {"who":"narr","text":"주민들이 서로의 얼굴을 확인한다. 할머니가 안쪽을 가리킨다."},
    {"who":"p01Elder","text":"집에 혼자 있는 사람부터 데려와. 다 들어왔는지 확인하고 길을 막어!"},
    {"who":"fox","text":"안으로 들어와요! 국밥집에 자리 많으니까!"},
    {"who":"bori","text":"뛰지 마세요! 다치신 분들은 이쪽으로 오세요!"},
    {"who":"narr","text":"뭉치가 확성기를 들어 올린다."},
    {"who":"mungchi","text":"경비대! 앞으로 나와!"},
    {"who":"narr","text":"아무도 나오지 않는다."},
    {"who":"mungchi","text":"……아, 우리 아직 경비대 없지?"},
    {"who":"narr","text":"주민 하나가 손을 들고 앞으로 나온다."},
    {"who":"resident","text":"저도 싸우겠습니다."},
    {"who":"narr","text":"다른 주민들도 그 옆에 선다. 지휘관이 자원한 수비대원을 센다."},
    {"who":"cmd","text":"…여덟, 아홉, 열."},
    {"who":"mungchi","text":"좋아! 오늘부터 너희는 우리 마을 수비대야!"},
    {"who":"resident","text":"출격하실 때도 마을은 저희가 지키겠습니다. 우선 길목에 바리케이드를 놓을 자리부터 봐 둘게요."},
    {"who":"mungchi","text":"좋아! 수비대도 우리처럼 훈련하면 더 든든해지겠지!"},
  ] },
  { id: 'br_fox_discover', grp: '1회차 1장 · 모래 고개', title: '무너진 휴게소', when: { cycle: 1, L: 5, beforeJoin: 'fox' }, lines: [
    {"who":"narr","text":"휴게소에 다다르기 전, 뭉치가 길가의 낯익은 표지판을 가리킨다."},
    {"who":"mungchi","text":"어? 저 표지판 아까도 봤는데?"},
    {"who":"narr","text":"뭉치가 표지판 기둥에 작은 표시를 남긴다."},
    {"who":"mungchi","text":"다음에 보면 알겠지!"},
    {"who":"mungchi","text":"뭐, 일단 저기 사람부터 구하자!"},
    {"who":"narr","text":"무너진 휴게소의 닫힌 문 안쪽에서 두드리는 소리가 들린다."},
    {"who":"fox","text":"거기 사람 있어요? 문 앞에 뭐가 걸린 것 같은데."},
    {"who":"narr","text":"모루가 문에서 한 걸음 물러난다."},
    {"who":"fox","text":"밖에 위험한 게 있으면 먼저 처리해요. 안에 있는 사람들은 제가 챙길게요."},
  ] },
  { id: 'join_fox', grp: '1회차 1장 · 모래 고개', title: '모루 합류 — 무너진 휴게소', when: { join: 'fox' }, lines: [
    {"who":"narr","text":"무너진 휴게소의 문이 열린다. 문 밖에 나온 모루에게 좀비 하나가 달려든다."},
    {"who":"narr","text":"모루가 한 걸음 내딛고 가볍게 원투를 날린다. 좀비가 나가떨어진다."},
    {"who":"narr","text":"모루는 아무렇지도 않게 글러브를 벗는다. 솥에서 국밥 냄새가 나고 모루가 그릇을 내민다."},
    {"who":"fox","text":"…문 열어 줘서 고마워요. 배고프죠? 일단 먹고 얘기해요."},
    {"who":"narr","text":"모루가 남은 그릇을 정리한다."},
    {"who":"fox","text":"놀이공원 사고 이후로 가족을 찾으러 오는 분들이 있었어요."},
    {"who":"fox","text":"다들 밥도 제대로 못 드시길래 여기 들르실 때마다 한 그릇씩 드렸죠."},
    {"who":"narr","text":"모루가 그릇을 내려놓고 지휘관의 장비를 살핀다."},
    {"who":"fox","text":"다른 사람들도 구하러 다니는 거예요?"},
    {"who":"narr","text":"지휘관이 고개를 끄덕인다."},
    {"who":"fox","text":"그럼 나도 갈게요. 밥은 해 줄 수 있고, 싸우는 것도 자신 있으니까."},
  ] },
  { id: 'br_infirmary_approach', grp: '1회차 1장 · 모래 고개', title: '다시 만난 표지판', when: { cycle: 1, L: 10, beforeClear: true }, lines: [
    {"who":"narr","text":"보건소에 도착하기 직전 또 같은 표지판이 나타난다. 뭉치가 기둥을 확인한다. 전에 남긴 표시가 그대로 있다."},
    {"who":"mungchi","text":"잠깐만! 이거 내가 해 놓은 표시잖아!"},
    {"who":"mungchi","text":"우리 계속 앞으로 달렸는데 왜 다시 여기야?"},
    {"who":"narr","text":"보건소 앞에서 의료 인력이 부대를 향해 손을 흔든다."},
    {"who":"medic","text":"부상자 생기면 저희가 도울게요! 길 좀 열어 주세요!"},
  ] },
  { id: 'br_bori_discover', grp: '1회차 1장 · 모래 고개', title: '고개 보건소', when: { cycle: 1, L: 10, clear: true }, lines: [
    {"who":"narr","text":"고개 보건소 앞. 보리가 구급 가방을 들고 나온다."},
    {"who":"bori","text":"어머, 다치신 분 계세요? 잠깐만요. 그 팔 좀 보여 주세요."},
    {"who":"narr","text":"보리가 주민의 팔에 붕대를 감고 상태를 확인한다."},
    {"who":"bori","text":"네, 됐어요! 당분간은 무거운 거 들지 마세요."},
    {"who":"narr","text":"보리가 멀어지는 몬스터를 발견한다."},
    {"who":"bori","text":"어머! 저 아이 좀 보세요!"},
    {"who":"mungchi","text":"어디? 좀비?"},
    {"who":"bori","text":"다리가 저렇게 짧은데 얼마나 열심히 뛰는지 봐요. 너무 귀엽지 않아요?"},
    {"who":"narr","text":"뭉치가 몬스터와 보리를 번갈아 바라본다."},
    {"who":"mungchi","text":"……저게?"},
    {"who":"bori","text":"네!"},
    {"who":"narr","text":"보리가 활짝 웃다가 보건소 쪽으로 돌아선다."},
    {"who":"bori","text":"아, 지휘관님. 여기 계신 환자분들도 같이 데려가 주실 수 있어요?"},
    {"who":"narr","text":"지휘관이 고개를 끄덕인다."},
    {"who":"bori","text":"감사해요! 가는 동안은 제가 돌볼게요!"},
  ] },
  { id: 'join_bori', grp: '1회차 1장 · 모래 고개', title: '보리 합류 — 현장에 가고 싶어요', when: { join: 'bori' }, lines: [
    {"who":"bori","text":"지휘관님, 다음 출격에는 저도 데려가 주세요!"},
    {"who":"bori","text":"환자가 생기면 현장에서 바로 처치하는 게 좋으니까요."},
    {"who":"bori","text":"그리고 출격할 때마다 신기한 아이들을 그렇게 많이 만나신다면서요? 저도 보고 싶어요!"},
    {"who":"narr","text":"보리가 구급 가방을 단단히 멘다."},
    {"who":"bori","text":"걱정 마세요. 간호는 제가 전문가니까요."},
  ] },
  { id: 'br_urak_standoff', grp: '1회차 1장 · 모래 고개', title: '막힌 셔틀 정류장', when: { cycle: 1, L: 15, beforeClear: true }, lines: [
    {"who":"narr","text":"표시가 남아 있는 표지판 옆의 오래된 셔틀 정류장. 이번에는 금관을 쓴 거대한 우락이가 방망이를 들고 길을 가로막는다."},
    {"who":"urak","text":"아직 못 지나가! 아무도 집에 못 가!"},
    {"who":"mungchi","text":"왜? 언제까지 여기 있어야 하는데?"},
    {"who":"urak","text":"아직 안 왔잖아!"},
    {"who":"mungchi","text":"누가?"},
    {"who":"narr","text":"우락이는 대답하지 않고 방망이를 들어 올린다."},
    {"who":"urak","text":"내 방망이 맛 좀 볼래?"},
  ] },
  { id: 'dawn1_1', grp: '1회차 1장 · 모래 고개', title: '새벽 — 처음 돌아올 곳', when: { cycle: 1, L: 15, clear: true }, lines: [
    {"who":"narr","text":"대왕을 쓰러뜨리자 금관이 깨진다. 우락이가 텅 빈 길 너머를 한동안 바라본다."},
    {"who":"urak","text":"…지나가라. 다들, 지나가."},
    {"who":"narr","text":"우락이는 모래와 먼지 속으로 사라지고 새벽이 밝는다. 뭉치가 정류장 너머로 달려 나간다. 이번에는 같은 고개가 다시 나타나지 않는다. 처음 보는 넓은 땅과 멀리 이어지는 길이 펼쳐진다."},
    {"who":"mungchi","text":"지휘관! 길이 나왔어! 이번엔 진짜야!"},
    {"who":"narr","text":"먼지가 걷힌 표지판에 '놀이공원 앞'이 적혀 있다. 뭉치가 잠깐 표지판을 바라본다. 지휘관의 시선도 같은 방향을 향한다."},
    {"who":"narr","text":"구조된 주민들 중 한 할머니가 어깨에 메고 있던 보따리를 내려놓는다. 허리를 펴고 주변을 둘러본다."},
    {"who":"p01Elder","text":"아이고, 이제 좀 짐을 내려놔도 되겠구먼."},
    {"who":"p01Elder","text":"여기서 살면 어떻겠어?"},
    {"who":"narr","text":"다른 주민들도 하나둘 짐을 내려놓는다. 모루가 가져온 솥을 바닥에 내려놓는다."},
    {"who":"fox","text":"그럼 오늘 저녁은 앉아서 천천히 먹어요. 이제 서둘러 갈 데도 없잖아요."},
    {"who":"narr","text":"보리가 환자들이 쉴 자리를 살펴본다."},
    {"who":"bori","text":"저쪽은 햇볕이 잘 드네요! 아픈 분들이 쉬기 좋겠어요."},
    {"who":"narr","text":"뭉치가 주변을 둘러보다 지휘관을 바라본다."},
    {"who":"mungchi","text":"그럼 우리 이제 돌아올 데가 생긴 거야?"},
    {"who":"narr","text":"지휘관이 고개를 끄덕인다. 뭉치가 활짝 웃으며 확성기를 들어 올린다."},
    {"who":"mungchi","text":"좋아! 그럼 여기부터 우리 마을이다!"},
    {"who":"narr","text":"주민들이 건물을 지을 자리를 정한다. 할머니가 우물 자리를 살피고 뭉치가 빈터를 가리킨다."},
    {"who":"p01Elder","text":"물은 여기서 길어 쓰면 되겠구먼. 사람 사는 데 물부터 있어야지."},
    {"who":"fox","text":"솥은 이쪽에 둘게요. 앞으로 여기가 국밥집이에요."},
    {"who":"bori","text":"저는 저기 보건소를 마련할게요. 아프시면 참지 말고 찾아오세요!"},
    {"who":"mungchi","text":"그럼 이 빈터는 훈련마당! 사람도 모으고, 총도 손보고, 다음 출격 준비도 여기서 하자!"},
    {"who":"mungchi","text":"이제 돌아오면 다 같이 쉬고 이야기도 할 수 있겠다!"},
  ] },

  { id: 'br_p02_chief', grp: '1회차 2장 · 눈보라 기지', title: '처음 부르는 이름', when: { firstDefenseSafe: true }, lines: [
    {"who":"narr","text":"주민들이 다음 밤 당번과 거처 문제를 물으러 할머니에게 모인다."},
    {"who":"resident","text":"할머니, 오늘 밤에는 누가 보초를 서면 될까요?"},
    {"who":"resident","text":"저희 집 옆에 빈자리가 있는데, 새로 온 사람들한테 내줘도 될까요?"},
    {"who":"p01Elder","text":"아이고, 하나씩 좀 물어봐."},
    {"who":"mungchi","text":"아하하! 할머니 완전히 촌장님이네!"},
    {"who":"resident","text":"그러게요. 앞으로 촌장님이라고 부를까요?"},
    {"who":"p01Elder","text":"참말로 사람 귀찮게들 하네. 그래, 장작부터 좀 가져와 봐."},
  ] },
  { id: 'br_penguin_discover', grp: '1회차 2장 · 눈보라 기지', title: '통신실 밖의 발소리', when: { cycle: 1, L: levelAt(1, 15), beforeJoin: 'penguin' }, lines: [
    {"who":"narr","text":"텅 빈 통신 시설. 방울이 헤드셋을 쓰고 마이크 앞에 앉아 있다."},
    {"who":"penguin","text":"여기는 눈보라 기지입니다! 오늘도 눈이 많이 내리고 있어요."},
    {"who":"penguin","text":"밖에 계신 분들은 따뜻하게 입으세요!"},
    {"who":"narr","text":"잠시 기다리지만 아무런 응답이 없다."},
    {"who":"penguin","text":"혹시 듣고 계신 분 있으면 대답해 주세요. 오버!"},
    {"who":"narr","text":"잡음만 들린다."},
    {"who":"penguin","text":"……오늘도 안 들리나?"},
    {"who":"narr","text":"그때 문밖에서 사람들의 목소리가 들린다."},
    {"who":"penguin","text":"어?"},
    {"who":"narr","text":"방울이 헤드셋을 벗고 달려간다."},
    {"who":"penguin","text":"여기 사람 있어요! 여기요!"},
  ] },
  { id: 'join_penguin', grp: '1회차 2장 · 눈보라 기지', title: '진짜 사람이 왔어요', when: { join: 'penguin', minClear: levelAt(1, 15) }, lines: [
    {"who":"narr","text":"통신 시설 앞. 방울이 실제로 들어온 사람들을 보고 헤드셋을 벗는다."},
    {"who":"penguin","text":"수신, 수신! 진짜 사람 목소리다… 아, 울면 안 되는데. 오버!"},
    {"who":"penguin","text":"다들 어디서 오셨어요? 그쪽에도 사람이 많아요?"},
    {"who":"narr","text":"방울이 무전기를 등에 멘다."},
    {"who":"penguin","text":"저도 같이 가면 안 돼요? 통신은 제가 맡을게요. 잘해요, 저!"},
  ] },
  { id: 'join_nabi', grp: '1회차 2장 · 눈보라 기지', title: '나비 합류 — 기지 경계탑', when: { join: 'nabi' }, lines: [
    { who: 'nabi', text: '…너희가 그 시끄러운 부대? 기지가 너무 조용해서. 대답하는 사람이 있는 데로 왔어.' },
    { who: 'nabi', text: '혼자면 먹혀.' },
  ] },
  { id: 'dawn1_2', grp: '1회차 2장 · 눈보라 기지', title: '새벽 — 빙수', when: { cycle: 1, L: levelAt(1, 20), clear: true }, lines: [
    {"who":"narr","text":"금관이 부서지고 회전하던 레이더가 느려진다."},
    {"who":"bingsu","text":"교대 왔어? …그럼 이제 녹아도 돼?"},
    {"who":"mungchi","text":"교대? 무슨 소리야?"},
    {"who":"narr","text":"빙수가 레이더 쪽을 한 번 돌아본다. 눈보라가 짙어지고 시야에서 사라진다. 월드 내내 돌던 경계등과 레이더가 멈추고 새벽이 밝는다."},
    {"who":"narr","text":"방울이 날짜별 무전 기록을 넘긴다. 여러 날짜에는 기록이 빼곡하지만 한 구간만 비어 있다. 앞뒤 기록을 다시 대조하고 손가락으로 빈 부분을 짚는다.","onsite":["penguin"]},
    {"who":"penguin","text":"여기만 이상해요. 앞뒤 날짜는 다 있는데…","onsite":["penguin"]},
    {"who":"penguin","text":"대침식 무렵 것만 비어 있어요.","onsite":["penguin"]},
    {"who":"narr","text":"나비가 방울의 어깨 너머 기록을 바라본다. 졸린 듯했던 눈이 조금 커진다.","onsite":["penguin","nabi"]},
    {"who":"penguin","text":"언니, 혹시 뭔가 알아요?","onsite":["penguin","nabi"]},
    {"who":"nabi","text":"……일단 챙겨. 나중에 보자.","onsite":["penguin","nabi"]},
    {"who":"narr","text":"날짜별 무전 기록에 대침식 무렵의 한 구간만 비어 있다.","without":"penguin"},
    {"who":"narr","text":"기지 지도에서 도시로 이어지는 길을 확인한다."},
    {"who":"penguin","text":"도시 쪽에도 시설이 있네요! 거기도 사람이 있을까요?","onsite":["penguin"]},
    {"who":"mungchi","text":"그럼 다음엔 저기로 간다!"},
  ] },

  { id: 'br_p03_city_entry', grp: '1회차 3장 · 무너진 도시', title: '집을 지으러 가자', when: { cycle: 1, L: levelAt(2, 1), beforeClear: true }, lines: [
    {"who":"narr","text":"눈보라 기지에서 돌아온 마을. 국밥집에는 줄, 보건소에는 천막 아래 대기하는 주민들."},
    {"who":"p01Elder","text":"이젠 천막 말고 제대로 된 집을 좀 지어야겠구나."},
    {"who":"fox","text":"저도 식당을 좀 넓히고 싶어요. 서서 국밥 드시는 분들이 생겼거든요.","onsite":["fox"]},
    {"who":"penguin","text":"여기 보세요! 도시 쪽에 자재 창고가 표시되어 있어요!","onsite":["penguin"]},
    {"who":"narr","text":"기지에서 가져온 지도에 도시의 자재 창고가 표시되어 있다.","without":"penguin"},
    {"who":"mungchi","text":"좋아! 이번엔 우리 집을 지으러 가는 거야!"},
  ] },
  { id: 'join_cat', grp: '1회차 3장 · 무너진 도시', title: '쪽지 합류 — 본사 사무실', when: { join: 'cat', minClear: levelAt(2, 10) }, lines: [
    { who: 'narr', text: '본사 사무실. 먼지 쌓인 책상 사이에서 누가 서류를 정리하고 있다.' },
    { who: 'cat', text: '안녕하세요. 오늘이 며칠인지… 마감이… 아, 회사가 없구나. 와.' },
  ] },
  { id: 'br_p03_houses', grp: '1회차 3장 · 무너진 도시', title: '진짜 우리 집', when: { cycle: 1, L: levelAt(2, 10), clear: true }, lines: [
    {"who":"narr","text":"귀환 후 주민들이 목재와 자재를 옮기고 지붕을 올린다."},
    {"who":"narr","text":"새로 지어진 집에서 뭉치가 창문을 열었다 닫았다 한다."},
    {"who":"mungchi","text":"봐봐! 문도 있고 창문도 있어!"},
    {"who":"fox","text":"집이니까 당연히 있죠.","onsite":["fox"]},
    {"who":"mungchi","text":"비 와도 안 새겠지? 바람 불어도 안 날아가겠지?"},
    {"who":"narr","text":"뭉치가 창밖으로 고개를 내밀고 활짝 웃는다."},
    {"who":"mungchi","text":"이야! 진짜 우리 집이다!"},
  ] },
  { id: 'br_p03_open_road', grp: '1회차 3장 · 무너진 도시', title: '새로 세운 표지판', when: { cycle: 1, L: levelAt(2, 20), beforeClear: true }, lines: [
    {"who":"narr","text":"본사 중심부. 주민들과 함께 만든 통로를 따라 부대가 들어선다."},
    {"who":"cat","text":"이쪽입니다! 지난번에 주민들과 함께 통로를 만들어 뒀어요.","onsite":["cat"]},
    {"who":"narr","text":"와장창이 주민들이 새로 설치한 나무 표지판을 뽑아 부순다."},
    {"who":"cat","text":"아! 그거 어제 새로 달아 놓은 건데!","onsite":["cat"]},
    {"who":"narr","text":"와장창은 무너진 벽을 다시 쌓기 시작한다. 주민들이 뒤로 물러선다."},
    {"who":"cat","text":"거기는 길입니다! 사람들이 다니는 길이라고요!","onsite":["cat"]},
    {"who":"jangchang","text":"원래 벽이 있던 자리다."},
    {"who":"cat","text":"그건 예전 이야기잖습니까!","onsite":["cat"]},
    {"who":"jangchang","text":"공사 중! 싹 다 밀어 버린다!"},
  ] },
  { id: 'dawn1_3', grp: '1회차 3장 · 무너진 도시', title: '새벽 — 다시 열린 길', when: { cycle: 1, L: levelAt(2, 20), clear: true }, lines: [
    {"who":"narr","text":"금관이 부서지자 인부들이 멈춘다."},
    {"who":"jangchang","text":"……원래대로는 안 되는구나."},
    {"who":"narr","text":"와장창이 폐허 너머로 후퇴한다. 주민들이 열린 통로로 나온다."},
    {"who":"narr","text":"부대와 주민들이 새 표지판을 다시 세운다. 다음 날 돌아와도 길과 표지판이 그대로 남아 있다."},
    {"who":"cat","text":"드디어 지도를 다시 그릴 필요가 없어졌습니다!","onsite":["cat"]},
    {"who":"mungchi","text":"축하해! 이제 일 좀 줄겠네!","onsite":["cat"]},
    {"who":"cat","text":"네! 그럼 남는 시간에 회의를….","onsite":["cat"]},
    {"who":"mungchi","text":"아니, 좀 쉬라고!","onsite":["cat"]},
    {"who":"narr","text":"해방 뒤 접근 가능해진 본사 문서 보관실에서 오래된 경위서를 발견한다."},
    {"who":"narr","text":"일시적인 전력 이상으로 행사를 중단함."},
    {"who":"narr","text":"사상자 없음."},
    {"who":"narr","text":"기타 특이사항 없음."},
    {"who":"penguin","text":"어? 놀이공원 축제 때 일이네요.","onsite":["penguin"]},
    {"who":"narr","text":"경위서에는 놀이공원 축제의 날짜와 제목이 적혀 있다.","without":"penguin"},
    {"who":"nabi","text":"…이게 전부야?","onsite":["nabi"]},
    {"who":"mungchi","text":"행사가 중단됐다는데, 무슨 일이 있었는지는 안 써 있네."},
    {"who":"cat","text":"……이 서류는 제가 보관하겠습니다.","onsite":["cat"]},
    {"who":"narr","text":"멀리 송신탑에 불 하나가 켜져 있다."},
    {"who":"penguin","text":"어? 저기 불이 켜졌어요!","onsite":["penguin"]},
    {"who":"narr","text":"휴대 무전기를 꺼내 보지만 응답이 없다."},
    {"who":"penguin","text":"저기에도 누가 있는 걸까요?","onsite":["penguin"]},
    {"who":"narr","text":"트럭이 멀어져도 불은 켜져 있다."},
  ] },

  { id: 'join_sprite', grp: '1회차 4장 · 버섯 숲', title: '이슬 합류 — 숲 속 추모비', when: { join: 'sprite' }, lines: [
    { who: 'narr', text: '숲 속 추모비. 균사에 덮인 비석을 누군가 천으로 닦고 있다.' },
    { who: 'sprite', text: '신호탄 보고 왔구나. 줄 하나 던져 줄래? …아니, 내가 당길게. 버티기만 해.' },
  ] },
  { id: 'dawn1_4', grp: '1회차 4장 · 버섯 숲', title: '새벽 — 내일 또 오자', when: { cycle: 1, L: levelAt(3, 20), clear: true }, lines: [
    {"who":"narr","text":"금관이 부서진 뒤 균사가 힘을 잃는다. 뽀글이가 비석을 향해 마지막 힘으로 균사를 걷어 낸다."},
    {"who":"bogeul","text":"……또 지저분해졌네."},
    {"who":"bogeul","text":"이름이 아파……. 그래도 남겨 둘게."},
    {"who":"narr","text":"뽀글이는 더 이상 움직이지 않는다."},
    {"who":"narr","text":"균사가 걷힌 비석에 ‘한밤 놀이공원 — 마지막 퍼레이드의 밤 / 그날 돌아오지 못한 사람들을 기억하며’가 드러난다."},
    {"who":"penguin","text":"한밤 놀이공원…… 마지막 퍼레이드의 밤.","onsite":["penguin"]},
    {"who":"cat","text":"……잠시만요.","onsite":["cat"]},
    {"who":"narr","text":"도시에서 가져온 경위서를 다시 펼친다."},
    {"who":"mungchi","text":"거기에 아무도 안 다쳤다고 써 있지 않았어?"},
    {"who":"mungchi","text":"……그럼 왜 아무도 없었다고 쓴 거야?"},
    {"who":"narr","text":"뭉치와 지휘관이 한동안 비석의 이름들을 바라본다."},
    {"who":"sprite","text":"어? 내 천인데.","onsite":["sprite","fox"]},
    {"who":"fox","text":"알아. 빨았어.","onsite":["sprite","fox"]},
    {"who":"sprite","text":"내일 또 닦아야 하는데.","onsite":["sprite","fox"]},
    {"who":"fox","text":"그럼 내일 또 오면 되지.","onsite":["sprite","fox"]},
    {"who":"sprite","text":"같이?","onsite":["sprite","fox"]},
    {"who":"fox","text":"그래. 도시락 싸 줄 테니까 아침 일찍 출발하자.","onsite":["sprite","fox"]},
  ] },

  { id: 'join_newt', grp: '1회차 5장 · 용암 협곡', title: '영차 합류 — 협곡 갱도', when: { join: 'newt' }, lines: [
    { who: 'narr', text: '협곡 갱도 입구. 어디선가 노랫소리가 들린다.' },
    { who: 'newt', text: '허허, 종소리 듣고 왔나! 어깨 좀 빌려 주게. 영차! …허리야.' },
  ] },
  { id: 'dawn1_5', grp: '1회차 5장 · 용암 협곡', title: '새벽 — 불이 켜지는 마을', when: { cycle: 1, L: levelAt(4, 20), clear: true }, lines: [
    {"who":"narr","text":"넘치던 불길이 잦아들고, 침식에 끌려 움직이던 빈 수레가 멈춘다. 셔터가 더 이상 오르내리지 않는다."},
    {"who":"mungchi","text":"……조용하다."},
    {"who":"newt","text":"그러게 말일세. 이제야 제대로 손을 볼 수 있겠군.","onsite":["newt"]},
    {"who":"narr","text":"안전한 내부 설비를 확인하다 오래된 발전소 일지가 보인다. 펼친 페이지의 한 줄에 ‘20:41’이 남아 있다."},
    {"who":"cat","text":"……이 일지는 가져가겠습니다.","onsite":["cat"]},
    {"who":"narr","text":"한동안 준비와 점검을 마친 뒤 마을로 귀환한다. 어둑했던 마을에 불빛이 하나씩 들어온다."},
    {"who":"fox","text":"오늘은 다들 얼굴 보고 밥 먹겠네!","onsite":["fox"]},
    {"who":"newt","text":"자, 퇴근일세! 오늘은 불 켜 놓고 밥 먹자고!","onsite":["newt"]},
    {"who":"narr","text":"가까운 놀이공원의 대관람차와 놀이시설에 불이 하나씩 켜진다."},
    {"who":"sprite","text":"어? 저기도 불 켜졌다!","onsite":["sprite"]},
    {"who":"mungchi","text":"……곰곰이."},
    {"who":"fox","text":"뭐라고?","onsite":["fox"]},
    {"who":"mungchi","text":"……뭐지?"},
  ] },

  { id: 'join_puppy', grp: '1회차 6장 · 한밤 놀이공원', title: '짤랑 합류 — 공원 매표소', when: { join: 'puppy' }, lines: [
    { who: 'narr', text: '공원 매표소. 불 꺼진 창구 안에서 누가 손을 흔든다.' },
    { who: 'puppy', text: '마지막 표예요~ …어머, 뭉치?' },
    { who: 'puppy', text: '퍼레이드 뭉치가 대장이 됐어? …표 있으세요? 농담이에요. 들어와요.' },
  ] },
  { id: 'br_p06_park_entry', grp: '1회차 6장 · 한밤 놀이공원', title: '다시 켜진 불빛', when: { cycle: 1, L: levelAt(5, 1), beforeClear: true }, lines: [
    {"who":"narr","text":"밤사이 불이 켜진 놀이공원이 멀리 보인다."},
    {"who":"mungchi","text":"지휘관, 어제 불 켜진 곳 있잖아. 밤새 거기 생각만 나더라."},
    {"who":"mungchi","text":"곰곰이를 찾아야 할 것 같아. 왜인지는 모르겠는데."},
    {"who":"mungchi","text":"어? 다들 뭐 해? 이번엔 우리가 좀 개인적으로 가 보려는 건데."},
    {"who":"fox","text":"그래서? 너희 둘만 보내게?","onsite":["fox"]},
    {"who":"mungchi","text":"…하하! 좋아, 그럼 같이 가자!"},
  ] },
  { id: 'confession', grp: '1회차 6장 · 한밤 놀이공원', title: '둘만의 약속', when: { cycle: 1, L: levelAt(5, 15), clear: true }, lines: [
    {"who":"narr","text":"모닥불. 뭉치가 확성기를 무릎에 올려놓고 오래 말이 없다. 지휘관이 곁에 앉는다."},
    {"who":"mungchi","text":"나 여기서 일했어. 퍼레이드 맨 앞, 곰곰이 옆에서."},
    {"who":"mungchi","text":"곰곰이 탈 안에 하루가 있었어. 내가 퍼레이드 일 시작한 게 하루 때문이야."},
    {"who":"mungchi","text":"우리 같은 고아원에서 자랐거든. 가족이나 다름없었지."},
    {"who":"mungchi","text":"내가 무슨 말을 해도 그 녀석은 몸짓으로 받아 줬어. 둘이 맞춰 보지도 않았는데 손님들이 막 웃고 그랬다?"},
    {"who":"mungchi","text":"하하. 우리 진짜 잘 맞았는데."},
    {"who":"mungchi","text":"약속했거든. 손님 다 보내고 나면, 우리 둘만 마지막 퍼레이드 하자고."},
    {"who":"mungchi","text":"불이 났고, 하루가 가라고 했어. 사람들 데리고 가라고. …그래서 나만 나왔어."},
    {"who":"mungchi","text":"…그래서 그렇게 찾고 싶었나 봐."},
    {"who":"mungchi","text":"저 탈 안에 누가 있는지 확인하고 싶어. …이번엔 그냥 돌아오고 싶지 않아. 지휘관, 끝까지 같이 있어 줄래?"},
    {"who":"narr","text":"지휘관이 곁에 남아 뭉치의 부탁을 받아 준다."},
  ] },
  { id: 'br_p06_empty_costume', grp: '1회차 6장 · 한밤 놀이공원', title: '중심 광장', when: { cycle: 1, L: levelAt(5, 20), beforeClear: true }, lines: [
    {"who":"narr","text":"중심 광장. 곰곰이가 부대를 발견하고 반가운 듯 손을 흔든다."},
    {"who":"mungchi","text":"…곰곰아."},
    {"who":"narr","text":"곰곰이가 허리를 숙이고 손을 내민다. 뭉치가 손을 뻗으려는 순간 부대 주변으로 적들이 몰려온다."},
    {"who":"mungchi","text":"저대로 두면 우리도 다쳐. 일단 멈춰야겠어."},
    {"who":"mungchi","text":"이번에는 내가 앞에 설게."},
    {"who":"fox","text":"그래. 앞은 네가 맡아. 뒤는 우리가 맡을 테니까.","onsite":["fox"]},
    {"who":"nabi","text":"준비됐습니다.","onsite":["nabi"]},
    {"who":"mungchi","text":"…좋아! 숫자부대, 출발!"},
  ] },
  { id: 'ending1', grp: '1회차 6장 · 한밤 놀이공원', title: '빈 탈 — 우리가 해냈다', when: { cycle: 1, ending: true }, lines: [
    {"who":"narr","text":"금관이 부서진다. 곰곰이가 쓰러지고 탈이 열린다. 뭉치가 조심스럽게 탈 머리를 들어 올린다. 안은 비어 있다."},
    {"who":"mungchi","text":"…없네. 안에 아무도 없어. 하하. 원래 없었나 봐."},
    {"who":"narr","text":"뭉치가 빈 탈을 끌어안은 채 한동안 움직이지 않는다. 동료들은 아무 말 없이 기다린다. 지휘관은 먼저 돌아서지 않는다."},
    {"who":"narr","text":"한참 뒤 뭉치가 조심스럽게 탈을 내려놓는다. 고개를 들자 아직 자신을 기다리는 동료들이 보인다."},
    {"who":"mungchi","text":"…가자. 다들 기다리겠다."},
    {"who":"narr","text":"뭉치가 먼저 걸음을 옮기고 지휘관과 부대가 뒤따른다. 공원 조명은 여전히 켜져 있다."},
    {"who":"narr","text":"안전 귀환. 불 켜진 마을, 주민들이 부대를 반긴다. 주민들이 그릇과 의자를 나르고 긴 식탁을 마련한다."},
    {"who":"newt","text":"이 정도면 튼튼하겠네. 자, 마음껏 먹어!","onsite":["newt"]},
    {"who":"cat","text":"오늘은 승전 보고와 물자 정산을 마친 다음에…","onsite":["cat"]},
    {"who":"fox","text":"밥부터 먹어. 다 식겠다.","onsite":["fox"]},
    {"who":"cat","text":"…그럼 식사 후에 하겠습니다.","onsite":["fox","cat"]},
    {"who":"sprite","text":"지휘관! 여기!","onsite":["sprite"]},
    {"who":"narr","text":"동료들이 옆자리를 비워 준다."},
    {"who":"mungchi","text":"자, 오늘은 아무도 출격 안 한다! 대장 명령이야!"},
    {"who":"fox","text":"네가 제일 먼저 밥 먹어.","onsite":["fox"]},
    {"who":"mungchi","text":"…국밥 한 그릇 더!"},
    {"who":"fox","text":"벌써?","onsite":["fox"]},
    {"who":"narr","text":"뭉치가 웃는다. 지휘관도 동료들이 마련한 자리에 앉는다. 마을 사람들이 식사를 나누고 이야기한다."},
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
    { who: 'narr', text: '밤. 진짜 불꽃놀이. 뭉치와 부대 모두가 함께 불꽃을 본다.', fire: true },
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

/* ---------- 인연(STORY.md 10.2 · lore/CHARACTERS.md 9절 — 6a-E2) ----------
   BOND_LINES[id][단계 − 1] = { text, need?: 본 장면 id, mate?: 합류해 있어야 할 동료 } — 단계가 오르면 마을 알림 한 줄.
   단계: 1 아는 사이(만남) · 2 믿는 동료(마을에서 둘이 하는 일) · 3 등을 맡기는 사이(트럭 위) · 4 속을 아는 사이(그늘의 뒷말) · 5 약속.
   과거를 드러내는 줄(need)은 그 장면을 본 뒤에만 나온다 — 점수는 그대로 쌓인다 */
export const BOND_NAMES = ['', '아는 사이', '믿는 동료', '등을 맡기는 사이', '속을 아는 사이', '약속'];
export const BOND_LINES = {
  mungchi: [
    { text: '지휘관! 인원 점검 같이 하자! …아, 둘이면 금방 끝나네. 하하.' },
    { text: '광장에서 확성기 연습 할 건데 같이 할래? 너는 숫자만 세. 내가 크게 외칠게!' },
    { text: '트럭 위에서 보니까 길이 짧아 보여. 지휘관이 세어 주면 더 짧아.' },
    { text: '하루 얘기, 처음 한 게 너라서 다행이야. 이제 그 이름 부르는 거 조금 덜 무서워.', need: 'confession' },
    { text: '약속할게. 이번엔 안 도망가. 끝까지 같이 세. 마지막 한 명까지!', need: 'confession' },
  ],
  bori: [
    { text: '지휘관님, 맥박 좀 볼게요. …빠르네요. 처음엔 다 그래요.' },
    { text: '보건소 약장 이름표 붙이는 거 도와줄래요? 지휘관님 글씨 반듯하네요.' },
    { text: '트럭 짐칸에서 붕대 감을 때 지휘관님이 잡아 주니까 손이 안 떨려요.' },
    { text: '첫 환자들, 집에 보낸 거 저예요. 그래서 이제 아무도 혼자 안 보내요. …지휘관님도요.', need: 'dawn1_1' },
    { text: '약속해요. 지휘관님 이름도 제가 적을게요. 구한 사람 쪽에요.', need: 'dawn1_1' },
  ],
  nabi: [
    { text: '…너 조용하네. 좋아. 옆에 누워도 돼?' },
    { text: '사격장 같이 가. …아니, 나 자는 동안 표적만 봐 줘.' },
    { text: '트럭 지붕이 제일 높아. …네가 밑에 있으니까 잘 잤어.' },
    { text: '…그 녹음, 내 목소리 맞아. 대기한다고 했어. 이번엔 안 해.', need: 'tape2' },
    { text: '약속. 다음엔 명령 말고 너를 따를게. …틀리면 말해 줘.', need: 'tape2' },
  ],
  fox: [
    { text: '지휘관, 밥은 먹었어요? …안 먹은 얼굴이네. 앉아요.' },
    { text: '휴게소 솥 다시 걸었어요. 같이 국 끓여요. 간은 지휘관이 봐요.' },
    { text: '트럭에서 보니까 지휘관 어깨가 굳었어요. 주먹 쥘 때 숨 쉬어요.' },
    { text: '마지막 경기, 수건은 내가 던졌어요. 질 것 같아서가 아니라 무서워서. …처음 말해요.' },
    { text: '끝까지 코너에 서 줄게요. 지휘관이 수건 찾으면 내가 숨길 거예요.' },
  ],
  penguin: [
    { text: '지휘관님 목소리 주파수 저장했어요! 이제 언제든 잡혀요. 오버!' },
    { text: '무전탑 안테나 닦는 거 도와주세요! 높은 데는… 나비 언니한테 부탁하면 자요.' },
    { text: '트럭 무전 상태 양호! 지휘관님이 대답해 주니까 잡음이 하나도 안 무서워요.' },
    { text: '통신실에 혼자 있을 때 대답 없는 무전을 사흘 들었어요. 그래서 지금 이렇게 떠드는 거예요. 오버.' },
    { text: '약속이에요. 지휘관님 무전은 제가 제일 먼저 받을게요. 하나도 안 놓쳐요. 오버!' },
  ],
  cat: [
    { text: '안녕하십니까. 오늘부터 지휘관님 일정 관리를 맡겠습니다. …제가 하고 싶어서요.' },
    { text: '본부 서류함 정리, 같이 하시겠습니까? 「버릴 것」 칸이 비어 있어서 좋네요.' },
    { text: '트럭 위에서는 메모를 못 합니다. 흔들려서요. 그래서 그냥 지휘관님 옆에서 쉽니다.' },
    { text: '경위서의 「사상자 없음」, 제가 쳤습니다. 지금은 그 칸을 고쳐 쓰고 싶습니다.', need: 'dawn1_3' },
    { text: '약속드리겠습니다. 다음 보고서는 사실대로 쓰겠습니다. 서명은 같이 해 주십시오.', need: 'dawn1_3' },
  ],
  sprite: [
    { text: '왔구나. 차 한 잔 해. 손 줘 봐… 굳은살이 꽤 있네.' },
    { text: '숲길 같이 걸을래? 버섯 따는 거 말고, 그냥 걷는 거.' },
    { text: '트럭에서 밧줄 정리할 때 네가 끝을 잡아 주면 금방이야.' },
    { text: '추모비, 7년을 혼자 닦았어. 이제 같이 닦을 사람이 생겨서… 좀 쑥스럽네.', need: 'dawn1_4' },
    { text: '약속. 네가 놓치는 손은 내가 잡을게. 한번 잡은 건 안 놔.' },
  ],
  newt: [
    { text: '허허, 새 반장님인가! 인사 노래 한 소절 받게나. 영차~' },
    { text: '대장간 화덕 불 지피는 거 같이 하세! 장작은 내가, 박수는 자네가!' },
    { text: '트럭 위에선 노래가 잘 퍼지지. 자네가 박자를 맞추니 다들 잠이 잘 오더구먼.' },
    { text: '점검 연기 서류에 도장 찍은 게 날세. 그날 비번이었고. …그 뒤로 쉬는 날을 못 쓰겠더군.', need: 'dawn1_5' },
    { text: '약속하지. 다음 점검은 안 미뤄. 자네 쉬는 날도 내가 챙겨 줌세!' },
  ],
  puppy: [
    { text: '단골님~ 첫 방문 기념 할인권이에요. 유효기간은… 평생?' },
    { text: '기념품 가게 진열 같이 해요. 단골님이 고른 건 무조건 잘 팔려요.' },
    { text: '트럭 위에서 셈해 보니까요, 오늘도 남는 장사예요. 사람이요.' },
    { text: '그날 밤 마지막 표 판 거 저예요. 표 산 손님 얼굴 다 기억해요. …다 세어 봤어요.', need: 'ending1' },
    { text: '약속해요. 그 손님들 배웅할 때 단골님 옆에 있을게요. 이건 공짜예요.', need: 'ending1' },
  ],
};
/* 광장 방문 한 줄(STORY.md 10.2): 출격이 끝난 저녁 마을에 와 있는 동료가 누르면 하는 말. need · mate는 BOND_LINES와 같다 */
export const PLAZA_LINES = {
  mungchi: [
    { text: '광장 한가운데서 인원 점검 중! 하나, 둘… 비둘기도 세도 돼?' },
    { text: '확성기 건전지 갈았어! 이제 마을 끝까지 들려! …너무 들리나?' },
    { text: '오늘은 퍼레이드 노래 안 불러. …조금만 부를까.' },
    { text: '짤랑이 또 내 옛날 사진 팔고 있어! 지휘관, 사지 마! …몇 장 남았대?', mate: 'puppy' },
  ],
  bori: [
    { text: '명부에 오늘 이름 셋 더 적었어요. 다 깨어 있는 사람이에요.' },
    { text: '커피 끊었어요. 이건 보리차예요. …색이 진하다고요? 기분 탓이에요.' },
    { text: '지휘관님, 물 마셨어요? 안 마셨죠. 여기요.' },
    { text: '모루 씨, 밥을 산처럼 주지 마요. …저도 한 그릇만 더요.', mate: 'fox' },
  ],
  nabi: [
    { text: '…여기 볕 좋아. 십 분만.' },
    { text: '저기 지붕 위가 마을에서 제일 잘 보여. 다 세어 봤어. 다 있어.' },
    { text: '방울이 언니라고 불러. …싫진 않아.', mate: 'penguin' },
    { text: '…밥 먹다 잔 거 아냐. 다 먹고 잔 거야.', mate: 'fox' },
  ],
  fox: [
    { text: '고개 너머에서 온 사람들, 다 배고픈 얼굴이었어요. 국 두 솥 끓였어요.' },
    { text: '광장 벤치 고쳤어요. 앉아 봐요. …안 부서지죠?' },
    { text: '나비 씨가 또 밥 먹다 잠들었어요. 깨우지 마요, 다 먹은 거 같으니까.', mate: 'nabi' },
    { text: '보리 선생님이 살찐대요. 그래서 반찬을 늘렸어요. 밥은 그대로.', mate: 'bori' },
  ],
  penguin: [
    { text: '마을 무전 상태 양호! 잡음이 줄었어요. 사람이 많아져서 그런가 봐요, 오버!' },
    { text: '오늘 들은 무전 중에 제일 좋은 거요? 「밥 먹으러 와」요. 오버!' },
    { text: '나비 언니가 지붕에서 자요. 깨우면 혼나요. 그래도 담요는 덮어 줬어요!', mate: 'nabi' },
    { text: '쪽지 씨 메모 몰래 봤는데요, 「점심」이 세 번 적혀 있어요. 오늘 세 번 먹은 거죠?', mate: 'cat' },
  ],
  cat: [
    { text: '광장 게시판 글씨가 삐뚤어서 다시 붙였습니다. …예, 원래대로가 아니라 더 낫게요.' },
    { text: '오늘 할 일: 없음. 처음 써 봅니다. 손이 떨리네요.' },
    { text: '모루 님이 점심을 세 번 주셨습니다. 거절하는 법을 메모해야겠습니다.', mate: 'fox' },
    { text: '온천에서 30분이나 아무것도 안 했어요. 기록입니다. 메모해 둘게요.', need: 'dawn1_5' },
  ],
  sprite: [
    { text: '광장 꽃밭에 약초 좀 심었어. 먹으면 안 되는 것도 있으니까 물어보고 먹어.' },
    { text: '차 우렸어. 한 잔 남았는데… 네 거야.' },
    { text: '아이들이 내 밧줄로 줄넘기를 해. 안 놓는 건 똑같네.' },
    { text: '쪽지가 온천에서 졸았어. 축하해 줘야겠다. 처음이래.', mate: 'cat', need: 'dawn1_5' },
  ],
  newt: [
    { text: '광장에서 노동요 연습 중일세! 따라 부르면 짐이 가벼워지지. 영차~' },
    { text: '허허, 오늘의 아재 개그: 발전소가 왜 쉬냐고? 전기가 나가서! …웃어 주게.' },
    { text: '촌장님께 꽃을 드렸는데 낮잠 베개로 쓰시더라. 허허, 그것도 좋다.' },
    { text: '불씨 녀석이 화덕에서 꾸벅꾸벅 졸더구먼. 쉬엄쉬엄 타야 오래 탄다나.', need: 'dawn1_5' },
  ],
  puppy: [
    { text: '오늘의 특가: 웃음 하나에 웃음 하나. 단골님 먼저 웃어요.' },
    { text: '광장 손님이 늘었어요. 장사꾼은 이런 거 보면 기분 좋아요.' },
    { text: '뭉치 퍼레이드 시절 사진 있는데, 얼마에 살래요? 단골님한텐 반값.' },
    { text: '뭉치가 사진 사 갔어요. 정가로요. 귀엽죠?', mate: 'mungchi' },
  ],
};
/* 광장 방문 자리(엔진이 고르는 곳 — 화면이 그 건물 옆에 동료를 세운다) */
export const PLAZA_SPOTS = ['plaza', 'lodge', 'depot', 'forge', 'camp', 'hq'];

/* ---------- 현장 의뢰(STORY.md 10.1 — 8-E1) ----------
   의뢰를 내는 사람: 2회차 장마다 그 지역에서 합류한 동료. 글은 의뢰의 꼴(quest.js QUESTS의 t)마다 틀 하나 */
export const QUEST_WHO = ['fox', 'penguin', 'cat', 'sprite', 'newt', 'puppy'];
export const QUEST_SRC = {
  drum: '드럼통 폭발', saw: '톱날', bomb: '자폭 좀비 폭발', fire: '길의 불', rock: '낙석', mine: '지뢰', shell: '대포 포탄', charge: '폭약 배낭',
  sniper: '저격수', rocket: '로켓병', flame: '화염병', hero: '대장 스킬',
};
export const QUEST_CAUSE = {
  wall: '벽 · 장갑문', boss: '보스', slam: '내려찍기', stomp: '발 구르기', charge: '돌진', bomb: '자폭 좀비', drum: '드럼통', fire: '불',
  mole: '땅굴 좀비', shell: '대포 포탄', saw: '톱날', mine: '지뢰', gate: '빨간 게이트',
};
const NATIVE_QUEST_METRIC = {
  specialKills: n=>`특수병이 좀비 ${n}마리 이상 처치`,
  heroUses: n=>`대장 기술 ${n}회 이상 사용`,
  specialBossDamage: ()=> '특수병으로 우두머리에게 피해 주기',
  drums: n=>`드럼통 ${n}개 이상 파괴`,
  walls: n=>`벽·문·셔터 ${n}개 이상 파괴`,
  specialUp: n=>`특수병 ${n}회 이상 강화`,
  rocketCrates: ()=> '로켓병 상자를 열고 승리',
  healed: n=>`잃은 병력 ${n}명 이상 회복`,
  companionBossDamage: ()=> '대장 또는 지원 동료가 우두머리에게 피해 주기',
  gateGain: n=>`게이트로 병력 ${n}명 이상 늘리기`,
  teamBossShare: n=>`대장·지원·특수병의 우두머리 피해 기여도 ${Math.round(n*100)}% 이상`,
};
const NATIVE_QUEST_CAUSE={prop:'장애물 충돌',bomb:'폭발 좀비',drum:'드럼통 폭발',fire:'불',mole:'땅굴 공격',mine:'지뢰'};
export const QUEST_TEXT = {
  metric: q=>NATIVE_QUEST_METRIC[q.key](q.n),
  loss: q=>`${q.causes.map(c=>NATIVE_QUEST_CAUSE[c]).join(' · ')}로 병력을 잃지 않고 이기기`,
  bossLoss: q=>`우두머리 일반 공격·충돌로 잃은 병력을 최대 병력의 ${Math.round(q.pct*100)}% 이하로 제한`, 
  kills: (q) => `좀비 ${q.n}마리 이상 처치하고 이기기`,
  kill: (q) => `${QUEST_SRC[q.key]}로 좀비 ${q.n}마리`,
  safe: (q) => `${q.causes.map((c) => QUEST_CAUSE[c]).join(' · ')}에 한 명도 잃지 않고 이기기`,
  flip: (q) => (q.n > 1 ? `빨간 게이트 ${q.n}번 역전` : '빨간 게이트 역전'),
  crate: (q) => `보급 상자 ${q.n}개 열기`,
  treasure: (q) => (q.n > 1 ? `미로 끝 보물 상자 ${q.n}개 열기` : '미로 끝 보물 상자 열기'),
  luck: () => '행운 길에서 중간 이상 상자',
  sp: (q) => `특수병 ${q.n}명과 끝까지`,
  keep: (q) => `병력을 최대의 ${Math.round(q.pct * 100)}% 이상 지키고 이기기`,
};


/* ---------- 2회차 엔딩 · 진보스(STORY.md 10.5 · lore/CHARACTERS.md 9절 — 9-E1) ---------- */
/* 2회차 L60의 대왕 — 그림 · 판 규칙은 그대로, 이름과 띠 글만 */
export const NIGHT_BOSS = {
  name: '밤 방송', kind: '마지막 퍼레이드 차', title: '끝나지 않는 축제의 주인',
  line: '손님 여러분~ 마지막 퍼레이드가 시작됩니다~ 아무도 나가지 마세요~',
  pat: { slam: '바퀴', volley: '불꽃 발사대', line: '퍼레이드 줄', charge: '행진', wide: '방송 파동' },
};
/* 엔딩 불꽃: 인연이 가장 높은 동료(3단계 이상)와 본다 — 없으면 ending2의 줄 그대로(뭉치와 부대 모두) */
export const FIRE_LINES = {
  mungchi: '밤. 진짜 불꽃놀이. 뭉치가 확성기를 내려놓고 지휘관 옆에 앉는다. 둘이 불꽃을 하나씩 센다. 이번에는 끝까지.',
  bori: '밤. 진짜 불꽃놀이. 보리가 명부를 덮고 지휘관 옆에 앉는다. 오늘 밤은 아무도 적지 않아도 된다.',
  nabi: '밤. 진짜 불꽃놀이. 나비가 지붕 위에서 지휘관을 부른다. 「…여기가 제일 잘 보여.」 이번엔 잠들지 않는다.',
  fox: '밤. 진짜 불꽃놀이. 모루가 국 두 그릇을 들고 와 지휘관 옆에 앉는다. 수건은 주머니에 그대로 있다.',
  penguin: '밤. 진짜 불꽃놀이. 방울이 무전기를 끄고 지휘관 옆에 앉는다. 「오늘은 대답 안 해도 돼요. 다 여기 있으니까.」',
  cat: '밤. 진짜 불꽃놀이. 쪽지가 메모장을 덮는다. 「오늘 할 일: 불꽃 보기.」 지휘관 옆에서 끝까지 본다.',
  sprite: '밤. 진짜 불꽃놀이. 이슬이 차 두 잔을 우려 와 지휘관 옆에 앉는다. 잡은 손은 놓지 않는다.',
  newt: '밤. 진짜 불꽃놀이. 영차가 노래를 멈추고 지휘관 옆에 앉는다. 「허허, 오늘은 쉬는 날일세.」',
  puppy: '밤. 진짜 불꽃놀이. 짤랑이 지휘관 옆에 앉는다. 「이건 공짜예요, 단골님. 평생.」',
};
/* 2회차 정예 · 대왕 경기장에 들어갈 때 그 지역의 작은 터줏대감이 한 줄(lore/WORLD.md — 2회차의 보스는 '내가 잊고 싶은 나').
   ARENA_LINES[지역 차례] = { name, hard, super } — 놀이공원의 빈 곰곰이 탈은 말하지 않는다(name이 ''이면 글이 지문이다) */
export const ARENA_LINES = [
  { name: '꼬마 도깨비', hard: '저거 나 맞아. 그날 밤의 나. …세게 쳐 줘. 그래야 집에 가.', super: '골목대장 노릇은 이제 끝! 지휘관, 저 방망이 부숴 버려!' },
  { name: '꼬마 설인', hard: '으슬으슬… 저렇게 차가웠구나, 나. 녹여 줘.', super: '꽁꽁 언 마음은 빙수로 만들자! 지휘관, 부탁해!' },
  { name: '안전모', hard: '저건 무너진 걸 또 세우는 나야. 이번엔 진짜로 고치자.', super: '공사 중지! …아니, 공사 끝! 지휘관, 철거 부탁해요!' },
  { name: '꼬마 버섯', hard: '포자 속에 이름이 묻혀 있어. 저걸 걷어 내면 다 보여.', super: '잊고 싶은 나를 잊지 말아 줘. 대신 이겨 줘!' },
  { name: '불씨', hard: '꺼지지 않는 불은 무서운 불이야. 오늘은 꺼 줘.', super: '쉬는 날이 없던 나야. 지휘관, 이제 퇴근시켜 줘!' },
  { name: '', hard: '빈 곰곰이 탈이 경기장 쪽으로 고개를 돌린다. 손을 한 번 흔든다.', super: '빈 곰곰이 탈이 출구 쪽을 가리킨다. 끝까지 가라는 듯이.' },
];

/* 만족도 단계(STORY.md 6.5 — 7-E1): 단계가 오르면 마을 알림 한 줄. 0 · 1은 비운다(처음 단계) */
export const JOY_LINES = [
  null,
  null,
  { who: '촌장', text: '요즘 광장이 시끌시끌하구먼. 시끄러운 게 이렇게 반가울 줄은 몰랐네.' },
  { who: '촌장', text: '축제일세! 곰곰이 탈 없이도 다 같이 웃는 축제. …이게 내 오랜 꿈이었지.' },
];

/* ---------- 모닥불(STORY.md 10.2 · lore/CHARACTERS.md 9절 — 7-E2) ----------
   CAMP_LINES[id][q] = { q 질문, a: [[답, 대꾸], [답, 대꾸]], big: 크게 오르는 답의 차례, need?: 본 장면 }. 차례대로 묻는다(q = 들은 수).
   셋째 질문은 그 동료의 그늘 — 그 장면을 본 뒤에만(BOND_LINES 4단계와 같은 장면) */
export const CAMP_LINES = {
  mungchi: [
    { q: '지휘관, 숫자 세는 거 좋아해? 난 사람 세는 게 제일 좋아.', a: [['나도 좋아', '역시! 그럼 오늘 밤엔 별도 같이 세자. 하나, 둘…'], ['좀 지겨워', '하하, 그럼 내가 셀게. 너는 마지막 숫자만 말해 줘.']], big: 0 },
    { q: '확성기 없으면 내 목소리 작아 보여?', a: [['네 목소리는 원래 커', '하하! 그치? 근데 사실 확성기는 용기 담는 통이야.'], ['조금 작아', '…역시. 그럼 오늘부터 발성 연습한다! 아아아—']], big: 0 },
    { q: '지휘관, 끝나는 게 무서웠던 적 있어?', a: [['끝내야 나갈 수 있어', '…알아. 아는데, 그게 제일 어려워.'], ['안 끝나면 좋겠어', '하하, 나도. 근데 그러면 아무도 집에 못 가.']], big: 0, need: 'confession' },
  ],
  bori: [
    { q: '지휘관님, 잠은 몇 시간 자요? 솔직하게요.', a: [['다섯 시간쯤', '…적어요. 오늘은 제가 불 끌게요. 일찍 자요.'], ['여덟 시간!', '거짓말. 눈 밑이 다 말해요. 그래도 노력은 인정할게요.']], big: 0 },
    { q: '아프면 아프다고 말할 거죠?', a: [['응, 너한테 제일 먼저', '…약속했어요. 저도 지휘관님한테 제일 먼저 말할게요.'], ['참을 수 있어', '참는 거 말고요. 그거 제일 나쁜 처방이에요.']], big: 0 },
    { q: '지휘관님, 누굴 혼자 보냈다가 후회한 적 있어요?', a: [['있어. 그래서 이번엔 같이 가', '…네. 같이 가요.'], ['없어', '다행이에요. 그건 오래 남아요.']], big: 0, need: 'dawn1_1' },
  ],
  nabi: [
    { q: '…지휘관. 낮잠은 몇 분이 좋아?', a: [['십 분', '…짧아. 근데 너랑이면 그 정도도 좋아.'], ['한 시간', '…알아주네. 너 좀 괜찮다.']], big: 1 },
    { q: '…별 보면 무슨 생각 해?', a: [['다 무사한지', '…나도. 하나씩 세어 봐. 다 있어.'], ['아무 생각 안 해', '…그게 제일 어려운 건데. 부럽다.']], big: 0 },
    { q: '지휘관, 틀린 명령인 걸 알면서 따라 본 적 있어?', a: [['있어. 다음엔 안 따라', '…그래. 다음엔.'], ['없어', '부럽네. 그거 꽤 오래 추워.']], big: 0, need: 'tape2' },
  ],
  fox: [
    { q: '지휘관, 국밥에 깍두기 국물 넣어요, 안 넣어요?', a: [['넣어', '…알았어요. 다음부터 지휘관 그릇엔 미리 넣어 둘게요.'], ['안 넣어', '깔끔하네. 그럼 깍두기는 따로 많이.']], big: 0 },
    { q: '주먹 쥐는 법 알려 줄까요? 엄지는 밖으로.', a: [['가르쳐 줘', '좋아요. 세게 쥐는 게 아니라 단단하게. …그렇지.'], ['난 괜찮아', '그래요. 지휘관 주먹은 내가 대신 쥘게요.']], big: 0 },
    { q: '지휘관, 수건 던지고 싶었던 적 있어요?', a: [['있어. 안 던졌어', '…나도 이번엔 안 던질게.'], ['없어', '부럽네. 그럼 옆에서 보고 배울게요.']], big: 0 },
  ],
  penguin: [
    { q: '지휘관님, 제일 좋아하는 소리 뭐예요? 저는 「수신 양호」요!', a: [['네 목소리', '오, 오버! …방금 그거 녹음해 둘걸! 다시 해 주세요!'], ['조용한 소리', '조용한 소리… 아, 그것도 들어 보면 좋아요. 사람 숨소리 같은 거요. 오버.']], big: 0 },
    { q: '무전 암호 하나 정해요! 우리 둘만 아는 거요.', a: [['「밥 먹자」로 하자', '완벽해요! 들으면 바로 달려갈게요. 오버!'], ['암호는 필요 없어', '그래도요! …그럼 제가 하나 정해 둘게요. 비밀이에요, 오버.']], big: 0 },
    { q: '지휘관님, 대답 없는 무전 기다려 본 적 있어요?', a: [['이제 네 무전은 꼭 받을게', '…약속이에요. 오버.'], ['없어', '다행이다. 그거 진짜 길어요.']], big: 0 },
  ],
  cat: [
    { q: '지휘관님, 할 일 목록에 「쉬기」를 적어도 될까요?', a: [['맨 위에 적어', '맨 위요? …알겠습니다. 손이 떨리지만 적겠습니다.'], ['다 끝내고 적어', '역시 그렇죠. …아니, 오늘은 제가 먼저 적어 보겠습니다.']], big: 0 },
    { q: '회의 없는 하루, 상상해 보신 적 있습니까?', a: [['오늘이 그날이야', '…오늘이요? 메모해 두겠습니다. 「회의 없음 — 첫날」.'], ['회의도 필요해', '그렇죠. 그럼 오늘 회의 안건은 「간식」으로 하겠습니다.']], big: 0 },
    { q: '지휘관님, 시키는 대로 한 일도 제 탓인가요?', a: [['같이 고쳐 쓰자', '…네. 이번엔 제 손으로 고칠게요.'], ['네 탓 아냐', '그 말, 메모해 둘게요. 자주 꺼내 보게.']], big: 0, need: 'dawn1_3' },
  ],
  sprite: [
    { q: '차 마실래? 쓴 거, 단 거.', a: [['쓴 거', '오, 어른이네. 쓴 건 오래 따뜻해.'], ['단 거', '솔직해서 좋아. 꿀 한 숟갈 더 넣어 줄게.']], big: 1 },
    { q: '손 줘 봐. …이 굳은살, 뭘 오래 잡았던 거야?', a: [['사람들 손', '…그렇구나. 그럼 안 놓는 건 우리 둘 다네.'], ['몰라, 그냥 생겼어', '그냥 생기는 굳은살은 없어. 나중에 생각나면 말해 줘.']], big: 0 },
    { q: '지휘관은 잊는 게 편해, 기억하는 게 편해?', a: [['기억할래', '…그럼 이름 하나 같이 닦자.'], ['잊고 싶어', '그럴 수 있지. 대신 내가 기억해 둘게.']], big: 0, need: 'dawn1_4' },
  ],
  newt: [
    { q: '자네, 노동요 한 소절 아나? 모르면 내가 메기지!', a: [['같이 부르자', '그렇지! 영차~ 하면 영차! …허허, 목청 좋구먼!'], ['듣기만 할게', '허허, 듣는 사람도 있어야 노래가 살지. 크게 박수나 쳐 주게!']], big: 0 },
    { q: '허허, 퀴즈일세. 발전소에서 제일 힘센 사람은?', a: [['영차 반장님', '허허허! 정답일세! 상으로 아재 개그 하나 더 해 주지.'], ['전기?', '…자네, 나보다 개그가 세구먼. 허허, 졌네!']], big: 1 },
    { q: '지휘관, 혼자 짊어진 거 있지?', a: [['있어. 같이 들어 줘', '그렇지! 그 말 기다렸다. 영차!'], ['없어', '허허, 거짓말은 발전소 앞에서 안 통해.']], big: 0, need: 'dawn1_5' },
  ],
  puppy: [
    { q: '단골님, 세상에서 제일 비싼 게 뭔지 알아요?', a: [['시간', '오, 장사 좀 아시네! 그래서 지금 이건 공짜예요. 같이 있는 거.'], ['코인?', '땡~ 코인은 다시 벌면 돼요. 정답은 오늘 같은 밤이에요.']], big: 0 },
    { q: '가게 이름 새로 지을 건데요, 뭐가 좋을까요?', a: [['「다시 여는 가게」', '…좋다. 그 이름, 외상 없이 바로 살게요.'], ['「짤랑상회」', '너무 정직한데요? …그래도 단골님이 지어 줬으니 할인!']], big: 0 },
    { q: '단골님, 저 그날 밤 표 판 거 알아요? 장사꾼은 손님 얼굴 안 잊어요.', a: [['그 얼굴들, 같이 배웅하자', '…그럼 이번 건 공짜예요.'], ['잊어도 돼', '못 잊어요. 근데 고마워요.']], big: 0, need: 'ending1' },
  ],
};
/* 인연 보상(lore/CHARACTERS.md 9절): 3단계 짝 대사(편성에서 둘이 함께 · 둘 다 3단계) · 4단계 결과 화면 한 줄(그 동료가 대장으로 이긴 판) · 5단계 외침(대장 스킬 외침이 바뀐다) */
export const PAIR_LINES = [
  { ids: ['mungchi', 'puppy'], lines: [['puppy', '뭉치, 퍼레이드 때처럼 손 흔들어 봐. 사진값 받게.'], ['mungchi', '이번엔 공짜로 흔들 거야! …찍지 마!']] },
  { ids: ['bori', 'fox'], lines: [['fox', '보리 선생님, 오늘은 밥 두 공기예요. 의사 말 안 들을 거예요.'], ['bori', '…반 공기만 더요. 그 이상은 처방 거부예요.']] },
  { ids: ['nabi', 'penguin'], lines: [['penguin', '나비 언니, 표적 좌표 불러 드릴까요? 오버!'], ['nabi', '…불러. 대신 작게. 자다 깨면 못 맞혀.']] },
  { ids: ['cat', 'newt'], lines: [['newt', '쪽지 양반, 오늘 일정표에 노래 한 소절 넣어 두게!'], ['cat', '…「14시 영차」로 적어 두겠습니다. 참석 필수입니다.']] },
  { ids: ['sprite', 'cat'], lines: [['sprite', '쪽지, 메모 그만하고 차 한 잔. 손 떨려.'], ['cat', '…메모 하나만요. 「이슬 님 차 — 맛있음」. 끝났습니다.']] },
];
export const WIN_LINES = {
  mungchi: '다 셌어! 한 명도 안 빠졌어. …이번엔 진짜로.',
  bori: '다친 사람 없어요. 명부에 적을 이름은 다 구한 쪽이에요.',
  nabi: '…다 맞혔어. 이번엔 내가 정한 대로.',
  fox: '끝까지 섰어요. 수건은 오늘도 내 주머니에.',
  penguin: '전원 수신 확인! 대답 없는 무전 하나도 없어요, 오버!',
  cat: '보고서: 사상자 없음. …이번엔 사실입니다.',
  sprite: '하나도 안 놓쳤어. 다 잡았어.',
  newt: '허허, 오늘 일은 끝! 다들 쉬는 날일세!',
  puppy: '오늘 장사 끝~ 손님 전원 무사 귀가예요.',
};
export const SHOUT_LINES = {
  mungchi: '다 같이 돌격! 이번엔 나도 맨 앞!',
  bori: '아무도 혼자 안 보내요! 따끔해요!',
  nabi: '…셋, 둘, 하나. 네 신호에.',
  fox: '들어와 봐. 코너엔 내가 있어.',
  penguin: '지휘관님 좌표 수신! 제일 먼저, 오버!',
  cat: '결재 났습니다. 서명은 같이 하셨습니다!',
  sprite: '버텨. 네 손은 내가 잡았어.',
  newt: '자, 다 같이— 쉬는 날까지 영차!',
  puppy: '떨이예요 떨이~ 단골님 몫은 평생 공짜!',
};
/* 주민 명부 '수비대' 장(6-E2): 특별 전투 기록 이름(STORY.md 7.6 — lore/GLOSSARY.md '특별 전투 기록') */
export const GUARD_REC = { p: '완벽 방어 — 한 명도 흩어지지 않은 밤', a: '아슬아슬 — 마지막 몇 명이 지킨 밤', f: '우두머리 빨리 잡기 — 일찍 끝난 밤' };

/* 원정 보스 처치 띠(STORY.md 8장 머리 — 8-E6): 구간의 지역(BIOMES 차례)마다 한 줄 */
export const DAWN_BAND = ['모래 고개를 닮은 땅에 여명을!', '눈보라 기지를 닮은 땅에 여명을!', '무너진 도시를 닮은 땅에 여명을!', '버섯 숲을 닮은 땅에 여명을!', '용암 협곡을 닮은 땅에 여명을!', '한밤 놀이공원을 닮은 땅에 여명을!'];
