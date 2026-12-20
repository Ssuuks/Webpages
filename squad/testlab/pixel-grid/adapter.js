import {productImage} from '../../assets/product-image-art.generated.js';
// Native-pixel candidate sources for the HD3 product renderer. Explicit Lab opt-in only.
import {mkCanvas} from '../../assets/pix/atlas.js';
const at = n => new URL(n, import.meta.url);
export function pixelGridAssetUrl(row) {
  if (!/^[a-z0-9-]+-8x1\.png$/.test(row.file) || !['product','candidate'].includes(row.source)) {
    throw new TypeError('Invalid native review source: '+row.id);
  }
  if(row.source==='candidate')return at(row.file);
  return new URL(productImage('product.assets.pix.native-actors.'+row.file.slice(0,-4)),at('../../'));
}
const sheetKey = (x) => 'bg3_px_' + x.group.replaceAll('-','_') + '_' + x.id.replaceAll('-','_');

async function pixels(entry){
  const img = new Image();
  img.src = pixelGridAssetUrl(entry);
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
  cv.width=cv.height=0;
  return {s:3,px:{w:w*8,h:w,data},preoutlined:true,frames};
}
export async function loadPixelGrid(){
  const response=await fetch(at('index.json'));
  if(!response.ok)throw new Error('Native sprite manifest unavailable');
  const rows=await response.json();
  const sheets={}, army={}, foes={}, bosses={};
  const candidates={};
  // A common 1:1 artwork grid; the two held gait loops are available for atlas review,
  // not used in a regular battle even in this opt-in view.
  await Promise.all(rows.map(async row=>{
    const name=sheetKey(row), source=await pixels(row);
    candidates[row.id]={name,source,hold:row.hold};
    if(row.hold)return;
    sheets[name]=source;
    if(row.group==='soldier'||row.group==='vehicle')army[row.id]=name;
    else if(row.group==='enemy')foes[row.id]=name;
    else bosses['bboss:'+row.id]=name;
  }));
  return {sheets,army,foes,bosses,candidates};
}
