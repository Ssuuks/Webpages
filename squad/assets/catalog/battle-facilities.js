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
// 직접 공격 시설은 수비대 시작 병력에 비례하되 본대/대장을 대체하지 않는다. 역할별 하향과 단계별 공격 성장 +10%는 RESCUE-JOIN.md의 실측 근거.
const TROOP_POWER = Object.freeze({ tower: 1.5, mg_tower: 0.04, mortar: 0.24 });
/** 박격포탄이 떨어지기까지(초) — 판정과 포탄 그림이 같이 쓴다. */
export const MORTAR_FLIGHT = 1.25;
/** 정찰조 조명탄: 등급마다 느려지는 시간(초). 떨어질 때까지 flight초, 반지름 r은 길 폭을 덮는다. */
export const SQUAD_FLARE = Object.freeze({ every: 10, flight: 0.6, r: 6, slow: 0.55, secs: Object.freeze([3, 4, 5]) });
/** 공병조 바리케이드: 부서진 뒤 다시 세우기까지(초). */
export const SQUAD_WALL_REBUILD = 8;
/** 바리케이드가 길을 막고 버티는 양(1단계). 앞줄에 선 적이 1초마다 자기 공격력만큼 깎는다(졸개 3 · 무리 좀비 1 · 거구 8). 병력과 상관없다. */
export const WALL_HP = Object.freeze({ town: 120, squad: 50 });
const FLARES = SQUAD_FLARE.secs.map((secs, i) => ({ key: 'squad-flare-' + (i + 1), secs }));
export const l2 = [
  ...FLARES.flatMap(({ key, secs }) => [
    ability(key,null,SQUAD_FLARE.every,34,near('point'),{ coefficient:0, targetLabels:['foe'], delivery:area(SQUAD_FLARE.flight,1,0,'fixed'), shape:circle(SQUAD_FLARE.r,32), effects:[E('squadFlareSlow-' + key.at(-1))] }),
    stat('squadFlareSlow-' + key.at(-1),'moveSpeed',SQUAD_FLARE.slow,secs),
  ]),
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
  // 분대가 전투 동안만 놓는 것(마을 시설이 아니다): 공병조 바리케이드 · 정찰조 조명탄
  def('bfacility','squad-wall',{label:'공병조',attack:1,behavior:{kind:'barricade',rebuild:SQUAD_WALL_REBUILD},dur:{value:WALL_HP.squad,per:'flat'}}),
  ...FLARES.map(({key})=>def('bfacility',key,{label:'정찰조',attack:1,behavior:{kind:'attack'},ability:A(key),select:'densest'})),
  fac('barricade','목책',1,{kind:'barricade'},{dur:{value:WALL_HP.town,per:'flat'}}),
  fac('tower','감시탑',4,{kind:'attack',mark:4},{ability:A('tower'),select:'nearest',breach:true,perTroop:TROOP_POWER.tower}),
  fac('lamp','조명등',1,{kind:'attack'},{ability:A('lamp'),breach:true}),
  fac('bell','종탑',1,{kind:'restore',below:0.55,frac:0.12},{breach:true}),
  fac('magazine','탄약고',1,{kind:'supply',every:12},{ability:A('magazine'),breach:true}),
  fac('infirmary','의무실',1,{kind:'restore',every:3,frac:0.035,budget:0.16},{breach:true}),
  fac('mg_tower','기관총탑',1,{kind:'attack',markFirst:true},{ability:A('mg_tower'),select:'nearest',breach:true,perTroop:TROOP_POWER.mg_tower}),
  fac('mortar','박격포',12,{kind:'attack',minRange:8,markFirst:true},{ability:A('mortar'),select:'densest',breach:true,perTroop:TROOP_POWER.mortar}),
];
export const bindings = Object.fromEntries(battle.filter(x => !x.id.startsWith('bfacility:squad-')).map(x => ['facility:' + x.id.split(':')[1], [x.id, ...(x.data.ability ? [x.data.ability] : [])]]));
