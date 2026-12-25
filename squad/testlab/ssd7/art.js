import { VN_POSE_ART } from '../../assets/vn-pose-registry.js'
import { JOIN_ART, JOIN_BACKDROP } from '../../assets/join-art.js'
import { facilitySlot } from '../../assets/pix/bg3-field-scenery.js'
import { productImage } from '../../assets/product-image-art.generated.js'
import { HEROES } from '../../assets/roster.js'

export const ids = ['mungchi', 'fox', ...Object.keys(HEROES).filter((id) => !['mungchi', 'fox'].includes(id))]
const product = (path) => '../../' + path
export const asset = (id) => product(productImage('product.' + id))
export const town = (name) => asset('assets.town.' + name)
export const art = {
  village: '../../archive/assets/town/vd07.webp',
  camp: town('story-town-campfire'),
  emblem: asset('art-concepts.common-emblem.squad-emblem-formal-v01'),
  title: asset('assets.ux-r-art.ux-r-title-mungchi-v01'),
  join: product(JOIN_BACKDROP),
  still: (i) => product(JOIN_ART[ids[i]].still),
  pose: (i, mood = 'happy') => product(VN_POSE_ART[ids[i]][mood]),
}
export const regions = ['p01-pass', 'p02-outskirts', 'p03-street', 'p04-forest', 'p05-valley', 'p06-plaza']
export const scenery = (i) => town('story-' + regions[i])
const icons = {
  home: 'site-village-v01',
  team: 'site-training-v01',
  guard: 'battle-defense',
  fire: 'menu-campfire',
  map: 'menu-map',
  menu: 'menu-settings',
  coin: 'wallet-coins-v01',
  star: 'status-star-v01',
  up: 'growth-progress-v01',

  gear: 'site-maintenance-v01',
  radio: 'wallet-signal-v01',
  log: 'menu-records',

  parts: 'wallet-parts-v01',
  mail: 'menu-chat',
  flag: 'objective-flag-v01',
  book: 'story-archive-v01',
  bond: 'bond-relationship-v01',
  crew: 'roster-group-v01',
  power: 'battle-attack',
  heal: 'site-infirmary-v01',
  supply: 'wallet-supply-v01',
  note: 'wallet-blueprint-v01',
  clock: 'battle-duration',
  warning: 'status-warning-v01',
  check: 'control-check',
}
export const image = (src, cls = 'glyph') => `<img class="${cls}" src="${src}" alt="">`
const controls = {
  go: 'M9 10 15 16 9 22 M17 10 23 16 17 22',
  back: 'M20 8 12 16 20 24',
  x: 'M10 10 22 22 M22 10 10 22',
}
export const icon = (k) =>
  controls[k]
    ? `<svg class="glyph control" viewBox="0 0 32 32" aria-hidden="true"><path d="M7 2H25L30 7V25L25 30H7L2 25V7Z" fill="#10233e" stroke="#f7ca67" stroke-width="1.6"/><path d="${controls[k]}" fill="none" stroke="#ffe6a6" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/></svg>`
    : image('../../assets/ui/' + (k === 'pause' ? 'hud/hud-pause' : 'icons/icon-' + icons[k]) + '.png')
export function facility(i) {
  const [sheet, cell] = facilitySlot(
    ['barricade', 'tower', 'lamp', 'bell', 'magazine', 'infirmary', 'mg_tower', 'mortar'][i],
  )
  return `<i class="building" style="background-image:url(${asset('assets.battle-art.env.' + sheet)});background-position:${(cell % 2) * 100}% ${cell > 1 ? 100 : 0}%"></i>`
}
