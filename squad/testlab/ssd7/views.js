import { icon, btn, ib, row, nav, heading, tabs, primary, actor, face, pic } from './components.js'
import {
  heroes,
  squadStats,
  boosts,
  ammo,
  needs,
  facilities,
  scenes,
  catalog,
  prices,
  heroPrices,
  guns,
  ammoInfo,
  zones,
} from './fixtures.js'
import { art, town, image, facility, scenery, ids } from './art.js'
import { HEROES } from '../../assets/roster.js'
import { field } from './field.js'
import { worldOf } from '../../assets/c1.js'
import { JOIN_SCENE_MOTION } from '../../assets/join-art.js'

const shell = (body, cls = 'inside', bg = art.village, figure = '') =>
  `<section class="shell ${cls}">${pic(bg)}<div class="crop">${figure}</div><div class="veil"></div>${body}</section>`
const logo = `<img class="brandmark" src="${art.emblem}" alt="별날개">`
const title = (k, t) => `<div class="summary"><div class="kicker">${k}</div><h1 class="large">${t}</h1></div>`
const box = (x) => `<div class="scroll">${x}</div>`
const list = (x) => `<div class="list">${x}</div>`
const band = (t) => `<div class="kicker pad">${t}</div>`
const hint = (t) => `<p class="meta">${t}</p>`
const gap = '<div class="gap"></div>'
const backgrounds = {
  '지역 선택': 'p01-pass',
  '출격 준비': 'p02-outskirts',
  '일시 정지': 'p02-outskirts',
  '지난 이야기': 'p03-archive',
  '마을 방어': 'p02-watchtower',
  '습격 브리핑': 'town-night',
  무전탑: 'p02-comms',
  설정: 'town-hq',
  기록: 'p03-office',
  '보상 선택': 'p04-forest',
  의뢰: 'town-hq',
  연구: 'p05-workshop',
  '원정 지도': 'p03-open-road',
}
const page = (t, body, actions = '', back = 'home', bg = town('story-' + (backgrounds[t] || 'town-lit'))) =>
  shell(heading(t, back) + box(body) + '<div class="stack">' + actions + '</div>', 'inside page', bg)
const price = (n) => (n ? icon('coin') + n : '최대')
const gearTabs = (s) => [
  ['hero', '영웅'],
  ...(s.ammoCount > 1 ? [['ammo', '탄종']] : []),
  ...(s.radio ? [['support', '지원']] : []),
  ...(s.kind === 'endless' ? [['gun', '무기']] : []),
]
const zone = (level) => zones[worldOf(level)]
const ammoMark = (i) => image('ordnance.svg#round' + i, 'ordnance')
const stack = (x) => '<div class="stack">' + x + '</div>'
const metric = (t, v) => `<div class="spread pad"><span>${t}</span><b class="number">${v}</b></div>`
const wallet = (s) =>
  `<header class="rail">${logo}<div class="funds number">${['coin', 'parts', 'star'].map((x, i) => `<span>${icon(x)}${[s.coins.toLocaleString(), s.parts, s.stars][i]}</span>`).join('')}</div><div class="edge">${ib('menu', 'menu', '메뉴')}</div></header>`
const roster = (s) =>
  `<div class="roster">${heroes
    .slice(0, s.count)
    .map(([n], i) => btn('select:' + i, face(i) + n, '', s.selected === i))
    .join('')}</div>`
const deploy = (s) =>
  `<div class="dispatch">${btn('levels', icon('map') + '지역 선택')}${s.save ? btn('resume', icon('go') + (s.save === 'done' ? '결과 보기' : '이어하기'), 'gold') : btn('gear', icon('gear') + '출격 정비')}${btn('launch', '출격', 'primary sortie')}</div>`
function home(s) {
  const action = (k, t, status) => btn(k, '<b>' + t + '</b><small>' + status + '</small>', 'shortcut')
  const alert = s.raid
    ? btn('brief', icon('guard') + '밤 행렬 접근 중  ›', 'danger')
    : s.news
      ? btn('news', icon('mail') + '마을 소식　1  ›', 'gold')
      : btn('boost', '강화 살펴보기  ›')
  const saved = s.save
    ? row(
        'saved',
        s.save === 'done' ? '전투 결과 대기' : '중단한 전투',
        'L' + (s.savedRun || s.level) + ' · 83명',
        '관리',
      )
    : ''
  const plan = `<div class="plan"><div class="spread"><div><div class="kicker">캠페인　L${s.level}</div><h3>${zone(s.level)}</h3></div>${s.save ? btn('gear', icon('gear') + '출격 정비', 'minor') : face(s.leader)}</div>${saved}</div>`
  return shell(
    wallet(s) +
      `<div class="village"><h1>모래 고개</h1><span class="minor">정착 ${s.day}일째　·　주민 42명</span></div><div class="signals">${alert}${stack((s.defense ? action(s.raid ? 'brief' : 'defense', s.raid ? '습격' : '방어', s.raid ? '접근 중' : s.guards + '명') : '') + (s.radio ? action('radio', '무전탑', '부품 ' + s.parts) : '') + action('log', '기록', '전투 · 이야기'))}</div>` +
      gap +
      '<div class="operation">' +
      plan +
      deploy(s) +
      '</div>' +
      nav(0),
    s.raid ? 'dangerZone' : 'home',
  )
}
function abilities(s, i) {
  const hero = HEROES[ids[i]],
    lv = s.heroLevels[i]
  return [hero.passive, hero.skill]
    .map(
      (skill, j) =>
        `<div class="ability"><b>${skill.name}</b><small>${j ? '스킬 · ' + skill.cd + '초' : '지속 효과'}</small><p>${skill.text(lv)}</p></div>`,
    )
    .join('')
}
function overview(s) {
  const i = s.leader
  return (
    row('leaderDetail', heroes[i][0] + '　Lv.' + s.heroLevels[i], '대장 · ' + heroes[i][2], '상세', face(i)) +
    (s.support !== undefined
      ? row('support', '지원 · ' + heroes[s.support][0], '', '변경', face(s.support))
      : '') +
    row('gear', '기관단총', ammo[s.ammo], '정비', ammoMark(s.ammo)) +
    squadStats(s)
      .map(([name, value]) => metric(name, value))
      .join('') +
    band('대장 효과') +
    abilities(s, i)
  )
}
function train(s) {
  const i = s.selected
  const panel =
    s.tab === 2
      ? overview(s)
      : s.tab
        ? pic(town('story-p05-workshop'), 'panorama') +
          band('부대 강화') +
          list(
            boosts
              .map((n, j) =>
                row(
                  'up:' + j,
                  n,
                  'Lv.' + s.levels[j] + ' → ' + (s.levels[j] + 1),
                  price(prices[s.levels[j]]),
                ),
              )
              .join(''),
          )
        : `<div class="gallery">${actor(i, 'serious')}<div><div class="kicker">${i === s.leader ? '대장' : '동료'} · ${heroes[i][2]}</div><h2>${heroes[i][0]}</h2>${hint(heroes[i][1]) + btn('detail', '상세 보기 ›', 'minor ice')}</div></div>` +
          roster(s) +
          (s.pre
            ? hint('첫 정착 후 강화할 수 있어요.')
            : row(
                'upgrade',
                '대장 강화',
                'Lv.' + s.heroLevels[i] + (s.heroLevels[i] < s.cap ? ' → ' + (s.heroLevels[i] + 1) : ''),
                price(s.heroLevels[i] < s.cap && heroPrices[s.heroLevels[i]]),
                icon('up'),
              )) +
          (s.radio
            ? row('support', '지원 편성', s.support === undefined ? '지원 선택' : heroes[s.support][0])
            : '')
  return shell(
    wallet(s) +
      '<h1 class="pad">훈련소</h1>' +
      tabs('tab', s.pre ? ['영웅 편성'] : ['영웅 편성', '부대 강화', '부대 현황'], s.tab) +
      box(panel) +
      (!s.tab ? primary(i === s.leader ? 'home' : 'lead', i === s.leader ? '편성 완료' : '대장 임명') : '') +
      (s.pre ? '' : nav(1)),
    'inside training',
    town('story-town-plaza'),
  )
}
function camp(s) {
  const i = s.selected
  const first = Math.floor(i / 4) * 4
  const line = heroes
    .slice(first, Math.min(first + 4, s.count))
    .map(([name], j) => btn('select:' + (first + j), face(first + j) + name, '', first + j === i))
    .join('')
  const more = s.count > 4
  return shell(
    heading('모닥불') +
      gap +
      '<div class="fireside">' +
      '<div class="spread">' +
      (more
        ? ib('select:' + (first ? first - 4 : Math.floor((s.count - 1) / 4) * 4), 'back', '이전 동료')
        : '') +
      '<div class="roster">' +
      line +
      '</div>' +
      (more ? ib('select:' + (first + 4 < s.count ? first + 4 : 0), 'back', '다음 동료') : '') +
      '</div>' +
      row('talk', heroes[i][0], heroes[i][3], s.dayTalk.includes(i) ? '다시 듣기' : '대화') +
      (i === 0 && s.day >= 5
        ? row('question', '특별 대화', s.answer || '내일도 여기서 만날까요?', s.answer ? '회상' : '답하기')
        : '') +
      '</div>' +
      nav(2),
    'camp',
    art.camp,
    actor(i),
  )
}
function map(s) {
  const end = s.pre ? s.limit || 15 : s.level
  const grid = zones
    .map((n, i) => {
      const start = i ? 16 + 20 * (i - 1) : 1
      if (start > end) return ''
      return (
        pic(scenery(i), 'region') +
        band('0' + (i + 1) + '　' + n) +
        `<div class="levels">${Array.from({ length: Math.min(i ? 20 : 15, end - start + 1) }, (_, j) => btn('level:' + (start + j), String(start + j) + (start + j < end ? '<small>완료</small>' : ''), start + j === end ? 'current' : '')).join('')}</div>`
      )
    })
    .join('')
  return page(
    '지역 선택',
    grid,
    s.pre
      ? stack((s.save ? btn('resume', '이어하기') : '') + (s.count ? btn('train', '영웅 편성') : ''))
      : '',
    s.pre ? 'title' : 'home',
  )
}
function vn(s) {
  const [who, line] = s.lines[s.line]
  return shell(
    `<div class="rail">${btn('leave', '닫기', 'minor')}${gap}${btn('history', 'LOG', 'minor')}${btn('auto', 'AUTO', 'minor', s.auto)}${btn('skip', 'SKIP', 'minor')}</div>` +
      gap +
      btn(
        'advance',
        `${who ? '<b class="gold lead">' + who + '</b>' : ''}<span class="speech">${line}</span><small>${s.line + 1} / ${s.lines.length}　▾</small>`,
        'dialogue',
      ),
    'vn ' + (s.pair ? 'duo' : s.lines === scenes.intro ? 'full' : s.lines.length === 1 ? 'closeup' : 'thigh'),
    s.lines === scenes.intro ? scenery(0) : art.camp,
    s.pair
      ? [0, 1]
          .map((i) =>
            actor(i, heroes[i][0] === who ? 'happy' : 'serious', heroes[i][0] === who ? 'speaking' : 'quiet'),
          )
          .join('')
      : actor(s.speaker, who === '지휘관' ? 'serious' : 'happy', who === '지휘관' ? 'quiet' : 'speaking'),
  )
}
export function view(s) {
  switch (s.route) {
    case 'home':
      return home(s)
    case 'train':
      return train(s)
    case 'camp':
      return camp(s)
    case 'levels':
      return map(s)
    case 'vn':
      return vn(s)
    case 'fight':
      return shell(field(s), 'battleScene', scenery(worldOf(s.run)))
    case 'title':
      return shell(
        gap +
          primary('intro', '게임 시작') +
          '<div class="lineup">' +
          btn('settings', icon('menu') + '설정') +
          btn('backup', icon('note') + '저장 관리') +
          '</div>',
        'titleScreen',
        art.title,
      )
    case 'loading':
      return shell(
        gap +
          logo +
          title('작전 준비 중', '부대 집결') +
          '<div class="meter"><i></i></div>' +
          btn('fight', '전장으로'),
        'loading',
        scenery(worldOf(s.run)),
      )
    case 'detail': {
      const i = s.selected,
        clip = JOIN_SCENE_MOTION[ids[i]]
      return shell(
        heading('영웅 상세', 'trainBack') +
          gap +
          '<div class="dossier"><h2>' +
          heroes[i][0] +
          '　Lv.' +
          s.heroLevels[i] +
          '</h2>' +
          hint(heroes[i][2] + ' · ' + HEROES[ids[i]].line) +
          abilities(s, i) +
          (clip ? btn('motion', icon('book') + '첫 만남 다시 보기') : '') +
          '</div>' +
          primary('trainBack', s.detailBack === 'join' ? '합류 화면으로' : '편성으로'),
        'reveal profile' + (s.motion ? ' playing' : ''),
        art.join,
        pic(art.still(i), 'actor') + (s.motion && clip ? image('../../' + clip.clip, 'motion') : ''),
      )
    }
    case 'prep':
      return page(
        '출격 준비',
        title('캠페인　L' + s.run, zone(s.run)) +
          metric('별 3개 목표', '보스 격파 · 90명 생존') +
          (s.count
            ? row(
                'gear',
                heroes[s.leader][0],
                guns[s.kind === 'endless' ? s.gun : 0].name + ' · ' + ammo[s.ammo],
                '출격 정비',
                face(s.leader),
              )
            : metric('기본 무장', '기관단총')) +
          (s.support !== undefined
            ? row('support', '지원', heroes[s.support][0], '변경', face(s.support))
            : '') +
          hint('보스를 쓰러뜨리고 최대한 많은 병력을 남기세요.'),
        primary('fight', '전투 시작'),
        s.pre ? 'levels' : 'home',
        scenery(worldOf(s.run)),
      )
    case 'pause':
      return page(
        '일시 정지',
        title('전투 중', s.kind === 'def' ? s.guards + '명' : '83명') +
          (s.kind === 'endless'
            ? row('gear', '무한 정비', '무기 · 지원 · 탄종') +
              row('provisions', '보급 · 유물', s.pack || '선택 안 함')
            : '') +
          row('settings', '설정') +
          row('loss', '전투 종료') +
          (s.kind === 'def' ? '' : row('stop', '저장하고 나가기')),
        primary('continue', '계속하기'),
        'continue',
      )
    case 'result': {
      const def = s.kind === 'def',
        endless = s.kind === 'endless'
      const label = def ? '마을 방어' : endless ? '무한모드' : '캠페인 · L' + s.run
      return shell(
        '<div class="award">' +
          image(
            '../../assets/ui/results/result-' + (s.win ? 'victory' : 'defeat') + '-blank-v01.png',
            'banner',
          ) +
          '<h1>' +
          (s.win ? (def ? '방어 성공' : endless ? '구간 돌파' : '승리') : '패배') +
          '</h1></div>' +
          band(label) +
          (s.win && !def && !endless ? '<div class="summary">' + icon('star').repeat(3) + '</div>' : '') +
          metric('생존 병력', s.win ? (def ? '24명' : '98명') : '0명') +
          metric(icon('coin') + '획득 코인', s.win ? '+ 170' : '+ 12') +
          gap +
          stack(
            primary(s.win ? 'return' : 'retry', s.win ? (s.pre ? '계속' : '마을로') : '다시 도전') +
              (!s.win
                ? btn('return', s.pre ? '지역 선택' : '마을로')
                : !def && !endless && s.run < 115 && (!s.pre || s.run < 15)
                  ? btn('next', '다음 판')
                  : '') +
              (!s.pre && !def ? btn('boost', '강화') : ''),
          ),
        'result ' + (s.win ? 'victory' : 'defeat'),
        def ? town('story-town-lit') : scenery(worldOf(s.run)),
        s.count ? actor(s.leader, s.win ? 'happy' : 'sad') : '',
      )
    }
    case 'join':
      return shell(
        gap +
          title('새로운 동료 · ' + heroes[s.selected][2], heroes[s.selected][0]) +
          btn('detail', '능력치 · 기술 보기 ›', 'ice') +
          primary('joined', '함께하기'),
        'reveal',
        art.join,
        pic(art.still(s.selected), 'actor'),
      )
    case 'settle':
      return shell(
        gap + logo + title('모래 고개', '첫 정착') + primary('settled', '마을로'),
        'milestone',
        town('story-town-plaza'),
      )
    case 'ending':
      return shell(
        gap + logo + title('첫 번째 여정', '돌아온 사람들') + primary('ended', '마을로'),
        'milestone',
        town('story-p06-reopened'),
      )
    case 'past':
      return page(
        '지난 이야기',
        row('replay', '모래 고개', '첫 출격', '›', pic(scenery(0), 'thumb')) +
          (s.seen ? row('rewatch', '늦은 귀환', '뭉치', '›', pic(art.camp, 'thumb')) : ''),
        '',
        'log',
      )
    case 'defense':
      return page(
        '마을 방어',
        tabs('defTab', ['수비대', '방어 시설'], s.tab) +
          (s.tab
            ? list(
                facilities
                  .slice(0, s.level >= 45 ? 8 : s.level >= 30 ? 7 : 6)
                  .map((n, i) =>
                    row(
                      'facility:' + i,
                      n,
                      i === 1 ? '침식 흔적' : s.facilities[i] ? 'Lv. ' + s.facilities[i] : '미설치',
                      i === 1 ? '복구' : s.facilities[i] ? '강화' : '건설',
                      facility(i),
                    ),
                  )
                  .join(''),
              )
            : metric('출전 가능', s.guards + ' / 30명') +
              list(
                ['병력 모집', '병과 훈련', '장비·승급', '부상 회복']
                  .map((n, i) =>
                    row(
                      'guard:' + i,
                      n,
                      [
                        s.guards === 30 ? '정원 도달' : '모집 가능 4명',
                        '소총조 · 의무조',
                        '방탄 Lv. 1',
                        '4명 휴식 중',
                      ][i],
                    ),
                  )
                  .join(''),
              )),
        s.raid ? primary('brief', '습격 브리핑') : '',
      )
    case 'brief':
      return page(
        '습격 브리핑',
        title('밤 행렬', '마을을 지켜라') +
          metric('수비대', s.guards + '명') +
          row('supply', '소모품', s.supply || '선택 안 함') +
          row('autoDef', '자동 방어', '감시탑 필요') +
          row('hire', '위임 방어', '첫 엔딩 이후'),
        primary('defbattle', '직접 방어'),
      )
    case 'radio':
      return page(
        '무전탑',
        metric('보유 부품', s.parts) +
          list(
            ['동료 호출', '신호 배분', '성급·공명', '부품 꾸러미', ...(s.cycle ? ['파견'] : [])]
              .map((v, i) =>
                row(
                  'radioItem:' + i,
                  v,
                  [
                    '동료 신호 수신',
                    '받은 신호 배분',
                    '동료 성장',
                    '코인으로 구매',
                    s.sent === undefined ? '원정 지역 선택' : heroes[s.sent][0] + ' 파견 중',
                  ][i],
                ),
              )
              .join(''),
          ),
      )
    case 'settings':
      return page(
        '설정',
        list(
          [
            '효과음',
            '배경 음악',
            '진동',
            '스킬 자동 발동',
            '화면 흔들림',
            '게이트 미리보기',
            '저사양 모드',
            '충돌 범위',
          ]
            .map((v, i) =>
              row(
                'toggle:' + i,
                v,
                '',
                '<span class="switch" data-on="' +
                  s.flags[i] +
                  '">' +
                  (s.flags[i] ? '켜짐' : '꺼짐') +
                  '</span>',
              ),
            )
            .join('') +
            row('backup', '저장 관리') +
            (s.settingsBack === 'title' ? '' : row('log', '기록')) +
            row('lore', '숫자부대 이야기'),
        ),
        '',
        s.settingsBack || 'home',
      )
    case 'log':
      return page(
        '기록',
        row('past', '지난 이야기', '캠페인 회상', '›', icon('book')) +
          row('memory', '인연 · 동료 이벤트', '함께한 순간', '›', icon('bond')) +
          metric('캠페인', '18승 4패') +
          metric('최고 생존', '128명') +
          band('최근 전투') +
          (s.level > 16 ? row('stats:0', '눈보라 기지', '83명 · 모루', '승리', face(1)) : '') +
          row('stats:1', '모래 고개', '뭉치', '패배', face(0)),
        '',
        s.logBack || 'home',
      )
    case 'pick':
      return page(
        '보상 선택',
        band('한 가지를 고르세요') +
          list(
            ['병력 보충', '화력 증가', '회복 강화']
              .map((v, i) => row('card:' + i, v, '다음 구간에 적용', '선택'))
              .join(''),
          ),
        '',
        'continue',
      )
    case 'lab':
      return page(
        '화면 목록',
        hint('독립 시안 · 항목을 고르면 예시 상태로 초기화됩니다. 본편에는 저장되지 않습니다.') +
          catalog
            .map(
              ([n, items]) =>
                band(n) +
                '<div class="labgrid">' +
                items.map(([k, v]) => btn('demo:' + k, v)).join('') +
                '</div>',
            )
            .join(''),
      )
    default:
      return extras(s)
  }
}
function extras(s) {
  const back = s.cycle ? 'home' : 'lab'
  if (s.route === 'quest')
    return page(
      '의뢰',
      title('2회차 · L1', '병력을 지켜라') +
        row('extra:0', '최대 병력의 절반 이상 생존', '모래 고개에서 승리', '조건', face(0)) +
        metric(icon('note') + '현장 노트', '+1') +
        metric(icon('bond') + '대장 인연', '+2'),
      primary('level:1', '출격 준비'),
      back,
    )
  if (s.route === 'research')
    return page(
      '연구',
      title('현장 노트 5장', '첫 번째 연구') +
        hint('원정에 적용할 효과 한 가지를 고르세요.') +
        ['넓은 탁자', '여분 주사위']
          .map((name, i) =>
            row(
              'extra:' + i,
              name,
              ['첫 보스 뒤 카드 4장', '다시 뽑기 +1'][i],
              s.research === i ? '선택됨' : '상세',
              icon(i ? 'gear' : 'note'),
            ),
          )
          .join(''),
      primary(back, '돌아가기'),
      back,
    )
  return page(
    '원정 지도',
    title('제1 구역', '모래 고개') +
      metric(icon('flag') + '최고 기록', '보스 3회 격파') +
      row('gear', heroes[s.leader][0], guns[s.gun].name + ' · ' + ammo[s.ammo], '원정 정비', face(s.leader)) +
      row('provisions', '보급 · 유물', s.pack || '선택 안 함'),
    primary('endless', '원정 시작'),
    back,
    scenery(0),
  )
}

export function sheetView(s, k, id) {
  const yes = (t, p, button = '확인', to = 'close') => [t, '<p>' + p + '</p>' + primary(to, button)]
  switch (k) {
    case 'menu':
      return [
        '메뉴',
        list(
          (s.cycle ? row('quest', '의뢰') + row('research', '연구') : '') +
            row('lab', '화면 목록', '상태별 미리보기') +
            row('settings', '설정') +
            row('backup', '저장 관리') +
            row('notes', '패치 노트') +
            row('title', '타이틀로'),
        ),
      ]
    case 'gear': {
      const options = gearTabs(s)
      const tab = options[s.gear][0]
      return [
        '출격 정비',
        tabs(
          'gearTab',
          options.map(([, name]) => name),
          s.gear,
        ) +
          list(
            tab === 'ammo'
              ? ammo
                  .slice(0, s.kind === 'endless' ? 8 : 5)
                  .map((n, i) => {
                    const available =
                      i < s.ammoCount || (s.kind === 'endless' && i >= 5 && i <= 6) || (s.cycle && i === 7)
                    return row(
                      'ammo:' + i,
                      n,
                      available ? ammoInfo[i] : needs[i],
                      !available ? '잠김' : s.ammo === i ? '장착 중' : '장착',
                      ammoMark(i),
                    )
                  })
                  .join('')
              : tab === 'gun'
                ? guns
                    .map((g, i) =>
                      row(
                        'gun:' + i,
                        g.name,
                        g.line,
                        s.gun === i ? '장착 중' : '장착',
                        image('ordnance.svg#gun' + i, 'ordnance'),
                      ),
                    )
                    .join('')
                : heroes
                    .slice(0, s.count)
                    .map(([n, skill], i) =>
                      row(
                        (tab === 'support' ? 'supportSet:' : 'hero:') + i,
                        n,
                        'Lv.' + s.heroLevels[i] + ' · ' + skill,
                        i === (tab === 'support' ? s.support : s.leader) ? '편성 중' : '선택',
                        face(i),
                      ),
                    )
                    .join(''),
          ) +
          primary('close', '정비 완료'),
      ]
    }
    case 'saved':
      return [
        '저장된 전투',
        row(
          'resume',
          'L' + (s.savedRun || s.level) + ' · 83명',
          '',
          s.save === 'done' ? '결과 보기' : '이어하기',
        ) + (s.save === 'done' ? '' : btn('drop', '진행 포기', 'danger')),
      ]
    case 'drop':
    case 'replace':
      return yes(
        '하던 판을 포기할까요?',
        '첫 게이트를 지났다면 패배로 기록돼요.',
        k === 'drop' ? '포기' : '포기하고 시작',
        k === 'drop' ? 'discard' : 'replaceGo',
      )
    case 'news':
      return yes('마을 소식', '훈련소에서 대장과 부대를 강화할 수 있어요.', '훈련소로', 'boost')
    case 'history':
      return [
        '대화 기록',
        '<div class="history">' +
          s.lines
            .slice(0, s.line + 1)
            .map(([n, v]) => band(n || '') + '<p>' + v + '</p>')
            .join('') +
          '</div>',
      ]
    case 'skip':
      return yes('건너뛸까요?', '남은 대화를 건너뜁니다.', '건너뛰기', 'leave')
    case 'memory':
      return [
        '인연 · 동료 이벤트',
        (s.seen ? row('rewatch', '늦은 귀환', '뭉치', '다시 보기', face(0)) : '') +
          row('pairScene', '불침번', '뭉치 · 모루', '읽기', face(1)),
      ]
    case 'question':
      return [
        '내일도 여기서 만날까요?',
        s.answer
          ? yes('', s.answer)[1]
          : row('answer:0', '내가 먼저 와 있을게.') + row('answer:1', '그래. 불은 내가 피울게.'),
      ]
    case 'backup':
      return [
        '저장 관리',
        hint('화면 시안입니다. 실제 저장 데이터는 읽거나 변경하지 않습니다.') +
          list(
            row('generate', '백업 코드 만들기') +
              row('import', '백업 코드 입력') +
              row('mock', '되돌리기') +
              row('reset', '진행 초기화'),
          ),
      ]
    case 'generate':
      return yes('백업 코드 예시', 'SSD7-DEMO · 복원할 수 없는 시안용 문구입니다.')
    case 'import':
      return [
        '백업 코드 입력',
        '<p>실제 백업 코드는 입력하지 마세요.</p><input aria-label="예시 코드" placeholder="SSD7-DEMO" maxlength="20" autocomplete="off">' +
          primary('mock', '확인'),
      ]
    case 'reset':
      return yes('초기화 확인', '이 시안의 예시 상태만 초기화합니다.', '초기화', 'demo:home')
    case 'facility': {
      const lv = s.facilities[id]
      const next = lv + 1
      return [
        facilities[id],
        '<div class="inspect">' +
          facility(id) +
          '</div>' +
          (id === 1
            ? yes('', '침식 흔적이 남았어요. 전투에서 승리하면 복구됩니다.', '복구 전투', 'defbattle')[1]
            : lv === 3
              ? hint('최고 단계에 도달했어요.')
              : metric('시설 단계', 'Lv.' + lv + ' → ' + next) +
                metric(icon('coin') + '코인', 170 * next) +
                (lv ? metric(icon('parts') + '부품', 10 * lv) + hint('해당 시설의 설계도가 필요해요.') : '') +
                primary('build:' + id, lv ? '강화' : '건설')),
      ]
    }
    case 'guard':
      if (id === 0)
        return [
          '병력 모집',
          metric(icon('crew') + '수비대', s.guards + ' / 30명') +
            (s.guards === 30
              ? hint('모집 정원에 도달했어요.')
              : metric(icon('coin') + '코인', 34) + primary('recruit', '4명 모집')),
        ]
      return yes(
        ['', '병과 훈련', '장비·승급', '부상 회복'][id],
        [
          '',
          '소총조 · 의무조',
          '방탄 Lv. 1 → 2 · 설계도와 부품이 필요해요.',
          '4명 휴식 중 · 출격 2회 후 복귀',
        ][id],
      )
    case 'provisions':
      return ['보급 · 유물', row('pack:0', '출발 보급', '시작 병력') + row('pack:1', '유물', '사거리')]
    case 'supply':
      return [
        '소모품',
        list(['임시 경비', '탄약', '조명탄'].map((n, i) => row('supplySet:' + i, n)).join('')),
      ]
    case 'radioItem': {
      if (id === 0)
        return [
          '동료 호출',
          metric(icon('parts') + '보유 부품', s.parts) +
            metric('호출 비용', '부품 10개') +
            hint('동료 한 명의 신호 3개를 받아요.') +
            primary('call', '호출하기'),
        ]
      if (id === 3)
        return [
          '부품 꾸러미',
          metric(icon('coin') + '코인', s.coins) +
            metric('오늘 남은 구매', s.packs + '회') +
            primary('buy', '600 코인으로 부품 10개 구매'),
        ]
      const labels = ['', '신호 배분', '성급·공명', '', '파견']
      return [
        labels[id],
        band(
          id === 1
            ? '배분 가능 신호 ' + s.reserve + '개'
            : id === 2
              ? '동료 신호 보유량'
              : '원정 지역 · 모래 고개',
        ) +
          list(
            heroes
              .slice(0, s.count)
              .map(([name], i) =>
                row(
                  (id === 1 ? 'give:' : id === 2 ? 'resonate:' : 'send:') + i,
                  name,
                  id === 4 ? (s.sent === i ? '파견 중' : '대기 중') : '신호 ' + s.signals[i] + '개',
                  id === 1 ? '1개 배분' : id === 2 ? '상세' : '파견',
                  face(i),
                ),
              )
              .join(''),
          ),
      ]
    }
    case 'resonate':
      return [
        heroes[id][0],
        metric(face(id), '신호 ' + s.signals[id] + '개') +
          hint('동료 신호를 모으면 성급을 올릴 수 있어요.') +
          primary('radioItem:2', '동료 목록'),
      ]
    case 'extra':
      if (s.route === 'research')
        return yes(
          ['넓은 탁자', '여분 주사위'][id],
          ['첫 보스 뒤 카드 4장', '다시 뽑기 +1'][id],
          '선택',
          'choose:' + id,
        )
      return yes('의뢰 조건', '승리할 때 남은 병력이 전투 중 최대 병력의 절반 이상이어야 해요.')
    case 'stats':
      return [
        '전투 상세',
        metric(face(id ? 0 : 1), id ? '모래 고개 · 패배' : '눈보라 기지 · 승리') +
          metric('생존 병력', id ? '0명' : '83명') +
          metric('무장', '기관단총 Lv.3') +
          metric(icon('coin') + '코인', id ? 12 : 170),
      ]
    case 'mock':
      return yes('저장 복원', '예시 코드만 확인했어요. 실제 저장 내용은 바뀌지 않아요.')
    case 'notes':
      return yes('패치 노트', 'SSD 7 · 마을, 훈련소, 모닥불과 전투 흐름을 검토하는 독립 시안입니다.')
    case 'lore':
      return yes('숫자부대 이야기', '모래 고개를 되찾고, 흩어진 동료를 다시 모은다.')
    default:
      return yes('시안 범위', '실제 처리와 저장은 본편 연결 단계에서 담당합니다.')
  }
}
