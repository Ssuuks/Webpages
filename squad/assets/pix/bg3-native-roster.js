// 전투에 나오는 인물 · 적 · 보스의 도트 시트를 불러오고 다듬는다.
import {productImage} from '../product-image-art.generated.js';
import {SPECIAL_ART} from './bg3-cage-heads.generated.js';
import {mkCanvas} from './atlas.js';
import {inkNativeFrame} from './bg3-line-pass.js';
/* Native actor asset roles. Candidate pixels are not a gameplay unlock. */
const MID_BIOME={
  'mid-lost-giant':'desert','mid-yeti':'snow','mid-demolition':'city',
  'mid-mycelium':'forest','mid-coal':'lava','mid-conductor':'park',
};
export const BIOMES=Object.freeze(['desert','snow','city','forest','lava','park']);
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

export const NATIVE_ACTORS = [{"id":"infantry","group":"soldier","file":"soldier-infantry-8x1.png","cell":64,"foot":62,"hold":false},{"id":"machine-gunner","group":"soldier","file":"soldier-machine-gunner-8x1.png","cell":64,"foot":62,"hold":false},...Object.values(SPECIAL_ART).map(({world})=>({...world,group:"soldier",hold:false})),{"id":"tank","group":"vehicle","file":"vehicle-tank-8x1.png","cell":94,"foot":92,"hold":false},{"id":"tractor","group":"vehicle","file":"vehicle-tractor-8x1.png","cell":76,"foot":74,"hold":false},{"id":"walker","group":"vehicle","file":"vehicle-walker-8x1.png","cell":94,"foot":92,"hold":false},{"id":"mid-coal","group":"boss-mid","file":"boss-mid-mid-coal-8x1.png","cell":94,"foot":92,"hold":false},{"id":"mid-conductor","group":"boss-mid","file":"boss-mid-mid-conductor-8x1.png","cell":94,"foot":92,"hold":false},{"id":"mid-demolition","group":"boss-mid","file":"boss-mid-mid-demolition-8x1.png","cell":94,"foot":92,"hold":false},{"id":"mid-lost-giant","group":"boss-mid","file":"boss-mid-mid-lost-giant-8x1.png","cell":94,"foot":92,"hold":false},{"id":"mid-mycelium","group":"boss-mid","file":"boss-mid-mid-mycelium-8x1.png","cell":94,"foot":92,"hold":false},{"id":"mid-yeti","group":"boss-mid","file":"boss-mid-mid-yeti-8x1.png","cell":94,"foot":92,"hold":false},{"id":"city","group":"boss-named","file":"boss-named-city-8x1.png","cell":106,"foot":104,"hold":false},{"id":"city-king","group":"boss-named","file":"boss-named-city-king-8x1.png","cell":118,"foot":116,"hold":false},{"id":"desert","group":"boss-named","file":"boss-named-desert-8x1.png","cell":106,"foot":104,"hold":false},{"id":"desert-king","group":"boss-named","file":"boss-named-desert-king-8x1.png","cell":118,"foot":116,"hold":false},{"id":"forest","group":"boss-named","file":"boss-named-forest-8x1.png","cell":106,"foot":104,"hold":false},{"id":"forest-king","group":"boss-named","file":"boss-named-forest-king-8x1.png","cell":118,"foot":116,"hold":false},{"id":"lava","group":"boss-named","file":"boss-named-lava-8x1.png","cell":106,"foot":104,"hold":false},{"id":"lava-king","group":"boss-named","file":"boss-named-lava-king-8x1.png","cell":118,"foot":116,"hold":false},{"id":"park","group":"boss-named","file":"boss-named-park-8x1.png","cell":106,"foot":104,"hold":false},{"id":"park-king","group":"boss-named","file":"boss-named-park-king-8x1.png","cell":118,"foot":116,"hold":false},{"id":"snow","group":"boss-named","file":"boss-named-snow-8x1.png","cell":106,"foot":104,"hold":false},{"id":"snow-king","group":"boss-named","file":"boss-named-snow-king-8x1.png","cell":118,"foot":116,"hold":false},{"id":"brute","group":"enemy","file":"enemy-brute-8x1.png","cell":76,"foot":74,"hold":false},{"id":"grunt","group":"enemy","file":"enemy-grunt-8x1.png","cell":64,"foot":62,"hold":false},{"id":"healer","group":"enemy","file":"enemy-healer-8x1.png","cell":64,"foot":62,"hold":false},{"id":"ice","group":"enemy","file":"enemy-ice-8x1.png","cell":64,"foot":62,"hold":false},{"id":"officer","group":"enemy","file":"enemy-officer-8x1.png","cell":64,"foot":62,"hold":false},{"id":"runner","group":"enemy","file":"enemy-runner-8x1.png","cell":64,"foot":62,"hold":false},{"id":"shield","group":"enemy","file":"enemy-shield-8x1.png","cell":64,"foot":62,"hold":false},{"id":"spit","group":"enemy","file":"enemy-spit-8x1.png","cell":64,"foot":62,"hold":false},{"id":"bomb","group":"enemy","file":"enemy-bomb-8x1.png","cell":76,"foot":74,"hold":false},{"id":"cannon","group":"enemy","file":"enemy-cannon-8x1.png","cell":64,"foot":62,"hold":false},{"id":"cart","group":"enemy","file":"enemy-cart-8x1.png","cell":64,"foot":62,"hold":false},{"id":"firez","group":"enemy","file":"enemy-firez-8x1.png","cell":64,"foot":62,"hold":false},{"id":"leap","group":"enemy","file":"enemy-leap-8x1.png","cell":64,"foot":62,"hold":false},{"id":"mole","group":"enemy","file":"enemy-mole-8x1.png","cell":76,"foot":74,"hold":false},{"id":"mycelium","group":"enemy","file":"enemy-mycelium-8x1.png","cell":64,"foot":62,"hold":false},{"id":"split","group":"enemy","file":"enemy-split-8x1.png","cell":76,"foot":74,"hold":false},{"id":"thief","group":"enemy","file":"enemy-thief-8x1.png","cell":64,"foot":62,"hold":false},{"id":"toxic","group":"enemy","file":"enemy-toxic-8x1.png","cell":64,"foot":62,"hold":false}];
// Walking-only atlases; attack and non-walk frames keep the original actor entries.
const NATIVE_FOE_WALKS = ['grunt','runner'].map(id => ({
  id:id+'-walk',group:'enemy',file:'enemy-'+id+'-walk-8x1.png',cell:64,foot:62,hold:false,
}));
// The look id is a presentation alias; sentry is recoloured at decode time, band has authored poses.
const NATIVE_FOE_LOOKS = [
  {id:'shield-ice',look:'sentry',group:'enemy',file:'enemy-shield-8x1.png',cell:64,foot:62,hold:false},
  {id:'band-walk',look:'band',group:'enemy',file:'enemy-band-walk-8x1.png',cell:64,foot:62,hold:false},
  {id:'band-drum',look:'band-drum',group:'enemy',file:'enemy-band-drum-8x1.png',cell:64,foot:62,hold:false},
];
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
// Runtime ice palette of the shipped shield zombie: the frozen soldiers 빙수 calls. Same pixels, no new sheet.
const ICE = [[22,28,58],[52,84,140],[108,160,214],[190,226,248],[245,252,255]];
function iceSentry(data) {
  for (let i=0;i<data.length;i+=4) {
    if (!data[i+3]) continue;
    const l=Math.min(1,Math.max(0,((data[i]*0.3+data[i+1]*0.59+data[i+2]*0.11)/255-0.08)*1.75))*4, k=Math.min(3,Math.floor(l)), f=l-k;
    for (let c=0;c<3;c++) data[i+c]=Math.round(ICE[k][c]*(1-f)+ICE[k+1][c]*f);
  }
}
async function pixels(entry,decorateFrame){
  const img = new Image();
  const src = productImage(`product.assets.pix.native-actors.${entry.file.slice(0,-4)}`);
  if (!src) throw new Error(`Missing product art registration: ${entry.file}`);
  img.src = new URL(src, new URL('../../', import.meta.url));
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
  if (entry.group==='enemy' && (entry.id==='grunt'||entry.id==='grunt-walk')) contrastGrunt(data);
  if (entry.id==='shield-ice') iceSentry(data);
  if (entry.group==='boss-mid' && entry.id==='mid-mycelium' && clearMyceliumMatte(data,w*8,c,dx,dy)) {
    finishMyceliumContour(data,w*8,c,dx,dy);
  }
  if (entry.group==='boss-named') tintKingCrest(data,w*8,c,dx,dy,entry.id);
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
export function createNativePixelGrid({decorateFrame=inkNativeFrame}={}){
  const catalog=buildActorCatalog(NATIVE_ACTORS);
  // Preserve the actor catalog: these are alternate poses, not new foe types.
  const walks=buildActorCatalog(NATIVE_FOE_WALKS).all;
  const looks=buildActorCatalog(NATIVE_FOE_LOOKS).all;
  const meta=new Map([...catalog.all,...walks,...looks].map(x=>[x.name,x]));
  const decoded=new Map(),pending=new Map(),failed=new Set();
  const army={},foes={},foeWalks={},foeLooks={},bosses={},layout={};
  for(const r of [...catalog.all,...walks,...looks]){
    layout[r.name]={cell:Math.ceil((r.cell+2)/3)*3,n:8,s:3};
    if(r.group==='soldier'||r.group==='vehicle')army[r.id]=r.name;
    else if(r.group==='enemy'){
      if(r.look)foeLooks[r.look]=r.name;
      else if(r.id.endsWith('-walk'))foeWalks[r.id.slice(0,-5)]=r.name;
      else foes[r.id]=r.name;
    }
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
  return {lazy:true,army,foes,foeWalks,foeLooks,bosses,layout,
    names:()=>ls(catalog.all),walks:()=>ls(walks),looks:()=>ls(looks),boot:()=>ls(catalog.boot),common:()=>ls(catalog.common),
    regionOf:name=>meta.get(name)?.region||'',byBiome:bid=>ls(catalog.byBiome[bid]||[]),
    get:name=>decoded.get(name)??null,load:names=>Promise.all(names.map(request)).then(x=>x.filter(Boolean)),
    get loaded(){return [...decoded.keys()]},get failed(){return [...failed]},
  };
}

// Opaque matte islands left inside the shipped 94px Mid Mycelium sheet.
// Each seed is from the reviewed pose cell, not a color key over the actor:
// the exact same light palette occurs in genuine highlights elsewhere.
const MYCELIUM_GAPS = [
  [[17,48,6],[32,50,47],[60,50,86],[23,61,16],[45,64,73]],
  [[33,48,64],[62,51,94],[33,55,5],[46,62,77]],
  [[20,44,6],[35,48,80],[62,51,45],[47,65,71]],
  [[32,50,67],[60,54,38],[46,66,60]],
  [[33,57,9],[55,61,6],[65,67,32],[45,70,110]],
  [[27,59,29],[60,63,50],[44,72,100]],
  [[32,54,77],[60,56,62],[47,68,105]],
  [[19,50,8],[33,51,46],[61,52,67],[30,65,14],[48,67,65]],
];
const MYCELIUM_MATTE = new Set([0xcbc2b5,0xdbd2c7,0xe4ded7,0xece4dd]);

export function clearMyceliumMatte(data, stride, cell, dx, dy) {
  if (cell!==94) return 0;
  const clear=[];
  for(let frame=0;frame<MYCELIUM_GAPS.length;frame++){
    const offset=frame*(stride/8)+dx;
    const seen=new Set();
    for(const [sx,sy,count] of MYCELIUM_GAPS[frame]){
      const pixels=[];
      const visit=(x,y)=>{
        if(x<0||y<0||x>=cell||y>=cell)return;
        const i=((dy+y)*stride+offset+x)*4;
        if(seen.has(i)||data[i+3]!==255||!MYCELIUM_MATTE.has((data[i]<<16)|(data[i+1]<<8)|data[i+2]))return;
        seen.add(i);pixels.push([x,y,i]);
      };
      visit(sx,sy);
      for(let j=0;j<pixels.length&&pixels.length<=count;j++){
        const [x,y]=pixels[j];
        visit(x-1,y);visit(x+1,y);visit(x,y-1);visit(x,y+1);
      }
      // A replaced sheet must not inherit an old matte correction.
      if(pixels.length!==count)return 0;
      for(const [,,i] of pixels)clear.push(i);
    }
  }
  for(const i of clear)data.fill(0,i,i+4);
  // Thin matte-colored fringe can sit just outside a reviewed gap. Run a
  // single pass over the lower silhouette; leave tiny interior highlights and
  // all colors outside this sheet’s exact matte palette untouched.
  const fringe=[];
  for(let frame=0;frame<8;frame++){
    const offset=frame*(stride/8)+dx;
    for(let y=43;y<cell-1;y++)for(let x=1;x<cell-1;x++){
      const i=((dy+y)*stride+offset+x)*4;
      if(data[i+3]!==255||!MYCELIUM_MATTE.has((data[i]<<16)|(data[i+1]<<8)|data[i+2]))continue;
      if([i-4,i+4,i-stride*4,i+stride*4].some(j=>data[j+3]===0))fringe.push(i);
    }
  }
  for(const i of fringe)data.fill(0,i,i+4);
  // The mixed edge tone is not pure matte. Keep its coverage and borrow
  // color from the nearest opaque detail rather than punching holes in limbs.
  const rim=[];
  for(let frame=0;frame<8;frame++){
    const left=frame*(stride/8)+dx;
    for(let y=16;y<cell-1;y++)for(let x=1;x<cell-1;x++){
      const i=((y+dy)*stride+left+x)*4;
      if(data[i+3]!==255||data[i]!==176||data[i+1]!==168||data[i+2]!==147)continue;
      const near=[i-4,i+4,i-stride*4,i+stride*4];
      if(!near.some(j=>!data[j+3]))continue;
      const inner=near.filter(j=>data[j+3]&&data[j+1]<166);
      if(inner.length)rim.push([i,...[0,1,2].map(k=>Math.round(inner.reduce((sum,j)=>sum+data[j+k],0)/inner.length))]);
    }
  }
  for(const [i,r,g,b] of rim)data.set([r,g,b],i);
  return clear.length+fringe.length;
}

// Retouch the existing pose after matte cleanup. Ink never extends its alpha.
export function finishMyceliumContour(data,stride,cell,dx,dy) {
  if(cell!==94)return null;
  const directions=[[1,0],[-1,0],[0,1],[0,-1]],stats=[];
  for(let frame=0;frame<8;frame++){
    const left=frame*(stride/8)+dx;
    const index=(x,y)=>((dy+y)*stride+left+x)*4;
    const solid=(x,y)=>x>=0&&x<cell&&y>=0&&y<cell&&data[index(x,y)+3]===255;
    const hits=(x,y)=>directions.reduce((n,[u,v])=>n+Number(solid(x+u,y+v)),0);
    const trim=[];
    for(let y=1;y<cell-1;y++)for(let x=1;x<cell-1;x++){
      if(!solid(x,y))continue;
      const i=index(x,y),[r,g,b]=data.subarray(i,i+3);
      const adjacent=hits(x,y);
      if(adjacent>=3)continue;
      let around=0;
      for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++)around+=Number(solid(x+u,y+v));
      if(adjacent===0&&around===1 || (y>=43&&b>=142&&r-b<=41&&around<=5))trim.push(i);
    }
    for(const i of trim)data.fill(0,i,i+4);
    const light=(x,y)=>{
      const i=index(x,y);return (54*data[i]+183*data[i+1]+19*data[i+2])/256;
    };
    const rim=[],seams=[];
    for(let y=1;y<cell-1;y++)for(let x=1;x<cell-1;x++){
      if(!solid(x,y))continue;
      const n=hits(x,y), l=light(x,y), i=index(x,y);
      if(n<4){
        // Ink the actual exposed face, not the transparent gaps around it.
        if(l>=80&&n>=2&&directions.some(([u,v])=>solid(x+u,y+v)&&hits(x+u,y+v)<4))
          rim.push(i);
        continue;
      }
      if(l<52||l>145)continue;
      let strongest=0;
      for(const [u,v] of directions){
        const difference=light(x+u,y+v)-l;
        if(difference<34||light(x-u,y-v)<l-14)continue;
        const agrees=sign=>{
          const ax=x-v*sign,ay=y+u*sign;
          return solid(ax,ay)&&hits(ax,ay)===4&&light(ax+u,ay+v)-light(ax,ay)>=27;
        };
        if(agrees(-1)&&agrees(1))strongest=Math.max(strongest,difference);
      }
      if(strongest)seams.push([i,strongest]);
    }
    seams.sort((a,b)=>b[1]-a[1]||a[0]-b[0]);
    const darken=(i,k)=>{for(let q=0;q<3;q++)data[i+q]=Math.round(data[i+q]*k);};
    for(const i of rim)darken(i,.60);
    const inside=Math.min(seams.length,60);
    for(let j=0;j<inside;j++)darken(seams[j][0],.76);
    stats.push({trim:trim.length,rim:rim.length,inside});
  }
  return stats;
}

// C01 true-boss head props only. Old and new palettes share the same alpha.
const KING_CREST_POLYGONS={
 desert:[[[54,30],[59,27],[65,27],[70,30],[69,32],[68,39],[55,39],[55,32]],[[70,28],[71,25],[74,24],[76,27],[76,30],[74,32],[71,31]]],
 city:[[[59,26],[60,23],[64,22],[67,23],[69,25],[69,31],[67,34],[59,34],[59,30]]],
 forest:[[[51,34],[56,29],[60,26],[65,26],[72,31],[75,32],[79,35],[77,39],[68,38],[65,35],[59,35],[55,38],[50,37]]],
 lava:[[[51,40],[55,32],[60,28],[64,27],[70,31],[73,37],[76,41],[70,42],[62,41],[54,42]]],
 park:[[[59,36],[60,30],[65,29],[68,25],[72,25],[74,28],[79,27],[81,31],[84,32],[84,37],[80,40],[80,43],[75,43],[69,41],[63,40]]],
 snow:[[[49,39],[50,33],[49,29],[55,31],[57,29],[58,24],[61,20],[64,23],[66,30],[68,33],[73,31],[73,36],[76,38],[71,41],[64,43],[59,43],[52,43]]],
};
function withinKingCrest(p,x,y){
 let hit=false;
 for(let i=0,j=p.length-1;i<p.length;j=i++){
  const [a,b]=p[i],[c,d]=p[j];
  if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)hit=!hit;
 }
 return hit;
}
// Translation of the authored head prop in the eight source poses (not camera motion).
const KING_CREST_POSE={
 desert:[[0,0],[-3,-2],[0,0],[0,-3],[0,15],[-2,6],[-2,7],[0,6]],
 city:[[0,0],[-2,0],[-1,0],[-2,0],[-2,0],[0,0],[0,0],[-2,0]],
 forest:[[0,0],[-2,0],[-3,0],[-3,0],[0,-6],[-2,-6],[-1,-6],[0,-6]],
 lava:[[0,0],[-1,0],[-2,1],[-1,-2],[-2,16],[-2,6],[-3,0],[-1,-1]],
 park:[[0,0],[-1,0],[-2,0],[-2,0],[-2,1],[-10,-5],[-7,16],[0,1]],
 snow:[[0,0],[6,0],[0,0],[-1,-1],[0,6],[0,2],[0,1],[-1,1]],
};
export function tintKingCrest(data,stride,cell,dx,dy,id){
 if(cell!==118||!id.endsWith('-king'))return 0;
 const name=id.slice(0,-5),shape=Object.hasOwn(KING_CREST_POLYGONS,name)?KING_CREST_POLYGONS[name]:null;
 if(!shape)return 0;
 let n=0;
 for(let f=0;f<8;f++){
  const [ox,oy]=KING_CREST_POSE[name][f];
  for(let y=19;y<55;y++)for(let x=47;x<86;x++){
   if(!shape.some(p=>withinKingCrest(p,x+.5,y+.5)))continue;
   const i=((dy+y+oy)*stride+f*(stride/8)+dx+x+ox)*4;
   if(data[i+3]!==255)continue;
   const r=data[i],g=data[i+1],b=data[i+2],l=.2126*r+.7152*g+.0722*b;
   if(l<39)continue;
   if(name==='forest'&&g-b>22)continue; // Gold caps and green moss.
   if(name==='lava'&&b<g-9)continue; // Brass pipes and metal rim.
   if(name==='park'&&g>100&&g-b>29&&r-g<95)continue; // Golden star on the flower.
   if(name==='snow'&&(r<g-14||b-r<17))continue; // Blue cloth below the crystal.
   if(name==='city'&&(r<111||r-g<14&&b-g<7))continue; // Antenna and dark roof, not the beacon.
   const v=Math.max(0,Math.min(1,(l-39)/188));
   data[i]=Math.round(52+124*v);
   data[i+1]=Math.round(19+78*v);
   data[i+2]=Math.round(87+147*v);
   n++;
  }
 }
 return n;
}
