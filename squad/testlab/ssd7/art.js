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
  village: town('vd07'),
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
  go: 'control-next-double',
  menu: 'menu-settings',
  coin: 'wallet-coins-v01',
  star: 'status-star-v01',
  up: 'growth-progress-v01',
  x: 'control-close',
  gear: 'site-maintenance-v01',
  radio: 'wallet-signal-v01',
  log: 'menu-records',
  back: 'control-back',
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
export const icon = (k) =>
  image('../../assets/ui/' + (k === 'pause' ? 'hud/hud-pause' : 'icons/icon-' + icons[k]) + '.png')
export function facility(i) {
  const [sheet, cell] = facilitySlot(
    ['barricade', 'tower', 'lamp', 'bell', 'magazine', 'infirmary', 'mg_tower', 'mortar'][i],
  )
  return `<i class="building" style="background-image:url(${asset('assets.battle-art.env.' + sheet)});background-position:${(cell % 2) * 100}% ${cell > 1 ? 100 : 0}%"></i>`
}
