/* 영웅 세 명(미소녀) — 뒷모습 16×20 시트와 얼굴 30×30. DOM·import 없음(art.js가 가져다 SHEETS에 펼친다).
   모두 전체 연령: 큰 눈(2톤 홍채 + 2×2 눈동자 + 2×2 반짝임 + 아래 작은 반짝임 + 두꺼운 윗속눈썹), 머리 4톤, 긴 소매·무릎 치마.
   고양이·토끼 귀와 꼬리는 없다. 머리색 = 영웅 색(뭉치 귤빛 · 보리 분홍 · 나비 민트)이라 한눈에 갈린다.
   격자 = 한 글자 한 픽셀('.' 투명), 외곽선(OUT 1px)은 굽는 단계(raster.js outline)에서 붙는다. */

export const OUT = '#2B1D2E';

const pad = (rows, w) => rows.map((r) => r.padEnd(w, '.'));
const blank = (w, h) => Array.from({ length: h }, () => '.'.repeat(w));
const flip = (rows) => rows.map((r) => [...r].reverse().join(''));
function over(rows, x, y, part) {
  const out = rows.slice();
  part.forEach((pr, j) => {
    const yy = y + j;
    if (yy < 0 || yy >= out.length) return;
    const r = out[yy].split('');
    for (let i = 0; i < pr.length; i++) {
      const xx = x + i;
      if (pr[i] === '.' || xx < 0 || xx >= r.length) continue;
      r[xx] = pr[i] === '_' ? '.' : pr[i];
    }
    out[yy] = r.join('');
  });
  return out;
}
/* 기울이기: 오른쪽으로 갈수록 k칸마다 1px 내려간다(모자 비뚤게 쓰기) */
function shear(part, k) {
  const w = part[0].length, extra = Math.floor((w - 1) / k);
  const out = blank(w, part.length + extra).map((r) => r.split(''));
  part.forEach((r, y) => { for (let x = 0; x < w; x++) if (r[x] !== '.') out[y + Math.floor(x / k)][x] = r[x]; });
  return out.map((r) => r.join(''));
}
/* 머리를 1px 내린다(반동): 맨 위에 빈 줄을 넣고 y번째 줄(머리카락 가운데 줄)을 뺀다 → 높이·아래쪽은 그대로 */
const dropRow = (rows, y) => ['.'.repeat(rows[0].length), ...rows.slice(0, y), ...rows.slice(y + 1)];

const BASE = { K: OUT, W: '#FFFFFF', s: '#FFD2AE', S: '#EDB08C', p: '#FF8FA8', k: '#5A3B2E', m: '#9E4A6E', M: '#7A2E4A', t: '#FF8FA8' };

/* ---------------- 팔레트 ---------------- */
const MUNGCHI = {
  ...BASE,
  H: '#FFD08A', h: '#FF9F43', b: '#E0782A', B: '#B4561A',     // 귤빛 머리
  i: '#F0A030', I: '#B86A1A', j: '#4A2A10',                   // 짙은 호박색 눈(머리·피부와 갈리게, 노란 고양이 눈으로 안 읽히게)
  n: '#3A4C8C', N: '#1F2A55', v: '#1B1F3A', V: '#4A5A9A',     // 남색 모자·치마(어두운 도로에서도 보이게 밝힘), 챙
  c: '#3567C9', C: '#2B5EB8',                                 // 팀 파랑 재킷
  y: '#FFD84A', Y: '#FFF09A', d: '#D08A12',                   // 금(별·견장·스카프)
  e: '#FF9F43', E: '#D9731F', w: '#FFF1DE',                   // 확성기(주황·크림)
  L: '#FFF1DE',                                               // 양말
};
const BORI = {
  ...BASE,
  H: '#FFE0EE', h: '#FFA8CC', b: '#F07AAE', B: '#C25A86',     // 솜사탕빛 트윈테일
  i: '#D88AE8', I: '#9A5AC8', j: '#5E3A8E',                   // 라벤더 눈
  w: '#FFFFFF', v: '#ECE6F2', V: '#CFC4E0',                   // 흰 모자·옷, 라벤더 그늘
  q: '#FF6FA0', Q: '#FFB0CC', z: '#D94A80',                   // 하트(모자·가방)
  r: '#FFFFFF', R: '#E6DCEB',                                 // 흰 리본
  a: '#FFF1DE', A: '#D9A070',                                 // 반창고(크림 + 황갈 테두리 — 피부 위에서 얼룩이 아니라 반창고로)
  L: '#FFFFFF', k: '#C25A86',                                 // 흰 스타킹, 분홍 구두
  G: '#9AA2B0',                                               // 주삿바늘
};
const NABI = {
  ...BASE,
  H: '#C8FFF4', h: '#6FE0D2', b: '#3FB0A6', B: '#257D76',     // 긴 민트빛 머리
  i: '#9AA8FF', I: '#5A5AC8', j: '#34306E',                   // 졸린 눈
  n: '#1F2244', N: '#353A6E',                                 // 조준경 · 후드 테두리(짙은 남색)
  c: '#56609E', C: '#40477C',                                 // 코트(밝힌 남색 — 어두운 도로에서도 몸이 보이게)
  r: '#FF8FC8', R: '#D9609E', x: '#FFF4F8',                   // 분홍 리본(날개 · 그늘 · 매듭) — 나비 핀도 같은 색
  e: '#4FD1C5',                                               // 코트 지퍼(얼굴)
  g: '#596277', G: '#8A93A6', o: '#C98A4E',                   // 총(쇠·나무)
  L: '#40477C', k: '#E8E6F4',                                 // 남색 스타킹, 흰 장화(어두운 도로에서 발이 보이게)
};

/* ---------------- 얼굴(30×30 → 외곽선 32×32) ----------------
   32px이라 쓰는 곳마다 정수배: 카드 칩 ×1 · 영웅 고르기 ×2 · 스킬 버튼 ×2 · 상세 ×3 · 합류 ×4 · 스킬 컷인 띠 ×1.
   프레임 [0 평소 표정, 1 외침(스킬 컷인)]. 눈 14~19줄(왼눈 7~12칸 = 속눈썹 날개 7, 오른눈은 좌우 뒤집어 17~22칸),
   볼 19~20, 입 21~22(13~16칸), 턱은 20줄부터 둥글게 좁아진다(16 → 14 → 12 → 10 → 턱끝 6). 얼굴은 14.5칸 기준 좌우 대칭. */
export const FACE_FRAME = { smile: 0, shout: 1 };

/* 눈동자는 2×2(오른쪽 아래, 2~3줄) — 1px 세로줄이면 고양이 눈(세로 동공)으로 읽힌다 */
const EYE_OPEN = [
  '.KKKKK',
  'KKWWIK',
  '.IWWjj',
  '.IIIjj',
  '.IiiWI',
  '..iii.',
];
/* 졸린 눈: 눈꺼풀 선의 바깥 끝이 한 칸 더 처진다 */
const EYE_SLEEPY = [
  '......',
  '......',
  '..KKKK',
  '.KKjjj',
  'K.IWiI',
  '..iii.',
];
const BLUSH = ['p.....', '.p.p..'];
const SMILE = ['m..m', '.mm.'];
const GRIN = ['mMMm', '.tt.'];      // 뭉치: 자신만만하게 벌린 입
const SLEEPY = ['.mm.'];             // 나비: 작고 납작한 입(새침하지 않게)
const SHOUT = ['MMMM', 'MttM', '.MM.'];
function face(base, eye, mouth) {
  let r = over(base, 7, 14, eye);
  r = over(r, 17, 14, flip(eye));
  r = over(r, 7, 19, BLUSH);
  r = over(r, 17, 19, flip(BLUSH));
  r = over(r, 13, 21, mouth);
  return r;
}

/* 뭉치: 귤빛 복슬 단발 + 갈고리 바보털 + 비뚤게 쓴 남색 장교 모자(금별), 노랑 스카프, 금 견장 재킷 */
const MUN_FACE = [
  '......Hh......................',
  '.......hh.....................',
  '........hhhhhhhhhhhhh.........',
  '.......hhhHHhhhhhhhhhh........',
  '.....hhHHhhhhhhhhhhhhhhh......',
  '....hHHhhhhhhhhhhhhhhhhhh.....',
  '...hHhhhhhhhhhhhhhhhhhhhhh....',
  '..hHhhhhhhhhhhhhhhhhhhhhhhb...',
  '..hhhhhhhhhhhhhhhhhhhhhhhhbb..',
  '.hhhhhhhhhhhhhhhhhhhhhhhhhhbb.',
  '.hhhhhhhhhhbhhhbhhhbhhhhhhhbb.',
  '.Hhhhhhhhhhbhhhbhhhbhhhhhhhbb.',
  '.hHhhhhhhhbshhbshhbshhbhhhhbb.',
  '.hHhhhhShbSSSbSSSbSSSbShhhhhb.',
  'hHhhhhhsssssssssssssssshhhhbbB',
  'hHhhhhhsssssssssssssssshhhhbbB',
  'hHhbhhhsssssssssssssssshhbhbbB',
  'hHhbhhhsssssssssssssssshhbhbbB',
  'hHhbhhhsssssssssssssssshhbhbbB',
  'hHhhhhbssssssssssssssssbhhhhbB',
  'hHhhhhhbssssssssssssssbhhhhhbB',
  'hHhhhhhhbSssssssssssSbhhhhhhbB',
  '.hHhhhhhhbSssssssssSbhhhhhhhb.',
  '..bhhhhhhhbbSssssSbbhhhhhhhb..',
  '...bbbbbb....SSSS....bbbbbb...',
  '.........yYyyyyyyyyyd.........',
  '.....YYccccccyYydccccccYY.....',
  '...yYYycccccccydcccccccyYYy...',
  '..ydydccccccccydccccccccdydy..',
  '.cccccccccccccyccccccccccccCC.',
];
const MUN_CAP = shear([
  '...nnnnnnnnnnn...',
  '.nnnnnnnnnnnnnnn.',
  'nnnnnnnnnnnnnnnnn',
  'NNNNNNNNNNNNNNNNN',
  '.ccccccccccccccc.',
  'vvvvvvvvvvvvvvvvv',
  '..VVvvvvvvvvvvv..',
], 6);
const MUN_STAR = ['..y..', 'yyYyy', '.yyy.', '.y.y.'];
function munFace(eye, mouth) {
  let r = face(MUN_FACE, eye, mouth);
  r = over(r, 11, 0, MUN_CAP);
  r = over(r, 17, 1, MUN_STAR);
  return r;
}

/* 보리: 하트 간호모 + 흰 리본으로 묶은 솜사탕빛 트윈테일, 볼에 반창고, 흰 원피스(분홍 리본) */
const BORI_FACE = [
  '..............................',
  '..............................',
  '..............................',
  '..........hhhhhhhhhh..........',
  '........hhhhhhhhhhhhhh........',
  '.......hhHhhhhhhhhhhhhb.......',
  '......hhHHHhhhhhhhhhhhbb......',
  '.....hHhhhHHhhhhhhhhhhhbb.....',
  '.....hHhhhhhhhhhhhhhhhhbb.....',
  '.....hHhhhhbhhhbhhhbhhhbb.....',
  '.....hHhhhhbhhhbhhhbhhhbb.....',
  '.....hHhhhhbhhhbhhhbhhhbb.....',
  '.....hhhhhbshhbshhbshhbhb.....',
  '.....hhShbSSSbSSSbSSSbShb.....',
  '.....hhsssssssssssssssshb.....',
  '.....hhsssssssssssssssshb.....',
  '.....hhsssssssssssssssshb.....',
  '.....hhsssssssssssssssshb.....',
  '.....hhsssssssssssssssshb.....',
  '.....hbssssssssssssssssbb.....',
  '.....hhbssssssssssssssbhb.....',
  '.....hhhbSssssssssssSbhhb.....',
  '.....hhhhbSssssssssSbhhhb.....',
  '......bhhhbbSssssSbbhhhb......',
  '.......bbb...SSSS...bbb.......',
  '..........qwwsssswwq..........',
  '......vvwwwwqqQqqqwwwwvv......',
  '....vvvwwwwwwwqqwwwwwwwvvv....',
  '...VvvwwwwwwwwqqwwwwwwwwvvV...',
  '..VVvvwwwwwwwwqqwwwwwwwwvvVV..',
];
const BORI_TAIL = [
  'bhHh', 'bhHh', 'bhHh', 'bhHh', 'bhHh', 'bhHh', 'bhhH', 'bhhH', 'bhhH', 'bhhH', 'bbhH',
  'bbhh', 'bbhh', '.bhh', '.bhh', '.bbh', '.bbh', '..bh', '..b.',
];
/* 관자놀이 리본 6×4: 고리가 비스듬히 위·아래로 벌어진다(×1~×2에서 흰 네모로 안 보이게) */
const BORI_BOW = ['rr..r.', 'rRr.Rr', '.rqqr.', 'Rr..rr'];
const BORI_CAP = [
  '...wwwwwwww...',
  '.wwwqqwqqwwww.',
  'wwwwqqqqqwwwww',
  'wwwwwqqqwwwwww',
  'vwwwwwqwwwwwwv',
  '.vVVVVVVVVVVv.',
];
/* 반창고: 오른볼(18~21칸) 안쪽, 황갈 테두리 */
const BANDAGE = ['.AaA', 'AaA.'];
function boriFace(eye, mouth) {
  let r = over(BORI_FACE, 0, 11, BORI_TAIL);
  r = over(r, 26, 11, flip(BORI_TAIL));
  r = over(r, 0, 8, BORI_BOW);
  r = over(r, 24, 8, flip(BORI_BOW));
  r = face(r, eye, mouth);
  r = over(r, 8, 0, BORI_CAP);
  r = over(r, 18, 20, BANDAGE);
  return r;
}

/* 나비: 허리까지 오는 긴 민트빛 생머리 + 앞머리 분홍 나비 핀, 졸린 반달눈, 남색 후드 코트(청록 지퍼) */
const NABI_FACE = [
  '..............................',
  '..............................',
  '...........hhhhhhhh...........',
  '.........hhhhhhhhhhhh.........',
  '.......hhHHHhhhhhhhhhbb.......',
  '......hHHhhhHHhhhhhhhhbb......',
  '.....hHhhhhhhhhhhhhhhhhbb.....',
  '....hHhhhhhhhhhhhhhhhhhhbb....',
  '...hHhhhhhhhhhhhhhhhhhhhhbb...',
  '..hHhhhhhhhbhhhbhhhbhhhhhhbb..',
  '..hHhhhhhhhbhhhbhhhbhhhhhhbb..',
  '..hHhhhhhhhbhhhbhhhbhhhhhhbb..',
  '..hHhhhhhhbshhbshhbshhbhhhbb..',
  '..hHhhhShbSSSbSSSbSSSbShhhbb..',
  '.bhHhhhsssssssssssssssshhhhbB.',
  '.bhHhhhsssssssssssssssshhhhbB.',
  '.bhHhhhsssssssssssssssshhhhbB.',
  '.bhHhhhsssssssssssssssshhhhbB.',
  '.bhHhhhsssssssssssssssshhhhbB.',
  '.bhHhhbssssssssssssssssbhhhbB.',
  '.bhHhhhbssssssssssssssbhhhhbB.',
  '.bhHhhhhbSssssssssssSbhhhhhbB.',
  '.bhHhhhhhbSssssssssSbhhhhhhbB.',
  '.bhHhhhhhbbbSssssSbbbhhhhhhbB.',
  '.bhHhhhBB....SSSS....BBhhhhbB.',
  '.bhHhhbNNNNNNssssNNNNNNbhhhbB.',
  '.bhHhhbNNcccccsscccccNNbhhhbB.',
  '.bhHhhbccccccceecccccccbhhhbB.',
  '.bhhhhbccccccceecccccccbhhhbB.',
  '.bhhhhbccccccceecccccccbhhhbB.',
];
/* 나비 핀: 리본과 같은 분홍, 아래 날개도 두 칸씩(1px 다리처럼 안 보이게) */
const NABI_PIN = ['rr.rr', 'rRxRr', '.rxr.', 'rR.Rr'];
function nabiFace(eye, mouth) {
  let r = face(NABI_FACE, eye, mouth);
  r = over(r, 19, 8, NABI_PIN);
  return r;
}


/* ---------------- 고개 길의 여섯(단계 4) — 팔레트 ----------------
   머리색(또는 모자색) = 대장 색이라 한눈에 갈린다. 빨강은 '나쁨' 의미색이라 쓰지 않는다
   (모루의 권투 글러브는 주홍, 이슬의 붉은 머리는 포도주빛 — 시험: 의미 빨강과 ΔE ≥ 20). */
const FOX = {
  ...BASE,
  H: '#FFE6B0', h: '#E8B86A', b: '#C08A44', B: '#8A5E2A',     // 짧게 친 모래빛 머리
  i: '#7ACB6A', I: '#3E8A3A', j: '#1F4A1E',                   // 풀빛 눈
  w: '#FFFFFF', v: '#D9D2C8',                                 // 이마 붕대
  g: '#FF8A3C', G: '#C8642A',                                 // 권투 글러브(주홍)
  c: '#6A8CB0', C: '#4A6A8E',                                 // 걷은 셔츠
  a: '#EDE3D0', A: '#BFAF94',                                 // 앞치마
  n: '#4A4A5E', N: '#34344A', L: '#34344A', k: '#5A3B2E',     // 바지 · 구두
};
const PENGUIN = {
  ...BASE,
  H: '#E8C8A0', h: '#B98A5A', b: '#8A6038', B: '#5E4024',     // 털모자 밑 갈색 머리
  i: '#6AB8E8', I: '#2B6EA8', j: '#1B2A4A',                   // 하늘빛 눈
  q: '#8FD3FF', Q: '#D2F0FF', z: '#5AA8DA',                   // 하늘색 털모자
  g: '#3A3F55', G: '#8A93A6', y: '#FFD84A',                   // 헤드셋 · 안테나(끝 불빛)
  r: '#6B7A5A', R: '#8E9C78',                                 // 등의 무전기(올리브)
  w: '#FFFFFF', v: '#DDE6EE',                                 // 파카 털
  c: '#3E7FC4', C: '#2B5E9A',                                 // 파카
  n: '#3A3F55', L: '#3A3F55', k: '#5A3B2E',
};
const CAT = {
  ...BASE,
  H: '#F2F0F8', h: '#B9B4C8', b: '#8C869E', B: '#625C74',     // 단정한 회색 단발
  i: '#B08A60', I: '#6A4A30', j: '#3A2410',                   // 갈색 눈
  g: '#4A3F5E', G: '#E8F4FF',                                 // 동그란 안경(테 · 알 반짝임)
  y: '#FFD84A', Y: '#FFB0C8', o: '#8FE0A0', u: '#9AD0FF',     // 연필 · 지우개 · 메모지
  f: '#C8A060', F: '#9A7840',                                 // 서류철
  c: '#4A5A7A', C: '#36425E', w: '#FFFFFF',                   // 재킷 · 흰 깃
  n: '#5A5A6E', N: '#44445A', L: '#3A3A4A', k: '#2E2A36',
};
const SPRITE = {
  ...BASE,
  H: '#E890B4', h: '#B84A7E', b: '#8A3264', B: '#5E2248',     // 짙은 포도주빛 땋은 머리
  i: '#E0A040', I: '#A86A1A', j: '#4A2A10',                   // 호박색 눈
  r: '#D9B27A', R: '#A07E4E',                                 // 밧줄
  e: '#8FD3C8', E: '#4FA89A',                                 // 차 주전자
  c: '#5E7A4A', C: '#45603A', w: '#F4EEDC',                   // 감시원 조끼 · 셔츠
  n: '#5A4A3E', N: '#433628', L: '#433628', k: '#3A2A20',
};
const NEWT = {
  ...BASE,
  H: '#FFC896', h: '#FF8A3C', b: '#D96A1E', B: '#A84E12',     // 주황 곱슬머리
  i: '#6AB0E0', I: '#2E6EA8', j: '#1B2A4A',
  y: '#FFD23A', Y: '#FFF09A', d: '#C8960E',                   // 안전모
  w: '#FFFFFF', v: '#D8E4EE',                                 // 수건 · 민소매
  g: '#8A93A6', G: '#C4CAD6', o: '#596277',                   // 스패너
  c: '#3A6AA8', C: '#2A4E80', L: '#2A4E80', k: '#5A3B2E',     // 작업복
};
const PUPPY = {
  ...BASE,
  H: '#FFE0F0', h: '#FF9FD0', b: '#E070AE', B: '#B04A86',     // 분홍 양갈래
  i: '#5AC0A8', I: '#2A8070', j: '#18403A',
  q: '#7A5AC8', Q: '#A88AE8', z: '#5A3E9A',                   // 매표소 모자(보라)
  y: '#FFD84A', Y: '#FFF09A', d: '#D08A12', e: '#8A5A3A',     // 금 띠 · 동전 지갑 · 방울
  w: '#FFF6E0', v: '#E6D6B0', A: '#E070AE',                   // 앞치마(분홍 매듭)
  o: '#8FD3FF', u: '#9AE08A', r: '#FFB0CC',                   // 기념품
  c: '#7A5AC8', C: '#5A3E9A', L: '#FFFFFF', k: '#B04A86',
};

/* ---------------- 여섯의 얼굴 ----------------
   얼굴 바탕은 셋의 것을 다시 쓴다(보리 = 턱선 단발, 나비 = 긴 머리) — 팔레트가 달라 머리색이 바뀌고,
   모자 · 안경 · 붕대 · 땋은 머리 같은 덧그림과 옷(25~29줄)으로 갈린다. '_'는 지우개(투명). */
const cut = (rows, y, n) => rows.map((r, i) => (i >= y && i < y + n ? '.'.repeat(r.length) : r));
const BOB = cut(BORI_FACE, 25, 5);
const LONG = cut(NABI_FACE, 24, 6);
function clothes(rows, part) { return over(cut(rows, 25, 5), 0, 25, part); }
const ERASE = (w, h) => Array.from({ length: h }, () => '_'.repeat(w));

/* 모루: 짧게 친 머리(옆머리를 귀 위로 쳐서 턱선이 드러난다), 이마에 흰 붕대 매듭, 걷은 셔츠에 앞치마, 주홍 글러브를 치켜든다 */
const FOX_BAND = ['.....vwwwwwwwwwwwwwwwwwwv.....', '.....vvwwwwwwwwwwwwwwwwvv.....'];
const FOX_KNOT = ['ww.', 'wvw', '.ww', '..w'];
const FOX_CLOTHES = [
  '......ccccc..ssss..ccccc......',
  '....cccccccaaaaaaaaccccccc....',
  '...cccccccaaaaaaaaaacccccccc..',
  '..ccccccccaaaaAAaaaacccccccc..',
  '.cccccccccaaaaaaaaaaccccccccC.',
];
const FOX_GLOVE = ['.ggg.', 'gGggg', 'ggggG', 'gggGG', '.GGG.', '.ss..', '.ss..'];
function foxFace(eye, mouth) {
  let r = over(BOB, 5, 19, ERASE(2, 6));
  r = over(r, 23, 19, ERASE(2, 6));
  r = face(r, eye, mouth);
  r = over(r, 0, 9, FOX_BAND);
  r = over(r, 24, 8, FOX_KNOT);
  r = clothes(r, FOX_CLOTHES);
  return over(r, 0, 23, FOX_GLOVE);
}

/* 방울: 귀까지 덮는 하늘색 털모자(방울 · 결), 그 위로 헤드셋 띠와 둥근 귀덮개, 입가로 오는 마이크, 털 달린 파카 */
const PEN_HAT = [
  '.............QQQ..............',
  '............QQQQQ.............',
  '.........qqqqQQQqqqq..........',
  '.......qqQqqqqqqqqqqqz........',
  '......qQqqqqqqqqqqqqqqzz......',
  '.....qQqqqzqqqzqqqzqqqqzz.....',
  '....qQqqqqzqqqzqqqzqqqqqzz....',
  '....qqqqqqzqqqzqqqzqqqqqzz....',
  '....zzzzzzzzzzzzzzzzzzzzzz....',
  '....QQQQQQQQQQQQQQQQQQQQQQ....',
];
const PEN_CUP = ['.gggg.', 'gGGggg', 'gGgggg', 'gggggg', 'gggggg', '.gggg.'];
const PEN_MIC = ['g...', '.g..', '..g.', '..gG'];
const PEN_CLOTHES = [
  '......wwwvwwwwssssswwwvwww....',
  '....wwwwvwwwwwwwwwwwwvwwwwww..',
  '...cccccccccccccqcccccccccccc.',
  '..ccccccccccccccqccccccccccccC',
  '.cccccccccccccccqcccccccccccCC',
];
function penguinFace(eye, mouth) {
  let r = face(BOB, eye, mouth);
  r = over(r, 0, 1, PEN_HAT);
  r = over(r, 1, 13, PEN_CUP);
  r = over(r, 23, 13, flip(PEN_CUP));
  r = over(r, 4, 11, ['ggg']);
  r = over(r, 23, 11, ['ggg']);
  r = over(r, 20, 19, PEN_MIC);
  return clothes(r, PEN_CLOTHES);
}

/* 쪽지: 단정한 회색 단발에 동그란 안경, 오른쪽 귀에 꽂은 연필, 흰 깃 재킷, 메모지가 삐죽 나온 서류철을 안는다 */
const CAT_RING = ['.gggggg.', 'g......g', 'g......g', 'g......g', 'g......g', 'g.....Gg', '.gggggg.'];
const CAT_PENCIL = ['....Y', '...yy', '..yy.', '.yy..', 'kk...'];
const CAT_CLOTHES = [
  '.......cccwwwssssswwwccc......',
  '.....ccccccwwwwwwwwwcccccc....',
  '...cccccccccwwwwwwwccccccfffF.',
  '..cccccccccccwwwwwccccccfuffF.',
  '.ccccccccccccccccccccccfyfffFo',
];
function catFace(eye, mouth) {
  let r = face(BOB, eye, mouth);
  r = over(r, 6, 13, CAT_RING);
  r = over(r, 16, 13, CAT_RING);
  r = over(r, 14, 15, ['gg']);
  r = over(r, 24, 8, CAT_PENCIL);
  return clothes(r, CAT_CLOTHES);
}

/* 이슬: 긴 머리를 하나로 땋아 왼쪽 어깨 앞으로 늘이고, 오른쪽 어깨엔 감은 밧줄, 셔츠 위 올리브 감시원 조끼 */
const SPR_BRAID = ['hb', 'bh', 'hb', 'bh', 'hb', 'bh', 'rr', 'hh'];
const SPR_CLOTHES = [
  '......wwccc...ssss...cccww....',
  '....ccwwwccc.wwww.ccrRrRrc....',
  '...ccccwwcccwwwwwwccRrrrrRc...',
  '..cccccccccccwwwwccccrRrRrcc..',
  '.cccccccccccccwwccccccccccccC.',
];
function spriteFace(eye, mouth) {
  let r = over(LONG, 0, 14, ERASE(3, 10));
  r = over(r, 27, 14, ERASE(3, 10));
  r = face(r, eye, mouth);
  r = clothes(r, SPR_CLOTHES);
  return over(r, 5, 21, SPR_BRAID);
}

/* 영차: 비스듬히 쓴 노란 안전모, 양옆으로 부푼 주황 곱슬머리, 목에 두른 수건, 작업복 멜빵 */
const NEWT_HAT = shear([
  '........yyyyyyyy........',
  '......yYYyyyyyyyyy......',
  '.....yYyyyyyddyyyyyy....',
  '....yYyyyyyyddyyyyyyy...',
  '....yyyyyyyyddyyyyyyyy..',
  '..dddddddddddddddddddddd',
  '...ddddddddddddddddddd..',
], 12);
const NEWT_CURL = ['.hh', 'hHh', 'hhb', '.hb', 'hhb', 'hHh', '.hb', 'hh.', '.b.'];
const NEWT_CLOTHES = [
  '......wwwwwwwvssssvwwwwwww....',
  '....vvwwvvwwwwvvvvwwwwvvwwvv..',
  '...vvvcvvvvvvvvvvvvvvvvvcvvv..',
  '..vvvvcvvvvvccccccvvvvvvcvvvv.',
  '.vvvvvcvvvvcccccccccvvvvcvvvvv',
];
function newtFace(eye, mouth) {
  let r = over(BOB, 2, 11, NEWT_CURL);
  r = over(r, 25, 11, flip(NEWT_CURL));
  r = face(r, eye, mouth);
  r = over(r, 3, 1, NEWT_HAT);
  return clothes(r, NEWT_CLOTHES);
}

/* 짤랑: 분홍 양갈래(곱슬 끝), 금 띠 두른 보라 매표소 모자, 목에 건 동전 지갑, 기념품이 달린 앞치마 */
const PUP_CAP = [
  '......qqqqqqqqqq......',
  '....qQQqqqqqqqqqqz....',
  '...qQqqqqqqqqqqqqqz...',
  '...yyyyyyyyyyyyyyyy...',
  '...dyyyyyYyyyyyyyyd...',
  '..zzzzzzzzzzzzzzzzzz..',
];
const PUP_TAIL = ['bhH', 'hhH', 'bhh', 'hhH', 'bhh', '.hh', 'bhh', 'hh.', 'bh.', '.hh', '..b'];
const PUP_CLOTHES = [
  '......cccwwwwssssswwwwccc.....',
  '....cccwwwwwwwyyyywwwwwwccc...',
  '...ccccwwwwwwyyYYyywwwwwcccc..',
  '..ccccowwwwwwyydyywwwwwwucccc.',
  '.cccccrwwwwwwwyyyywwwwwwocccc.',
];
function puppyFace(eye, mouth) {
  let r = over(BOB, 1, 12, PUP_TAIL);
  r = over(r, 26, 12, flip(PUP_TAIL));
  r = over(r, 4, 10, ['rr']);
  r = over(r, 24, 10, ['rr']);
  r = face(r, eye, mouth);
  r = over(r, 4, 2, PUP_CAP);
  return clothes(r, PUP_CLOTHES);
}

/* ---------------- 뒷모습(16×20) — 어른 비율(2.5~3등신, 단계 4) ----------------
   15장: 걷기 4(몸 A) · 펄럭임 걷기 4(몸 B) · 서기 2 · 기절 · 스킬 2 · 돌아보기 · 눈 깜빡임.
   머리 7(모자 포함) + 목 1 + 몸 10(윗몸 6 · 치마/바지 2 · 다리 2) = 18줄 + 발 1~2줄(닿는 장은 맨 위 빈 줄).
   머리 폭 8칸(4~11) · 어깨 10칸(3~12) · 팔 2·13칸 — 머리가 키의 1/3쯤이라 예전(머리 10줄 ≈ 2등신)보다 어른스럽다.
   발은 5~6·9~10칸(기준 x = 8 좌우 대칭). 들고 있는 것(확성기 · 총 · 무전기 · 스패너)은 머리 · 어깨 밖으로 나와도 된다 */
const LEGS = [
  ['.....kk..kk.....', null],
  ['.....kk..LL.....', '.........kk.....'],
  ['.....kk..kk.....', null],
  ['.....LL..kk.....', '.....kk.........'],
];
function walk(head, nape, body, f, w = 16) {
  const L = LEGS[f];
  const rows = [];
  if (!L[1]) rows.push('.'.repeat(w));
  rows.push(...head, ...nape, ...body, L[0]);
  if (L[1]) rows.push(L[1]);
  return pad(rows, w);
}
/* 기절: 앞으로 납작 엎어짐(머리 위 6줄 + 어깨 · 허리 · 치마 + 신발) — 14줄 */
function koOf(head, body) {
  return pad(['.'.repeat(16), '.'.repeat(16), ...head.slice(1), body[0], body[1], body[5], body[6], body[7], '....kk....kk....'], 16);
}
/* 돌아보기: 오른볼이 머리 옆으로 나온다(눈 + 반짝임, 볼 분홍) · 눈 깜빡 = 눈이 한 줄 아래 선으로 */
const lookOf = (head, x, y) => over(head, x, y, ['.ss', 'sKW', 'sps']);
const blinkOf = (look, x, y) => over(over(look, x + 1, y + 1, ['ss']), x + 1, y + 2, ['KK']);
/* P = { head, headB?, nape, bodies:[A,B], act:[2], actHead?, look:[x, y] | [[머리, 목] ×2], over?:[[x,y,part] 11장, 12장] } */
function sheet(P, w = 16) {
  const out = [];
  const hb = P.headB || P.head;
  for (let f = 0; f < 4; f++) out.push(walk(P.head, P.nape, P.bodies[0], f, w));
  for (let f = 0; f < 4; f++) out.push(walk(hb, P.nape, P.bodies[1], f, w));
  out.push(walk(P.head, P.nape, P.bodies[0], 0, w), walk(hb, P.nape, P.bodies[1], 2, w));
  out.push(P.ko || koOf(P.head, P.bodies[0]));
  const ah = P.actHead || P.head;
  out.push(walk(ah, P.nape, P.act[0], 0, w), walk(ah, P.nape, P.act[1], 0, w));
  if (P.over) P.over.forEach((o, i) => { if (o) out[11 + i] = over(out[11 + i], o[0], o[1], o[2]); });
  const lk = Array.isArray(P.look[0]) ? P.look : (() => { const [x, y] = P.look, a = lookOf(P.head, x, y); return [[a, P.nape], [blinkOf(a, x, y), P.nape]]; })();
  for (const [lh, ln] of lk) out.push(walk(lh, ln, P.bodies[0], 0, w));
  return out;
}
/* 스킬 장(11 · 12)은 맨 위가 빈 줄이라 머리는 1~7줄, 목 8줄, 어깨(몸 첫 줄) 9줄 — 덧그림 좌표는 그 기준 */
const legs2 = ['.....LL..LL.....', '.....LL..LL.....'];

/* 뭉치: 비뚤게 쓴 납작한 남색 장교 모자(금 단추 띠)가 머리보다 넓고, 그 아래 귤빛 단발, 목에 노랑 스카프(꼬리가 등으로 날린다),
   금 견장 파랑 재킷 · 남색 치마, 오른손에 크림 · 주황 확성기(나팔 입구가 바깥). 스킬 = 확성기를 머리 위로 치켜들어 펌프질 */
const MUN_HEAD = [
  '.........nnnn...',
  '..nnnnnnnnnnnnn.',
  '...NNNNNNNNNNN..',
  '....ccccyycc....',
  '...hhHHHHhhhb...',
  '...hhhhhhhhhb...',
  '...bhbbhhbbhb...',
];
const MUN_NAPE = ['.....yyyyyy.....'];
const MUN_SKIRT = ['...nnnnnnnnnn...', '...NnNnNnNnNN...'];
const MUN_BODY = [
  [
    '...YcccyycccY...',
    '..cccccydccccc..',
    '..cCcccydcccCc..',
    '..cCcccdycccCc.w',
    '..cCccccycccCcew',
    '..s.ccccyccc.sew',
    '...nnnnnnnnnn.Ew',
    '...NnNnNnNnNN..w',
    ...legs2,
  ],
  [
    '...YcccyycccY...',
    '..ccccydcccccc..',
    '..cCcydcccccCc..',
    '..cCydccccccCc.w',
    '..cCycccccccCcew',
    '..s.cccccccc.sew',
    '...nnnnnnnnnn.Ew',
    '...NnNnNnNnNN..w',
    ...legs2,
  ],
];
const MUN_ACT = [
  ['...YcccyycccYc..', '..cccccydcccc...', '..cCcccydcccC...', '..cCcccdycccC...', '..cCccccycccC...', '..s.ccccyccc....', ...MUN_SKIRT, ...legs2],
  ['...YcccyycccYc..', '..ccccydccccc...', '..cCcydccccC....', '..cCydcccccC....', '..cCycccccccC...', '..s.cccccccc....', ...MUN_SKIRT, ...legs2],
];
/* 치켜든 확성기: 나팔 입구(크림)가 위, 손 · 팔이 어깨(9줄 13칸)까지 */
const MUN_HORN = [
  ['wwww', '.eeE', '.eE.', '.s..', '.cC.', '.cC.', '.cC.', '.cC.', '.cC.'],
  ['....', 'wwww', '.eeE', '.eE.', '.s..', '.cC.', '.cC.', '.cC.', '.cC.'],
];
function munSheet() {
  return sheet({
    head: MUN_HEAD, nape: MUN_NAPE, bodies: MUN_BODY, act: MUN_ACT, look: [10, 4],
    over: [[12, 0, MUN_HORN[0]], [12, 0, MUN_HORN[1]]],
  });
}

/* 보리: 흰 간호모(분홍 하트), 관자놀이의 흰 리본에서 허리까지 내려오는 솜사탕빛 트윈테일(펄럭임 장에서 안으로 모인다),
   흰 원피스 등에 큰 분홍 하트 가방, 분홍 단. 스킬 = 커다란 주사기를 오른손으로 치켜든다(12장은 밀대를 눌러 한 칸 위로) */
const BORI_HEAD = [
  '.....wwqwqw.....',
  '....wwwqqqww....',
  '....vvvvqvvv....',
  '...rhHHHHhhbr...',
  '..rRhhhhhhhbRr..',
  '..hbhhhhhhhbbh..',
  '.hHbbhhbhhbbbhh.',
];
const BORI_NAPE = ['hHb...ssss...bhh'];
const BORI_DRESS = ['...s.wwwwww.s...', '...wwwwwwwwww...', '...qqqqqqqqqq...'];
const BORI_BODY = [
  ['hb.wwqqwwqqww.bh', 'Hb.wqQqqqqqzw.bH', 'hb.wqqqqqqqzw.bh', '.b.vwqqqqqzwv.b.', '.b.vwwqqqzwwv.b.', ...BORI_DRESS, ...legs2],
  ['hb.wwqqwwqqww.bh', '.HbwqQqqqqqzwbH.', '.bbwqqqqqqqzwbb.', '..bvwqqqqqzwvb..', '...vwwqqqzwwv...', ...BORI_DRESS, ...legs2],
];
const BORI_ACT_DRESS = ['...s.wwwwww.....', '...wwwwwwwwww...', '...qqqqqqqqqq...'];
const BORI_ACT = [
  ['hb.wwqqwwqqwv...', 'Hb.wqQqqqqqzv...', 'hb.wqqqqqqqzv...', '.b.vwqqqqqzwv...', '.b.vwwqqqzwwv...', ...BORI_ACT_DRESS, ...legs2],
  ['hb.wwqqwwqqwv...', '.HbwqQqqqqqzv...', '.bbwqqqqqqqzv...', '..bvwqqqqqzwv...', '...vwwqqqzwwv...', ...BORI_ACT_DRESS, ...legs2],
];
/* 스킬 장: 오른쪽 리본 · 꼬리는 치켜든 팔 뒤로 숨는다 */
const BORI_ACT_HEAD = [
  '.....wwqwqw.....',
  '....wwwqqqww....',
  '....vvvvqvvv....',
  '...rhHHHHhhb....',
  '..rRhhhhhhhb....',
  '..hbhhhhhhhbb...',
  '.hHbbhhbhhbbb...',
];
const BORI_SYRINGE = [
  ['.G.', '.G.', 'WWV', 'WqV', 'WqV', 'VVV', '.s.', '.w.', '.w.', 'ww.'],
  ['.G.', 'WWV', 'WqV', 'WQV', 'VVV', '.V.', '.s.', '.w.', '.w.', 'ww.'],
];
function boriSheet() {
  return sheet({
    head: BORI_HEAD, nape: BORI_NAPE, bodies: BORI_BODY, act: BORI_ACT, actHead: BORI_ACT_HEAD, look: [10, 3],
    over: [[12, 0, BORI_SYRINGE[0]], [12, 0, BORI_SYRINGE[1]]],
  });
}

/* 나비: 둥근 머리에서 허리까지 곧게 내려오는 민트 생머리, 목 뒤 분홍 나비 리본(흰 매듭), 남색 롱코트,
   오른쪽 어깨에 멘 키보다 큰 총(머리 옆으로 솟은 총열 · 조준경, 아래는 나무 개머리판).
   스킬 = 총을 어깨에 붙여 앞(화면 위)으로 겨눈다 — 두 팔꿈치가 머리 양옆으로 들리고 총열이 머리 오른쪽 위로. 12장은 반동(1px 아래 + 총구 번쩍) */
const NABI_HEAD = [
  '..............G.',
  '.....hhhhhh...g.',
  '....hHHHHhhb..g.',
  '....hHhhhhhb..g.',
  '....hhhhhhbb.nn.',
  '....hhhhhhbb..g.',
  '....hhhbhhbb..g.',
];
const NABI_NAPE = ['....hhhbhhbb..g.'];
const NABI_COAT = ['...cccbhhbccc...', '...CccccccccC...'];
const NABI_BODY = [
  ['..crRrhxxhrRrcg.', '..crRrrxxrrRrcg.', '..cchhrhhrhhccg.', '..cchhrhhrhhcco.', '..cchhhhhhhhcco.', '..scchbhhbhccso.', ...NABI_COAT, ...legs2],
  ['..crRrhxxhrRrcg.', '..crRrrxxrrRrcg.', '..cchrhhhhrhccg.', '..cchrhhhhrhcco.', '..cchhhhhhhhcco.', '..scchhbhhbhcso.', ...NABI_COAT, ...legs2],
];
const NABI_ACT_HEAD = [
  '...........G....',
  '.....hhhhhhGn...',
  '....hHHHHhhgn...',
  '....hHhhhhhb....',
  '...chhhhhhbbc...',
  '..Cchhhhhhbbcc..',
  '..C.hhhbhhbb.C..',
];
const NABI_ACT_BODY = ['..crRrhxxhrRrc..', '..crRrrxxrrRrc..', '..cchhrhhrhhcc..', '..cchhrhhrhhcc..', '..cchhhhhhhhcc..', '..cchhbhhbhhcc..', ...NABI_COAT, ...legs2];
function nabiSheet() {
  const s = sheet({ head: NABI_HEAD, nape: NABI_NAPE, bodies: NABI_BODY, act: [NABI_ACT_BODY, NABI_ACT_BODY], actHead: NABI_ACT_HEAD, look: [9, 3] });
  s[12] = over(dropRow(s[11], 4), 11, 1, ['W']);   // 반동: 머리카락 한 줄을 빼 머리 · 총열이 1px 내려가고 총구에 번쩍
  return s;
}

/* 모루: 짧게 친 모래빛 머리를 이마 붕대로 동이고 뒤통수에 매듭(꼬리 두 가닥), 소매 걷은 셔츠 등에 앞치마 끈이 X로 엇갈려
   허리에서 나비매듭, 두 손에 주홍 권투 글러브. 펄럭임 장은 글러브가 번갈아 들썩. 스킬 = 카운터 — 두 글러브를 얼굴 옆으로 올려 막고(11장),
   오른손을 앞(위)으로 곧게 내지른다(12장) */
const FOX_HEAD = [
  '.....hhhhhh.....',
  '....hHHhhhhb....',
  '....wwwwwwwv....',
  '....hhhwvhhb....',
  '....hhwhhvhb....',
  '....bhhhhhbb....',
  '.....bbhhbb.....',
];
const FOX_NAPE = ['......ssss......'];
const FOX_BODY = [
  ['...ccaccccacc...', '..ccccaccacccc..', '..wCcccaacccCw..', '..sCccaccaccCs..', '..sccaccccaccs..', '.gg.aaaAAaaa.gg.', '.gG.nnnaannn.Gg.', '....nnnNNnnn....', ...legs2],
  ['...ccaccccacc...', '..ccccaccacccc..', '..wCcccaacccCw..', '.ggCccaccaccCs..', '.gGccaccccaccs..', '....aaaAAaaa.gg.', '....nnnaannn.Gg.', '....nnnNNnnn....', ...legs2],
];
const FOX_ACT_BODY = ['...ccaccccacc...', '..ccccaccacccc..', '..cCcccaacccCc..', '...CccaccaccC...', '...ccaccccacc...', '....aaaAAaaa....', '....nnnaannn....', '....nnnNNnnn....', ...legs2];
const FOX_GUARD = ['.gg..........gg.', '.gG..........Gg.', '..s..........s..', '..s..........s..'];
const FOX_PUNCH_L = ['.gg.', '.gG.', '..s.', '..s.'];
const FOX_PUNCH_R = ['gg', 'Gg', '.s', '.s', '.s', '.s', '.s', '.s'];
function foxSheet() {
  const s = sheet({ head: FOX_HEAD, nape: FOX_NAPE, bodies: FOX_BODY, act: [FOX_ACT_BODY, FOX_ACT_BODY], look: [10, 3], over: [[0, 6, FOX_GUARD], [0, 6, FOX_PUNCH_L]] });
  s[12] = over(s[12], 12, 0, FOX_PUNCH_R);
  return s;
}

/* 방울: 귀까지 덮는 하늘색 털모자(꼭대기 방울 · 세로 결) 위로 헤드셋 귀덮개, 목엔 파카 털 깃, 등에 멘 커다란 올리브 무전기
   (스피커 망 · 노란 불빛, 오른쪽 위로 안테나 — 펄럭임 장에서 휘청), 털 단 파카 · 하늘색 벙어리장갑.
   스킬 = 포격 요청 — 오른손으로 송수화기를 들어 올리고(11장), 12장은 왼손까지 앞을 가리키며 안테나 불빛이 번쩍 */
const PEN_HEAD = [
  '.......QQ....y..',
  '.....qqqqqq..G..',
  '....qQqqqqqz.G..',
  '...gQqzqqzqzgG..',
  '...GqqqqqqqzGG..',
  '....hhhhhhhb.G..',
  '.....bhhhhb..G..',
];
const PEN_HEAD_B = [
  '.......QQ.....y.',
  '.....qqqqqq...G.',
  '....qQqqqqqz.G..',
  '...gQqzqqzqzgG..',
  '...GqqqqqqqzGG..',
  '....hhhhhhhb.G..',
  '.....bhhhhb..G..',
];
const PEN_NAPE = ['...wwwwwwwwwwG..'];
const PEN_HEM = ['...cccccccccc...', '...wwwwwwwwww...'];
const PEN_BODY = [
  ['..cRRRRRRRRRRc..', '..crrrrrrryrrc..', '..crgggrrrrrrc..', '..crgggrrrrrrc..', '..cRrrrrrrrrRc..', '..q.cccccccc.q..', ...PEN_HEM, ...legs2],
  ['..cRRRRRRRRRRc..', '..crrrrrrrRyrc..', '..crgggrrrrrrc..', '..crgggrrrrrrc..', '..cRrrrrrrrrRc..', '..q.cccccccc.q..', ...PEN_HEM, ...legs2],
];
const PEN_ACT = [
  ['..cRRRRRRRRRRc..', '..crrrrrrryrr...', '..crgggrrrrrr...', '..crgggrrrrrr...', '..cRrrrrrrrrR...', '..q.cccccccc....', ...PEN_HEM, ...legs2],
  ['..cRRRRRRRRRRc..', '...rrrrrrryrr...', '...rgggrrrrrr...', '...rgggrrrrrr...', '...Rrrrrrrrrr...', '....cccccccc....', ...PEN_HEM, ...legs2],
];
/* 송수화기(짙은 g · 쇠 G) + 벙어리장갑 + 파카 팔, 꼬인 줄은 무전기로 */
const PEN_PHONE = ['.gG', 'ggg', 'gq.', '.q.', '.c.', '.cC', '.cC', '.cC', '.cC'];
const PEN_POINT = ['q..', 'q..', 'c..', 'cC.', 'cC.', 'cC.', 'cC.'];
function penguinSheet() {
  const s = sheet({ head: PEN_HEAD, headB: PEN_HEAD_B, nape: PEN_NAPE, bodies: PEN_BODY, act: PEN_ACT, look: [10, 4], over: [[12, 0, PEN_PHONE], [12, 0, PEN_PHONE]] });
  s[12] = over(over(s[12], 1, 2, PEN_POINT), 13, 0, ['W']);   // 왼손으로 가리키고, 안테나 끝이 번쩍
  return s;
}

/* 쪽지: 단정한 회색 단발(일자로 자른 끝), 귀 옆으로 안경다리, 오른쪽 귀 뒤에 꽂은 연필(분홍 지우개가 위),
   흰 깃 남색 재킷 · 회색 치마, 왼팔에 낀 서류철에서 색색 메모지가 삐죽(펄럭임 장에서 팔랑).
   스킬 = 일정 당기기 — 서류철을 두 손으로 머리 위로 펼쳐 들고(11장) 종이가 튀어 오른다(12장) */
const CAT_HEAD = [
  '.....hhhhhh.....',
  '....hHHhhhhb..Y.',
  '....hHhhhhhb.y..',
  '....hhhhhhhby...',
  '...ghhhhhhhbg...',
  '....hhhhhhhb....',
  '....bbbbbbbB....',
];
const CAT_NAPE = ['......ssss......'];
const CAT_SKIRT = ['...nnnnnnnnnn...', '...NnNnNnNnNN...'];
const CAT_BODY = [
  ['...ccwwwwwwcc...', 'yfccccccccccCc..', 'ffcCccccccccCc..', 'ofcCccccccccCc..', 'ffcCccccccccCc..', 'ufs.cccccccc.s..', ...CAT_SKIRT, ...legs2],
  ['...ccwwwwwwcc...', 'ffccccccccccCc..', 'yfcCccccccccCc..', 'ffcCccccccccCc..', 'ofcCccccccccCc..', 'ffs.cccccccc.s..', ...CAT_SKIRT, ...legs2],
];
const CAT_ACT_BODY = ['..cccwwwwwwccc..', '...cccccccccc...', '...CccccccccC...', '...CccccccccC...', '...CccccccccC...', '....cccccccc....', ...CAT_SKIRT, ...legs2];
const CAT_UP = [
  '..yffffffffffo..',
  '..sFFFFFFFFFFs..',
  '..c..........c..',
  '..c..........c..',
  '..c..........c..',
  '..c..........c..',
  '..c..........c..',
  '..c..........c..',
];
const CAT_POP = ['.u..W..W..y..o..', '..yffffWWffffo..'];
function catSheet() {
  const s = sheet({ head: CAT_HEAD, nape: CAT_NAPE, bodies: CAT_BODY, act: [CAT_ACT_BODY, CAT_ACT_BODY], look: [10, 4], over: [[0, 0, CAT_UP], [0, 0, CAT_UP]] });
  s[12] = over(s[12], 0, 0, CAT_POP);
  return s;
}

/* 이슬: 포도주빛 머리를 하나로 땋아 등 한가운데로 늘이고(마디마다 그늘), 왼쪽 어깨에 감은 밧줄, 셔츠 소매 위 올리브 감시원 조끼,
   오른쪽 허리에 매단 청록 차 주전자(펄럭임 장에서 흔들), 갈색 바지 · 장화.
   스킬 = 끌어올려 — 두 손으로 머리 위의 밧줄을 붙잡고(11장) 힘껏 당겨 내린다(12장) */
const SPR_HEAD = [
  '.....hhhhhh.....',
  '....hHHhhhhb....',
  '....hHhhhhhb....',
  '....hhhhhhhb....',
  '....hhhhhhbb....',
  '....bhhhhhbB....',
  '.....bhhhhB.....',
];
const SPR_NAPE = ['......shhs......'];
const SPR_PANTS = ['...nnnnnnnnnn...', '...NnnnNNnnnN...'];
const SPR_BODY = [
  ['.rRrrcchbcccc...', '.RrRRcchhccccw..', '.rRrcccbhccccw..', '..wcccchbcccCw..', '..wCcccbhcccCw..', '..s.ccchhccc.se.', '...nnnnbbnnnneeE', '...NnnnNNnnnN.E.', ...legs2],
  ['.rRrrccchbccc...', '.RrRRccchhcccw..', '.rRrccccbhcccw..', '..wccccchbccCw..', '..wCccccbhccCw..', '..s.ccccbhcc.s.e', '...nnnnnbbnnneeE', '...NnnnNNnnnN.E.', ...legs2],
];
const SPR_ACT_BODY = ['.rRrrcchbcccc...', '.RrRRcchhcccc...', '.rRrcccbhcccc...', '...cccchbcccC...', '...Ccccbhcccc...', '....ccchhccc..e.', '...nnnnbbnnnneeE', '...NnnnNNnnnN.E.', ...legs2];
const SPR_ROPE_UP = [
  '.......rR.......',
  '.....ssRrss.....',
  '....w..rR..w....',
  '...w...........w',
];
const SPR_PULL = [
  '.......rR.......',
  '.......Rr.......',
  '......srRs......',
  '.....w.rR.w.....',
  '....w..Rr..w....',
  '...w.......w....',
];
function spriteSheet() {
  const s = sheet({ head: SPR_HEAD, nape: SPR_NAPE, bodies: SPR_BODY, act: [SPR_ACT_BODY, SPR_ACT_BODY], look: [10, 3] });
  s[11] = over(s[11], 0, 0, SPR_ROPE_UP);
  s[11] = over(s[11], 2, 4, ['w', 'w', 'w', 'w']);
  s[11] = over(s[11], 13, 4, ['w', 'w', 'w', 'w']);
  s[12] = over(s[12], 0, 0, SPR_PULL);
  s[12] = over(s[12], 3, 6, ['w', 'w', 'w']);
  s[12] = over(s[12], 12, 6, ['w', 'w', 'w']);
  return s;
}

/* 영차: 비스듬히 쓴 노란 안전모(왼쪽으로 처진 챙), 양옆으로 부푼 주황 곱슬머리, 흰 민소매에 파랑 작업복 멜빵,
   굵은 맨팔(2칸) — 오른팔엔 흰 수건(펄럭임 장에서 끝이 날린다), 등에 비스듬히 진 커다란 스패너(입이 오른쪽 위).
   스킬 = 영차! — 스패너를 두 손으로 머리 위로 들어 올리고(11장) 내리친다(12장) */
const NEWT_HEAD = [
  '.......yyyyyd...',
  '.....yYYyyyyyd..',
  '...ddddddddddd..',
  '..hhhHHhhhhhbh..',
  '.hHhhhhhhhhhhbb.',
  '.bhhbhhhhbhhbhb.',
  '..bhbbhhbbhbb...',
];
const NEWT_NAPE = ['......ssss......'];
const NEWT_LOW = ['...cccccccccc...', '...ccccCCcccc...'];
const NEWT_BODY = [
  ['...svcvvvvcvs...', '.ssvvcvvvvcvvww.', '.sSvccccccccvwv.', '.sSccccccccccSs.', '.sSccccCCccccSs.', '.ss.cccccccc.ss.', ...NEWT_LOW, ...legs2],
  ['...svcvvvvcvs...', '.ssvvcvvvvcvvww.', '.sSvccccccccvwvw', '.sSccccccccccSsw', '.sSccccCCccccSs.', '.ss.cccccccc.ss.', ...NEWT_LOW, ...legs2],
];
/* 등의 스패너: 입(G.G / GGg)은 머리 오른쪽, 자루는 등을 비스듬히 가로질러 왼쪽 허리로 */
const NEWT_WRENCH = [[13, 3, ['G.G', 'GGg', 'g..']], [12, 6, ['g']], [12, 7, ['g']], [11, 8, ['g']], [10, 9, ['g']], [9, 10, ['g']], [8, 11, ['g']], [7, 12, ['g']], [6, 13, ['o']]];
const withWrench = (rows, dy = 0) => NEWT_WRENCH.reduce((r, [x, y, p]) => over(r, x, y + dy, p), rows);
const NEWT_ACT_BODY = ['..ssvcvvvvcvss..', '...vvcvvvvcvv...', '...vccccccccv...', '...cccccccccc...', '...ccccCCcccc...', '....cccccccc....', ...NEWT_LOW, ...legs2];
const NEWT_LIFT = ['............G.G.', '.oggggggggggGGg.', '..ss........ss..', '..ss........ss..', '..ss........ss..', '..ss........ss..', '..ss........ss..', '..ss........ss..', '..ss........ss..'];
const NEWT_SLAM = ['................', '............G.G.', '.oggggggggggGGg.', '..ss........ss..', '...ss......ss...', '...ss......ss...', '..ss........ss..', '..ss........ss..', '..ss........ss..'];
function newtSheet() {
  const s = sheet({ head: NEWT_HEAD, nape: NEWT_NAPE, bodies: NEWT_BODY, act: [NEWT_ACT_BODY, NEWT_ACT_BODY], look: [10, 4], over: [[0, 0, NEWT_LIFT], [0, 0, NEWT_SLAM]] });
  for (const i of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 13, 14]) {
    const top = s[i][0] === '.'.repeat(16) ? 1 : 0;   // 걷기 장마다 머리 위치(빈 줄 유무)에 맞춘다
    s[i] = withWrench(s[i], top);
  }
  return s;
}

/* 짤랑: 높이 묶은 분홍 양갈래(분홍 곱창 끈, 끝이 바깥으로 말린다), 금 띠 두른 보라 매표소 모자, 목 뒤에 지갑 끈,
   보라 원피스 위 크림 앞치마(허리 분홍 매듭), 양 허리에 주렁주렁 달린 기념품(펄럭임 장에서 흔들), 흰 스타킹.
   스킬 = 떨이 세일 — 오른손으로 금 방울을 높이 흔든다(11장 · 12장은 기울며 반짝) */
const PUP_HEAD = [
  '.....qqqqqq.....',
  '....qQqqqqqz....',
  '....yyyyyyyy....',
  '..r.hHHhhhhb.r..',
  '.hhrhhhhhhhbrhh.',
  '.hHbhhhhhhbbbhh.',
  'hHh.bhhhhhbb.hhb',
];
const PUP_NAPE = ['bh....yssy....hb'];
const PUP_BODY = [
  ['...cccccccccc...', '..cccccccccccc..', '..cCccccccccCc..', '..cCwwwwwwwwCc..', '..cCccwAAwccCc..', '.os.wwwwwwww.su.', '.r.cccwwwwccc.o.', '...cCcCcCcCcC...', ...legs2],
  ['...cccccccccc...', '..cccccccccccc..', '..cCccccccccCc..', '..cCwwwwwwwwCc..', '..cCccwAAwccCc..', '..so.wwwwwwww.us', '..r.ccwwwwcc.o..', '...cCcCcCcCcC...', ...legs2],
];
const PUP_ACT_BODY = ['...cccccccccc...', '..ccccccccccc...', '..cCcccccccccC..'.slice(0, 13) + '...', '..cCwwwwwwwwC...', '..cCccwAAwccC...', '.os.wwwwwwww....', '.r.cccwwwwccc...', '...cCcCcCcCcC...', ...legs2];
const PUP_BELL = [
  ['.yy.', 'yYyy', 'yyyd', '.e..', '.s..', '.c..', '.cC.', '.cC.', '.cC.'],
  ['..yy', '.yYy', 'yyyd', 'Y.e.', '.s..', '.c..', '.cC.', '.cC.', '.cC.'],
];
function puppySheet() {
  return sheet({ head: PUP_HEAD, nape: PUP_NAPE, bodies: PUP_BODY, act: [PUP_ACT_BODY, PUP_ACT_BODY], look: [10, 4], over: [[12, 0, PUP_BELL[0]], [12, 0, PUP_BELL[1]]] });
}

export const HEROINE_PAL = { mungchi: MUNGCHI, bori: BORI, nabi: NABI, fox: FOX, penguin: PENGUIN, cat: CAT, sprite: SPRITE, newt: NEWT, puppy: PUPPY };
/* 생김새 글(roster.js HEROES[id].look 과 같은 글 — 화면 글은 roster.js가 원본) */
export const HEROINE_LOOK = {
  mungchi: '별 달린 장교 모자를 비뚤게 쓴 귤빛 단발, 바람에 날리는 노랑 스카프, 몸만 한 확성기',
  bori: '하트 간호모, 흰 리본으로 묶은 솜사탕빛 트윈테일, 몸보다 큰 하트 가방, 볼에 반창고',
  nabi: '커다란 분홍 나비 리본으로 묶은 긴 민트빛 머리, 졸린 반달눈, 키 두 배의 총',
  fox: '짧게 친 모래빛 머리에 이마 붕대, 빨간 권투 글러브, 소매를 걷은 앞치마',
  penguin: '귀까지 덮는 하늘색 털모자와 헤드셋, 등에 멘 커다란 무전기, 털 달린 파카',
  cat: '단정한 회색 단발에 동그란 안경, 귀에 꽂은 연필, 메모지가 잔뜩 붙은 서류철',
  sprite: '하나로 땋아 늘인 짙은 붉은 머리, 어깨에 감은 밧줄, 차 주전자를 매단 감시원 조끼',
  newt: '안전모를 비스듬히 쓴 주황 곱슬머리, 굵은 팔에 감은 수건, 등에 진 커다란 스패너',
  puppy: '분홍 양갈래 머리에 매표소 모자, 목에 건 동전 지갑, 기념품이 주렁주렁 달린 앞치마',
};
/* 시트 이름: hero_<id> · face_<id>(HERO_ART가 가리킨다). 뒷모습 프레임 순서(FRAMES.hero · ANIM.hero):
   0~3 걷기 · 4~7 펄럭임 걷기 · 8~9 서기 · 10 기절 · 11~12 스킬 · 13 돌아보기 · 14 돌아본 채 눈 깜빡 */
export const HEROINE_SHEETS = {
  hero_mungchi: { pal: {"K":"#36213B","A":"#E6DFE0","B":"#DE7D47","C":"#6F759A","D":"#673B3D","E":"#B8ABAE","F":"#3E446F","G":"#8A6D59","H":"#D69A5C","I":"#543F4D","J":"#665869","L":"#EEC6AC","M":"#979CB8","N":"#976941","O":"#A68666","P":"#847579","Q":"#CCC2C6","R":"#71554D","S":"#3C324F","T":"#485687","U":"#B2814E","V":"#BF6340","W":"#974D3E","X":"#A08D89"}, frames: [
  ["................",".....KSSK.......","....JCTTTFK.....","...FMTTTTFFK....","...FTTTTFFTK....","..IOSFFFFFRI....","..KNORIIRGUD....","...DDIIRIDD.....","..DUBBBBBBVDII..","..KWBVBBVVWIAEK.","...DKDGOSKIOQEI.","...RURDRSUGDPJK.","...SIIRSDISD....","..PJKSIJSSGX....","..PXFFOGGFIJ....","...KFTRIJFKK....","...RXCRKPXI.....","...KIRKKGKK.....","....KJISJS......","....KSKKSK......"],
  ["................",".....SFFFS......","....CCTTTFS.....","...FCTTTTFTK....","...STTTTFFFK....","..KOISFSSIUR....","...DGNUNNGDK....","...DVWDDWNVKIK..","..DVBBBBBBWDQX..","..KDWWWBDWROAES.","...IORJUFGINPJS.","...RGIRIIRDI....","..KXSSSSSKRJ....","..JQRIRRRFJK....","..SPFTISXTS.....","...KTPKJXRRK....","...KRIKSJIK.....","....KSKSJS......",".....KKSIS......",".......KSK......"],
  ["................",".....KSSK.......","....JTTTFS......","...TMTTTTFF.....","...FTTTTFFFK....","..ROFFFFFFGR....","..KNORIIRONK....","...DDIIRIDD.....",".KDBHBBBBBVKJJ..","..DWBVBBWVWJAQS.","...KKIOOSKFOEEI.","...RHRGRIHRIIS..","..ISSIISIISK....","..EGKIIIIKGX....","..JJFFOOJFIS....","...STTRIJTS.....","...RGOIKOGR.....","....KSKKKK......","....KPISIK......",".....SKKK......."],
  ["................",".....KSKK.......","....CCTTTFK.....","...FMTTTTFFK....","...STTTTFFFK....","..KOSFFFFSOI....","..IRGURRNUND....","...DWDDDDRW.....","..DBBBBBBBVDPJ..","..DWVVBBVVWPAES.","...IISRNSDIOEEI.","...RURRRRHRIIJ..","..IJSSSSSKSI....","..EXKIIIISGJ....","..IKFTRIJTK.....","...IJJRSPTJK....","...KKJSSIGI.....","....KISKSK......",".....SKSIK......",".......KSK......"],
  ["................",".......K........","....SFTFFFK.....","...SCCTTTTFS....","...STTTTTFTS....","...GIFFFFFJG....","...ROGRSRGUD....","....RIIRIDWK....","..KWBBBBBBBDJEI.","...WWBVBVVWDQAJ.","....DDSHRDKGPMJ.","....UUIGRNURKSK.","...FSKISSKSIK...",".ITTTGRRRIGJFS..",".IJPRSIDRFSRXR..","..OR.IJIGJKKRK..","..K..SIJEP......",".....KSSPS......","......KSIS......",".......KKK......"],
  ["................","................",".....SFFFK......","....CMTTTTSS....","...SCTTTTFFF....","...RJTTTTFFR....","...RUISSSSGUK...","....DGRGGGDK....","..KDBVWDWWBDKI..","...WVBBBBBVDXAJ.","...KDDDUWDDGEQP.","....GUIRRIURIJI.","...KIRRSSIDIK...","..JTFJSSSSRTJI..",".IGPPGIGGISRRIK.","...GRKFKKJS..K..",".....KRIJG......","......SKII......","......KKSS......","........KK......"],
  ["................",".......K........","....KFTTFSK.....","...SMMTTTTFK....","...STTTTTFTS....","...GIFFTFFJR....","...RURSISRUR....","....DIRRRIDK....","..KDHBVVVBBWIJ..","...WVBBBVBVKQAI.","...KDDIHIDKOEEP.","...KUUIRIGUIJPS.","...KSIDSSSSD....","..FTTJIIISSK....",".DPPGSRRRFJFI...","..GGKFPSRPJGR...",".....ISJSSID....",".....KSPIK......","......KSS.......","......KKK......."],
  ["................",".......K........","....STTFFFK.....","...SMCTTTFFK....","...FTTTTTFTK....","...OIFFFFFGD....","..KROGIIRGUD....","...KDIIRIDD.....","..DGHBBBBBBDPP..","...WVBBBVVWRAQS.","...KDDRHSDIOEES.","...IHURRIUUISI..","...SSSSSSSSR....","..PFJIRIISIS....",".IJPRFGOGFSGR...","..GISTJDRTTIK...","....IXXRRORK....",".....KIKSK......",".....IJKJI......",".....KSKKK......"],
  ["................","......KK........","....JTTFFS......","...FMTTTTFF.....","...TTTTTFFFK....","..IOSFFFFFGI....","..INORRRRONK....","...DDIIIIDD.....","..DUHBBBBBVKPJ..","..DVBVBBVVWPAQK.","...KDDGOIKJUEES.","...DURRRRUGDII..","...IRISSSIIK....","..IPSSIISSOP....","..XXFJUGJFJJ....","..JIFTGRTFSK....","...SXCRRPXI.....","....KRIKRK......","....KJIIPS......","....KSKKSK......"],
  ["................","......KK........","....FTTFFS......","...FMCTTTFS.....","...TTTTTFFFK....","..KGFFFFFFGI....","..KUNRISRNUK....","...DDIRRIDD.....","..DUHBBBBBVDJI..","..KVBVBBVVWIAEK.","...DDDWWIDIUQEI.","...DNRRDIUIRJIK.","...IGRSSIGII....","..JXSSISIKOI....","..IJFFGRIFJI....","...KTTRDFTK.....","...SGPRIOGD.....","....KSKKSK......","....KJIIJK......","....KSKKSK......"],
  ["................","................","................","....STTTFS......","...KMTTTTFS.....","...ISSSSSSI.....","...RRGNNRRN.....","..KRVBBBBVDK....","..DVVDIIDVVD....","..KDSJOOIDDD..K.","JERPJRSIGFFXPPPI","JGISJSSJSRRIRAXJ",".DSIJKKJIKSSRJPJ","...KS..SS......."],
  ["....KSSK........","..STTTTTSK..UN..",".KECTTTTFS..U.U.",".FTTTTTFFRKISNU.",".IFTTFFSGRKAES..",".UGKSSIGRDRAQI..",".IRRGGRRVWGGJK..","..DWWWVBBWII....",".KVBBBBWWKGX....",".KDWWRUSNHSK....","...GNIUIUNK.....",".IIRNISSSK......",".XXFKISISK......",".IIIFGRGFFK.....","..KFTJSRTTPK....","..RXTGFIOGIK....","...IRRTFRI......","...SIKSKSJK.....","...II...SIS.....","...KK...KKK....."],
  ["................","................","................","................",".....SSS.....H..","...STTTTS...UUHH","..SMTTTFF....UHU","..STTTFSGRJEINNU","..DISSIGRIXAP.HU","...RIRRWBDGJI...","JJIWVVBBVDX.....","JQODWWVDGRR.....",".JRSNDRIUD......","....KISSK.......",".KFFIIGGSFFS....",".DGGFJRRTJGG....","...RPPSGTPK.....","....SIKDRS......","....SI..SJK.....","....KS..KSK....."],
  ["................","......SFFS......","....SFTTCP......","..KFTTTTFS..UN..","..FTTTFSROSKNN..","..SSSSROGFFK.NN.","..KRROGWWGWS....","...DRWWBUPD.....",".KDBBBHBULX.K...","..DWVBDDNXSJQP..","...KDDDIIORXAEK.","...KUNIIRURGXPS.","...KFKSSSKSK....","...XGSGGRSOP....","..SXSTGGRFII....","...SFTJDTTSK....","...KPPGSPXRK....","....KRIKRSK.....","....KJIKJS......","....KSKKSK......"],
  ["................","......KSFS......","....SFTTCXK.....","...FTTTTFSK.....","..STTTFSIOIK....","..KSSSGGGFTS....","...DROGRDGWK....","...DDWNBNXR.....","..DVBBGBULX.K...","..DDVBDDWOSIQP..","....DDDSRGIOAES.","....RRIINURUPPS.","...DFSSSSSFK....","...POIGRISOJ....","...IIFGRIFIJ....","....STJRTTSK....","....GXGDPPRK....","....KSIKIK......",".....SJKIS......",".....KSKSKK....."]
] },
  hero_bori: { pal: BORI, frames: boriSheet() },
  hero_nabi: { pal: NABI, frames: nabiSheet() },
  hero_fox: { pal: FOX, frames: foxSheet() },
  hero_penguin: { pal: PENGUIN, frames: penguinSheet() },
  hero_cat: { pal: CAT, frames: catSheet() },
  hero_sprite: { pal: SPRITE, frames: spriteSheet() },
  hero_newt: { pal: NEWT, frames: newtSheet() },
  hero_puppy: { pal: PUPPY, frames: puppySheet() },
  face_mungchi: { pal: MUNGCHI, frames: [munFace(EYE_OPEN, GRIN), munFace(EYE_OPEN, SHOUT)] },
  face_bori: { pal: BORI, frames: [boriFace(EYE_OPEN, SMILE), boriFace(EYE_OPEN, SHOUT)] },
  face_nabi: { pal: NABI, frames: [nabiFace(EYE_SLEEPY, SLEEPY), nabiFace(EYE_OPEN, SHOUT)] },
  // A55: portrait-only palette corrections from inspected candidates; battle frames retain original palettes.
  face_fox: { pal: { ...FOX, H: '#D59A67', h: '#A66B40', b: '#754326', B: '#4B2D25', i: '#B78A4A', I: '#78502F', j: '#3E2821' }, frames: [foxFace(EYE_OPEN, GRIN), foxFace(EYE_OPEN, SHOUT)] },
  face_penguin: { pal: { ...PENGUIN, H: '#8190A9', h: '#515D78', b: '#363B54', B: '#25263B', q: '#435B8B', Q: '#8496B9', z: '#303D62' }, frames: [penguinFace(EYE_OPEN, SMILE), penguinFace(EYE_OPEN, SHOUT)] },
  face_cat: { pal: { ...CAT, H: '#8D7777', h: '#65545A', b: '#483A45', B: '#302833' }, frames: [catFace(EYE_OPEN, SLEEPY), catFace(EYE_OPEN, SHOUT)] },
  face_sprite: { pal: SPRITE, frames: [spriteFace(EYE_OPEN, SMILE), spriteFace(EYE_OPEN, SHOUT)] },
  face_newt: { pal: { ...NEWT, H: '#B28B60', h: '#806044', b: '#523C35', B: '#342B2D', y: '#C58A44', Y: '#F0CB8A', d: '#77503C' }, frames: [newtFace(EYE_OPEN, GRIN), newtFace(EYE_OPEN, SHOUT)] },
  face_puppy: { pal: { ...PUPPY, H: '#E2AD86', h: '#BB805C', b: '#895238', B: '#5C3432', q: '#B57D74', Q: '#E0B1A3', z: '#7D4B4D' }, frames: [puppyFace(EYE_OPEN, SMILE), puppyFace(EYE_OPEN, SHOUT)] },
};
