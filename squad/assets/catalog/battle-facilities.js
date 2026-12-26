// CD-E06 D1 — 8 defense facilities. Durability/roles from facilities.js; L2 damage provisional.
const S = value => ({ value, unit: 'Sec' });
const M = value => ({ value, unit: 'M' });
const def = (namespace, key, data) => ({ namespace, id: namespace + ':' + key, source: 'facilities.js#FACILITY_TRIAL/' + key, data });
const A = key => 'l2ability:fac-' + key;
const E = key => 'l2effect:fac-' + key;
const area = (delay, pulses, interval, anchor) => ({ kind: 'area', delay: S(delay), pulses, interval: S(interval), anchor });
const circle = (r, maxTargets) => ({ kind: 'circle', radius: M(r), maxTargets });
const near = mode => ({ mode, select: 'nearest' });
const ability = (key, type, secs, meters, targeting, data = {}) => def('l2ability', 'fac-' + key, {
  coefficient: 1, period: S(secs), range: M(meters), targeting,
  filter: 'hostile', targetLabels: ['foe','boss'],
  volley: { count: 1, spreadDeg: 0 }, burst: { count: 1, interval: S(0) },
  shape: { kind: 'single' }, delivery: { kind: 'instant' },
  effects: ['l2effect:direct'], ...(type ? { attackType: 'l2attack:' + type } : {}), ...data,
});
const stat = (key, stat, multiplier, time) => def('l2effect', 'fac-' + key, {
  trigger: 'hit', to: 'target', op: { kind: 'stat', stat, multiplier }, duration: S(time),
  group: 'facility-' + key, stacking: { policy: 'refresh', max: 1 },
});
// 건물은 수비대와 함께 세진다: 고정 공격력이면 병력이 늘수록 건물이 준 피해가 묻힌다(측정 — work/defense-remaster/RESCUE-JOIN.md).
const TROOP_POWER = Object.freeze({ tower: 2, mg_tower: 0.05, mortar: 0.6 });
/** 박격포탄이 떨어지기까지(초) — 판정과 포탄 그림이 같이 쓴다. */
export const MORTAR_FLIGHT = 1.25;
export const l2 = [
  ability('tower','sniper',3.5,22,near('target')),
  ability('mg_tower','light',0.4,16,near('target'),{ burst: { count: 3, interval: S(0.1) } }),
  ability('mortar','heavy',4,32,near('point'),{ delivery: area(MORTAR_FLIGHT,1,0,'fixed'), shape: circle(3.5,12) }),
  ability('lamp',null,1,12,{ mode:'self' },{ coefficient:0, targetLabels:['foe'], delivery:area(0,2,0.5,'source'), shape:circle(12,32), effects:[E('lampSlow')] }),
  ability('magazine',null,0.1,60,near('target'),{ coefficient:0, filter:'friendly', targetLabels:['squad'], effects:[E('magazineHaste')] }),
  stat('lampSlow','moveSpeed',0.8,0.55), stat('magazineHaste','attackSpeed',1.2,3),
];
const fac = (key, label, attack, behavior, extra = {}) => def('bfacility', key, {
  label, attack, behavior, dur: { value: 0.1, per: 'troops' }, ...extra,   // perTroop: 시작 병력 1명마다 공격력(attack은 바닥값)
});
export const battle = [
  fac('barricade','목책',1,{kind:'barricade'},{dur:{value:0.18,per:'troops'}}),
  fac('tower','감시탑',4,{kind:'attack',mark:4},{ability:A('tower'),select:'nearest',breach:true,perTroop:TROOP_POWER.tower}),
  fac('lamp','조명등',1,{kind:'attack'},{ability:A('lamp'),breach:true}),
  fac('bell','종탑',1,{kind:'restore',below:0.55,frac:0.12},{breach:true}),
  fac('magazine','탄약고',1,{kind:'supply',every:12},{ability:A('magazine'),breach:true}),
  fac('infirmary','의무실',1,{kind:'restore',every:3,frac:0.035,budget:0.16},{breach:true}),
  fac('mg_tower','기관총탑',1,{kind:'attack',markFirst:true},{ability:A('mg_tower'),select:'nearest',breach:true,perTroop:TROOP_POWER.mg_tower}),
  fac('mortar','박격포',12,{kind:'attack',minRange:8,markFirst:true},{ability:A('mortar'),select:'densest',breach:true,perTroop:TROOP_POWER.mortar}),
];
export const bindings = Object.fromEntries(battle.map(x => ['facility:' + x.id.split(':')[1], [x.id, ...(x.data.ability ? [x.data.ability] : [])]]));
