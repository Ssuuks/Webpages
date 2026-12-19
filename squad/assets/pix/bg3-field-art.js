// HD3 field skins: presentation only. Collision positions, HP, gate arithmetic and warnings remain render.js responsibilities.
const SPECS = [
  ['bg3-obstacles.png', 4, 2, ['wall','door','drum',null,'saw','rock','mine','shutter']],
  ['bg3-supplies.png', 4, 2, ['crate','reward_crate','cage','lucky',null,null,'rolling-drum','gate-rail']],
  ['bg3-gates.png', 3, 2, ['gate-good','gate-bad','gate-zero','gate-unit','gate-pumped','gate-flipped']],
  ['bg3-hazards.png', 2, 1, ['zone-fire','zone-poison']],
];
export const BG3_FIELD_FILENAMES = SPECS.map(([file])=>file);
// Portraits read at compact sizes as head + shoulders, not miniature full bodies.
// Values are normalized to the *front face*, avoiding the roof, floor and right wall.
const CAPTIVE_SLOTS=Object.freeze({medic:0,sniper:1,rocket:2,flame:3});
export function captiveFrontFrame(kind,x,y,w,h) {
  if(!Object.hasOwn(CAPTIVE_SLOTS,kind)||w<3||h<3)return null;
  const insetX=x+w*.08, insetY=y+h*.16, aw=w*.62, ah=h*.69;
  const size=Math.min(aw,ah), left=insetX+(aw-size)/2, top=insetY+(ah-size)/2;
  return {crop:[CAPTIVE_SLOTS[kind]*40,0,40,40],
    rect:[Math.round(left),Math.round(top),Math.max(1,Math.round(left+size)-Math.round(left)),Math.max(1,Math.round(top+size)-Math.round(top))]};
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
    img.src=new URL('../battle-art/env/'+file,import.meta.url).href;
  });
  loaded.set(file,result);
  return result;
}

export function createFieldArt(enabled,onLoad) {
  const skins=new Map(), drawn=new Set();
  let on=enabled;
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
  return {fill,sprite,setEnabled:value=>{on=enabled&&!!value;},has:key=>on&&skins.has(key),reset:()=>drawn.clear(),get info(){return {loaded:[...skins.keys()],drawn:[...drawn]};}};
}
