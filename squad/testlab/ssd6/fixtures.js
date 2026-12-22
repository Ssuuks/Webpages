// Illustrative snapshots only. Never infer product unlocks or save state here.
export const art = {
  village: '../../archive/assets/town/vd07.webp',
  camp: '../../archive/assets/town/v1.webp',
  faces: '../../assets/town/portraits.webp',
  emblem: '../../assets/ui/ornaments/ornament-emblem-simple.png',
  actors: [
    '../../art-concepts/br-character/mungchi/mungchi-vn-pose-happy-v01.webp',
    '../../art-concepts/br-character/moru-sol/moru-sol-vn-pose-serious-v01.webp',
    '../../art-concepts/br-character/bori/bori-vn-pose-happy-v01.webp',
  ],
}
export const heroes = [
  ['뭉치', '돌격 나팔', '0 0', '오늘은 여기서 좀 쉬었다 가요.'],
  ['모루', '중기관총', '0 50%', '장작은 내가 다 패 놨어.'],
  ['보리', '응급 처치', '50% 0', '다친 데는 없으세요?'],
]
export const ammo = ['보통탄', '작렬탄', '속사탄', '빙결탄', '관통탄']
export const needs = ['', '별 40개', '별 70개', '별 100개', '2회차 첫 지역']
export const boosts = ['시작 병력', '화력', '코인 보급']
export const facilities = [
  '바리케이드',
  '감시탑',
  '조명등',
  '종탑',
  '탄약고',
  '의무실',
  '기관총탑',
  '박격포',
]
export const preset = {
  early: { level: 16, stars: 38, day: 1, defense: false, count: 2, radio: false, ammoCount: 1 },
  mid: { level: 26, stars: 71, day: 14, defense: true, count: 3, radio: false, ammoCount: 3 },
  end: { level: 115, stars: 305, day: 112, defense: true, count: 3, radio: true, ammoCount: 4 },
}
export function sample(k = 'mid') {
  return {
    ...preset[k],
    coins: 1280,
    parts: 24,
    leader: 0,
    selected: 0,
    ammo: 0,
    levels: [2, 3, 1],
    heroLevels: [2, 2, 1],
    raid: false,
    save: '',
    seen: false,
    tab: 0,
    dayTalk: [],
    answer: '',
    flags: [true, true, true, false, true, true, false, false],
    news: true,
    skill: false,
  }
}
export const scenes = {
  intro: [
    ['', '고갯길 저편에서 발소리가 들렸다.'],
    ['뭉치', '지휘관님, 길이 열렸어요!'],
    ['지휘관', '좋아. 따라와.'],
  ],
  return: [
    ['', '모닥불 옆에 빈 의자가 하나 놓여 있었다.'],
    ['뭉치', '지휘관님! 여기 앉으세요.'],
    ['지휘관', '먼저 자라니까.'],
    ['뭉치', '조금만 더 있으면 오실 것 같았거든요.'],
  ],
  bond: [
    ['', '장작이 타닥, 소리를 냈다.'],
    ['뭉치', '내일도 여기서 만나요.'],
  ],
}
export const catalog = [
  [
    '기본 흐름',
    [
      ['title', '타이틀'],
      ['map', '정착 전 지도'],
      ['early', '첫 마을'],
      ['home', '성장한 마을'],
      ['save', '저장판 있음'],
      ['pending', '정산 대기'],
      ['raid', '습격 경보'],
      ['end', '엔딩 이후'],
    ],
  ],
  [
    '부대와 동료',
    [
      ['train', '영웅 편성'],
      ['boost', '기본 강화'],
      ['gear', '출격 정비'],
      ['camp', '모닥불'],
      ['vn', '서사 · VN'],
      ['past', '지난 이야기'],
    ],
  ],
  [
    '전투 · BG',
    [
      ['prep', '출격 준비'],
      ['fight', '캠페인'],
      ['boss', '보스 경고'],
      ['pause', '일시 정지'],
      ['win', '승리'],
      ['lose', '패배'],
      ['join', '동료 합류'],
      ['settle', '첫 정착'],
    ],
  ],
  [
    '마을 운영',
    [
      ['defense', '수비대'],
      ['fort', '방어 시설'],
      ['brief', '방어 브리핑'],
      ['defbattle', '방어전'],
      ['defresult', '방어 결과'],
      ['radio', '무전탑'],
      ['log', '전투 기록'],
      ['settings', '설정·저장'],
    ],
  ],
  [
    '미개방 · 시험 전용',
    [
      ['quest', '의뢰'],
      ['research', '연구'],
      ['expedition', '원정 지도'],
      ['endless', '무한 전투'],
      ['pick', '카드 선택'],
      ['ending', '엔딩'],
    ],
  ],
]
