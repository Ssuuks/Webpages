// 벽 · 상자 · 게이트 · 위험 지대의 도트 그림을 불러와 그린다(판정은 맡지 않음).
import {productImage} from '../product-image-art.generated.js';
// HD3 field skins: presentation only. Collision positions, HP, gate arithmetic and warnings remain render.js responsibilities.
const SPECS = [
  ['bg3-obstacles.png', 4, 2, ['wall','door','drum',null,'saw','rock','mine','shutter']],
  ['bg3-supplies.png', 4, 2, ['crate','reward_crate','cage','lucky',null,null,'rolling-drum','gate-rail']],
  ['bg3-gates.png', 3, 2, ['gate-good','gate-bad','gate-zero','gate-unit','gate-pumped','gate-flipped']],
  ['bg3-hazards.png', 2, 1, ['zone-fire','zone-poison']],
];
export const BG3_FIELD_FILENAMES = SPECS.map(([file])=>file);
// Round badge coordinates to canvas pixels; keep the role head above the outlined HP.
export function cageHeadBadge(cx, hpTop, iconW, iconH, cssPer, cssSize = 25) {
  const scale = cssSize / (Math.max(iconW, iconH) * cssPer);
  const w = Math.round(iconW * scale), h = Math.round(iconH * scale);
  const x = Math.round(cx - w / 2);
  // Two-dot outline and one-dot pointer leave a further two dots above hpTop.
  return {x, y: Math.floor(hpTop) - h - 5, w, h};
}
// Fits the full 40×64 front cell inside the cage's front plane, avoiding its right wall.
export function cageCaptiveRect(x,y,w,h) {
  if (w<3 || h<3) return null;
  const bodyH=Math.min(h*.82,w*.64*64/40), bodyW=bodyH*40/64;
  return [Math.round(x+w*.35-bodyW/2),Math.round(y+h*.90-bodyH),
    Math.max(1,Math.round(bodyW)),Math.max(1,Math.round(bodyH))];
}
const loaded = new Map();
// Bake once at atlas load: recolor only chroma, preserving shading, trim and alpha.
const GATE_RECOLORS = {
  'gate-good': ['gate-mul', [-0.35, 0.60, -0.24]],
  'gate-bad': ['gate-div', [0.44, 0.30, -0.76]],
};
function recolorGate(source, rect, target) {
  const [x,y,w,h]=rect, cv=document.createElement('canvas');cv.width=w;cv.height=h;
  const ctx=cv.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(source,x,y,w,h,0,0,w,h);
  const image=ctx.getImageData(0,0,w,h), p=image.data;
  for(let i=0;i<p.length;i+=4) {
    const r=p[i],g=p[i+1],b=p[i+2], spread=Math.max(r,g,b)-Math.min(r,g,b);
    const light=0.30*r+0.57*g+0.13*b;
    for(let c=0;c<3;c++)p[i+c]=light+spread*target[c];
  }
  ctx.putImageData(image,0,0);
  return {img:cv,rect:[0,0,w,h]};
}

// Find fully visible subject and keep small alpha edge pixels inside this one cell.
// A nearly opaque sheet or a neighboring subject reaching the cell edge is safer left as the old skin.
export function fieldAlphaBounds(data, stride, x0, y0, x1, y1) {
  let l=x1,t=y1,r=x0,b=y0,n=0, edge=0;
  for (let y=y0;y<y1;y++) for (let x=x0;x<x1;x++){
    if(data[(y*stride+x)*4+3]<112) continue;
    n++;
    if(x===x0||x===x1-1||y===y0||y===y1-1)edge++;
    if(x<l)l=x;if(x>=r)r=x+1;if(y<t)t=y;if(y>=b)b=y+1;
  }
  if(n<24 || n>0.88*(x1-x0)*(y1-y0) || edge>4)return null;
  l=Math.max(x0,l-1); t=Math.max(y0,t-1); r=Math.min(x1,r+1); b=Math.min(y1,b+1);
  return [l,t,r-l,b-t];
}

function getSheet(file,nx,ny,keys) {
  if(typeof Image!=='function'||typeof document==='undefined')return Promise.resolve([]);
  if(loaded.has(file))return loaded.get(file);
  const result=new Promise(resolve=>{
    const img=new Image(); img.decoding='async';
    img.onerror=()=>resolve([]);
    img.onload=()=>{
      try{
        const w=img.naturalWidth,h=img.naturalHeight;
        if(w<nx*8||h<ny*8||w*h>5e6){resolve([]);return;}
        const cv=document.createElement('canvas');cv.width=w;cv.height=h;
        const c=cv.getContext('2d',{willReadFrequently:true});
        c.drawImage(img,0,0);const data=c.getImageData(0,0,w,h).data;
        const records=keys.flatMap((key,i)=>{
          if(!key)return [];
          const x=i%nx,y=(i/nx)|0;
          const rect=fieldAlphaBounds(data,w,Math.floor(x*w/nx),Math.floor(y*h/ny),Math.floor((x+1)*w/nx),Math.floor((y+1)*h/ny));
          if(!rect)return [];
          const recolor=GATE_RECOLORS[key];
          return recolor ? [[key,{img,rect}],[recolor[0],recolorGate(img,rect,recolor[1])]] : [[key,{img,rect}]];
        });
        // Release the temporary decode surface. Keep only the one shared source image and crop records.
        cv.width=cv.height=1;
        resolve(records);
      }catch{resolve([]);}
    };
    const src=productImage(`product.assets.battle-art.env.${file.slice(0,-4)}`);
    if(!src){resolve([]);return;}
    img.src=new URL(src,new URL('../../',import.meta.url)).href;
  });
  loaded.set(file,result);
  return result;
}

// Pixel-art circular blade; the sharp swept tips and mismatched vent marks
// describe rotation even at phone scale. Cached once, never changes collision.
const SAW_CELL=48, SAW_POSES=16, SAW_TURN=Math.PI*2;
const SAW_COLORS=[
  [0,0,0,0],[39,36,44,255],[85,91,103,255],[166,178,190,255],
  [210,220,224,255],[121,132,145,255],[58,64,73,255],
  [232,195,127,255],[249,239,209,255],[101,107,115,255],
];
export function fieldSawPose(t,reduce=false){
  return reduce ? 0 : ((Math.floor(t*22)%SAW_POSES)+SAW_POSES)%SAW_POSES;
}
export function rasterFieldSaw(phase) {
  const rgba=new Uint8ClampedArray(SAW_CELL*SAW_CELL*4);
  const phaseAngle=phase*SAW_TURN/SAW_POSES;
  for(let y=0;y<SAW_CELL;y++)for(let x=0;x<SAW_CELL;x++){
    const dx=x+.5-SAW_CELL/2,dy=y+.5-SAW_CELL/2,rad=Math.hypot(dx,dy), a=Math.atan2(dy,dx)-phaseAngle;
    const angle=((a/SAW_TURN)%1+1)%1, az=angle*11, q=az%1, tooth=Math.floor(az);
    const edge=q<.20?17:q<.73?17+(q-.20)/.53*5.4:22.4-(q-.73)/.27*5.4;
    if(rad>edge)continue;
    let color=rad>edge-1.04 ? 1 : rad>16 ? (q>.53?4:3) : rad>14.6 ? 5 : rad>7.8 ? 3 : 2;
    // Off-center dark vents and a small brass wear mark rotate with the disc.
    if(rad>8.9&&rad<13.7&&((angle>.05&&angle<.16)||(angle>.43&&angle<.50)||(angle>.73&&angle<.81&&rad<12.1)))color=6;
    if(tooth===2&&rad>14.1&&rad<17&&q>.27&&q<.70)color=7;
    // Center bolt stays in place; upper-left highlight is light, not motion.
    if(rad<6.6)color=rad<3.5?(dx+dy<-.9?8:9):dx+dy<0?4:2;
    rgba.set(SAW_COLORS[color],(y*SAW_CELL+x)*4);
  }
  return rgba;
}
let sawStrip;
function fieldSawStrip(){
  if(sawStrip)return sawStrip;
  if(typeof document==='undefined')return null;
  const cv=document.createElement('canvas');
  cv.width=SAW_CELL*SAW_POSES;cv.height=SAW_CELL;
  const ctx=cv.getContext('2d');
  if(!ctx)return null;
  for(let pose=0;pose<SAW_POSES;pose++){
    const frame=ctx.createImageData(SAW_CELL,SAW_CELL);
    frame.data.set(rasterFieldSaw(pose));
    ctx.putImageData(frame,pose*SAW_CELL,0);
  }
  return sawStrip=cv;
}

// One authored beveled blade. Bake its rotations once, keep the raised axle
// stationary, and paint one cached cell using the existing timing and anchor.
export const FIELD_SAW_ART = 'bg3-saw-beveled.png';
const MODEL_CELL = 64;
let modeledSaw;
function getModeledSaw() {
  if(typeof Image!=='function'||typeof document==='undefined') return Promise.resolve(null);
  return modeledSaw ??= (async()=>{
    const img=new Image();
    const imagePath=productImage('product.assets.battle-art.env.bg3-saw-beveled');
    if(!imagePath)return null;
    img.src=new URL(imagePath,new URL('../../',import.meta.url)).href;
    await img.decode();
    if(img.naturalWidth!==128||img.naturalHeight!==128) return null;
    const c=MODEL_CELL, src=c*1.17, cx=605/1254*src, cy=621/1254*src;
    const cv=document.createElement('canvas');
    cv.width=c*SAW_POSES;cv.height=c;
    const ctx=cv.getContext('2d');
    if(!ctx) return null;
    for(let i=0;i<SAW_POSES;i++){
      const x=c*(i+.5),y=c/2;
      ctx.save();ctx.translate(x,y);ctx.rotate(i*SAW_TURN/SAW_POSES);
      ctx.drawImage(img,-cx,-cy,src,src);
      // A small off-centre wear mark makes the beveled blade rotation readable.
      ctx.fillStyle='#3A3540';ctx.fillRect(c*.23,-c*.045,c*.12,c*.085);
      ctx.fillStyle='#E8C37F';ctx.fillRect(c*.28,-c*.035,c*.065,c*.055);
      ctx.restore();
      // Fixed hub maintains direction of its bevel lighting throughout a spin.
      ctx.save();ctx.beginPath();ctx.arc(x,y,c*.17,0,SAW_TURN);ctx.clip();
      ctx.drawImage(img,x-cx,y-cy,src,src);ctx.restore();
    }
    return cv;
  })().catch(()=>null);
}

/** 벽 · 상자 · 게이트 같은 길 위 물건의 그림을 불러와 그리는 도구를 만든다. */
export function createFieldArt(enabled,onLoad) {
  const skins=new Map(), drawn=new Set();
  let on=enabled, sawModel=null;
  if(enabled) getModeledSaw().then(cv=>{if(cv){sawModel=cv;onLoad?.();}});
  if(enabled)for(const spec of SPECS) getSheet(...spec).then(entries=>{
    for(const [key,rec] of entries){
      skins.set(key,rec);
      if(key==='rolling-drum')skins.set('roll',rec); // Same rolling metal shell; outcome is not an art property.
    }
    if(entries.length)onLoad?.();
  });
  function fill(ctx,key,x,y,w,h){
    const s=skins.get(key);if(!on||!s||!(w>0&&h>0))return false;
    ctx.drawImage(s.img,...s.rect,x,y,w,h);drawn.add(key);return true;
  }
  function sprite(ctx,key,x,y,maxW,maxH,white=false,rotate=0){
    const s=skins.get(key);if(!on||!s||!(maxW>0&&maxH>0))return null;
    const sw=s.rect[2],sh=s.rect[3],fit=Math.min(maxW/sw,maxH/sh),w=Math.max(1,sw*fit),h=Math.max(1,sh*fit);
    if(white||rotate){
      ctx.save();
      if(white)ctx.filter='brightness(1.9)';
      if(rotate){ctx.translate(x,y-h*0.5);ctx.rotate(rotate);ctx.drawImage(s.img,...s.rect,-w*0.5,-h*0.5,w,h);}
      else ctx.drawImage(s.img,...s.rect,x-w*0.5,y-h,w,h);
      ctx.restore();
    }else ctx.drawImage(s.img,...s.rect,x-w*0.5,y-h,w,h);
    drawn.add(key);
    return { w,h,ax:w/2,ay:h };
  }
  function saw(ctx,x,y,size,time,reduce){
    if(!on||!(size>0))return false;
    const img=sawModel||fieldSawStrip();
    if(!img)return false;
    const cell=sawModel?MODEL_CELL:SAW_CELL;
    ctx.drawImage(img,fieldSawPose(time,reduce)*cell,0,cell,cell,x-size/2,y-size,size,size);
    drawn.add('saw');return true;
  }
  return {fill,sprite,saw,setEnabled:value=>{on=enabled&&!!value;},has:key=>on&&skins.has(key),reset:()=>drawn.clear(),get info(){return {loaded:[...skins.keys()],drawn:[...drawn]};}};
}
