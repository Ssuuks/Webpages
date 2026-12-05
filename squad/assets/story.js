/* 이야기(STORY.md 3.4 · 6.4 · 10.4, lore/SCENARIO.md, PLAN.md 단계 2) — DOM 없는 글과 조건만(roster.js처럼).
   장면: { id, title, when, lines: [[누가, 글], …] } — 누가 '' = 지문(화면 글). 조건이 맞고 아직 안 본(story.seen) 장면을 차례로 보인다.
   주민 명부: 레벨마다 첫 클리어에 이름 있는 주민 하나 — 저장은 그 레벨을 처음 깬 대장(roll[회차][레벨])뿐, 나머지는 시드로 셈한다.
   녹음 조각 · 기억할 이름은 저장하지 않고 2회차 진행에서 셈한다. 판 규칙(core.js)은 건드리지 않는다(levelTag만 읽는다). */
import { levelTag } from './core.js';
import { CYCLE_LEVELS, endedCycles } from './store.js';

/* ---------- 말하는 사람 ---------- */
/* face: 'hero'(영웅 얼굴 그림이 있다) · 없으면 이름 첫 글자 배지(color) */
export const SPEAKERS = {
  mungchi: { name: '뭉치', face: 'hero', color: '#FF9F43' },
  bori: { name: '보리', face: 'hero', color: '#FF8FB8' },
  nabi: { name: '나비', face: 'hero', color: '#4FD1C5' },
  chief: { name: '촌장', color: '#E8C99A' },
  ddalkkak: { name: '딸깍', color: '#9CC0E8' },
  haru: { name: '하루', color: '#FFD84A' },
  bang: { name: '방울', color: '#8FD3FF' },
  jjal: { name: '짤랑', color: '#FF9FD0' },
  isul: { name: '이슬', color: '#7FCB8A' },
  yeong: { name: '영차', color: '#FF8A3C' },
  radio: { name: '밤 방송', color: '#C08CFF' },
  voice: { name: '무전', color: '#B9B4C8' },
  tape: { name: '녹음', color: '#B9B4C8' },
  urak: { name: '우락이', color: '#D9A066' },
  bingsu: { name: '빙수', color: '#8FD3FF' },
  wajang: { name: '와장창', color: '#E8B86A' },
  ppogeul: { name: '뽀글이', color: '#FF7A8A' },
  hwareuk: { name: '화르륵', color: '#FF6A3C' },
};
export const CHAPTERS = ['모래 고개', '눈보라 기지', '무너진 도시', '버섯 숲', '용암 협곡', '한밤 놀이공원'];
export const chapterOf = (L) => Math.max(0, Math.min(5, Math.floor((Math.max(1, L) - 1) / 10)));

/* ---------- 녹음 조각(2회차 대왕마다 하나 — 10.4) ---------- */
/* 조각 1 · 2는 2회차 3장 끝(딸깍)까지 잡음뿐이다 */
export const TAPES = [
  { n: 1, name: '불꽃 오발', lines: [['', '펑, 펑 — 불꽃이 낮게 터진다.'], ['', '환호가 비명으로 바뀐다. 퍼레이드 음악은 멈추지 않는다.']] },
  { n: 2, name: '중계 기지', lines: [['voice', '공원 구조 신호. 화재, 정전.'], ['voice', '대기하라. 규정상 출동 불가.'], ['nabi', '…알았다, 대기한다.']] },
  { n: 3, name: '완충 구역', lines: [['voice', '주출구 임시 폐쇄. 손님은 완충 구역에 대기. 옆 출구로 나눠 보낸다.'], ['radio', '잠시만 기다려 주십시오.']] },
  { n: 4, name: '차고 앞', lines: [['tape', '…열하나, 열둘. 다 있어요. 같이 있으면 괜찮아요.'], ['tape', '곧 문 열어 드릴게요.']] },
  { n: 5, name: '20시 41분', lines: [['voice', '20:41 과부하. 보호 장치 동작, 송전 차단.'], ['', '일지 메모 — \'정기 점검: 축제 끝나고(본사)\'']] },
  { n: 6, name: '마지막 방송', lines: [['haru', '가! 사람들 데리고 가!'], ['mungchi', '(확성기) 이쪽이에요! 옆 출구로! 이쪽!'], ['radio', '아직 나가지 못한 손님이 계십니다… 돌아오—']] },
];
export const NOISE = [['tape', '…지지직… 치지직……'], ['', '잡음뿐이다. 누군가 이 소리를 되살릴 수 있다면.']];

/* ---------- 장면 ---------- */
/* when: { first } 처음부터 · { c, cleared: L } 회차 c의 레벨 L을 깼다 · { c, reach: L } 회차 c의 레벨 L에 닿았다(L−1을 깼다) · { ended: n } n회차 엔딩 · { c, start } 회차 c를 시작했다.
   weight: big(큰 사건 — 5~10줄) · beat(장의 박자 — 1~3줄) */
const dawn1 = [
  { L: 10, lines: [['', '금관이 부서진다. 모래바람이 잦아든다.'], ['urak', '…지나가라. 다들, 지나가.'], ['', '표지판과 한 몸이 된 할아버지가 모래로 무너진다.'], ['bori', '이 사람은… 이름만 적어 둬요.']] },
  { L: 20, lines: [['', '경계등이 멈춘다.'], ['bingsu', '교대 왔어? …그럼 이제 녹아도 돼?'], ['', '레이더와 한 몸이 된 기지장은 새벽에도 자리를 떠나지 않았다. 함께 멈췄다.']] },
  { L: 30, lines: [['wajang', '…원래대로는 안 되는구나.'], ['', '너무 오래 \'자재\'였던 몇은 구조물에서 나오지 않는다.'], ['', '멀리 송신탑 꼭대기에 불 하나가 켜진다.']] },
  { L: 40, lines: [['ppogeul', '…이름이 아파. 그래도 남겨 둘게.'], ['', '이름을 불러 줄 사람이 남지 않은 이들이 균사와 함께 흩어진다.']] },
  { L: 50, lines: [['hwareuk', '…멈춰도 되는구나.'], ['', '발전소가 7년 만에 멈춘다. 기계와 너무 오래 붙어 있던 작업자 몇이 함께 식는다.']] },
];
const dawn2 = [
  { L: 10, lines: [['urak', '…지나가라. 이번엔 진짜로.'], ['', '정류장의 줄이 풀린다. 몇은 끝까지 남는다 — 기다리는 사람이 돌아오지 않아서.']] },
  { L: 20, lines: [['bingsu', '못 들은 게 아니라 안 들은 거야.'], ['nabi', '…알아. 나도 거기 있었어.']] },
  { L: 30, lines: [] },
  { L: 40, lines: [] },
  { L: 50, lines: [['hwareuk', '누가 있었어도 멈췄다. 네 탓이 아냐.'], ['yeong', '…아니. 도장 찍은 건 나야. 다음 점검은 안 미뤄.']] },
];
export const SCENES = [
  { id: 'prologue', title: '프롤로그 — 수를 세는 사람', weight: 'big', when: { first: 1 }, lines: [
    ['', '(검은 화면, 아주 작게) …서른아홉, 마흔, 마흔하나. …하나, 둘, 셋…'],
    ['mungchi', '일어나! 일어나라고! …오, 눈 떴다! 방금 뭐 셌어? 숫자? 좋아, 너 오늘부터 지휘관!'],
    ['', '촌장 할머니가 지휘관을 오래 본다.'],
    ['chief', '…자네, 어디서 본 얼굴인디.'],
    ['chief', '길에 잠든 사람들이 천지여. 혼자 두지 마. 혼자 두면 먹혀.'],
    ['mungchi', '많이 뭉칠수록 안 먹혀! 그래서 숫자부대야. 숫자부대, 돌격!'],
  ] },
  ...dawn1.map((x, i) => ({ id: `c1d${i + 1}`, title: `1회차 ${i + 1}장 — ${CHAPTERS[i]}의 새벽`, weight: 'beat', when: { c: 1, cleared: x.L }, lines: x.lines })),
  { id: 'c1L56', title: '1회차 6장 — 뭉치의 고백', weight: 'big', when: { c: 1, reach: 56 }, lines: [
    ['', '모닥불. 뭉치가 확성기를 무릎에 올려놓고 오래 말이 없다.'],
    ['mungchi', '나 여기서 일했어. 퍼레이드 맨 앞, 곰곰이 옆에서.'],
    ['mungchi', '곰곰이 탈 안에 하루가 있었어. 내가 퍼레이드 일 시작한 게 하루 때문이야.'],
    ['mungchi', '약속했거든. 손님 다 보내고 나면, 우리 둘만 마지막 퍼레이드 하자고.'],
    ['mungchi', '불이 났고, 하루가 가라고 했어. 사람들 데리고 가라고. …그래서 나만 나왔어.'],
    ['mungchi', '이번엔 데리러 갈게. 지휘관, 같이 세어 줘. 하나도 빼먹지 않게.'],
  ] },
  { id: 'c1end', title: '1회차 엔딩 — 빈 탈', weight: 'big', when: { ended: 1 }, lines: [
    ['', '금관이 부서진다. 곰곰이가 쓰러지고 탈이 열린다. 안은 비어 있다.'],
    ['mungchi', '(빈 머리를 안고) …없네. 안에 아무도 없어. 하하. 원래 없었나 봐.'],
    ['', '고향 길 사람들이 고갯마을로 온다. 안전모가 무전탑을 세운다.'],
    ['bang', '무전탑 개통! 이제 트럭에서도 무전으로 도울 수 있어요. 오버!'],
    ['', '놀이공원 하늘만 밝아지지 않는다. 불꽃이 하나 오르고, 스피커가 지지직거린다.'],
    ['radio', '…아직 나가지 못한 손님이 계십니다~'],
    ['nabi', '저 너머에도 사람이 있어.'],
    ['mungchi', '(탈 머리를 내려놓고) …그럼 가야지. 원정대, 결성!'],
    ['', '고향 길을 되찾았어요. 원정이 열렸어요 — 길 너머 먼 땅으로.'],
  ] },
  { id: 'c2pro', title: '2회차 프롤로그 — 첫 축제의 밤', weight: 'big', when: { c: 2, start: 1 }, lines: [
    ['', '고갯마을의 첫 축제. 등불, 무대, 빙수 가게 줄. 뭉치는 빈 곰곰이 탈을 광장에 걸어 두었다.'],
    ['', '공원 하늘에서 불꽃이 한꺼번에 오른다. 끝도 없이.'],
    ['radio', '손님 여러분, 잠시만 기다려 주십시오~ 여기선 아무도 다치지 않았으니까요~'],
    ['jjal', '저거… 그날 밤 그 방송이에요.'],
    ['', '재가 길 전체에 내린다. 길 위에 퍼레이드 깃발과 드럼통이 선다. 광장의 빈 탈이 사라졌다.'],
    ['', '마을 사람 몇이 \'기다려야 해…\' 하며 멈춰 선다.'],
    ['bori', '옆 사람 이름 불러요! 크게!'],
    ['voice', '…이번엔… 끝까지…'],
    ['mungchi', '길이 그날 밤이 됐어. 숫자부대, 다시 돌격!'],
  ] },
  ...dawn2.map((x, i) => ({ id: `c2d${i + 1}`, title: `2회차 ${i + 1}장 — 녹음 조각 ${i + 1}`, weight: 'beat', when: { c: 2, cleared: x.L }, tape: i + 1, lines: x.lines })),
  { id: 'c2ch3', title: '2회차 3장 끝 — 송신탑의 딸깍', weight: 'big', when: { c: 2, cleared: 30 }, lines: [
    ['', '송신탑 꼭대기 방송실. 7년 동안 꺼진 마이크 앞에 앉아 있던 사람이 고개를 든다.'],
    ['ddalkkak', '…그 방송, 제 목소리예요. 기다리라고 한 거.'],
    ['', '딸깍이 조각 1~3을 잡음 없이 되살린다.'],
    ['voice', '주출구 임시 폐쇄. 손님은 완충 구역에 대기.'],
    ['', '광장에서 듣던 촌장이 등불을 내려놓는다. 아무 말 없이 집으로 들어간다.'],
    ['ddalkkak', '이번엔 끝까지 읽을게요. 끝까지 읽을 수 있게 해 주세요.'],
  ] },
  { id: 'c2ch4', title: '2회차 4장 끝 — 마지막 줄', weight: 'big', when: { c: 2, cleared: 40 }, lines: [
    ['', '균사가 걷힌 추모비. 이슬이 마지막 줄을 닦는다. 명단은 마흔두 줄이다.'],
    ['isul', '마흔한 줄은 그날 밤 돌아오지 못한 사람. 마지막 한 줄은… 찾지 못한 사람.'],
    ['tape', '…열하나, 열둘. 다 있어요.'],
    ['', '보리가 고개를 든다. 그 목소리를 안다.'],
    ['bori', '지휘관님… 이거, 지휘관님 이름이에요.'],
    ['mungchi', '그래서 그렇게 셌구나. 7년 동안.'],
    ['', '지휘관이 곁의 동료를 하나씩 센다. 하나, 둘, 셋… 촌장은 그 자리에 오지 않았다.'],
  ] },
  { id: 'c2L56', title: '2회차 6장 — 촌장', weight: 'big', when: { c: 2, reach: 56 }, lines: [
    ['', '밤. 촌장이 광장 한가운데 등불을 들고 선다. 마을 사람들이 모인다.'],
    ['chief', '그날 출구를 닫으라 한 사람이 나여. 사람이 깔릴까 봐. 그게 맞다고 믿었어.'],
    ['chief', '그래서 기다린 사람 마흔하나가 못 나왔어.'],
    ['chief', '7년 동안, 다 내보냈다는 기억이랑 내가 문을 닫았다는 기억이 같이 있었어. 말하면 하나가 참이 될까 봐 안 했어. 이제 말해.'],
    ['chief', '용서해 달라고는 안 해. 다 끝나면 그 이름들, 내가 읽을 거여.'],
    ['ddalkkak', '읽은 건 저예요.'],
    ['mungchi', '두고 나온 건 나야.'],
    ['', '지휘관이 세 사람 곁에 선다.'],
  ] },
  { id: 'c2end', title: '2회차 엔딩 — 폐장', weight: 'big', when: { ended: 2 }, tape: 6, lines: [
    ['', '곰곰이 탈이 수레에서 떨어진다. 이번에는 안에서 목소리가 난다.'],
    ['haru', '늦었잖아, 뭉치.'],
    ['ddalkkak', '안전 요원이 도착했습니다. 출구가 열렸습니다. 손님 여러분, 이제 집으로 돌아가십시오.'],
    ['', '그날 밤 기다리던 손님들이 출구로 온다. 촌장이 명부를 펴고 이름을 하나씩 읽는다. 지휘관은 말없이 센다 — 1, 2, 3… 41.'],
    ['mungchi', '하루야. 손님 다 보냈어. 이제 우리 차례야.'],
    ['', '뭉치가 확성기를 들고, 곰곰이 탈이 그 옆에 선다. 둘만의 마지막 퍼레이드가 빈 거리를 한 바퀴 돈다.'],
    ['haru', '고마워. 이제 가.'],
    ['', '탈이 가벼워진다. 뭉치 손에는 탈 머리만 남는다. 출구 밖은 아침이다.'],
    ['radio', '…기다리지 않으셔도 됩니다. 안전하게 돌아가십시오. 오늘의 영업을 모두 마쳤습니다.'],
    ['', '추모비 마흔두 줄 가운데 마지막 줄 — 지휘관의 이름에 줄이 그어지고, 그 이름은 주민 명부로 옮겨진다.'],
    ['', '모두가 돌아올 수는 없었다. 그래도 우리는 마지막 한 사람까지 세기로 했다.'],
  ] },
];
export const SCENE_IDS = SCENES.map((s) => s.id);

/* ---------- 진행 읽기 ---------- */
/* 회차 c에서 깬 가장 높은 레벨(0 = 아직) — 끝낸 회차는 L60 */
export function clearedIn(d, c) {
  if (endedCycles(d) >= c) return CYCLE_LEVELS;
  const P = c <= 1 ? d : d.cyc && d.cyc[c];
  return P ? Math.max(0, Math.min(CYCLE_LEVELS, (P.maxL | 0) - 1)) : 0;
}
const started = (d, c) => c <= 1 || (d.cycle | 0) >= c || !!(d.cyc && d.cyc[c]);
export function sceneDue(d, sc) {
  const w = sc.when;
  if (w.first) return true;
  if (w.ended) return endedCycles(d) >= w.ended;
  if (!started(d, w.c)) return false;
  if (w.start) return true;
  if (w.cleared) return clearedIn(d, w.c) >= w.cleared;
  if (w.reach) return clearedIn(d, w.c) >= w.reach - 1;
  return false;
}
const seenList = (d) => (d.story && Array.isArray(d.story.seen) ? d.story.seen : []);
/* 아직 안 본, 조건이 맞은 장면(차례대로) */
export const dueScenes = (d) => SCENES.filter((sc) => sceneDue(d, sc) && !seenList(d).includes(sc.id));
export function markSeen(d, id) {
  if (!d.story || typeof d.story !== 'object') d.story = { seen: [] };
  if (!Array.isArray(d.story.seen)) d.story.seen = [];
  if (!d.story.seen.includes(id)) d.story.seen.push(id);
}
/* 지난 이야기: 본 장면 + 조건이 지난 장면(다시 보기) */
export const pastScenes = (d) => SCENES.filter((sc) => seenList(d).includes(sc.id) || sceneDue(d, sc));
/* 옛 저장(이야기가 생기기 전에 진행한 저장)은 지난 장면을 본 것으로 친다 — 몇 개를 그렇게 쳤나 */
export function markPast(d) {
  let n = 0;
  for (const sc of SCENES) if (sceneDue(d, sc) && !seenList(d).includes(sc.id)) { markSeen(d, sc.id); n++; }
  return n;
}

/* 녹음 조각 n의 줄 — 잡음뿐이면 NOISE */
export const tapeClear = (d, n) => n > 2 || clearedIn(d, 2) >= 30;
export const tapeLines = (d, n) => (tapeClear(d, n) ? TAPES[n - 1].lines : NOISE);
/* 장면을 보일 줄(녹음 조각이 붙은 장면은 조각을 앞에) */
export function sceneLines(d, sc) {
  if (!sc.tape) return sc.lines;
  const T = TAPES[sc.tape - 1];
  return [['', `녹음 조각 ${T.n} — ${T.name}`], ...tapeLines(d, sc.tape), ...sc.lines];
}
/* 얻은 녹음 조각(2회차 대왕을 깬 것) */
export const tapesOf = (d) => TAPES.filter((t) => clearedIn(d, 2) >= t.n * 10).map((t) => ({ ...t, clear: tapeClear(d, t.n) }));

/* ---------- 기억할 이름 ---------- */
/* 1회차: 장마다 돌아오지 못한 사람(이름 대신 모습). 2회차: 그날 밤의 41명 — 대왕마다 일곱(6장은 여섯) */
export const LOST1 = [
  '표지판과 한 몸이 된 할아버지 — 보리의 첫 환자',
  '레이더와 한 몸이 된 눈보라 기지장',
  '너무 오래 \'자재\'였던 도시의 사람들',
  '이름을 불러 줄 사람이 남지 않은 숲의 사람들',
  '기계와 너무 오래 붙어 있던 발전소 작업자들',
];
export const NAMES41 = [
  '한소영', '윤기태', '윤다솜', '윤다온', '박말순', '최정우', '오가윤',
  '서민재', '강해나', '이도겸', '이도아', '문춘자', '정태식', '홍여름',
  '김순례', '배준호', '배하린', '조은별', '신경민', '노영길', '임새봄',
  '권보람', '장석구', '장미래', '하지원', '류명숙', '남궁찬', '고은채',
  '안병철', '안소이', '송다정', '전효진', '황금옥', '백승우', '우나래',
  '차영숙', '구민호', '구시아', '탁재현', '편소윤', '왕춘식',
];
export function rememberOf(d) {
  const out = [];
  const c1 = clearedIn(d, 1);
  LOST1.forEach((who, i) => { if (c1 >= (i + 1) * 10) out.push({ c: 1, ch: i, who }); });
  const c2 = clearedIn(d, 2);
  let k = 0;
  for (let ch = 0; ch < 6; ch++) {
    const n = ch === 5 ? 6 : 7;
    if (c2 >= (ch + 1) * 10) for (let j = 0; j < n; j++) out.push({ c: 2, ch, who: NAMES41[k + j] });
    k += n;
  }
  return out;
}

/* ---------- 주민 명부(6.4) ---------- */
const SURN = ['김', '이', '박', '최', '정', '강', '조', '윤', '장', '임', '한', '오', '서', '신', '권', '황', '안', '송', '류', '홍', '전', '고', '문', '양'];
const GIVEN = ['민수', '지영', '현우', '수진', '영호', '미경', '준서', '하린', '동욱', '은지', '상철', '혜숙', '태윤', '가람', '보영', '진우', '소희', '경태', '나연', '재훈',
  '말순', '덕배', '순자', '용팔', '다은', '시우', '예린', '도현', '봄이', '찬영', '유나', '기철', '정희', '승민', '아름', '병수', '옥자', '세진', '하늘', '건우'];
const NICK = ['장갑 아저씨', '빨간 우산', '휘파람', '두 번째 줄', '노란 모자', '종이학', '계산기', '안경 할머니', '맨발', '도시락', '단추', '손전등'];
const WHERE = [
  ['셔틀 정류장', '무너진 휴게소', '고개 보건소', '표지판 아래', '버려진 주유소'],
  ['통신실', '경계탑', '레이더 기지', '보급 창고', '기지 식당'],
  ['본사 사무실', '지하철 입구', '공사장', '멈춘 엘리베이터', '옥상 물탱크'],
  ['추모비 앞', '산림 감시탑', '빈 캠핑장', '균사 오솔길', '버섯 동굴'],
  ['발전소', '갱도', '제어실', '온천 터', '철교 아래'],
  ['매표소', '회전목마', '퍼레이드 차고', '기념품 가게', '관람차 아래'],
];
/* 대장의 결 → 깨운 길 */
const HOW = { mungchi: '불러서 깨웠다', bori: '치료해서 깨웠다', nabi: '외피를 깨서 깨웠다' };
export const JOBS = ['대장간 풀무질', '보급창 짐 정리', '훈련소 허수아비 수선', '숙소 빨래', '무전탑 당번', '광장 장터', '텃밭', '성문 경비', '본부 기록', '무기고 탄 세기', '우물 물 긷기', '아이들 돌보기'];
const LINE = [
  '불꽃이 예뻤던 것까지는 기억나요.',
  '줄을 서 있었어요. 왜 서 있었는지는 모르겠어요.',
  '깨어 보니 손에 풍선 끈이 있었어요. 풍선은 없고.',
  '누가 계속 숫자를 셌어요. 그게 무섭지 않았어요.',
  '집에 가는 버스를 7년 기다렸대요, 제가.',
  '요즘은 망치 소리에 잠이 잘 와요.',
  '아침마다 옆집 사람 이름을 불러요. 습관이 됐어요.',
  '빨래가 마르는 걸 보면 살아 있는 것 같아요.',
  '꿈에서 아직 박수 소리가 나요. 그래도 이젠 깨요.',
  '여기 국은 싱거워요. 그래서 좋아요.',
  '뭉치 대장 목소리, 자다가도 들려요.',
  '제 자리는 성문 옆이에요. 밖을 보는 자리.',
  '잃어버린 신발 한 짝을 아직 찾고 있어요.',
  '기다리라는 말이 제일 싫어요.',
  '텃밭에 토마토가 났어요. 처음으로.',
  '숫자부대 트럭 소리가 들리면 다들 창문을 열어요.',
  '이름표를 달아 줬어요. 제 이름이 맞대요.',
  '밤에는 등불을 하나 더 켜 둬요. 누가 올지 몰라서.',
  '전에 뭘 했는지는 몰라도 지금 할 일은 알아요.',
  '아이들이 저를 \'자던 아저씨\'라고 불러요. 괜찮아요.',
];
/* 0..1 시드 */
function hash(c, L, salt) {
  let h = (c * 7919 + L * 104729 + salt * 1299709) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const pick = (arr, c, L, salt) => arr[Math.floor(hash(c, L, salt) * arr.length) % arr.length];
/* 레벨 하나의 주민 카드(그 회차의 L을 처음 깬 대장 lead — 없으면 지휘관 혼자) */
export function residentOf(c, L, lead) {
  const tag = levelTag(L).tag;
  const anon = hash(c, L, 1) < 0.12;
  const name = anon ? `이름 모름 · '${pick(NICK, c, L, 2)}'` : pick(SURN, c, L, 3) + pick(GIVEN, c, L, 4);
  const ch = chapterOf(L);
  return {
    c, L, lead, name, anon,
    where: `${CHAPTERS[ch]} · ${pick(WHERE[ch], c, L, 5)}`,
    state: tag === 'super' || tag === 'hard' ? '변이체에서 돌아온 사람' : '몽유병자',
    how: tag === 'super' ? '금관을 부숴서 깨웠다' : HOW[lead] || '지휘관이 수를 세어 깨웠다',
    job: pick(JOBS, c, L, 6),
    line: pick(LINE, c, L, 7),
  };
}
/* 그 회차에서 깬 레벨의 대장 기록(옛 저장의 지난 레벨은 뭉치) */
export function leadOf(d, c, L) {
  const r = d.roll && d.roll[c] && d.roll[c][L];
  return typeof r === 'string' && r ? r : 'mungchi';
}
/* 주민 명부: 1 · 2회차에서 깬 레벨마다 한 사람(구조는 1 · 2회차 이야기의 몫) — 최근 것이 앞 */
export function rollOf(d) {
  const out = [];
  for (let c = 1; c <= 2; c++) {
    const top = clearedIn(d, c);
    for (let L = 1; L <= top; L++) out.push(residentOf(c, L, leadOf(d, c, L)));
  }
  return out.reverse();
}
/* 레벨 L을 처음 깼을 때 대장 기록(이미 있으면 그대로) — lead: 영웅 id 또는 ''(지휘관 혼자) */
export function noteLead(d, c, L, lead) {
  if (c > 2) return false;
  if (!d.roll || typeof d.roll !== 'object' || Array.isArray(d.roll)) d.roll = {};
  if (!d.roll[c] || typeof d.roll[c] !== 'object') d.roll[c] = {};
  if (d.roll[c][L]) return false;
  d.roll[c][L] = lead || 'cmd';
  return true;
}
