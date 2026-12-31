// CD-E06-AB production allied definitions. All numbers provisional; no runtime imports; ammo numbers come from combat-tuning.js.
// IDs are stable data references, not character definitions or engine dispatch keys.
import { AMMO_LIVE, GUN_PIERCE, GUN_ROUND } from './combat-tuning.js';
const S = value => ({ value, unit: 'Sec' }), M = value => ({ value, unit: 'M' });
const def = (namespace, key, data, anchor) => ({ namespace, id: namespace + ':' + key,
  source: 'catalog/battle-allies.js; roster.js#' + anchor, data });
const A = key => 'l2ability:ally-' + key, E = key => 'l2effect:ally-' + key, B = key => 'bmod:ally-' + key;
const projectile = (speed, dist, maxTargets = 1, retain = 1) => ({ kind: 'projectile', speed: { value: speed, unit: 'MPerSec' }, radius: M(0.1), maxDistance: M(dist), pierce: { maxTargets, retain } });
// Automatically aimed bombardment retain full damage against ordinary targets.
const aimedBossDamage = { damageLabels: [{ label: 'boss', value: 0.6 }] };
// Sniper shots already use their own 0.6 boss affinity.
const targetedBossDamage = { damageLabels: [{ label: 'boss', value: 0.9 }] };
const instant = { kind: 'instant' };
const near = mode => ({ mode, select: 'nearest' });
const circle = (radius, maxTargets = 8) => ({ kind: 'circle', radius: M(radius), maxTargets });
const area = (delay, pulses, interval) => ({ kind: 'area', delay: S(delay), pulses, interval: S(interval), anchor: 'fixed' });
const ability = (key, data, anchor) => def('l2ability', 'ally-' + key, {
  coefficient: 1, period: S(1), range: M(20), targeting: { mode: 'forward' }, filter: 'hostile',
  volley: { count: 1, spreadDeg: 0 }, burst: { count: 1, interval: S(0) },
  shape: { kind: 'single' }, delivery: instant, effects: ['l2effect:direct'], ...data
}, anchor);
const atk = type => ({ attackType: 'l2attack:' + type });
const effect = (key, data, anchor) => def('l2effect', 'ally-' + key, { trigger: 'hit', to: 'target', ...data }, anchor);
const status = (duration, extra = {}) => ({ duration: S(duration), stacking: { policy: 'refresh', max: 1 }, ...extra });
const damage = (basis, factor) => ({ kind: 'hp', mode: 'damage', basis, factor });
// Save/roster keys predate the #297 body-weapon roles. Never reinterpret an old
// 'rifle' unlock as the new long-range rifle: translate at the battle boundary.
export const BODY_WEAPON_IDS = Object.freeze({rifle:'bweapon:smg',shotgun:'bweapon:shotgun',marksman:'bweapon:rifle'});
/** 영웅 명부의 총 이름을 전투용 총 ID로 바꾼다. */
export function bodyWeaponId(rosterKey) {
  if (!Object.hasOwn(BODY_WEAPON_IDS, rosterKey)) throw new TypeError('Unknown roster gun: '+rosterKey);
  return BODY_WEAPON_IDS[rosterKey];
}
// The two chosen guns have their own attack types: heroes and arcs of the 'rifle'/'shotgun' types keep their affinity when a gun is tuned.
const guns = [
  { key: 'rifle', type: 'light', hz: 10, range: 30, pad: 0.42, speed: 45, coef: GUN_ROUND.rifle },
  { key: 'shotgun', type: 'body-shotgun', hz: 2.8, range: 16, pad: 0, spread: 12, speed: 40, sweep: 2, coef: GUN_ROUND.shotgun, pierce: GUN_PIERCE.shotgun },
  { key: 'marksman', type: 'body-rifle', hz: 3, range: 40, pad: 0.12, speed: 120, coef: GUN_ROUND.marksman },
];
const profiles = ['pierce'];
const gunAbility = (g, profile = '') => ability('gun-' + g.key + (profile ? '-' + profile : ''), {
  ...atk(g.type), coefficient: g.coef * (profile === 'pierce' ? 0.96 : 1), period: S(1 / g.hz), range: M(g.range),
  targeting: { mode: 'forward' },
  autoTrigger: 'continuous',
  volley: { count: 1, spreadDeg: g.spread ?? 0, lane: { from: 'body', pad: g.pad, jitter: 0.8, ...(g.sweep ? { sweep: g.sweep } : {}) } },
  delivery: projectile(g.speed, g.range, (g.pierce?.hits ?? 1) + (profile === 'pierce' ? AMMO_LIVE.pierce[0].hits - 1 : 0),
    profile === 'pierce' ? AMMO_LIVE.pierce[0].retain : (g.pierce?.retain ?? 1))
}, 'GUNS/AMMO');
const healing = (key, coefficient, period, anchor) => ability(key, { coefficient, period: S(period), range: M(2),
  targeting: { mode: 'self' }, filter: 'friendly', shape: circle(2, 4), effects: ['l2effect:mend'] }, anchor);
const aimed = (key, type, coefficient, period, range, more, anchor) => ability(key, {
  ...atk(type), coefficient, period: S(period), range: M(range), targeting: near('target'), ...more
}, anchor);
const cone = (key, radius, coefficient, anchor, effects = ['l2effect:direct', E('push'), E('stun')]) => ability(key, {
  ...atk('heavy'), coefficient, range: M(radius), shape: { kind: 'cone', radius: M(radius), angleDeg: 120, maxTargets: 16 },
  effects
}, anchor);
export const l2 = [
  ...guns.flatMap(g => [gunAbility(g), ...profiles.map(p => gunAbility(g, p))]),
  effect('frost', { op: { kind: 'stat', stat: 'moveSpeed', multiplier: 0.75 }, ...status(0.8, { group: 'ally-frost' }) }, 'AMMO'),
  // Frost rounds hold ordinary foes hard; bosses (and the hero mist below) keep the plain `frost` slow, so boss duels are not stalled.
  effect('frost-deep', { targetLabels: ['foe'], op: { kind: 'stat', stat: 'moveSpeed', multiplier: 1 - AMMO_LIVE.frost[0].slow }, ...status(AMMO_LIVE.frost[0].time, { group: 'ally-frost' }) }, 'AMMO'),
  effect('acid', { op: damage('attack', AMMO_LIVE.acid[0].dps), ...status(AMMO_LIVE.acid[0].time, { group: 'ally-acid', interval: S(1) }) }, 'AMMO'),
  // 이슬's basic keeps its own small poison: tuning the ammo must not change a hero.
  effect('acid-vine', { op: damage('attack', 0.1), ...status(3, { group: 'ally-acid', interval: S(1) }) }, 'HEROES'),
  // Independent on-hit arc: the L2 follow-up picks the nearest other hostile from the impact target.
  // It does not inherit riders, so pierce and other ammo stack without recursive arcs.
  effect('shock', { op: { kind: 'cast', ability: A('shock-arc') } }, 'AMMO'),
  ability('shock-arc', { ...atk('rifle'), coefficient: AMMO_LIVE.shock[0].share, range: M(AMMO_LIVE.shock[0].r), targeting: near('target') }, 'AMMO'),
  effect('burst', { op: { kind: 'cast', ability: A('burst-splash') } }, 'AMMO'),
  ability('burst-splash', { ...atk('heavy'), coefficient: AMMO_LIVE.burst[0].share, range: M(AMMO_LIVE.burst[0].r), targeting: { mode: 'self' }, shape: circle(AMMO_LIVE.burst[0].r) }, 'AMMO'),
  // CD-HR: ordinary ammo replaces cure. Only actual foe bodies below the post-hit HP threshold; never bosses, gates or props.
  effect('execute', { targetLabels: ['foe'], op: { kind: 'execute' }, when: { kind: 'compare', metric: { kind: 'hp-ratio' }, op: 'lte', value: 0.1 } }, 'AMMO'),
  // Eutteum-only reusable effect: chance and per-target cooldown are provisional balance inputs, not engine constants.
  effect('knockback', { targetLabels: ['foe'], chance: 0.1, op: { kind: 'displace', distance: M(2) }, limit: { targetCooldown: S(0.4) } }, 'HEROES'),
  // The same effect per kit level (+1%p each, Lv10 19%): captain passive, captain skill and support share these ids.
  ...Array.from({length:9},(_,i)=>effect('knockback-lv'+(i+2), { targetLabels: ['foe'], chance: (11+i)/100, op: { kind: 'displace', distance: M(2) }, limit: { targetCooldown: S(0.4) } }, 'HEROES')),
  effect('crit', { chance: 0.05, op: damage('unit', 1) }, 'PETS'),
  effect('push', { op: { kind: 'displace', distance: M(2) } }, 'HEROES'),
  effect('horn-push', { targetLabels: ['foe'], op: { kind: 'displace', distance: M(4) } }, 'HEROES'),
  effect('horn-stun', { targetLabels: ['foe'], op: { kind: 'restrict', move: true, attack: true }, ...status(1) }, 'HEROES'),
  effect('stun', { targetLabels: ['foe', 'boss'], op: { kind: 'restrict', move: true, attack: true }, ...status(0.4) }, 'HEROES'),
  healing('special-medic', 0.7, 1, 'UNITS'),
  ...[1.2, 1.05, 0.9].map((p, i) => aimed('special-sniper' + (i ? '-lv' + (i + 1) : ''), 'sniper', 3, p, 40,
    { delivery: projectile(120, 40) }, 'UNITS')),
  ...[2.4, 2.2, 2].map((p, i) => aimed('special-rocket' + (i ? '-lv' + (i + 1) : ''), 'heavy', 2.5, p, 30,
    { delivery: projectile(25, 30), shape: circle(2.2 + i * 0.4) }, 'UNITS')),
  ...[1, 1.2, 1.4].map((radius, i) => ability('special-flame' + (i ? '-lv' + (i + 1) : ''), {
    ...targetedBossDamage, ...atk('heavy'), coefficient: 0.55, period: S(3), range: M(20), targeting: near('point'),
    delivery: area(0, 5, 0.5), shape: circle(radius + 1, 12)
  }, 'UNITS')),
  // Main-kit attacks. Ability/visual IDs are content metadata; no character switch in Battle Runtime.
  // The horn's shock wave reaches 16 m, pushes 4 m and holds 1 s (RULES 뭉치): the port to this engine had cut it to 6 m, 2 m and 0.4 s,
  // and on the road it met nobody in 19 of 20 calls (2026-12-29).
  cone('hero-mungchi', 16, 2, 'HEROES', ['l2effect:direct', E('horn-push'), E('horn-stun')]),
  cone('hero-mungchi-wall', 6, 2, 'HEROES'), // 방어전: 밤마다 맞춘 짧은 충격파 그대로
  healing('hero-bori', 6, 1, 'HEROES'),
  aimed('hero-nabi', 'sniper', 8, 1, 40, { burst: { count: 8, interval: S(0.35), reaim:true }, delivery: projectile(120, 40) }, 'HEROES'),
  // CD-HR2 2026-12-21: 모루 keeps the push only. The stun is removed from the captain strike.
  cone('hero-fox', 9, 5, 'HEROES', ['l2effect:direct', E('fox-finisher-push')]),
  ability('hero-penguin', { ...aimedBossDamage, ...atk('heavy'), coefficient: 4, range: M(35), targeting: { ...near('point'), lead: true }, delivery: area(0.5, 6, 0.15), shape: circle(2.4, 12) }, 'HEROES'),
  // A single hit per selected enemy; keep the nominal previous seven-hit damage ceiling (0.85 × 7).
  ability('hero-sprite', { ...aimedBossDamage, ...atk('heavy'), coefficient: 5.95, range: M(20), targeting: near('point'), delivery: instant, shape: circle(3.3, 12),
    effects: ['l2effect:direct', E('root-snare-captain')] }, 'HEROES'),
  ability('hero-sprite-defense', { ...aimedBossDamage, ...atk('heavy'), coefficient: 0.8, range: M(20), targeting: near('point'), delivery: area(0.35, 7, 0.55),
    shape: circle(3.3, 12), effects: ['l2effect:direct', E('frost')] }, 'HEROES'),
  // CD-HR2 main-hero basics. Existing passive/active/support kits remain intact.
  effect('root-snare', { targetLabels:['foe'], op:{kind:'restrict',move:true,attack:false}, ...status(0.5) }, 'HEROES'),
  // Captain hit: only on the initial strike, not a repeating field or a boss/attack disable.
  effect('root-snare-captain', { targetLabels:['foe'], op:{kind:'restrict',move:true,attack:false}, ...status(2) }, 'HEROES'),
  effect('fox-basic-push', { targetLabels:['foe'], op:{kind:'displace',distance:M(1.2)},limit:{targetCooldown:S(1)} }, 'HEROES'),
  effect('fox-finisher-push', { targetLabels:['foe'], op:{kind:'displace',distance:M(4)} }, 'HEROES'),
  effect('spanner-push', { targetLabels:['foe'], op:{kind:'displace',distance:M(3.5)} }, 'HEROES'),
  effect('trap-pull', { targetLabels:['foe'], op:{kind:'displace',distance:M(0.7),direction:'pull'} }, 'HEROES'),
  effect('personal-impact', { targetLabels:['foe'], op:{kind:'displace',distance:M(1)} }, 'HEROES'),
  effect('sonic-push', { targetLabels:['foe'], op:{kind:'displace',distance:M(0.8)} }, 'HEROES'),
  aimed('basic-mungchi','light',1.25,1.1,22,{delivery:projectile(55,22)},'HEROES'),
  ability('basic-fox',{...atk('shotgun'),coefficient:0.6,period:S(0.32),range:M(9),
    shape:{kind:'cone',radius:M(9),angleDeg:100,maxTargets:8},effects:['l2effect:direct',E('fox-basic-push')]},'HEROES'),
  aimed('basic-bori','light',0.28,0.36,22,{...targetedBossDamage,delivery:projectile(55,22)},'HEROES'),
  aimed('basic-nabi','sniper',4,2.3,40,{delivery:projectile(125,40)},'HEROES'),
  ability('basic-penguin', { ...aimedBossDamage, ...atk('heavy'),coefficient:1.7,period:S(1.6),range:M(30),
    targeting:near('point'),delivery:area(0.45,1,0),shape:circle(1.55,5)},'HEROES'),
  aimed('basic-cat','rifle',1.2,1.4,28,{...targetedBossDamage,delivery:projectile(40,28,3,0.6)},'HEROES'),
  ability('basic-sprite', { ...aimedBossDamage, ...atk('rifle'),coefficient:0.75,period:S(1.3),range:M(26),
    targeting:near('point'),shape:circle(1.2,4),effects:['l2effect:direct',E('acid-vine'),E('root-snare')]},'HEROES'),
  ability('basic-newt',{...atk('heavy'),coefficient:2.1,period:S(1.6),range:M(10),
    shape:{kind:'cone',radius:M(10),angleDeg:140,maxTargets:8},effects:['l2effect:direct',E('spanner-push')]},'HEROES'),
  ability('basic-puppy',{...atk('light'),coefficient:0.35,period:S(2.5),range:M(24),
    targeting:near('point'),targetLabels:['foe'],delivery:area(0.2,3,0.4),shape:circle(2.5,8),
    effects:['l2effect:direct',E('trap-pull')]},'HEROES'),
  aimed('basic-eutteum','rifle',0.6,1,32,{...targetedBossDamage,delivery:projectile(64,32),
    effects:['l2effect:direct',E('personal-impact')]},'HEROES'),
  ability('basic-click',{...atk('rifle'),coefficient:1.2,period:S(1.5),range:M(18),
    shape:{kind:'cone',radius:M(18),angleDeg:100,maxTargets:12},effects:['l2effect:direct',E('sonic-push')]},'HEROES'),
];
const shotTable = [1,4,9,16,25,36,49,64,81,100].map((from, i) => ({ from, shots: i + 3 }));
const shotAttack = [{ n: 1, value: 1 }, { n: 100, value: 2 }, { n: 1000, value: 4 }, { n: 9999, value: 8 }];
const mod = (key, effects, anchor, extra = {}) => def('bmod', 'ally-' + key, { label: key, maxLv: 1, effects, ...extra }, anchor);
const val = (kind, value, extra = {}) => ({ kind, value: [value], ...extra });
const rider = key => ({ kind: 'attack.rider', ids: [E(key)], src: ['body'] });
const profile = key => ({ kind: 'attack.profile', key });
// C #328 uses loss causes (not prop names): prop covers wall/door/shutter.
const road = ['saw', 'prop', 'drum', 'rock', 'mine', 'fire', 'toxin', 'spit'];
const levels = key => Array.from({ length: 9 }, (_, i) => ({
  attackScale: 1 + 0.2 * (i + 1),
  ...(key !== 'medic' && i < 2 ? { ability: A('special-' + key + '-lv' + (i + 2)) } : {})
}));
const special = (key, label, role, select, peakHeal) => def('bspecial', key, {
  label, role, ability: A('special-' + key), policy: select ? 'targeted' : 'auto', ...(select ? { select } : {}),
  attackScale: 1, levels: levels(key), fallback: 4, ...(peakHeal?{peakHeal}:{})
}, 'UNITS');
const active = (key, aim) => ({ kind: 'l2Activate', ability: A(key), ...(aim ? { aim } : {}) });
const timed = (key, duration) => ({ kind: 'timedModifier', mod: B(key), duration });
const curve = (base, inc) => Array.from({length:10},(_,i)=>Math.round((base+inc*i)*10000)/10000);
const linear = (kind, base, inc, extra={}) => ({kind,value:curve(base,inc),...extra});
const targetSpecial = id => ({src:['special'],targetIds:['bspecial:'+id]});
const hmod = (key, effects) => mod(key,effects,'CD-HR',{
  kitOnly:true, maxLv:Math.max(...effects.map(e=>e.value?.length??e.ids?.length??1)),
});
const knockbackIds = [E('knockback'), ...Array.from({length:9},(_,i)=>E('knockback-lv'+(i+2)))];
const scaled = (key,duration) => ({...timed(key,duration),scaleWithLevel:true});
const passives = mods => mods.length ? {passive:mods.map(key=>({mod:B(key),scaleWithLevel:true}))} : {};
const gauge = cd => ({chargeMax:100,chargePerSec:100/cd,cost:100,cd});
const aimedBasic = ['mungchi','bori','nabi','penguin','cat','sprite','puppy','eutteum'];
const visual = ['pistolShot','boxingHit','smgBurst','longRifle','radioBarrage','crossbowBolt','rootSnare','spannerSlam','erosionTrap','impactShot','sonicWave'];
const heroKeys = ['mungchi','fox','bori','nabi','penguin','cat','sprite','newt','puppy','eutteum','click'];
const captain = (id,label,cd,base,troopInfluence,actions,mods,{duration,basicAim,defense,crowd,chargeOnCrate}={}) => {
  const shared={label,...(crowd?{crowd}:{}),...(chargeOnCrate?{chargeOnCrate}:{}),...gauge(cd),formation:['mungchi','fox','newt'].includes(id)?'front':'rear',power:{attackScale:curve(base,base*0.09),troopInfluence},
    basic:{ability:A('basic-'+id),visualKey:visual[heroKeys.indexOf(id)],...(id==='puppy'?{clearFront:true}:{}),...(id==='penguin'?{forwardOnly:true}:{}),...(aimedBasic.includes(id)?{aim:basicAim??'nearest'}:{})}};
  const variant=(effects,pass,dur)=>({...shared,actions:effects,...passives(pass),...(dur===undefined?{}:{duration:dur})});
  return def('bhero',id,{...variant(actions,mods,duration),...(defense?{defense:{...variant(defense.actions,defense.mods,defense.duration),...(defense.cd?gauge(defense.cd):{})}}:{})},'CD-HR');
};
const effectSupport = (id,name,mods,defense) => {
  const shared={label:name+' 지원',...gauge(600)};
  return def('bsupport',id,{...shared,...passives(mods),...(defense?{defense:{...shared,...passives(defense)}}:{})},'CD-HR');
};
// Troop effects scale with the squad (2026-12-23): a share of the troops now, of a gate's gain, or of the lost troops.
const grant = {kind:'grantTroops',fractionByLevel:curve(0.08,0.013),of:'current'};
export const battle = [
  ...guns.map(g => def('bweapon', bodyWeaponId(g.key).slice('bweapon:'.length), { template: A('gun-' + g.key), role: 'gun',
    profiles: profiles.map(key => ({ key, template: A('gun-' + g.key + '-' + key) })), shotTable, shotAttack }, 'GUNS')),
  def('bsquad', 'main', { label: '숫자부대', start: 10, nMax: 9999, weapon: 'bweapon:smg', death: { minLoss: 3, frac: 0.2, chance: 0.25 }, escortMin: 3 }, 'UNITS'),
  // E07 must include this unconditional initial modifier in all applicable loadouts.
  mod('saw-special-guard', [val('death.guard', 1, { causes: ['saw'] })], 'UNITS'),
  mod('ammo-pierce', [profile('pierce')], 'AMMO'),
  mod('ammo-burst', [rider('burst')], 'AMMO'),
  mod('ammo-rapid', [val('attack.speed', AMMO_LIVE.rapid[0].rate, { src: ['body'] })], 'AMMO'),
  mod('ammo-frost', [rider('frost'), rider('frost-deep')], 'AMMO'),
  mod('ammo-shock', [rider('shock')], 'AMMO'),
  mod('ammo-acid', [rider('acid')], 'AMMO'),
  mod('ammo-execute', [rider('execute')], 'AMMO'),
  // Private kit modules: no general ammo binding and no command/card/relic acquisition.
  special('medic', '의무병', 'heal', undefined, {fraction:.0035,minimum:1.5}),
  special('sniper', '저격수', 'snipe', 'highestHp'),
  special('rocket', '로켓병', 'rocket', 'densest'),
  special('flame', '화염병', 'flame', 'densest'),
  hmod('mungchi-passive', [linear('gate.bonus',0.01,0.001,{of:'gain'})]),
  // 마을 방어에는 게이트가 없어 예전 충돌 손실 감소를 그대로 쓴다.
  hmod('mungchi-defense', [linear('loss.contact',0.1,0.01)]),
  hmod('mungchi-horn', [linear('attack.mul',1.12,0.02,{src:['body','special']})]),
  hmod('bori-passive', [linear('heal.periodic',0.004,0.0007,{of:'segmentPeak'}), linear('attack.mul',1.15,0.035,targetSpecial('medic'))]),
  hmod('bori-guard', [linear('loss.reduce',0.35,0.025)]),
  // 특성은 겹치지 않게 하나씩 확실히(2026-12-23 사용자 결정, CD-BAL §3.13): 나비 저격수 · 영차 특수병 전체 · 쪽지 다른 지원 · 짤랑 상자와 코인.
  hmod('nabi-passive', [linear('attack.mul',1.3,0.11,targetSpecial('sniper'))]),
  hmod('fox-passive', [{kind:'attack.rider',ids:[E('crit')],src:['hero'],targetIds:['bhero:fox']}]),
  // CD-HR2 2026-12-21: Lv10 cap 0.90 -> 0.70 (Lv1 unchanged).
  hmod('fox-counter', [linear('loss.contact',0.45,0.027778)]),
  hmod('penguin-passive', [linear('attack.speed',1.15,0.03,targetSpecial('rocket'))]),
  hmod('cat-passive', [linear('gate.reduce',0.2,0.03)]),
  // Defense specialists: strengthen actual facilities (including durability), not the squad's general damage resistance.
  hmod('cat-defense', [linear('facility.attack',1.30,0.05),linear('facility.dur',1.40,0.05)]),
  hmod('cat-siege', [linear('facility.attack',1.80,0.075)]),
  // 이슬 = 길의 위험물 하나만 확실히(2026-12-23, CD-BAL §3.14). 지원은 같은 특성의 패시브보다 살짝 아래.
  hmod('sprite-passive', [linear('loss.reduce',0.5,0.035,{causes:road})]),
  hmod('sprite-defense', [linear('loss.contact',0.12,0.025)]),
  hmod('newt-passive', [linear('attack.mul',1.2,0.045,{src:['special']}),linear('death.guard',0.28,0.055)]),
  // CD-HR2 2026-12-21: 영차 skill targets include the captain himself ('hero' source) as well as 특수병.
  hmod('newt-work', [linear('attack.mul',1.25,0.055,{src:['special','hero']}),linear('attack.speed',1.15,0.04,{src:['special','hero']})]),
  hmod('newt-facility', [linear('facility.attack',1.25,0.06)]),
  hmod('puppy-passive', [linear('gain.mul',1.65,0.15,{causes:['crate']})]),
  // Resident meetings are crate gains in defense; skill and resident grants are disjoint causes.
  hmod('puppy-defense', [linear('gain.mul',1.40,0.075,{causes:['skill']}),linear('gain.mul',1.25,0.05,{causes:['crate']})]),
  hmod('eutteum-knockback', [{ kind: 'attack.rider', ids: knockbackIds, src: ['body'] }]),
  hmod('eutteum-knockback-specials', [{ kind: 'attack.rider', ids: knockbackIds, src: ['special'], targetIds: ['bspecial:sniper','bspecial:rocket','bspecial:flame'] }]),
  hmod('eutteum-knockback-sniper', [{ kind: 'attack.rider', ids: knockbackIds, src: ['special'], targetIds: ['bspecial:sniper'] }]),
  hmod('eutteum-haste', [linear('attack.speed',1.25,0.045,{src:['body']})]),
  hmod('support-fox', [linear('attack.mul',1.1,0.035,{src:['hero']})]),
  hmod('support-sprite-defense', [linear('loss.reduce',0.07,0.02)]),   // no road in a defence: the plain guard stays there
  hmod('support-sprite', [linear('loss.reduce',0.3625,0.0375,{causes:road})]),
  hmod('support-newt', [linear('attack.mul',1.1625,0.0375,{src:['special']})]),
  hmod('support-mungchi', [linear('gate.bonus',0.0045,0.0005,{of:'gain'})]),
  hmod('support-mungchi-defense', [linear('attack.mul',1.08,0.027,{src:['body']})]),
  hmod('support-bori', [linear('heal.periodic',0.001,0.0002,{of:'segmentPeak'})]),
  hmod('support-nabi', [linear('attack.mul',1.1,0.03,targetSpecial('sniper')),linear('attack.speed',1.12,0.035,targetSpecial('sniper'))]),
  hmod('support-penguin', [linear('kit.charge',1.15,0.045,{src:['hero']})]),
  hmod('support-cat', [linear('support.amp',1.325,0.075)]),
  hmod('support-puppy', [linear('gain.mul',1.2125,0.0875,{causes:['crate']})]),
  captain('mungchi','뭉치',16,1.4,0.42,[active('hero-mungchi'),scaled('mungchi-horn',5)],['mungchi-passive'],{duration:5,
    defense:{mods:['mungchi-defense'],actions:[active('hero-mungchi-wall'),scaled('mungchi-horn',5)],duration:5},
  }),
  captain('fox','모루',15,2.2,0.22,[active('hero-fox'),scaled('fox-counter',3)],['fox-passive'],{duration:3}),
  captain('bori','보리',20,1.05,0.28,[{...active('hero-bori'),peakHeal:{fraction:.02,minimum:6}},scaled('bori-guard',3)],['bori-passive'],{duration:3}),
  captain('nabi','나비',15,1.75,0.3,[active('hero-nabi','highestHp')],['nabi-passive'],{duration:3,basicAim:'highestHp'}),
  captain('penguin','방울',16,1.55,0.36,[{...active('hero-penguin','densest'),forwardOnly:true}],['penguin-passive'],{duration:1.5}),
  captain('cat','쪽지',16,1.05,0.45,[{kind:'fieldAction',field:'gatePull'},{kind:'fieldAction',field:'pathGuard',dist:12}],['cat-passive'],{
    defense:{mods:['cat-defense'],actions:[scaled('cat-siege',5)],duration:5},
  }),
  captain('sprite','이슬',16,1.2,0.35,[active('hero-sprite','densest')],['sprite-passive'],{
    defense:{mods:['sprite-defense'],actions:[active('hero-sprite-defense','densest')]},
  }),
  captain('newt','영차',18,1.3,0.48,[scaled('newt-work',4)],['newt-passive'],{duration:4,
    defense:{mods:['newt-passive'],actions:[scaled('newt-work',4),scaled('newt-facility',4)],duration:4},
  }),
  // 짤랑 = 상자가 있는 길에서 강하다(2026-12-28, CD-BAL §3.25): 충전은 느리고, 상자·철창을 부술 때마다 절반이 찬다. 상자가 없는 마을 방어는 14초 그대로.
  captain('puppy','짤랑',28,0.95,0.44,[grant],['puppy-passive'],{chargeOnCrate:50,
    defense:{mods:['puppy-defense'],actions:[grant],cd:14},
  }),
  captain('eutteum','으뜸',17,1.5,0.42,[scaled('eutteum-haste',5),scaled('eutteum-knockback-specials',5)],['eutteum-knockback'],{duration:5}),
  captain('click','딸깍',22,1.18,0.9,[grant],[],{crowd:{bonusPct:50,fullRatio:4}}),
  effectSupport('mungchi','뭉치',['support-mungchi'],['support-mungchi-defense']),
  effectSupport('fox','모루',['support-fox']),
  effectSupport('bori','보리',['support-bori']),
  effectSupport('nabi','나비',['support-nabi']),
  effectSupport('penguin','방울',['support-penguin']),
  effectSupport('cat','쪽지',['support-cat']),
  effectSupport('sprite','이슬',['support-sprite'],['support-sprite-defense']),
  effectSupport('newt','영차',['support-newt']),
  effectSupport('puppy','짤랑',['support-puppy']),
  // 대장 으뜸과 지원 으뜸은 함께 편성되지 않는다. 같은 충격탄 id를 써서 본대 탑승 효과 한도(MAX_RIDERS)를 더 쓰지 않는다.
  effectSupport('eutteum','으뜸',['eutteum-knockback','eutteum-knockback-sniper']),
  // Support click keeps more surplus troops at the endless rest (roster.js PETS.click.stay, mode/endless.js modeTrimB); no in-battle proxy or modifier.
];
export const bindings = Object.fromEntries([
  ...guns.map(g => ['weapon:' + g.key, [bodyWeaponId(g.key), A('gun-' + g.key), ...profiles.map(p => A('gun-' + g.key + '-' + p))]]),
  ...['pierce','burst','rapid','frost','shock','acid','execute'].map(key => ['ammo:' + key, [B('ammo-' + key)]]),
  ...['medic','sniper','rocket','flame'].map(key => ['special:' + key, ['bspecial:' + key, A('special-' + key)]]),
  ...heroKeys.map(key => ['kit:' + key, ['bhero:' + key]]),
  ...heroKeys.filter(key=>key!=='click').map(key => ['support:' + key, ['bsupport:' + key]]),
]);
