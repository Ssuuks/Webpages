import { sample, scenes, heroes, prices, heroPrices } from './fixtures.js'
import { view, sheetView } from './views.js'
import { paintHero } from './field.js'
import { asset, image, ids } from './art.js'
import { ib } from './components.js'
const root = document.querySelector('#view'),
  dialog = document.querySelector('dialog'),
  output = document.querySelector('output')
let s, timer, toast, lastFocus, cut
// Overlay scrollbars disappear on mobile. Track only panels with hidden content.
const frame = root.parentElement
const panels = new Map()
function updateScrollHints() {
  const origin = frame.getBoundingClientRect()
  for (const [el, bar] of panels) {
    const rect = el.getBoundingClientRect()
    const x = el.matches('.roster')
    const size = x ? el.clientWidth : el.clientHeight
    const total = x ? el.scrollWidth : el.scrollHeight
    bar.hidden = total <= size + 1 || !size
    if (bar.hidden) continue
    const length = Math.max(20, (size * size) / total)
    const offset = ((x ? el.scrollLeft : el.scrollTop) * (size - length)) / (total - size)
    bar.style.left =
      (x ? rect.left - origin.left : Math.min(origin.width - 6, rect.right - origin.left + 4)) + 'px'
    bar.style.top = (x ? rect.bottom - origin.top - 3 : rect.top - origin.top) + 'px'
    bar.style[x ? 'width' : 'height'] = size + 'px'
    bar.firstChild.style[x ? 'width' : 'height'] = length + 'px'
    bar.firstChild.style.transform = (x ? 'translateX(' : 'translateY(') + offset + 'px)'
  }
}
const observer = new ResizeObserver(updateScrollHints)
function syncScrollHints() {
  observer.disconnect()
  for (const bar of panels.values()) bar.remove()
  panels.clear()
  const active = dialog.open ? dialog : root
  const nodes = dialog.open
    ? [dialog, ...dialog.querySelectorAll('.equipment .list')]
    : active.querySelectorAll('.scroll,.dossier,.training .roster')
  for (const el of nodes) {
    const bar = document.createElement('div')
    bar.className = 'scrollHint' + (el.matches('.roster') ? ' horizontal' : '')
    bar.setAttribute('aria-hidden', 'true')
    bar.append(document.createElement('i'))
    frame.append(bar)
    panels.set(el, bar)
    observer.observe(el)
  }
  updateScrollHints()
}
frame.addEventListener('scroll', updateScrollHints, true)
document.fonts.addEventListener('loadingdone', updateScrollHints)
function tell(t) {
  clearTimeout(toast)
  output.textContent = t
  toast = setTimeout(() => (output.textContent = ''), 1600)
}
function close() {
  dialog.close()
  syncScrollHints()
  root.inert = false
  lastFocus?.focus({ preventScroll: true })
  lastFocus = null
}
function sheet(k, id) {
  clearTimeout(timer)
  if (!dialog.open) lastFocus = document.activeElement
  const [t, content] = sheetView(s, k, id)
  dialog.classList.toggle('equipment', k === 'gear')
  dialog.innerHTML =
    '<div class="rail"><h2 id="sheetTitle">' + t + '</h2>' + ib('close', 'x', '닫기') + '</div>' + content
  if (!dialog.open) dialog.show()
  root.inert = true
  dialog.scrollTop = 0
  syncScrollHints()
  dialog.querySelector('button').focus({ preventScroll: true })
}
function go(route, keep = false) {
  const pos = keep ? root.querySelector('.scroll')?.scrollTop : 0
  const focus = keep ? document.activeElement?.dataset.do : null
  close()
  clearTimeout(timer)
  clearTimeout(cut)
  output.textContent = ''
  s.route = route
  root.innerHTML = view(s)
  syncScrollHints()
  paintHero(root.querySelector('#squad canvas'), s.leader)
  if (route === 'loading' && !s.hold) timer = setTimeout(() => go('fight'), 950)

  const scroll = root.querySelector('.scroll')
  if (scroll) scroll.scrollTop = pos || 0
  if (route === 'levels') root.querySelector('.current')?.scrollIntoView({ block: 'nearest' })
  root.querySelector('.roster [aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  if (focus) root.querySelector('[data-do="' + focus + '"]')?.focus({ preventScroll: true })
  if (route === 'vn' && s.auto) timer = setTimeout(() => dispatch('advance'), 2400)
}
function story(lines, after, speaker = 0) {
  s.pair = lines.some(([name]) => name === '모루') && lines.length > 1
  Object.assign(s, { lines, line: 0, auto: false, after, speaker })
  go('vn')
}
function demo(k) {
  s = sample(
    ['early', 'settle', 'map', 'title', 'intro'].includes(k)
      ? 'early'
      : [
            'end',
            'cycle',
            'call',
            'allocate',
            'resonance',
            'pack',
            'dispatch',
            'research',
            'quest',
            'fort',
            'late',
            'support',
            'weapons',
            'radio',
            'ending',
            'endless',
            'pick',
            'expedition',
          ].includes(k)
        ? 'end'
        : 'mid',
  )
  Object.assign(s, {
    kind: ['weapons', 'expedition'].includes(k) ? 'endless' : 'campaign',
    cap: s.radio ? 5 : 3,
    run: s.level,
    pre: ['map', 'first', 'title', 'intro'].includes(k),
    boss: k === 'boss',
    win: k !== 'lose',
    raid: ['raid', 'brief'].includes(k),
    save: k === 'save' ? 'active' : k === 'pending' ? 'done' : '',
    tab: k === 'boost' ? 2 : ['formation', 'late', 'fort', 'detail'].includes(k) ? 1 : 0,
    seen: ['camp', 'past'].includes(k),
  })
  if (['cycle', 'dispatch'].includes(k)) Object.assign(s, { cycle: true, ammoCount: 5 })
  const sheetDemos = {
    guard: ['defense', 'guard:0'],
    facility: ['defense', 'facility:0'],
    supply: ['brief', 'supply'],
    call: ['radio', 'radioItem:0'],
    allocate: ['radio', 'radioItem:1'],
    resonance: ['radio', 'radioItem:2'],
    pack: ['radio', 'radioItem:3'],
    dispatch: ['radio', 'radioItem:4'],
    stats: ['log', 'stats:0'],
    saved: ['home', 'saved'],
    memory: ['log', 'memory'],
    talk: ['camp', 'talk'],
    reset: ['settings', 'reset'],
    special: ['fight', 'skill'],
  }
  if (k === 'skip') {
    dispatch('vn')
    return sheet('skip')
  }
  if (k === 'region') return go('levels')
  if (sheetDemos[k]) {
    if (k === 'facility') s.tab = 1
    if (k === 'saved') s.save = 'active'
    if (k === 'memory') s.seen = true
    const [route, action] = sheetDemos[k]
    go(route)
    return dispatch(action)
  }
  if (k === 'summary' || k === 'formation') {
    return go('train')
  }
  if (k === 'late') return go('train')
  if (k === 'first' || k === 'join') {
    Object.assign(s, {
      selected: k === 'first' ? 0 : 1,
      pre: true,
      limit: k === 'first' ? 2 : 6,
      count: k === 'first' ? 1 : 2,
    })
    return go('join')
  }
  if (k === 'history') {
    dispatch('vn')
    s.line = 2
    go('vn')
    return sheet('history')
  }
  if (k === 'loading') s.hold = true
  if (k === 'weapons' || k === 'ammo') {
    go('prep')
    s.gear = k === 'weapons' ? 3 : 1
    return sheet('gear')
  }
  if (['news', 'backup', 'support', 'replace', 'question'].includes(k)) {
    if (k === 'replace') s.save = 'active'
    go(k === 'question' ? 'camp' : 'home')
    return dispatch(k)
  }
  if (['intro', 'vn', 'pairScene'].includes(k)) return dispatch(k)
  if (k === 'gear') {
    go('home')
    return dispatch('gear')
  }
  if (k === 'defbattle' || k === 'defresult') s.kind = 'def'
  if (k === 'endless' || k === 'pick') s.kind = 'endless'
  go(
    {
      early: 'home',
      cycle: 'home',
      end: 'home',
      map: 'levels',
      save: 'home',
      pending: 'home',
      raid: 'home',
      boost: 'train',
      boss: 'fight',
      win: 'result',
      lose: 'result',
      fort: 'defense',
      defbattle: 'fight',
      defresult: 'result',
      endless: 'fight',
    }[k] || k,
  )
}
function dispatch(action) {
  const [k, arg] = action.split(':'),
    i = Number(arg)
  const again = () => go(s.route, true)
  switch (k) {
    case 'demo':
      return demo(arg)
    case 'close':
      close()
      if (s.route === 'vn' && s.auto) again()
      return
    case 'home':
      s.kind = 'campaign'
      if (s.ammo > 4) s.ammo = 0
      s.skill = false
      return go(s.pre ? 'levels' : 'home')
    case 'leaderDetail':
      s.selected = s.leader
    // fall through
    case 'detail':
      s.detailBack = s.route
      s.motion = false
      return go('detail')
    case 'motion':
      s.motion = true
      again()
      timer = setTimeout(() => {
        s.motion = false
        again()
      }, 3000)
      return
    case 'trainBack':
      return go(s.detailBack || 'train')
    case 'quest':
    case 'research':
      return go(k)
    case 'joined':
      return go(s.pre ? 'levels' : 'home')
    case 'intro':
      s.pre = true
      s.count = 0
      s.run = 1
      s.limit = 1
      return story(scenes.intro, 'fight')
    case 'vn':
      return story(scenes.return, 'home')
    case 'replay':
      return story(scenes.intro, 'past')
    case 'rewatch':
      return story(scenes.return, s.route)
    case 'talk': {
      const h = s.selected
      if (!s.dayTalk.includes(h)) s.dayTalk.push(h)
      return story([[heroes[h][0], heroes[h][3]]], 'camp', h)
    }
    case 'answer':
      s.answer = ['내가 먼저 와 있을게.', '그래. 불은 내가 피울게.'][i]
      return story(
        [
          ['지휘관', s.answer],
          ['뭉치', '약속이에요!'],
        ],
        'camp',
      )
    case 'pairScene':
      return story(
        [
          ['뭉치', '오늘은 내가 먼저 설게.'],
          ['모루', '그럼 다음은 나야.'],
        ],
        'log',
        0,
      )
    case 'auto':
      s.auto = !s.auto
      return again()
    case 'advance':
      if (s.line + 1 < s.lines.length) {
        s.line++
        return again()
      } // fall through
    case 'leave':
      if (s.lines === scenes.return) s.seen = true
      s.auto = false
      return go(s.after)
    case 'gear':
    case 'support':
      s.gear = k === 'support' ? 2 : 0
      return sheet('gear')
    case 'gearTab':
      s.gear = i
      return sheet('gear')
    case 'ammo':
      if (i >= s.ammoCount && !(s.kind === 'endless' && i >= 5 && (i < 7 || s.cycle)))
        return tell('아직 열리지 않은 탄종이에요')
      s.ammo = i
      break
    case 'gun':
      s.gun = i
      break
    case 'hero':
      if (i === s.support) s.support = undefined
      s.selected = s.leader = i
      break
    case 'supportSet':
      if (i === s.leader) return tell('대장은 지원에 편성할 수 없어요')
      s.support = i
      break
    case 'select':
      s.selected = i
      return again()
    case 'lead':
      if (s.selected === s.support) s.support = undefined
      s.leader = s.selected
      go(s.pre ? 'levels' : 'home')
      return
    case 'train':
    case 'boost':
      s.tab = k === 'boost' ? 2 : s.pre ? 1 : 0
      s.selected = s.leader
      return go('train')
    case 'tab':
    case 'defTab':
      s.tab = i
      return go(s.route)
    case 'up':
    case 'upgrade': {
      if (s.pre) return tell('정착 후 강화할 수 있어요')
      const price =
        k === 'up'
          ? prices[s.levels[i]]
          : s.heroLevels[s.selected] < s.cap && heroPrices[s.heroLevels[s.selected]]
      if (!price) return tell('현재 단계의 최고 레벨이에요')
      if (s.coins < price) return tell('코인 부족')
      s.coins -= price
      if (k === 'up') s.levels[i]++
      else s.heroLevels[s.selected]++
      again()
      return tell('강화 완료')
    }
    case 'news':
      s.news = false
      again()
      return sheet(k)
    case 'choose':
      s.research = i
      return again()
    case 'recruit':
      s.guards = 30
      return again()
    case 'build':
      s.facilities[i]++
      again()
      return tell('시설을 정비했어요')
    case 'call':
      if (s.parts < 10) return tell('부품이 부족해요')
      s.parts -= 10
      s.signals[1] += 3
      again()
      return tell('모루 신호 +3')
    case 'buy':
      if (!s.packs || s.coins < 600) return tell('오늘은 더 구매할 수 없어요')
      s.packs--
      s.coins -= 600
      s.parts += 10
      return again()
    case 'give':
      if (!s.reserve) return tell('남은 신호가 없어요')
      s.reserve--
      s.signals[i]++
      return sheet('radioItem', 1)
    case 'send':
      s.sent = i
      return again()
    case 'defense':
      s.tab = 0
      return go('defense')
    case 'pack':
      s.pack = ['출발 보급', '유물'][i]
      return again()
    case 'supplySet':
      s.supply = ['임시 경비', '탄약', '조명탄'][i]
      return again()
    case 'autoDef':
    case 'hire':
      return tell(k === 'hire' ? '첫 엔딩 이후 이용 가능' : '감시탑 복구 필요')
    case 'settings':
      if (s.route !== 'log') s.settingsBack = s.route
      return go('settings')
    case 'toggle':
      s.flags[i] = !s.flags[i]
      return again()
    case 'launch':
    case 'level':
      s.kind = 'campaign'
      if (s.save === 'done') return dispatch('resume')
      s.boss = false
      s.run = k === 'level' ? i : s.level
      if (s.save) return sheet('replace')
      return go('prep')
    case 'drop':
    case 'replace':
      return sheet(k)
    case 'discard':
      s.save = ''
      return dispatch('home')
    case 'replaceGo':
      s.save = ''
      return go('prep')
    case 'resume': {
      const done = s.save === 'done'
      s.run = s.savedRun || s.level
      s.kind = s.savedKind || 'campaign'
      s.save = ''
      s.win = true
      return go(done ? 'result' : 'fight')
    }
    case 'defbattle':
    case 'endless':
      s.kind = k === 'defbattle' ? 'def' : 'endless'
      s.skill = false
      return go('fight')
    case 'fight':
      if (s.route === 'prep') {
        s.hold = false
        return go('loading')
      }
      s.hold = false
      return go('fight')
    case 'retry':
    case 'card':
      s.skill = false
      return go('fight')
    case 'continue':
      return go('fight')
    case 'skill':
      if (s.skill) return tell('재사용 대기 중')
      s.skill = true
      const skill = root.querySelector('.skill')
      skill.lastChild.textContent = '재사용 대기'
      root
        .querySelector('.hud')
        .insertAdjacentHTML(
          'beforeend',
          '<div class="cutin">' +
            image(asset('assets.battle-art.cutin-' + ids[s.leader]), 'cutart') +
            heroes[s.leader][1] +
            '</div>',
        )
      cut = setTimeout(() => {
        if (s.route === 'fight') {
          s.skill = false
          root.querySelector('.cutin')?.remove()
          root.querySelector('.skill').lastChild.textContent = '스킬'
        }
      }, 1450)
      return
    case 'stop':
      s.save = 'active'
      s.savedRun = s.run
      s.savedKind = s.kind
      s.kind = 'campaign'
      return go(s.pre ? 'levels' : 'home')
    case 'finish':
    case 'loss':
      if (s.kind === 'endless' && k === 'finish') return go('pick')
      s.win = k === 'finish'
      return go('result')
    case 'next':
      if (s.pre && [1, 5, 15].includes(s.run)) return dispatch('return')
      s.run++
      if (s.pre) s.limit = Math.max(s.limit || 15, s.run)
      return go('prep')
    case 'return': {
      const normal = s.kind === 'campaign'
      if (s.kind === 'def') s.raid = false
      s.kind = 'campaign'
      if (s.ammo > 4) s.ammo = 0
      s.skill = false
      if (s.pre && s.win) {
        const old = s.limit || 15
        s.limit = Math.max(old, s.run + 1)
        if (old === s.run && [1, 5].includes(s.run)) {
          s.selected = s.count++
          return go('join')
        }
      }
      if (s.pre) return go(s.win && s.run === 15 ? 'settle' : 'levels')
      if (s.win && normal && s.run === 115) return go('ending')
      if (s.win && normal && !s.seen) return story(scenes.return, 'home')
      return go('home')
    }
    case 'settled':
      return demo('early')
    case 'ended':
      return demo('end')
    case 'title':
      if (s.route === 'settings') return go('title')
      return demo('title')
    case 'camp':
      s.selected = 0
      return go('camp')
    case 'lab':
    case 'levels':
    case 'brief':
    case 'past':
      return go(k)
    case 'pause':
      s.skill = false
      return go('pause')
    case 'log':
      if (s.route !== 'past') s.logBack = s.route
      return go(k)
    case 'radio':
      return go(k)
    default:
      return sheet(k, i)
  }
  again()
  sheet('gear')
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-do]')
  if (b) dispatch(b.dataset.do)
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    e.preventDefault()
    if (dialog.open) return dispatch('close')
    if (s.route === 'vn') return dispatch('skip')
    if (s.route === 'fight') return dispatch('pause')
    if (s.route === 'pause') return dispatch('continue')
    if (s.route === 'settings') return go(s.settingsBack || 'home')
    dispatch('home')
  }
  if (!dialog.open && e.key.toLowerCase() === 'l') dispatch('lab')
  if (dialog.open && e.key === 'Tab') {
    const b = dialog.querySelectorAll('button,input'),
      first = b[0],
      last = b[b.length - 1]
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }
})
root.addEventListener('pointerdown', (e) => {
  const world = e.target.closest('.world')
  if (world) world.setPointerCapture(e.pointerId)
})
root.addEventListener('pointermove', (e) => {
  const world = e.target.closest('.world')
  if (!world?.hasPointerCapture(e.pointerId)) return
  const r = world.getBoundingClientRect(),
    team = world.querySelector('#squad')
  const left = Math.max(25, Math.min(75, (100 * (e.clientX - r.left)) / r.width)) + '%'
  team.style.left = left
  world.querySelector('.amount').style.left = left
})
function boot() {
  const k = location.hash.slice(1)
  demo(catalogKeys.has(k) ? k : 'home')
}
import { catalog } from './fixtures.js'
const catalogKeys = new Set(['lab', ...catalog.flatMap(([, v]) => v.map(([k]) => k))])
window.addEventListener('hashchange', boot)
boot()
