// Static BG3 composition. No simulation, frame clock, save or combat commands.
import { specialArt, CAGE_HEAD_CELL } from '../../assets/pix/bg3-cage-heads.generated.js'
import { asset, ids, icon } from './art.js'
import { face, btn, ib } from './components.js'
import { ammo, guns } from './fixtures.js'
import { worldOf } from '../../assets/c1.js'

const dot = (id, frame = 0, cls = '') =>
  `<i class="dot ${cls}" style="background-image:url(${asset('assets.pix.native-actors.' + id + '-8x1')});background-position:${(frame * 100) / 7}% 0"></i>`
const rank = (units, cls = '') =>
  `<div class="rank ${cls}">${units.map((id, i) => dot(id, i % 4)).join('')}</div>`
const line = (id, n) => Array(n).fill(id)
const head = (id) => {
  const {
    head: { x },
  } = specialArt(id)
  return `<i class="special" style="background-position:-${x}px 0;width:${CAGE_HEAD_CELL}px;height:${CAGE_HEAD_CELL}px"></i>`
}
const terrain = ['sand-pass', 'snow', 'city', 'forest', 'lava', 'park']
export function field(s) {
  const def = s.kind === 'def',
    endless = s.kind === 'endless'
  const region = def ? 0 : endless ? 3 : worldOf(s.run)
  const env = (layer) => asset('assets.battle-art.env-v2.battle.terrain.' + terrain[region] + '.' + layer)
  const foe = region === 1 ? 'enemy-ice' : 'enemy-grunt'
  const enemies = s.boss
    ? dot('boss-named-' + (region === 0 ? 'desert' : terrain[region]), 0, 'giant')
    : rank(['enemy-brute', foe, 'enemy-cannon', foe, 'enemy-brute']) +
      rank(line('enemy-grunt', 6)) +
      rank(['enemy-shield', foe, foe, 'enemy-shield'])
  const squad =
    rank(line('soldier-infantry', 5)) +
    '<div class="rank center">' +
    dot('soldier-medic') +
    dot('soldier-infantry') +
    (s.count ? '<canvas width="66" height="66"></canvas>' : dot('soldier-infantry')) +
    dot('soldier-infantry') +
    dot('soldier-rocket') +
    '</div>' +
    rank(line('soldier-infantry', 6))
  const mode = def ? '방어 · 2차 행렬' : endless ? '무한 · 3구간' : 'L' + s.run + '　전투 진행'
  const gate = def
    ? '<div class="fortline">' + dot('vehicle-tank') + '</div>'
    : s.boss || endless
      ? ''
      : '<div class="gate"><b>+15</b><b>−8</b></div>'
  const world = `<div class="world" data-slot="bg" style="--road:url(${env('road')});--far:url(${env('far')});--mid:url(${env('mid')})">
    <div class="horizon"></div><div class="road"></div><div class="enemy">${enemies}</div>${gate}
    <div id="squad">${squad}</div><div class="amount">${def ? s.guards : 83}</div></div>`
  const meter = (title, value, cls = '') =>
    `<div class="${cls}"><div class="spread"><b>${title}</b><b>${value}%</b></div><div class="meter"><i style="width:${value}%"></i></div></div>`
  return (
    world +
    `<div class="hud" data-slot="hud">
    <div class="rail"><div class="gap">${meter(mode, s.boss ? 100 : 62)}${s.boss ? meter('빙수 · 돌진 예고', 43, 'boss') : ''}</div>${ib('pause', 'pause', '일시 정지')}</div>
    <div class="status">${icon('heal')}회복 가능 ${def ? 4 : 12}명　+0.3명/s <span>${icon('power')}화력 ↑ 4초</span></div>
    <div class="gap"></div>${s.count ? btn('skill', face(s.leader) + '스킬', 'skill') : ''}
    <div class="rail"><div class="loadout">${head('medic')}${head('rocket')}<div>Lv.3　${guns[endless ? s.gun : 0].name}<small>${ammo[s.ammo]}</small></div></div>
    ${btn('finish', endless ? '카드 선택' : '결과 보기', 'minor')}</div></div>`
  )
}
export async function paintHero(canvas, leader) {
  if (!canvas) return
  const { hero64Source } = await import('../../assets/pix/hero64/' + ids[leader] + '.js')
  const { px } = hero64Source()
  canvas.getContext('2d').putImageData(new ImageData(px.data, px.w, px.h), 0, 0)
}
