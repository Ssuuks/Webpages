'use strict';

const get = id => document.getElementById(id);
const canvas = get('preview');
const ctx = canvas.getContext('2d');
let serial = 0, shape = 'grid', phases = 3, battleCanvas, drag;
const sides = {ally:{count:8,x:.5,y:.73}, enemy:{count:8,x:.5,y:.27}};
function updateCount(id,n) {
  sides[id].count=n;
  get(id+'Count').value=n;
  get(id+'Value').textContent=n;
  for(const b of get(id+'Counts').children) b.setAttribute('aria-pressed',String(Number(b.textContent)===n));
}
for (const id of Object.keys(sides)) {
  get(id+'Count').oninput=event=>updateCount(id,Number(event.target.value));
}
const battle = get('battle');
battle.addEventListener('load', ()=>{
  const doc=battle.contentDocument, run=doc?.getElementById('run');
  if(!run)return;
  const start=()=>{
    if(run.disabled)return;
    observer.disconnect();
    run.click();
    battleCanvas=doc.getElementById('cv');
    canvas.dataset.battle='ready';
  };
  const observer=new MutationObserver(start);
  observer.observe(run,{attributes:true,attributeFilter:['disabled']});
  start();
});
battle.src="./index.html?hold=1&scenario=empty&troops=1&lowq=1";
canvas.onpointerdown=event=>{
  const r=canvas.getBoundingClientRect(), x=(event.clientX-r.left)/r.width, y=(event.clientY-r.top)/r.height;
  const entries=Object.entries(sides).filter(([,side])=>side.count>0);
  entries.sort(([,a],[,b])=>Math.hypot(x-a.x,y-a.y)-Math.hypot(x-b.x,y-b.y));
  const [id,side]=entries[0]??[];
  if(!side)return;
  drag={side,id:event.pointerId,dx:x-side.x,dy:y-side.y};
  get('side').value=id;
  canvas.setPointerCapture(event.pointerId);
};
canvas.onpointermove=event=>{
  if(drag?.id!==event.pointerId)return;
  const r=canvas.getBoundingClientRect();
  drag.side.x=Math.max(0, Math.min(1,(event.clientX-r.left)/r.width-drag.dx));
  drag.side.y=Math.max(0, Math.min(1,(event.clientY-r.top)/r.height-drag.dy));
};
canvas.onlostpointercapture=()=>{drag=null;};

function buttons(id, options, initial, update) {
  const group = get(id);
  for (const [value, label] of options) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.setAttribute('aria-pressed', String(value === initial));
    button.onclick = () => {
      update(value);
      for (const b of group.children) b.setAttribute('aria-pressed', String(b === button));
    };
    group.append(button);
  }
}
for(const id of Object.keys(sides)) buttons(id+'Counts',[0,1,10,50,100,200,205,500].map(n=>[n,String(n)]),8,n=>updateCount(id,n));
buttons('shapes', [['circle','원'], ['square','네모 테두리'], ['grid','격자'], ['free','자유'], ['radial','방사형']], shape, s => {shape = s;});
buttons('phases', [2, 3, 4].map(n => [n, String(n)]), phases, n => {phases = n;});
for (const id of ['zoom', 'spacing']) {
  get(id).oninput = () => { get(id + 'Value').textContent = get(id).value + '%'; };
}

async function load(file) {
  if (!file) return;
  const token = ++serial, side=sides[get('side').value];
  try {
    const magic = new Uint8Array(await file.slice(0,8).arrayBuffer());
    if (magic.join(',') !== '137,80,78,71,13,10,26,10') throw new Error('PNG 파일만 사용할 수 있어요.');
    const candidate = await createImageBitmap(file);
    if (token !== serial) { candidate.close(); return; }
    if (candidate.width < 8 || candidate.width % 8 !== 0) {
      candidate.close();
      throw new Error('가로가 8등분되는 8×1 PNG를 선택하세요.');
    }
    side.sheet?.close();
    side.sheet = candidate;
    get('status').textContent = `8프레임 · 한 칸 ${candidate.width / 8}×${candidate.height}px`;
  } catch (error) {
    if (token === serial) get('status').textContent = error.message;
  }
}
get('file').onchange = event => { void load(event.target.files[0]); event.target.value = ''; };
document.addEventListener('paste', event => {
  const png = Array.from(event.clipboardData?.items ?? []).find(item => item.kind === 'file' && item.type === 'image/png');
  if (png) { event.preventDefault(); void load(png.getAsFile()); }
});
if (navigator.clipboard?.read) {
  const button = get('paste');
  button.hidden = false;
  button.onclick = async () => {
    try {
      const items = await navigator.clipboard.read();
      const png = items.find(item => item.types.includes('image/png'));
      if (png) await load(await png.getType('image/png'));
      else get('status').textContent = '클립보드에 PNG가 없어요.';
    } catch {
      get('status').textContent = '붙여넣기 권한이 없어요. 파일 선택 또는 Ctrl+V를 사용하세요.';
    }
  };
}

function positions(count) {
  if (count === 1) return [{x:0,y:0,i:0}];
  const cols = Math.ceil(Math.sqrt(count));
  const rows = Math.ceil(count / cols);
  return Array.from({length:count}, (_,i) => {
    const t = i / count, a = t * Math.PI * 2, r = cols * .44;
    let x, y;
    if (shape === 'circle') [x,y] = [Math.cos(a)*r,Math.sin(a)*r];
    else if (shape === 'square') {
      const f=t*4, side=Math.floor(f), v=(f-side)*2-1;
      [x,y] = [[v,-1],[1,v],[-v,1],[-1,-v]][side].map(k=>k*r);
    } else if (shape === 'radial') {
      const a0 = (i%6)*Math.PI/3, d = (1+Math.floor(i/6))/Math.ceil(count/6)*r;
      [x,y] = [Math.cos(a0)*d,Math.sin(a0)*d];
    } else if (shape === 'free') {
      const d=Math.sqrt(t)*r, spiral=i*2.39996323;
      [x,y]=[Math.cos(spiral)*d,Math.sin(spiral)*d];
    } else {
      const row=Math.floor(i/cols);
      [x,y]=[i%cols-(Math.min(cols,count-row*cols)-1)/2,row-(rows-1)/2];
    }
    return {x,y,i};
  }).sort((a,b)=>a.y-b.y);
}

function draw(time) {
  const width=canvas.clientWidth,height=canvas.clientHeight,dpr=Math.min(devicePixelRatio||1,3);
  const w=Math.round(width*dpr),h=Math.round(height*dpr);
  if (canvas.width!==w || canvas.height!==h) {canvas.width=w;canvas.height=h;}
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,width,height);
  ctx.imageSmoothingEnabled=false;
  if(battleCanvas?.width && battleCanvas.height){
    const srcRatio=battleCanvas.width/battleCanvas.height, ratio=width/height;
    const sh=ratio>srcRatio ? battleCanvas.width/ratio : battleCanvas.height;
    const sw=ratio<srcRatio ? battleCanvas.height*ratio : battleCanvas.width;
    ctx.drawImage(battleCanvas,(battleCanvas.width-sw)/2,(battleCanvas.height-sh)/2,sw,sh,0,0,width,height);
  }
  for(const [id,side] of Object.entries(sides)) {
    const sheet=side.sheet??Object.values(sides).find(s=>s.sheet)?.sheet;
    if(!sheet || !side.count)continue;

    const sw=sheet.width/8,sh=sheet.height;
    const step=Number(get('spacing').value)/100;
    if(side.layout?.shape!==shape || side.layout?.count!==side.count){
      const points=positions(side.count);
      side.layout={shape,count:side.count,points,
        halfX:Math.max(...points.map(({x})=>Math.abs(x))),
        halfY:Math.max(...points.map(({y})=>Math.abs(y)))};
    }
    const {points,halfX,halfY}=side.layout;
    const extentX=1+2*step*halfX, extentY=1+2*step*halfY;
    const base=Math.min(1,(width-12)/(extentX*sw),(height*.48)/(extentY*sh));
    const scale=base*Number(get('zoom').value)/100;
    const dw=sw*scale,dh=sh*scale;
    for (const {x,y,i} of points) {
      const frame=(Math.floor(time/125)+Math.floor((i%phases)*8/phases))%8;
      ctx.drawImage(sheet,frame*sw,0,sw,sh,Math.round(width*side.x+x*dw*step-dw/2),Math.round(height*side.y+y*dh*step-dh/2),dw,dh);
    }
  }
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
