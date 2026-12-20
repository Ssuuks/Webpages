import { icon, btn, ib, row, nav, heading, tabs, primary } from './components.js'
import { art, heroes, boosts, ammo, needs, facilities, scenes, catalog } from './fixtures.js'
const pic = (url, cls = 'art') =>
  `<div class="${cls}" aria-hidden="true" style="background-image:url(${url})"></div>`
const face = (i) =>
  `<i class="face" aria-hidden="true" style="background-image:url(${art.faces});--crop:${heroes[i][2]}"></i>`
const actor = (i) => pic(art.actors[i], 'actor')
const shell = (body, cls = 'inside', bg = art.village, figure = '') =>
  `<section class="shell ${cls}">${pic(bg)}<div class="crop">${figure}</div><div class="veil"></div>${body}</section>`
const logo = `<img class="brandmark" src="${art.emblem}" alt="별날개">`
const title = (k, t) =>
  `<div class="summary"><div class="kicker">${k}</div><h1 class="large">${t}</h1></div>`
const box = (x) => `<div class="scroll">${x}</div>`
const list = (x) => `<div class="list">${x}</div>`
const band = (t) => `<div class="kicker pad">${t}</div>`
const hint = (t) => `<p class="meta">${t}</p>`
const gap = '<div class="gap"></div>'
const page = (t, body, actions = '', back = 'home') =>
  shell(heading(t, back) + box(body) + '<div class="stack">' + actions + '</div>')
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
  `<div class="dispatch">${btn('levels', icon('map') + '지역 선택')}${s.save ? btn('resume', icon('go') + (s.save === 'done' ? '결과 보기' : '이어하기'), 'gold') : btn('gear', icon('gear') + '출격 정비')}${btn('launch', '출격' + icon('go'), 'primary')}</div>`
function home(s) {
  const action = (k, i, t) => btn(k, icon(i) + t, 'shortcut')
  const alert = s.raid
    ? btn('brief', icon('guard') + '밤 행렬 접근 중  ›', 'danger')
    : s.news
      ? btn('news', '마을 소식　1  ›', 'gold')
      : btn('boost', '강화 살펴보기  ›')
  const saved = s.save
    ? row(
        'saved',
        s.save === 'done' ? '전투 결과 대기' : '중단한 전투',
        'L' + (s.savedRun || s.level) + ' · 83명',
        '관리',
      )
    : ''
  const plan = `<div class="plan"><div class="spread"><div><div class="kicker">캠페인　L${s.level}</div><h3>${s.level <= 15 ? '모래 고개' : s.level <= 35 ? '눈보라 기지' : '한밤 놀이공원'}</h3></div>${s.save ? btn('gear', icon('gear') + '출격 정비', 'minor') : face(s.leader)}</div>${saved}</div>`
  return shell(
    wallet(s) +
      `<div class="village"><h1>모래 고개</h1><span class="minor">정착 ${s.day}일째　·　주민 42명</span></div><div class="signals">${alert}${stack((s.defense ? action(s.raid ? 'brief' : 'defense', 'guard', s.raid ? '습격' : '방어') : '') + (s.radio ? action('radio', 'radio', '무전탑') : '') + action('log', 'log', '기록'))}</div>` +
      gap +
      plan +
      deploy(s) +
      nav(0),
    s.raid ? 'dangerZone' : '',
  )
}
function train(s) {
  const i = s.selected
  const panel = s.tab
    ? band('코인으로 부대를 강화합니다') +
      list(
        boosts
          .map((n, j) =>
            row('up:' + j, n, 'Lv.' + s.levels[j] + ' → ' + (s.levels[j] + 1), '● ' + [240, 360, 180][j]),
          )
          .join(''),
      )
    : `<div class="gallery">${actor(i)}<div><div class="kicker">${i === s.leader ? '현재 대장' : '동료'}</div><h2>${heroes[i][0]}</h2>${hint(heroes[i][1])}</div></div>` +
      roster(s) +
      (s.pre
        ? hint('첫 정착 후 강화할 수 있어요.')
        : row('upgrade', '대장 강화', 'Lv.' + s.heroLevels[i], '● 300')) +
      (s.radio
        ? row('support', '지원 편성', s.support === undefined ? '지원 선택' : heroes[s.support][0])
        : '')
  return shell(
    wallet(s) +
      '<h1 class="pad">훈련소</h1>' +
      tabs('tab', s.pre ? ['영웅 편성'] : ['영웅 편성', '기본 강화'], s.tab) +
      box(panel) +
      (!s.tab
        ? primary(i === s.leader ? 'home' : 'lead', i === s.leader ? '편성 완료' : '대장 임명')
        : '') +
      (s.pre ? '' : nav(1)),
    'inside training',
  )
}
function camp(s) {
  const i = s.selected
  return shell(
    heading('모닥불') +
      gap +
      box(
        '<div class="kicker">오늘 만난 동료</div>' +
          roster(s) +
          row(
            'talk',
            heroes[i][0],
            s.dayTalk.includes(i) ? '오늘 대화 완료' : heroes[i][3],
            s.dayTalk.includes(i) ? '다시 듣기' : '대화',
          ) +
          (i === 0 && s.day >= 5
            ? row(
                'question',
                '특별 대화',
                s.answer || '뭉치가 기다리고 있어요',
                s.answer ? '회상' : '답하기',
              )
            : '') +
          row('memory', '인연 이야기', heroes[i][0] + '의 기록') +
          row('pair', '동료 이야기', '뭉치와 모루') +
          row('past', '지난 이야기'),
      ) +
      nav(2),
    'camp',
    art.camp,
    actor(i),
  )
}
function map(s) {
  const zones = ['모래 고개', '눈보라 기지', '무너진 도시', '버섯 숲', '용암 협곡', '한밤 놀이공원']
  const end = s.pre ? s.limit || 15 : s.level
  const grid = zones
    .map((n, i) => {
      const start = i ? 16 + 20 * (i - 1) : 1
      if (start > end) return ''
      return (
        band('0' + (i + 1) + '　' + n) +
        `<div class="levels">${Array.from({ length: Math.min(i ? 20 : 15, end - start + 1) }, (_, j) => btn('level:' + (start + j), String(start + j) + (start + j < end ? '<small>완료</small>' : ''), start + j === end ? 'current' : '')).join('')}</div>`
      )
    })
    .join('')
  return page(
    '지역 선택',
    grid,
    s.pre ? stack((s.save ? btn('resume', '이어하기') : '') + btn('train', '영웅 편성')) : '',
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
        `<b class="gold lead">${who || '　'}</b><span class="speech">${line}</span><small>${s.line + 1} / ${s.lines.length}　▾</small>`,
        'dialogue',
      ),
    'vn',
    art.camp,
    actor(who === '모루' ? 1 : who === '뭉치' ? 0 : s.speaker),
  )
}
function battle(s) {
  const units = '<i class="unit"></i>'.repeat(15)
  const field = `<div class="world" data-slot="bg"><div class="road"></div><div class="actorTeam foes">${units}</div>${s.boss ? '' : '<div class="gate"><b>+ 15</b><b>× 2</b></div>'}<div class="actorTeam" id="squad">${units}</div><div class="amount">83</div></div>`
  const mode = s.kind === 'def' ? '직접 방어' : s.kind === 'endless' ? '무한모드' : 'L' + s.run
  return shell(
    field +
      `<div class="hud ${s.boss ? 'boss' : ''}" data-slot="hud"><div><div class="rail"><b>${mode}</b>${s.boss ? '<strong class="danger">보스 · 돌진 예고</strong>' : '<span class="minor">62%</span>'}${ib('pause', 'pause', '일시 정지')}</div><div class="meter"><i></i></div><span class="minor">회복 가능 12　+0.3 /초　　화력 ↑ 4초</span></div>${gap}${btn('skill', face(s.leader) + (s.skill ? '재사용 대기' : '스킬'), 'skill')}<div class="rail"><b>Lv. 3　기관총</b>${btn('finish', s.kind === 'endless' ? '카드 선택' : '결과 보기', 'minor')}</div></div>`,
    'battleScene',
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
      return battle(s)
    case 'title':
      return shell(
        logo +
          '<h1>숫자부대 돌격</h1>' +
          gap +
          primary('intro', '처음부터') +
          btn('home', '마을로') +
          btn('lab', '화면 목록', 'minor'),
        'titleScreen',
        art.camp,
      )
    case 'prep':
      return page(
        '출격 준비',
        title(
          '캠페인　L' + s.run,
          s.run <= 15
            ? '모래 고개'
            : s.run <= 35
              ? '눈보라 기지'
              : s.run <= 55
                ? '무너진 도시'
                : s.run <= 75
                  ? '버섯 숲'
                  : s.run <= 95
                    ? '용암 협곡'
                    : '한밤 놀이공원',
        ) +
          metric('별 3개 목표', '보스 격파 · 90명 생존') +
          row('gear', heroes[s.leader][0], ammo[s.ammo], '출격 정비', face(s.leader)) +
          hint('보스를 쓰러뜨리고 최대한 많은 병력을 남기세요.'),
        primary('fight', '전투 시작'),
        s.pre ? 'levels' : 'home',
      )
    case 'pause':
      return page(
        '일시 정지',
        title('전투 중', '83명') +
          (s.kind === 'endless'
            ? row('gear', '무한 정비', '무기 · 지원 · 탄종') +
              row('provisions', '보급 · 유물', s.pack || '선택 안 함')
            : '') +
          row('settings', '설정') +
          row('loss', '패배 화면 확인') +
          (s.kind === 'def' ? '' : row('stop', '저장하고 나가기')),
        primary('continue', '계속하기'),
        'continue',
      )
    case 'result': {
      const def = s.kind === 'def',
        endless = s.kind === 'endless'
      const label = def ? '마을 방어' : endless ? '무한모드' : '캠페인 · L' + s.run
      return shell(
        gap +
          title(label, s.win ? (def ? '방어 성공' : endless ? '구간 돌파' : '승리') : '패배') +
          (s.win && !def && !endless ? '<div class="summary">' + icon('star').repeat(3) + '</div>' : '') +
          metric('생존 병력', s.win ? '98명' : '0명') +
          metric('획득 코인', s.win ? '+ 170' : '+ 12') +
          gap +
          stack(
            primary(s.win ? 'return' : 'retry', s.win ? '마을로' : '다시 도전') +
              (!s.win
                ? btn('return', '마을로')
                : !def && !endless && s.run < 115 && (!s.pre || s.run < 15)
                  ? btn('next', '다음 판')
                  : '') +
              (!s.pre && !def ? btn('boost', '강화') : ''),
          ),
      )
    }
    case 'join':
      return shell(
        gap + title('새로운 동료', '모루') + primary('home', '함께하기'),
        'camp',
        art.camp,
        actor(1),
      )
    case 'settle':
      return shell(gap + title('모래 고개', '첫 정착') + primary('settled', '마을로'), ' ', art.camp)
    case 'ending':
      return shell(gap + title('첫 번째 여정', '돌아온 사람들') + primary('ended', '마을로'), ' ', art.camp)
    case 'past':
      return page(
        '지난 이야기',
        row('replay', '모래 고개', '첫 출격') + (s.seen ? row('rewatch', '늦은 귀환', '뭉치') : ''),
        '',
        'camp',
      )
    case 'defense':
      return page(
        '마을 방어',
        tabs('defTab', ['수비대', '방어 시설'], s.tab) +
          (s.tab
            ? list(
                facilities
                  .map((n, i) =>
                    row(
                      'facility:' + i,
                      n,
                      i === 1 ? '침식 흔적' : i < 4 ? 'Lv. 1' : '미설치',
                      i === 1 ? '복구' : i < 4 ? '강화' : '건설',
                    ),
                  )
                  .join(''),
              )
            : metric('출전 가능', '26 / 30명') +
              list(
                ['병력 모집', '병과 훈련', '장비·승급', '부상 회복']
                  .map((n, i) =>
                    row(
                      'guard:' + i,
                      n,
                      ['모집 가능 4명', '소총조 · 의무조', '방탄 Lv. 1', '4명 휴식 중'][i],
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
          metric('수비대', '26명') +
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
            ['동료 호출', '신호 배분', '성급·공명', '부품 꾸러미', '파견']
              .map((v, i) =>
                row(
                  'radioItem:' + i,
                  v,
                  ['동료 신호 수신', '받은 신호 배분', '동료 성장', '코인으로 구매', '2회차 원정 필요'][i],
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
            .map((v, i) => row('toggle:' + i, v, '', s.flags[i] ? '켜짐' : '꺼짐'))
            .join('') +
            row('backup', '저장 관리') +
            row('log', '전투 기록') +
            row('lore', '숫자부대 이야기'),
        ),
        '',
        s.settingsBack || 'home',
      )
    case 'log':
      return page(
        '전투 기록',
        metric('캠페인', '18승 4패') +
          metric('최고 생존', '128명') +
          band('최근 전투') +
          row('stats', '눈보라 기지', '83명 · 모루', '승리') +
          row('stats', '모래 고개', '뭉치', '패배'),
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
  const [name, action, lines] = {
    quest: ['의뢰', '의뢰 확인', ['목표 · 동료와 출격', '대상 지역 · 모래 고개', '보상 · 코인']],
    research: ['연구', '갈래 선택', ['현장 노트 3장', '병력 연구', '보급 연구']],
    expedition: ['원정 지도', '원정 시작', ['제1 구역 · 모래 고개', '최고 기록 · 보스 3', '원정 정비']],
  }[s.route]
  return page(
    name,
    band('시험용 화면') + lines.map((v, i) => row('extra:' + i, v)).join(''),
    primary(s.route === 'expedition' ? 'endless' : 'extra:0', action),
    'lab',
  )
}

export function sheetView(s, k, id) {
  const yes = (t, p, button = '확인', to = 'close') => [t, '<p>' + p + '</p>' + primary(to, button)]
  switch (k) {
    case 'menu':
      return [
        '메뉴',
        list(
          row('lab', '화면 목록', '상태별 미리보기') +
            row('settings', '설정') +
            row('backup', '저장 관리') +
            row('notes', '패치 노트') +
            row('title', '타이틀로'),
        ),
      ]
    case 'gear':
      return [
        '출격 정비',
        tabs(
          'gearTab',
          ['영웅', '탄종', ...(s.radio ? ['지원'] : []), ...(s.kind === 'endless' ? ['무기'] : [])],
          s.gear,
        ) +
          list(
            s.gear === 1
              ? ammo
                  .map((n, i) =>
                    row(
                      'ammo:' + i,
                      n,
                      i < s.ammoCount ? '' : needs[i],
                      i >= s.ammoCount ? '잠김' : s.ammo === i ? '장착 중' : '장착',
                    ),
                  )
                  .join('')
              : s.gear === 3
                ? ['소총', '산탄총']
                    .map((n, i) => row('gun:' + i, n, '', s.gun === i ? '장착 중' : '장착'))
                    .join('')
                : heroes
                    .slice(0, s.count)
                    .map(([n], i) =>
                      row(
                        (s.gear === 2 ? 'supportSet:' : 'hero:') + i,
                        n,
                        'Lv.' + s.heroLevels[i],
                        i === (s.gear === 2 ? s.support : s.leader) ? '편성 중' : '선택',
                        face(i),
                      ),
                    )
                    .join(''),
          ) +
          primary('close', '정비 완료'),
      ]
    case 'pair':
      return ['동료 이야기', row('pairScene', '불침번', '뭉치 · 모루', '읽기')]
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
        s.lines
          .slice(0, s.line + 1)
          .map(([n, v]) => band(n || '') + '<p>' + v + '</p>')
          .join(''),
      ]
    case 'skip':
      return yes('건너뛸까요?', '남은 대화를 건너뜁니다.', '건너뛰기', 'leave')
    case 'memory':
      return [
        heroes[s.selected][0] + ' · 인연',
        s.selected === 0 && s.seen
          ? row('rewatch', '늦은 귀환', '읽은 이야기', '다시 보기')
          : hint('함께한 이야기가 여기에 남아요.'),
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
      return yes('백업 코드 예시', 'SSD6-DEMO · 복원할 수 없는 시안용 문구입니다.')
    case 'import':
      return [
        '백업 코드 입력',
        '<p>실제 백업 코드는 입력하지 마세요.</p><input aria-label="예시 코드" placeholder="SSD6-DEMO" maxlength="20" autocomplete="off">' +
          primary('mock', '확인'),
      ]
    case 'reset':
      return yes('초기화 확인', '이 시안의 예시 상태만 초기화합니다.', '초기화', 'demo:home')
    case 'facility':
      return yes(
        facilities[id],
        id === 1 ? '침식 흔적이 있어요. 복구 전투에 진입합니다.' : '건설과 강화에는 자원이 필요해요.',
        id === 1 ? '복구 전투' : '비용 확인',
        id === 1 ? 'defbattle' : 'mock',
      )
    case 'guard':
      return yes(
        ['병력 모집', '병과 훈련', '장비·승급', '부상 회복'][id],
        ['모집 상한 30명', '소총조 · 의무조', '설계도와 부품이 필요해요.', '출격 2회 후 복귀'][id],
      )
    case 'provisions':
      return ['보급 · 유물', row('pack:0', '출발 보급', '시작 병력') + row('pack:1', '유물', '사거리')]
    case 'supply':
      return [
        '소모품',
        list(['임시 경비', '탄약', '조명탄'].map((n, i) => row('supplySet:' + i, n)).join('')),
      ]
    case 'radioItem':
      return yes(
        ['동료 호출', '신호 배분', '성급·공명', '부품 꾸러미', '파견'][id],
        [
          '부품을 사용해 신호를 받습니다.',
          '신호를 받을 동료를 선택합니다.',
          '모은 신호로 동료를 성장시킵니다.',
          '출격일마다 구매 횟수에 제한이 있습니다.',
          '2회차 L20과 원정 지역 발견이 필요합니다.',
        ][id],
      )
    case 'stats':
      return yes('전투 상세', '생존 병력 · 무기별 기록 · 전투 결과')
    case 'notes':
      return yes('패치 노트', 'SSD 6 · 마을, 훈련소, 모닥불과 전투 흐름을 검토하는 독립 시안입니다.')
    case 'lore':
      return yes('숫자부대 이야기', '모래 고개를 되찾고, 흩어진 동료를 다시 모은다.')
    default:
      return yes('시안 범위', '실제 처리와 저장은 본편 연결 단계에서 담당합니다.')
  }
}
