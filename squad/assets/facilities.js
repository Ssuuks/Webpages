/* DR4–6 trial candidate: pure engine; final values require measured approval. */
export const FACILITY_IDS=Object.freeze(['barricade','tower','lamp','bell','magazine','infirmary','mg_tower','mortar']);
export const NEW_FACILITY_IDS=Object.freeze(['mg_tower','mortar']);
// C01 maxL is the next stage, so 25 means after L24 victory. Dedicated attack facilities are C02 rewards.
export const FACILITY_UNLOCK=Object.freeze({tower:25,bell:34,lamp:36,infirmary:67,magazine:81});
export const FACILITY_C02_REWARD=Object.freeze({mg_tower:'mg-tower',mortar:'mortar'});
export const FACILITY_BP=Object.freeze({mg_tower:'tower',mortar:'magazine'});
export const FACILITY_TRIAL=Object.freeze(Object.fromEntries(Object.entries({"barricade":{"hp":0.18,"auto":0.045},"tower":{"cd":210,"range":22,"damage":0.12,"mark":240,"auto":0.035,"hp":0.1},"lamp":{"range":12,"slow":0.2,"auto":0.035,"hp":0.1},"bell":{"threshold":0.55,"reserve":0.12,"auto":0.025,"hp":0.1},"magazine":{"cd":720,"duration":180,"rate":0.2,"auto":0.03,"hp":0.1},"infirmary":{"cd":180,"heal":0.035,"budget":0.16,"auto":0.03,"hp":0.1},"mg_tower":{"cd":24,"range":16,"damage":0.065,"auto":0.055,"hp":0.1,"burst":3,"burstGap":6},"mortar":{"cd":240,"min":8,"range":32,"radius":3.5,"delay":75,"damage":0.36,"auto":0.055,"hp":0.1}}).map(([id,v])=>[id,Object.freeze(v)])));
/** 방어전에서 바리케이드는 부대 앞 길을 가로막는다(마을 그림의 자리는 그대로다). */
const ROAD_WALL=[0,7.5,[[-3,0],[0,0],[3,0]]];
const ANCHORS={barricade:[0,-2,[[-3.3,0],[3.3,0]]],tower:[-3.9,15],lamp:[0,8,[[-4.75,0],[4.75,0]]],bell:[-3.8,-4],magazine:[3.9,15],infirmary:[3.8,-4],mg_tower:[-4.1,3],mortar:[4.1,3]};
const level=v=>Math.max(0,Math.min(3,Math.floor(Number(v)||0)));
/** 시설 목록을 방어전에 세울 자리와 상태로 바꾼다. */
export function resolveFacilityLayout(layout){
 const rows=new Map(layout.filter(Boolean).map(f=>[f.id,f]));
 return FACILITY_IDS.flatMap(id=>{const f=rows.get(id),lv=level(f?.level);if(!lv)return [];
  const [x,z,parts]=id==='barricade'?ROAD_WALL:ANCHORS[id];const active=f.active===true;
  return [{id,level:lv,active,x,z,parts:(parts??[[0,0]]).map(a=>a.slice()),
    slot:NEW_FACILITY_IDS.includes(id)?id:'legacy',state:active?'READY':'INACTIVE',contribution:{damage:0,absorbed:0,returned:0,activations:0}}];
 });
}
/** 저장된 방어시설을 마을과 전장에서의 자리와 함께 늘어놓는다. */
export function getDefenseLayout(data){
 const fort=data?.fort||{};
 return FACILITY_IDS.flatMap(id=>{const lv=level(fort.fac?.[id]);if(!lv)return [];const [x,z,parts]=ANCHORS[id];return [{id,level:lv,active:true,slot:NEW_FACILITY_IDS.includes(id)?id:'legacy',townAnchorKey:'town:fort:'+id,battleAnchorKey:'battle:fort:'+id,x,z,parts:(parts||[[0,0]]).map(p=>p.slice()),state:'READY'}];});
}
/** 자동 방어 계산에 더할 시설들의 점수. */
export function getFacilityAutoScore(layout,T,kinds=[],config=FACILITY_TRIAL){return T*layout.reduce((a,f)=>a+(f.active?(config[f.id]?.auto||0)*f.level*(f.id==='lamp'&&kinds.includes('rush')?1.25:1):0),0);}
/** 방어전이 끝난 뒤 시설별 피해 · 흡수 · 회복 기록. */
export function getFacilityResultStats(s){return (s.raid?.facilities||[]).map(f=>({id:f.id,level:f.level,state:f.state,...f.contribution}));}
