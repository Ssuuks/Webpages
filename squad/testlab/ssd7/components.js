import { art, ids, icon } from './art.js'
export { icon }
export const pic = (url, cls = 'art') =>
  `<div class="${cls}" aria-hidden="true" style="background-image:url(${url})"></div>`
export const face = (i) =>
  `<i class="face ${ids[i]}" aria-hidden="true" style="background-image:url(${art.still(i)})"></i>`
export const actor = (i, mood, cls = '') => pic(art.pose(i, mood), 'actor ' + cls)
export const btn = (key, label, cls = '', on) =>
  '<button type="button" data-do="' +
  key +
  '" class="' +
  cls +
  '" ' +
  (on === undefined ? '' : 'aria-pressed="' + on + '"') +
  '>' +
  label +
  '</button>'
export const ib = (key, k, title) =>
  btn(key, icon(k)).replace('<button', '<button aria-label="' + title + '"')
const marks = {
  settings: 'menu',
  backup: 'note',
  log: 'log',
  notes: 'book',
  title: 'home',
  lab: 'map',
  lore: 'book',
  saved: 'clock',
  memory: 'bond',
  pair: 'crew',
  past: 'book',
  question: 'mail',
  support: 'crew',
  supply: 'supply',
  autoDef: 'guard',
  hire: 'crew',
  stop: 'flag',
  loss: 'warning',
  reset: 'warning',
  generate: 'note',
  import: 'book',
  mock: 'clock',
  provisions: 'supply',
  gear: 'gear',
  guard: ['crew', 'power', 'guard', 'heal'],
  up: ['crew', 'power', 'coin'],
  card: ['crew', 'power', 'heal'],
  radioItem: ['radio', 'mail', 'star', 'parts', 'map'],
  extra: ['flag', 'map', 'coin'],
  supplySet: ['guard', 'power', 'supply'],
}
function mark(key) {
  const [name, i] = key.split(':')
  const value = marks[name]
  return value ? icon(Array.isArray(value) ? value[i] : value) : ''
}
export const row = (key, title, desc = '', right = '›', prefix = '') =>
  btn(
    key,
    (prefix || mark(key)) +
      '<span class="gap">' +
      title +
      (desc ? '<small>' + desc + '</small>' : '') +
      '</span><span>' +
      right +
      '</span>',
    'item',
  )
export const primary = (key, label) => btn(key, label, 'primary')
export const tabs = (prefix, labels, at) =>
  '<div class="tabs">' + labels.map((t, i) => btn(prefix + ':' + i, t, '', i === at)).join('') + '</div>'
export const nav = (at) =>
  '<nav aria-label="마을 메뉴">' +
  ['마을', '훈련소', '모닥불']
    .map((t, i) => btn(['home', 'train', 'camp'][i], icon(['home', 'team', 'fire'][i]) + t, '', at === i))
    .join('') +
  '</nav>'
export const heading = (t, back = 'home') =>
  '<div class="rail">' +
  ib(back, 'back', '뒤로') +
  '<h1>' +
  t +
  '</h1>' +
  ib('lab', 'menu', '화면 목록') +
  '</div>'
