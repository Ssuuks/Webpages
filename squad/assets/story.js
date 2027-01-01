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
export const RES_OPEN = '공명 열림 · 침식 수색 전용';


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
  eutteum: { name: '으뜸', color: '#B8A4E6' },
  haru: { name: '하루', color: '#F7C6D9' },
  bcast: { name: '밤 방송', color: '#D6A8FF' },
  radio: { name: '무전', color: '#9FB4C8' },
  medic: { name: '의료 인력', color: '#8FD3FF' },
  resident: { name: '주민', color: '#D6C6A5' },
  p01Elder: { name: '할머니', color: '#E8D9B0' },
  urak: { name: '우락이', color: '#E3B25C' },
  unknownMan: { name: '남자', color: '#E3B25C' },
  dalgu: { name: '달구', color: '#E3B25C' },
  bingsu: { name: '빙수', color: '#BFE6FF' },
  seori: { name: '서리', color: '#BFE6FF' },
  jangchang: { name: '와장창', color: '#C9A27A' },
  bogeul: { name: '뽀글이', color: '#B58CE0' },
  hareuruk: { name: '화르륵', color: '#FF6B3D' },
  gomgom: { name: '곰곰이', color: '#E8A0C8' },
  goblin: { name: '꼬마 도깨비', color: '#9BD86B' },
  helmet: { name: '안전모', color: '#F2C14E' },   // 와장창이 놓고 간 안전모를 쓴 공사장 사람 — 방어 시설 · 복구(단계 6)
  folk: { name: '주민', color: '#E0D6C2' },
};


/* ---------- 장 끝 보상 띠(STORY.md 9절): 열린 것 · 처음 써 볼 곳. soon: 아직 없는 것(단계 7 · 8) — 띠에 오르지 않는다 ---------- */
export const UNLOCK_ITEMS = {
  cards2: { name: '침식 수색 탄 효과', where: '침식 수색에서 보스를 잡은 뒤 카드에 탄 효과가 나와요' },
  slot2: { name: '지원 칸 2', where: '동료 숙소 덱에서 지원 동료를 하나 더 태워요' },
  shock: { name: '전격탄', where: '침식 수색 출격 준비의 탄종에서 골라요' },
  send: { name: '파견', where: '무전탑에서 덱 밖 동료를 보내요. 출격 세 번 뒤 돌아와요' },
  relic3: { name: '침식 수색 유물', where: '침식 수색 3구간(정예) · 6구간(대왕) 뒤에 유물을 골라요' },
  lab: { name: '연구소', where: '연구소에서 현장 노트로 침식 수색 능력을 골라요. 변경은 무료예요' },
  acid: { name: '부식탄', where: '침식 수색 출격 준비의 탄종에서 골라요' },
  cure: { name: '소멸탄', where: '침식 수색 출격 준비의 탄종에서 골라요' },
  slot3: { name: '지원 칸 3', where: '동료 숙소 덱에서 지원 동료를 하나 더 태워요' },
  capFinal: { name: '최대 강화', where: `강화 ${CAPS.upgFinal}단계 · 대장 Lv${CAPS.heroFinal}까지 올려요` },
  flame: { name: '화염병', where: '침식 수색 특수병 카드 · 철창에서 만나요' },
  relicAll: { name: '유물 전부', where: '침식 수색 유물 고르기에 모든 유물이 나와요' },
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
};

/* ---------- 장면(STORY.md 3.4 · lore/SCENARIO.md) ----------
   { id, kind: 'scene' | 'tape' | 'band', grp(지난 이야기의 묶음 이름), title, when, lines }
   when(언제): { unlock: 'first' } 처음 실행(옛 꼴 — 지금 쓰는 장면은 없다) · { join: 동료id } 합류하는 순간(joinByProgress) · { cycle, L, clear: true } 그 레벨을 깬 직후 ·
               { cycle, L } 그 레벨 카드 앞 · { cycle, ending: true } 그 회차 엔딩 앞. 장 끝 대왕이면 기억할 이름(GRAVES)이 함께 적힌다(L = 10 · 장).
   lines: { who, text } · { tape: n }(그 녹음 조각의 줄이 그 자리에 들어간다). 순서가 이야기의 차례다 — 같은 때에 걸린 장면은 이 차례로 나온다.
   recall: true — 지난 일을 돌아보는 회상(화면이 다르게 보일 수 있다). 프롤로그는 첫 출격(L1)을 이긴 결과 뒤에 '첫 출격 직전'의 회상으로 나온다(PLAN.md 3.6a) */
// Legacy scene IDs/timing remain for progression metadata. Narrative frames come only from narrative-product.js.
export const SCENES = [
  {
    "id": "prologue",
    "grp": "프롤로그",
    "title": "수를 세는 사람",
    "when": {
      "unlock": "first"
    }
  },
  {
    "id": "join_mungchi",
    "grp": "1장 1지역 · 모래 고개",
    "title": "뭉치 합류",
    "when": {
      "join": "mungchi"
    }
  },
  {
    "id": "raid_form",
    "grp": "1장 2지역 · 눈보라 기지",
    "title": "첫 행렬 — 수비대 결성",
    "when": {
      "guard": true,
      "minClear": 20
    }
  },
  {
    "id": "br_fox_discover",
    "grp": "1장 1지역 · 모래 고개",
    "title": "무너진 휴게소",
    "when": {
      "cycle": 1,
      "L": 5,
      "beforeJoin": "fox"
    }
  },
  {
    "id": "join_fox",
    "grp": "1장 1지역 · 모래 고개",
    "title": "모루 합류 — 무너진 휴게소",
    "when": {
      "join": "fox"
    }
  },
  {
    "id": "br_infirmary_approach",
    "grp": "1장 1지역 · 모래 고개",
    "title": "다시 만난 표지판",
    "when": {
      "cycle": 1,
      "L": 10,
      "beforeClear": true
    }
  },
  {
    "id": "br_bori_discover",
    "grp": "1장 1지역 · 모래 고개",
    "title": "고개 보건소",
    "when": {
      "cycle": 1,
      "L": 10,
      "clear": true
    }
  },
  {
    "id": "join_bori",
    "grp": "1장 1지역 · 모래 고개",
    "title": "보리 합류 — 현장에 가고 싶어요",
    "when": {
      "join": "bori"
    }
  },
  {
    "id": "br_urak_standoff",
    "grp": "1장 1지역 · 모래 고개",
    "title": "막힌 셔틀 정류장",
    "when": {
      "cycle": 1,
      "L": 15,
      "beforeClear": true
    }
  },
  {
    "id": "dawn1_1",
    "grp": "1장 1지역 · 모래 고개",
    "title": "새벽 — 처음 돌아올 곳",
    "when": {
      "cycle": 1,
      "L": 15,
      "clear": true
    }
  },
  {
    "id": "br_p02_chief",
    "grp": "1장 2지역 · 눈보라 기지",
    "title": "처음 부르는 이름",
    "when": {
      "firstDefenseSafe": true
    }
  },
  {
    "id": "br_penguin_discover",
    "grp": "1장 2지역 · 눈보라 기지",
    "title": "통신실 밖의 발소리",
    "when": {
      "cycle": 1,
      "L": 30,
      "beforeJoin": "penguin"
    }
  },
  {
    "id": "join_penguin",
    "grp": "1장 2지역 · 눈보라 기지",
    "title": "진짜 사람이 왔어요",
    "when": {
      "join": "penguin",
      "minClear": 30
    }
  },
  {
    "id": "join_nabi",
    "grp": "1장 2지역 · 눈보라 기지",
    "title": "나비 합류 — 기지 경계탑",
    "when": {
      "join": "nabi"
    }
  },
  {
    "id": "dawn1_2",
    "grp": "1장 2지역 · 눈보라 기지",
    "title": "새벽 — 빙수",
    "when": {
      "cycle": 1,
      "L": 35,
      "clear": true
    }
  },
  {
    "id": "join_cat",
    "grp": "1장 3지역 · 무너진 도시",
    "title": "쪽지 합류 — 본사 사무실",
    "when": {
      "join": "cat",
      "minClear": 45
    }
  },
  {
    "id": "br_p03_houses",
    "grp": "1장 3지역 · 무너진 도시",
    "title": "진짜 우리 집",
    "when": {
      "cycle": 1,
      "L": 45,
      "clear": true
    }
  },
  {
    "id": "br_p03_open_road",
    "grp": "1장 3지역 · 무너진 도시",
    "title": "새로 세운 표지판",
    "when": {
      "cycle": 1,
      "L": 55,
      "beforeClear": true
    }
  },
  {
    "id": "dawn1_3",
    "grp": "1장 3지역 · 무너진 도시",
    "title": "새벽 — 다시 열린 길",
    "when": {
      "cycle": 1,
      "L": 55,
      "clear": true
    }
  },
  {
    "id": "join_sprite",
    "grp": "1장 4지역 · 버섯 숲",
    "title": "이슬 합류 — 버섯 숲",
    "when": {
      "join": "sprite"
    }
  },
  {
    "id": "join_newt",
    "grp": "1장 5지역 · 용암 협곡",
    "title": "영차 합류 — 협곡 갱도",
    "when": {
      "join": "newt"
    }
  },
  {
    "id": "dawn1_5",
    "grp": "1장 5지역 · 용암 협곡",
    "title": "새벽 — 불이 켜지는 마을",
    "when": {
      "cycle": 1,
      "L": 95,
      "clear": true
    }
  },
  {
    "id": "join_puppy",
    "grp": "1장 6지역 · 한밤 놀이공원",
    "title": "짤랑 합류 — 공원 매표소",
    "when": {
      "join": "puppy"
    }
  },
  {
    "id": "br_p06_park_entry",
    "grp": "1장 6지역 · 한밤 놀이공원",
    "title": "다시 켜진 불빛",
    "when": {
      "cycle": 1,
      "L": 96,
      "beforeClear": true
    }
  },
  {
    "id": "confession",
    "grp": "1장 6지역 · 한밤 놀이공원",
    "title": "둘만의 약속",
    "when": {
      "cycle": 1,
      "L": 110,
      "clear": true
    }
  },
  {
    "id": "br_p06_empty_costume",
    "grp": "1장 6지역 · 한밤 놀이공원",
    "title": "중심 광장",
    "when": {
      "cycle": 1,
      "L": 115,
      "beforeClear": true
    }
  },
  {
    "id": "ending1",
    "grp": "1장 6지역 · 한밤 놀이공원",
    "title": "빈 탈 — 우리가 해냈다",
    "when": {
      "cycle": 1,
      "ending": true
    }
  }
];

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
};
/* 마흔두 번째 줄 — 찾지 못한 사람(지휘관). 이름은 끝까지 적지 않는다(lore/CHARACTERS.md 0절) */
export const LAST_LINE = {};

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
  /* 깨운 길(그 판의 대장 결) — 진보스이면 길을 열어서 */
  way: { 운영: '불러서', 공격: '외피를 깨서', 방어: '치료해서', super: '길을 열어서' },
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
// mood: 말하는 영웅이 합류해 있을 때 세우는 상반신 표정(settlementart.js guideLine · resultGuide)
export const RAID_LINES = {
  sheet: { who: 'mungchi', mood: 'serious', text: '마을 문 앞이다! 한 명도 못 데려가!' },
  won: { who: 'folk', text: '북소리에 홀려 따라왔대요. 이제 정신이 들었어요!' },
  lost: { who: 'bori', mood: 'sad', text: '홀린 분들 이름을 불러 주세요. 대답할 때까지요.' },
  barracks: { who: 'mungchi', mood: 'serious', text: '우리 수비대, 백 명 몫은 한다! …그래도 집엔 꼭 들어가!' },
  auto: { who: 'folk', text: '마을은 저희가 지킬게요. 다녀오세요!' },
  // before: 쪽지가 합류하기 전에는 주민이 말한다(raidLine)
  fort: { who: 'cat', mood: 'base', text: '시설 배치 건으로 회의를… 아, 지휘관님만 오셨네요. 바로 정하시죠!', before: { who: 'folk', text: '울타리부터 세워요. 여긴 저희 집이잖아요.' } },
  // 지역(0 모래 고개 ~ 5 놀이공원)의 수문장(중간보스)이 앞장선다 — 지역 보스는 제자리를 지킨다. 말은 살피고 온 주민이 한다
  boss: [
    { who: 'folk', text: '길 잃은 거인이 앞장섰어요! 이번엔 우리 마을로 길을 잡았나 봐요.' },
    { who: 'folk', text: '설인이 맨 앞이에요! 그 뒤로 사람들이 줄줄이 따라와요.' },
    { who: 'folk', text: '철거 작업자가 앞장섰어요! 우리 집 앞길부터 부술 셈이에요.' },
    { who: 'folk', text: '균사 거인이 와요! 따라오는 사람들, 다 눈을 감고 있어요.' },
    { who: 'folk', text: '석탄 노동 거인이에요! 삽을 멘 채로 곧장 올라와요.' },
    { who: 'folk', text: '악단 지휘자가 앞에 있어요! 북소리가 저기서 나요.' },
  ],
};

/* 지금 말할 사람의 줄: before가 있으면 그 동료가 합류한 뒤에만 본인이 말한다 */
export const raidLine = (id, d) => { const L = RAID_LINES[id]; return L.before && !(d && d.mates && d.mates[L.who]) ? L.before : L; };

/* ---------- 인연(STORY.md 10.2 · lore/CHARACTERS.md 9절 — 6a-E2) ----------
   BOND_LINES[id][단계 − 1] = { text, need?: 본 장면 id, mate?: 합류해 있어야 할 동료 } — 단계가 오르면 마을 알림 한 줄.
   단계: 1 아는 사이(만남) · 2 믿는 동료(마을에서 둘이 하는 일) · 3 등을 맡기는 사이(트럭 위) · 4 속을 아는 사이(그늘의 뒷말) · 5 약속.
   과거를 드러내는 줄(need)은 그 장면을 본 뒤에만 나온다 — 점수는 그대로 쌓인다 */
export const BOND_NAMES = ['', '아는 사이', '믿는 동료', '등을 맡기는 사이', '속을 아는 사이', '약속'];
// Old bond dialogue retired; need/mate preserve the existing progression gates.
// need는 본편이 나중에 밝히는 사실을 먼저 말하는 단계에만 둔다(2026-12-23 사용자 결정). 점수와 need를 모두 채워야 열린다.
// 쪽지 3 회의에서의 침묵 → 2장 c02p04_evidence · 이슬 4 비석의 가족 이름 → 2장 c02p03_memorial · 영차 4 점검 연기 도장 → 2장 c02p04_evidence · 짤랑 4 그날 표를 산 손님들 → 2장 deulkkak
export const BOND_LINES = {
  "mungchi": [
    {
      "text": ""
    },
    {
      "text": ""
    },
    {
      "text": ""
    },
    {
      "text": "",
      "need": "confession"
    },
    {
      "text": "",
      "need": "confession"
    }
  ],
  "bori": [
    {
      "text": ""
    },
    {
      "text": ""
    },
    {
      "text": ""
    },
    {
      "text": "",
      "need": "dawn1_1"
    },
    {
      "text": "",
      "need": "dawn1_1"
    }
  ],
  "nabi": [
    {
      "text": ""
    },
    {
      "text": ""
    },
    {
      "text": ""
    },
    {
      "text": "",
      "need": "narrative-scene:dawn2_2"
    },
    {
      "text": "",
      "need": "narrative-scene:dawn2_2"
    }
  ],
  "fox": [
    {
      "text": ""
    },
    {
      "text": ""
    },
    {
      "text": ""
    },
    {
      "text": ""
    },
    {
      "text": ""
    }
  ],
  "penguin": [
    {
      "text": ""
    },
    {
      "text": ""
    },
    {
      "text": ""
    },
    {
      "text": ""
    },
    {
      "text": ""
    }
  ],
  "cat": [
    {
      "text": ""
    },
    {
      "text": ""
    },
    {
      "text": "",
      "need": "narrative-scene:c02p04_evidence"
    },
    {
      "text": "",
      "need": "narrative-scene:c02p04_evidence"
    },
    {
      "text": "",
      "need": "narrative-scene:c02p04_evidence"
    }
  ],
  "sprite": [
    {
      "text": ""
    },
    {
      "text": ""
    },
    {
      "text": ""
    },
    {
      "text": "",
      "need": "narrative-scene:c02p03_memorial"
    },
    {
      "text": ""
    }
  ],
  "newt": [
    {
      "text": ""
    },
    {
      "text": ""
    },
    {
      "text": ""
    },
    {
      "text": "",
      "need": "narrative-scene:c02p04_evidence"
    },
    {
      "text": ""
    }
  ],
  "puppy": [
    {
      "text": ""
    },
    {
      "text": ""
    },
    {
      "text": ""
    },
    {
      "text": "",
      "need": "narrative-scene:deulkkak"
    },
    {
      "text": "",
      "need": "narrative-scene:deulkkak"
    }
  ],
  "eutteum": [
    {
      "text": ""
    },
    {
      "text": ""
    },
    {
      "text": ""
    },
    {
      "text": ""
    },
    {
      "text": ""
    }
  ],
  "click": [
    {
      "text": ""
    },
    {
      "text": ""
    },
    {
      "text": ""
    },
    {
      "text": ""
    },
    {
      "text": ""
    }
  ]
};
/* 광장 방문 문구는 신규 카탈로그 원고에서 재생한다. */
// Plaza dialogue is sourced from the approved catalog manuscript.
export const PLAZA_LINES = {
  "mungchi": [],
  "bori": [],
  "nabi": [],
  "fox": [],
  "penguin": [],
  "cat": [],
  "sprite": [],
  "newt": [],
  "puppy": []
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
  specialBossDamage: ()=> '특수병으로 보스 공격하기',
  drums: n=>`드럼통 ${n}개 이상 파괴`,
  walls: n=>`벽·문·셔터 ${n}개 이상 파괴`,
  specialUp: n=>`특수병 ${n}회 이상 강화`,
  rocketCrates: ()=> '로켓병 상자를 열고 승리',
  healed: n=>`잃은 병력 ${n}명 이상 회복`,
  companionBossDamage: ()=> '대장 · 지원으로 보스 공격하기',
  gateGain: n=>`게이트로 병력 ${n}명 이상 늘리기`,
  teamBossShare: n=>`대장·지원·특수병 보스 피해 ${Math.round(n*100)}% 이상`,
};
const NATIVE_QUEST_CAUSE={saw:'톱날',prop:'장애물',bomb:'폭발 좀비',drum:'드럼통 폭발',fire:'불',mole:'땅굴 공격',mine:'지뢰'};
/* 끝난 의뢰의 소식(좁은 두 줄)에 쓰는 짧은 글. 정확한 조건은 게시판의 QUEST_TEXT가 보인다 */
export const QUEST_DONE_TEXT = { keep: (q) => `최고 병력 ${Math.round(q.pct * 100)}% 지킴`, bossLoss: (q) => `보스 손실 ${Math.round(q.pct * 100)}% 이하` };
export const QUEST_TEXT = {
  metric: q=>NATIVE_QUEST_METRIC[q.key](q.n),
  loss: q=>`${q.causes.map(c=>NATIVE_QUEST_CAUSE[c]).join(' · ')} 피해 없이 승리`,
  bossLoss: q=>`보스 손실: 최고 병력의 ${Math.round(q.pct*100)}% 이하`,
  kills: (q) => `좀비 ${q.n}마리 이상 처치하고 이기기`,
  kill: (q) => `${QUEST_SRC[q.key]}로 좀비 ${q.n}마리`,
  safe: (q) => `${q.causes.map((c) => QUEST_CAUSE[c]).join(' · ')} 피해 없이 승리`,
  flip: (q) => (q.n > 1 ? `빨간 게이트 ${q.n}번 파랗게 바꾸기` : '빨간 게이트 파랗게 바꾸기'),
  crate: (q) => `보급 상자 ${q.n}개 열기`,
  treasure: (q) => (q.n > 1 ? `미로 끝 보물 상자 ${q.n}개 열기` : '미로 끝 보물 상자 열기'),
  luck: () => '행운 길에서 중간 이상 상자',
  sp: (q) => `특수병 ${q.n}명과 끝까지`,
  keep: (q) => `최고 병력의 ${Math.round(q.pct * 100)}% 이상 남기고 승리`,
};


export const JOY_LINES = [
  null,
  null,
  { who: '촌장', text: '요즘 광장이 시끌시끌하구먼. 시끄러운 게 이렇게 반가울 줄은 몰랐네.' },
  { who: '촌장', text: '축제일세! 곰곰이 탈 없이도 다 같이 웃는 축제. …이게 내 오랜 꿈이었지.' },
];

/* 모닥불 점수와 진행 차례는 보존한다. 질문·답·대꾸 원문은 신규 카탈로그에서만 읽는다. */
// Question, answer and reply text are supplied by cast catalog manuscripts.
export const CAMP_LINES = {
  "mungchi": [
    {
      "q": "",
      "a": [
        [
          "",
          ""
        ],
        [
          "",
          ""
        ]
      ],
      "big": 0
    },
    {
      "q": "",
      "a": [
        [
          "",
          ""
        ],
        [
          "",
          ""
        ]
      ],
      "big": 0
    },
    {
      "q": "",
      "a": [
        [
          "",
          ""
        ],
        [
          "",
          ""
        ]
      ],
      "big": 0,
      "need": "confession"
    }
  ],
  "bori": [
    {
      "q": "",
      "a": [
        [
          "",
          ""
        ],
        [
          "",
          ""
        ]
      ],
      "big": 0
    },
    {
      "q": "",
      "a": [
        [
          "",
          ""
        ],
        [
          "",
          ""
        ]
      ],
      "big": 0
    },
    {
      "q": "",
      "a": [
        [
          "",
          ""
        ],
        [
          "",
          ""
        ]
      ],
      "big": 0,
      "need": "dawn1_1"
    }
  ],
  "nabi": [
    {
      "q": "",
      "a": [
        [
          "",
          ""
        ],
        [
          "",
          ""
        ]
      ],
      "big": 1
    },
    {
      "q": "",
      "a": [
        [
          "",
          ""
        ],
        [
          "",
          ""
        ]
      ],
      "big": 0
    },
    {
      "q": "",
      "a": [
        [
          "",
          ""
        ],
        [
          "",
          ""
        ]
      ],
      "big": 0,
      "need": "narrative-scene:dawn2_2"
    }
  ],
  "fox": [
    {
      "q": "",
      "a": [
        [
          "",
          ""
        ],
        [
          "",
          ""
        ]
      ],
      "big": 0
    },
    {
      "q": "",
      "a": [
        [
          "",
          ""
        ],
        [
          "",
          ""
        ]
      ],
      "big": 0
    },
    {
      "q": "",
      "a": [
        [
          "",
          ""
        ],
        [
          "",
          ""
        ]
      ],
      "big": 0
    }
  ],
  "penguin": [
    {
      "q": "",
      "a": [
        [
          "",
          ""
        ],
        [
          "",
          ""
        ]
      ],
      "big": 0
    },
    {
      "q": "",
      "a": [
        [
          "",
          ""
        ],
        [
          "",
          ""
        ]
      ],
      "big": 0
    },
    {
      "q": "",
      "a": [
        [
          "",
          ""
        ],
        [
          "",
          ""
        ]
      ],
      "big": 0
    }
  ],
  "cat": [
    {
      "q": "",
      "a": [
        [
          "",
          ""
        ],
        [
          "",
          ""
        ]
      ],
      "big": 0
    },
    {
      "q": "",
      "a": [
        [
          "",
          ""
        ],
        [
          "",
          ""
        ]
      ],
      "big": 0
    },
    {
      "q": "",
      "a": [
        [
          "",
          ""
        ],
        [
          "",
          ""
        ]
      ],
      "big": 0,
      "need": "narrative-scene:c02p04_evidence"
    }
  ],
  "sprite": [
    {
      "q": "",
      "a": [
        [
          "",
          ""
        ],
        [
          "",
          ""
        ]
      ],
      "big": 1
    },
    {
      "q": "",
      "a": [
        [
          "",
          ""
        ],
        [
          "",
          ""
        ]
      ],
      "big": 0
    },
    {
      "q": "",
      "a": [
        [
          "",
          ""
        ],
        [
          "",
          ""
        ]
      ],
      "big": 0,
      "need": "narrative-scene:c02p03_memorial"
    }
  ],
  "newt": [
    {
      "q": "",
      "a": [
        [
          "",
          ""
        ],
        [
          "",
          ""
        ]
      ],
      "big": 0
    },
    {
      "q": "",
      "a": [
        [
          "",
          ""
        ],
        [
          "",
          ""
        ]
      ],
      "big": 1
    },
    {
      "q": "",
      "a": [
        [
          "",
          ""
        ],
        [
          "",
          ""
        ]
      ],
      "big": 0,
      "need": "dawn1_5"
    }
  ],
  "puppy": [
    {
      "q": "",
      "a": [
        [
          "",
          ""
        ],
        [
          "",
          ""
        ]
      ],
      "big": 0
    },
    {
      "q": "",
      "a": [
        [
          "",
          ""
        ],
        [
          "",
          ""
        ]
      ],
      "big": 0
    },
    {
      "q": "",
      "a": [
        [
          "",
          ""
        ],
        [
          "",
          ""
        ]
      ],
      "big": 0,
      "need": "narrative-scene:deulkkak"
    }
  ],
  "eutteum": [
    {
      "q": "",
      "a": [
        [
          "",
          ""
        ],
        [
          "",
          ""
        ]
      ],
      "big": 0
    },
    {
      "q": "",
      "a": [
        [
          "",
          ""
        ],
        [
          "",
          ""
        ]
      ],
      "big": 0
    },
    {
      "q": "",
      "a": [
        [
          "",
          ""
        ],
        [
          "",
          ""
        ]
      ],
      "big": 0
    }
  ],
  "click": [
    {
      "q": "",
      "a": [
        [
          "",
          ""
        ],
        [
          "",
          ""
        ]
      ],
      "big": 0
    },
    {
      "q": "",
      "a": [
        [
          "",
          ""
        ],
        [
          "",
          ""
        ]
      ],
      "big": 0
    },
    {
      "q": "",
      "a": [
        [
          "",
          ""
        ],
        [
          "",
          ""
        ]
      ],
      "big": 0
    }
  ]
};
/* 인연 보상: 4단계 승리 대사 · 5단계 전투 외침은 기존 게임 기능 데이터 */
export const PAIR_LINES = [
  { ids: ['mungchi', 'puppy'], lines: [] },
  { ids: ['bori', 'fox'], lines: [] },
  { ids: ['nabi', 'penguin'], lines: [] },
  { ids: ['cat', 'newt'], lines: [] },
  { ids: ['sprite', 'cat'], lines: [] },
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
  fox: '내 뒤에 있어. 한 방에 밀어낸다!',
  penguin: '지휘관님 좌표 수신! 제일 먼저, 오버!',
  cat: '결재 났습니다. 서명은 같이 하셨습니다!',
  sprite: '모였네. 뿌리야, 길을 막아!',
  newt: '자, 다 같이— 쉬는 날까지 영차!',
  puppy: '떨이예요 떨이~ 단골님 몫은 평생 공짜!',
};

