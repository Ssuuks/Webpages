import { VD04 } from './vd04/layout.js';
const [W,H]=VD04.world;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const home=(stage)=>stage<3?{x:640,y:1060,z:1}:{x:1480,y:1710,z:1};
// Coordinates are VD04 source pixels; texture resolution is independent.
export function vdCamera(stage,width,height,state=home(stage)){
  if(!(width>0&&height>0))return null;
  let scale=stage<3?Math.max(width/900,height/1940):Math.max(Math.min(width/900,height/1600)*clamp(state.z,.2,2),width/W,height/H);
  scale=Math.max(scale,width/W,height/H);
  let a=width/scale/2,b=height/scale/2;
  const x=clamp(stage<3?640:state.x,a,W-a),y=clamp(stage===1?1060:state.y,b,H-b);
  return {x,y,z:stage<3?1:clamp(state.z,.2,2),scale,left:x-a,top:y-b,width,height};
}
const rootURL=new URL('./vd04/',import.meta.url);
const pagesFor=(stage)=>['base.webp',...new Set(VD04.stages[stage-1].map(([n])=>VD04.assets[n][0]))];
export function createVDMap(host,{onFrame=()=>{},onError=()=>{}}={}){
  const canvas=document.createElement('canvas');canvas.setAttribute('aria-label','고갯마을 지도');canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;touch-action:none;display:block;';host.append(canvas);
  const ctx=canvas.getContext('2d');let stage=1,state=home(1),camera=null,active=true,serial=0,drag=null,ready=false,disposed=false;
  let images=new Map(); const cache=new Map();
  function load(name){if(!cache.has(name)){const p=new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(new Error('VD04 asset unavailable: '+name));im.src=new URL(name,rootURL).href;});cache.set(name,p);p.catch(()=>cache.delete(name));}return cache.get(name);}
  function draw(){if(disposed||!active||!ready)return;const w=host.clientWidth,h=host.clientHeight;camera=vdCamera(stage,w,h,state);if(!camera)return;state=camera;const dpr=Math.min(2,window.devicePixelRatio||1),cw=Math.round(w*dpr),ch=Math.round(h*dpr);if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}ctx.setTransform(cw/w,0,0,ch/h,0,0);ctx.clearRect(0,0,w,h);const {left,top,scale}=camera;ctx.save();ctx.scale(scale,scale);ctx.translate(-left,-top);ctx.drawImage(images.get('base.webp'),0,0,W,H);
    const right=left+w/scale,bottom=top+h/scale;
    for(const [n,x,y,bw,bh] of VD04.stages[stage-1]){if(x+bw<=left||y+bh<=top||x>=right||y>=bottom)continue;const [page,sx,sy,sw,sh]=VD04.assets[n];ctx.drawImage(images.get(page),sx,sy,sw,sh,x,y,bw,bh);}ctx.restore();onFrame(camera);
  }
  async function setStage(n){if(!Number.isInteger(n)||n<1||n>4)throw new RangeError('VD04 stage');const token=++serial;ready=false;drag=null;stage=n;state=home(n);try{const names=pagesFor(n),loaded=await Promise.all(names.map(load));if(token!==serial||disposed)return false;images=new Map(names.map((name,i)=>[name,loaded[i]]));for(const name of cache.keys())if(!images.has(name))cache.delete(name);ready=true;draw();return true;}catch(e){if(token===serial&&!disposed)onError(e);return false;}}
  canvas.addEventListener('pointerdown',e=>{if(!camera||!ready||stage===1||drag||e.button!==0)return;canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,startX:camera.x,startY:camera.y,scale:camera.scale};});
  canvas.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;state={...state,x:drag.startX+(drag.x-e.clientX)/drag.scale,y:drag.startY+(drag.y-e.clientY)/drag.scale};draw();});
  const end=e=>{if(drag?.id===e.pointerId)drag=null;};for(const n of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(n,end);
  function zoom(factor){if(stage<3)return;state={...state,z:clamp(state.z*factor,.2,2)};draw();}
  canvas.addEventListener('wheel',e=>{if(stage<3)return;e.preventDefault();zoom(Math.exp(-e.deltaY*.001));},{passive:false});
  const ro=new ResizeObserver(draw);ro.observe(host);
  return {canvas,setStage,zoom,reset(){state=home(stage);draw();},setActive(on){active=!!on;if(active)draw();else drag=null;},get stage(){return stage;},get camera(){return camera&&{...camera};},get ready(){return ready;},dispose(){disposed=true;++serial;ro.disconnect();canvas.remove();cache.clear();images.clear();}};
}

// Product map: the caller supplies a read-only VD05 appearance stage.
// Existing facilities and action handlers remain authoritative; no save mutation here.
export function createVD04TownWorld({host,onOpen,onVisit}){
  host.style.overflow='hidden';const btns=new Map();let bubble=null,bubbleTimer=0,lastCamera=null,omitted=[],stage=0,active=false,loading=false,error=null;
  const positions=()=>({hq:[669,1287],camp:stage>=3?[2202,2321]:[381,1226]});
  const updateButtons=(c)=>{lastCamera=c;if(error)error.hidden=true;delete host.dataset.vd04Error;for(const [id,p] of Object.entries(positions())){const el=btns.get(id);if(!el)continue;el.style.left=((p[0]-c.left)*c.scale)+'px';el.style.top=((p[1]-c.top)*c.scale)+'px';el.style.visibility='visible';}};
  const map=createVDMap(host,{onFrame:updateButtons,onError(e){host.dataset.vd04Error='true';if(!error){error=document.createElement('p');error.textContent='마을 그림을 불러오지 못했습니다. 하단 메뉴를 이용해 주세요.';error.style.cssText='position:absolute;top:35%;left:10%;right:10%;color:white;background:#30233b;padding:12px;text-align:center';host.append(error);}error.hidden=false;console.error(e);}});
  map.setActive(false);map.canvas.style.display='none';
  const zoomControls=document.createElement('div');zoomControls.style.cssText='position:absolute;right:8px;top:8px;z-index:3;display:none;gap:4px';
  for(const [label,factor] of [['−',0.8],['+',1.25]]){const el=document.createElement('button');el.type='button';el.textContent=label;el.setAttribute('aria-label',factor>1?'지도 확대':'지도 축소');el.style.cssText='width:44px;height:44px;border-radius:8px;background:#29243bdf;color:#fff4d9;border:1px solid #f0d6a0';el.addEventListener('click',()=>map.zoom(factor));zoomControls.append(el);}host.append(zoomControls);
  function applyStage(next){
    if(next===stage&&(loading||map.ready||!next))return;
    stage=next;host.dataset.vd04Stage=String(stage);map.canvas.style.display=stage?'block':'none';zoomControls.style.display=stage>=3?'flex':'none';lastCamera=null;
    for(const el of btns.values())el.style.visibility='hidden';
    if(error)error.hidden=true;
    if(!stage){map.setActive(false);loading=false;return;}
    loading=true;const requested=stage;map.setStage(stage).then(()=>{if(stage===requested)loading=false;});map.setActive(active);
  }
  function setButtons(buildings){for(const b of buildings){const el=document.createElement('button');el.type='button';const title=document.createElement('span');title.textContent=b.id==='camp'?'훈련·정비':b.id==='hq'?'작전본부':b.name;const sub=document.createElement('span');sub.className='tw-sub';sub.style.display='none';const dot=document.createElement('span');dot.className='nudge';dot.hidden=true;el.append(title,sub,dot);btns.set(b.id,el);if(!positions()[b.id])continue;el.style.cssText='position:absolute;z-index:2;visibility:hidden;transform:translate(-50%,-35%);min-height:44px;padding:5px 9px;border-radius:9px;border:1px solid #f0d6a0;background:#29243bdf;color:#fff4d9;font:600 12px system-ui;white-space:nowrap';el.addEventListener('click',()=>onOpen(b.id==='camp'?{...b,only:''}:b));host.append(el);}if(lastCamera)updateButtons(lastCamera);}
  const api={buttons:btns,setButtons,setOverview(){map.reset();},focusVisitor(id){onVisit(id);},sayVisitor(id,text){if(!bubble){bubble=document.createElement('div');bubble.setAttribute('role','status');bubble.style.cssText='position:absolute;z-index:3;left:10%;right:10%;top:35%;padding:10px;border-radius:10px;color:white;background:#262039ed;white-space:pre-line;text-align:center;pointer-events:none';host.append(bubble);}bubble.textContent=text;bubble.hidden=false;clearTimeout(bubbleTimer);bubbleTimer=setTimeout(()=>{bubble.hidden=true;},5000);},update(s){applyStage(s.stage||0);omitted=Object.entries(s.placed||{}).flatMap(([k,v])=>Array.isArray(v)?v.map((_,i)=>k+':'+i):[]);host.dataset.vd04Phase=s.phase||'day';},setActive(on){active=!!on;map.setActive(active&&stage>0);if(active&&stage&&!map.ready&&!loading)applyStage(stage);if(!on&&bubble){bubble.hidden=true;clearTimeout(bubbleTimer);}},get artReady(){return map.ready;},get sceneReady(){return map.ready;},get decorations(){return {items:[],omitted:[...omitted]};},get defenseFacilities(){return {items:[],drawn:[],view:null};},get agents(){return [];},get camera(){return map.camera;}};
  if(typeof window!=='undefined')window.__townWorld=api;return api;
}
