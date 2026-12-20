// Read catalog labels only. Prices and progress are isolated display snapshots.
import { HEROES, GUNS, HERO_COST } from '../../assets/roster.js'
import { ids } from './art.js'
export const heroes = ids.map((id, i) => {
  const h = HEROES[id]
  return [
    h.name.replace(' 대장', ''),
    h.skill.name,
    h.role,
    ['오늘은 여기서 좀 쉬었다 가요.', '장작은 내가 다 패 놨어.', '다친 데는 없으세요?'][i] || h.line,
  ]
})
export const prices = [40, 60, 90, 135, 203, 304, 456, 683, 1025, 1538]
export const heroPrices = HERO_COST
export const guns = Object.values(GUNS)
export const ammo = ['보통탄', '작렬탄', '속사탄', '빙결탄', '관통탄', '전격탄', '치료탄', '부식탄']
export const needs = [
  '',
  '별 40개',
  '별 70개',
  '별 100개',
  '2회차 첫 지역',
  '별 130개',
  '별 190개',
  '2회차 네 번째 지역',
]
export const ammoInfo = [
  '기본 사격',
  '폭발 피해',
  '연사 강화',
  '이동 둔화',
  '적 관통',
  '연쇄 전격',
  '병력 회복',
  '방어 약화',
]
export const zones = ['모래 고개', '눈보라 기지', '무너진 도시', '버섯 숲', '용암 협곡', '한밤 놀이공원']
export const boosts = ['시작 병력', '화력', '코인 보급']
export const facilities = ['바리케이드', '감시탑', '조명등', '종탑', '탄약고', '의무실', '기관총탑', '박격포']
export const preset = {
  early: { level: 16, stars: 38, day: 1, defense: false, count: 2, radio: false, ammoCount: 1 },
  mid: { level: 26, stars: 71, day: 14, defense: true, count: 4, radio: false, ammoCount: 3 },
  end: { level: 115, stars: 305, day: 112, defense: true, count: ids.length, radio: true, ammoCount: 4 },
}
export function sample(k = 'mid') {
  return {
    ...preset[k],
    coins: 1280,
    facilities: [1, 1, 1, 1, 0, 0, 0, 0],
    signals: ids.map((_, i) => (i === 0 ? 3 : 0)),
    reserve: 5,
    packs: 2,
    guards: 26,
    research: -1,
    parts: 24,
    leader: 0,
    selected: 0,
    ammo: 0,
    levels: [2, 3, 1],
    gun: 0,
    heroLevels: ids.map((_, i) => (i < 2 ? 2 : 1)),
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
      ['train', '훈련소'],
      ['formation', '영웅 편성'],
      ['boost', '부대 강화'],
      ['summary', '부대 현황'],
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
    '작전 상세',
    [
      ['region', '지역 진행'],
      ['special', '스킬 발동'],
      ['guard', '모집'],
      ['facility', '시설 강화'],
      ['supply', '방어 소모품'],
      ['call', '동료 호출'],
      ['allocate', '신호 배분'],
      ['resonance', '성급·공명'],
      ['pack', '부품 꾸러미'],
      ['dispatch', '파견'],
      ['stats', '전투 상세'],
      ['saved', '저장 전투'],
      ['memory', '인연·동료 이벤트'],
      ['talk', '개인 대화'],
      ['skip', '건너뛰기'],
      ['reset', '초기화 확인'],
    ],
  ],
  [
    '진행과 시스템',
    [
      ['intro', '첫 출격'],
      ['first', '첫 합류'],
      ['late', '후반 편성'],
      ['loading', '로딩'],
      ['news', '알림'],
      ['backup', '저장 관리'],
      ['replace', '교체 확인'],
      ['ammo', '탄종'],
      ['weapons', '무기'],
      ['support', '지원'],
      ['pairScene', '동료 대화'],
      ['history', '대화 기록'],
      ['cycle', '2회차 마을'],
      ['question', '특별 대화'],
      ['detail', '인물 상세'],
    ],
  ],
  [
    '조건부 기능 · 시험 전용',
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

// Display snapshot of store.UPGRADES and the same recovery sample as field.js.
export function squadStats(s) {
  const [start, fire, coin] = s.levels
  return [
    ['시작 병력', 12 + 2 * start + '명'],
    ['총알 피해', '+' + 5 * fire + '%'],
    ['자동 회복 예시', '0.3명/초'],
    ['코인 보급', '+' + 10 * coin + '%'],
  ]
}
