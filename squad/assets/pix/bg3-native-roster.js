import {mkCanvas} from './atlas.js';
/* Native actor asset roles. Candidate pixels are not a gameplay unlock. */
const MID_BIOME={
  'mid-lost-giant':'desert','mid-yeti':'snow','mid-demolition':'city',
  'mid-mycelium':'forest','mid-coal':'lava','mid-conductor':'park',
};
export const BIOMES=Object.freeze(['desert','snow','city','forest','lava','park']);
export const BATTLE_ACTOR_SCALE=1;
export const BOOT_ARMY=new Set(['infantry','machine-gunner','marksman','flame','medic','rocket','tank','tractor']);
export const actorKey=({group,id})=>'bg3_px_'+group.replaceAll('-','_')+'_'+id.replaceAll('-','_');
export function actorRegion({group,id}){
  if(group==='boss-mid')return MID_BIOME[id]??null;
  if(group==='boss-named'){
    const n=id.replace(/-king$/,'');return BIOMES.includes(n)?n:null;
  }
  if(group==='soldier'||group==='enemy'||group==='vehicle')return '';
  return null;
}
export function buildActorCatalog(rows){
  const keys=new Set(),files=new Set();
  const boot=[],common=[],byBiome=Object.fromEntries(BIOMES.map(k=>[k,[]])),omitted={};
  for(const row of rows){
    const name=actorKey(row),region=actorRegion(row);
    if(keys.has(name)||files.has(row.file)||!Number.isInteger(row.cell)||row.cell<1||row.foot!==row.cell-2||
       !/^(soldier|vehicle|enemy|boss-(?:mid|named))-[a-z0-9-]+-8x1\.png$/.test(row.file)||region===null)throw new Error('Native actor catalog: '+row.id);
    keys.add(name);files.add(row.file);
    if(row.hold||row.id==='walker'){omitted[row.id]=row.hold?'gait-hold':'no-battle-slot';continue;}
    const item={...row,name,region};
    if(region)byBiome[region].push(item);
    else if(BOOT_ARMY.has(row.id))boot.push(item);
    else common.push(item);
  }
  return {boot,common,byBiome,omitted,all:[...boot,...common,...Object.values(byBiome).flat()]};
}

const NATIVE_ACTORS = [{"id":"infantry","group":"soldier","file":"soldier-infantry-8x1.png","cell":64,"foot":62,"hold":false},{"id":"machine-gunner","group":"soldier","file":"soldier-machine-gunner-8x1.png","cell":64,"foot":62,"hold":false},{"id":"marksman","group":"soldier","file":"soldier-marksman-8x1.png","cell":64,"foot":62,"hold":false},{"id":"flame","group":"soldier","file":"soldier-flame-8x1.png","cell":64,"foot":62,"hold":false},{"id":"medic","group":"soldier","file":"soldier-medic-8x1.png","cell":64,"foot":62,"hold":false},{"id":"rocket","group":"soldier","file":"soldier-rocket-8x1.png","cell":64,"foot":62,"hold":false},{"id":"tank","group":"vehicle","file":"vehicle-tank-8x1.png","cell":94,"foot":92,"hold":false},{"id":"tractor","group":"vehicle","file":"vehicle-tractor-8x1.png","cell":76,"foot":74,"hold":false},{"id":"walker","group":"vehicle","file":"vehicle-walker-8x1.png","cell":94,"foot":92,"hold":false},{"id":"mid-coal","group":"boss-mid","file":"boss-mid-mid-coal-8x1.png","cell":94,"foot":92,"hold":false},{"id":"mid-conductor","group":"boss-mid","file":"boss-mid-mid-conductor-8x1.png","cell":94,"foot":92,"hold":false},{"id":"mid-demolition","group":"boss-mid","file":"boss-mid-mid-demolition-8x1.png","cell":94,"foot":92,"hold":false},{"id":"mid-lost-giant","group":"boss-mid","file":"boss-mid-mid-lost-giant-8x1.png","cell":94,"foot":92,"hold":false},{"id":"mid-mycelium","group":"boss-mid","file":"boss-mid-mid-mycelium-8x1.png","cell":94,"foot":92,"hold":false},{"id":"mid-yeti","group":"boss-mid","file":"boss-mid-mid-yeti-8x1.png","cell":94,"foot":92,"hold":false},{"id":"city","group":"boss-named","file":"boss-named-city-8x1.png","cell":106,"foot":104,"hold":false},{"id":"city-king","group":"boss-named","file":"boss-named-city-king-8x1.png","cell":118,"foot":116,"hold":false},{"id":"desert","group":"boss-named","file":"boss-named-desert-8x1.png","cell":106,"foot":104,"hold":false},{"id":"desert-king","group":"boss-named","file":"boss-named-desert-king-8x1.png","cell":118,"foot":116,"hold":false},{"id":"forest","group":"boss-named","file":"boss-named-forest-8x1.png","cell":106,"foot":104,"hold":false},{"id":"forest-king","group":"boss-named","file":"boss-named-forest-king-8x1.png","cell":118,"foot":116,"hold":false},{"id":"lava","group":"boss-named","file":"boss-named-lava-8x1.png","cell":106,"foot":104,"hold":false},{"id":"lava-king","group":"boss-named","file":"boss-named-lava-king-8x1.png","cell":118,"foot":116,"hold":false},{"id":"park","group":"boss-named","file":"boss-named-park-8x1.png","cell":106,"foot":104,"hold":false},{"id":"park-king","group":"boss-named","file":"boss-named-park-king-8x1.png","cell":118,"foot":116,"hold":false},{"id":"snow","group":"boss-named","file":"boss-named-snow-8x1.png","cell":106,"foot":104,"hold":false},{"id":"snow-king","group":"boss-named","file":"boss-named-snow-king-8x1.png","cell":118,"foot":116,"hold":false},{"id":"brute","group":"enemy","file":"enemy-brute-8x1.png","cell":76,"foot":74,"hold":false},{"id":"grunt","group":"enemy","file":"enemy-grunt-8x1.png","cell":64,"foot":62,"hold":false},{"id":"healer","group":"enemy","file":"enemy-healer-8x1.png","cell":64,"foot":62,"hold":false},{"id":"ice","group":"enemy","file":"enemy-ice-8x1.png","cell":64,"foot":62,"hold":false},{"id":"officer","group":"enemy","file":"enemy-officer-8x1.png","cell":64,"foot":62,"hold":false},{"id":"runner","group":"enemy","file":"enemy-runner-8x1.png","cell":64,"foot":62,"hold":false},{"id":"shield","group":"enemy","file":"enemy-shield-8x1.png","cell":64,"foot":62,"hold":false},{"id":"spit","group":"enemy","file":"enemy-spit-8x1.png","cell":64,"foot":62,"hold":false},{"id":"bomb","group":"enemy","file":"enemy-bomb-8x1.png","cell":64,"foot":62,"hold":false},{"id":"cannon","group":"enemy","file":"enemy-cannon-8x1.png","cell":76,"foot":74,"hold":false},{"id":"cart","group":"enemy","file":"enemy-cart-8x1.png","cell":76,"foot":74,"hold":false},{"id":"firez","group":"enemy","file":"enemy-firez-8x1.png","cell":64,"foot":62,"hold":false},{"id":"leap","group":"enemy","file":"enemy-leap-8x1.png","cell":64,"foot":62,"hold":false},{"id":"mole","group":"enemy","file":"enemy-mole-8x1.png","cell":64,"foot":62,"hold":false},{"id":"mycelium","group":"enemy","file":"enemy-mycelium-8x1.png","cell":64,"foot":62,"hold":false},{"id":"split","group":"enemy","file":"enemy-split-8x1.png","cell":76,"foot":74,"hold":false},{"id":"thief","group":"enemy","file":"enemy-thief-8x1.png","cell":64,"foot":62,"hold":false},{"id":"toxic","group":"enemy","file":"enemy-toxic-8x1.png","cell":64,"foot":62,"hold":false}];
export const NATIVE_MUZZLES=Object.freeze({"infantry":[[42,12],[42,12],[42,12],[42,22],[42,13],[42,12],[42,12],[42,13]],"machine-gunner":[[41,13],[41,15],[41,13],[41,19],[41,18],[41,13],[41,12],[41,12]],"tractor":[[24,28],[24,28],[24,27],[24,29],[24,29],[22,28],[23,28],[24,27]],"tank":[[47,20],[46,20],[46,20],[47,25],[46,22],[46,20],[46,20],[46,20]],"marksman":[[42,10],[42,11],[42,12],[42,17],[42,11],[42,10],[42,11],[42,11]],"rocket":[[40,10],[40,10],[40,10],[40,11],[40,11],[40,10],[40,11],[40,10]]});
// Presentation-only palette for the common zombie: cool ash skin against warm roads,
// with the original plum hair/rags and shaded silhouette left distinct. Bake once.
function contrastGrunt(data) {
  for (let i=0;i<data.length;i+=4) {
    if (!data[i+3]) continue;
    const r=data[i], g=data[i+1], b=data[i+2];
    if (b-g >= 7) {
      data[i+2]=b+Math.round((r-g)*0.28);
    } else if (r-g >= 10 && g-b >= 2 && r >= 85) {
      const lift=Math.round((r-78)*0.16);
      data[i]=r-12+lift;
      data[i+1]=g+18+lift;
      data[i+2]=b+25+lift;
    }
  }
}
async function pixels(entry,decorateFrame){
  const img = new Image();
  img.src = new URL('./native-actors/'+entry.file, import.meta.url);
  await img.decode();
  const c = entry.cell;
  if (img.naturalWidth !== c*8 || img.naturalHeight !== c) throw new Error('Invalid native pixel sheet: '+entry.id);
  const w = Math.ceil((c+2)/3)*3;
  const dx = Math.round((w/2)/3)*3 - Math.floor(c/2);
  const ay = Math.ceil((entry.foot+1)/3)*3;
  const dy = ay-entry.foot;
  if (dx<0 || dy<0 || dx+c>w || dy+c>w || ay>=w) throw new Error('Invalid native frame anchor: '+entry.id);
  const cv=mkCanvas(w*8,w);
  const g=cv.getContext('2d',{willReadFrequently:true});
  g.imageSmoothingEnabled=false;
  const frames=[];
  for(let i=0;i<8;i++){
    g.drawImage(img,i*c,0,c,c,i*w+dx,dy,c,c);
    frames.push([i*w,0,w,w,dx+Math.floor(c/2),ay]);
  }
  const {data}=g.getImageData(0,0,w*8,w);
  for(let i=3;i<data.length;i+=4)if(data[i]!==0&&data[i]!==255)throw new Error('Nonbinary sprite alpha: '+entry.id);
  if (entry.group==='enemy' && entry.id==='grunt') contrastGrunt(data);
  // Record ink, not transparent cell dimensions. Boss projection is defined
  // by the body silhouette; normalizing once keeps every pose the same scale.
  let inkHeight, inkTop, inkBottom;
  if(entry.group.startsWith('boss-')){
    inkHeight=0;inkTop=[];inkBottom=[];
    for(let frame=0;frame<8;frame++){
      let first=w,last=-1;
      for(let y=0;y<w;y++)for(let x=0;x<w;x++)if(data[(y*w*8+frame*w+x)*4+3]){
        first=Math.min(first,y);last=y;
      }
      inkHeight=Math.max(inkHeight,(last-first+1)/3);
      inkTop.push((first-ay)/3);
      inkBottom.push((last+1-ay)/3);
    }
  }
  const positions=NATIVE_MUZZLES[entry.id];
  const aimMuzzles=positions?.map(([x,y],i)=>{
    if(!data[(w*8*(dy+y)+i*w+dx+x)*4+3])throw new Error('Muzzle does not touch the authored silhouette: '+entry.id);
    return [x-Math.floor(c/2),y-entry.foot];
  });
  if(decorateFrame)for(const frame of frames)decorateFrame(data,w*8,frame,entry.group,entry.id);
  cv.width=cv.height=0;
  return {s:3,px:{w:w*8,h:w,data},preoutlined:true,frames,aimMuzzles,inkHeight,inkTop,inkBottom};
}

// The same authored pixels are used in Test Lab and in the product. Off-region
// boss sheets are decoded on demand; failures retain the existing sprite path.
export function createNativePixelGrid({decorateFrame=null}={}){
  const catalog=buildActorCatalog(NATIVE_ACTORS);
  const meta=new Map(catalog.all.map(x=>[x.name,x]));
  const decoded=new Map(),pending=new Map(),failed=new Set();
  const army={},foes={},bosses={},layout={};
  for(const r of catalog.all){
    layout[r.name]={cell:Math.ceil((r.cell+2)/3)*3,n:8,s:3};
    if(r.group==='soldier'||r.group==='vehicle')army[r.id]=r.name;
    else if(r.group==='enemy')foes[r.id]=r.name;
    else bosses['bboss:'+r.id]=r.name;
  }
  function request(name){
    if(!meta.has(name))return Promise.resolve(null);
    if(decoded.has(name))return Promise.resolve(name);
    if(failed.has(name))return Promise.resolve(null);
    let p=pending.get(name);
    if(!p){
      p=pixels(meta.get(name),decorateFrame).then(source=>{decoded.set(name,source);return name;})
        .catch(()=>{failed.add(name);return null;}).finally(()=>pending.delete(name));
      pending.set(name,p);
    }
    return p;
  }
  const ls=xs=>xs.map(x=>x.name);
  return {lazy:true,army,foes,bosses,layout,
    names:()=>[...meta.keys()],boot:()=>ls(catalog.boot),common:()=>ls(catalog.common),
    regionOf:name=>meta.get(name)?.region||'',byBiome:bid=>ls(catalog.byBiome[bid]||[]),
    get:name=>decoded.get(name)??null,load:names=>Promise.all(names.map(request)).then(x=>x.filter(Boolean)),
    get loaded(){return [...decoded.keys()]},get failed(){return [...failed]},
  };
}
