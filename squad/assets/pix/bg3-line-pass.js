/* Line art candidate for admitted HD3 sprites. Decorates decoded preview
 * frames only; the source PNG, footprint, weapon anchors and pose stay intact. */
const PRESET = {
  soldier:{base:24,color:67,inside:.12,outside:.70,budget:.049},
  vehicle:{base:29,color:72,inside:.085,outside:.77,budget:.029},
  enemy:{base:26,color:70,inside:.12,outside:.70,budget:.046},
  'boss-mid':{base:31,color:78,inside:.08,outside:.77,budget:.028},
  'boss-named':{base:32,color:80,inside:.075,outside:.79,budget:.025},
};
// Visual review: authored ink on these enemies already does the job.
// This is a Test Lab decision, not a product roster or gameplay rule.
const REFINED = new Set(['leap','mole','thief','firez']);
const SOFT = new Set(['ice','officer','marksman','mycelium','mid-mycelium','forest','forest-king','snow','snow-king']);
const d4=[[1,0],[-1,0],[0,1],[0,-1]];
const luma=(a,p)=>.22*a[p]+.70*a[p+1]+.08*a[p+2];
const range=(a,p,q)=>Math.max(Math.abs(a[p]-a[q]),Math.abs(a[p+1]-a[q+1]),Math.abs(a[p+2]-a[q+2]));
const edge=(a,p,q)=>[Math.abs(luma(a,p)-luma(a,q)),range(a,p,q)];

/** Pixel coordinates are isolated to the current frame, never sample another pose. */
export function inkRefinedFrame(data, stride, frame, group, id) {
  const spec=PRESET[group];
  const p=SOFT.has(id)&&spec?{...spec,inside:spec.inside*.65,outside:Math.min(.86,spec.outside+.09),budget:spec.budget*.55}:spec;
  if(!p||linePassFor(group,id)==='refined') return {inside:0,outside:0};
  const [left,top,w,h]=frame;
  const rgba=new Uint8ClampedArray(w*h*4);
  for(let y=0;y<h;y++){
    const src=((top+y)*stride+left)*4;
    rgba.set(data.subarray(src,src+w*4),y*w*4);
  }
  const ix=(x,y)=>(y*w+x)*4;
  const solid=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&rgba[ix(x,y)+3]===255;
  // True exterior only: enclosed holes remain authored negative space.
  const exterior=new Uint8Array(w*h), queue=[];
  function reveal(x,y) {
    if(x<0||y<0||x>=w||y>=h||rgba[ix(x,y)+3]||exterior[y*w+x])return;
    exterior[y*w+x]=1;queue.push([x,y]);
  }
  for(let x=0;x<w;x++){reveal(x,0);reveal(x,h-1);}
  for(let y=0;y<h;y++){reveal(0,y);reveal(w-1,y);}
  for(let i=0;i<queue.length;i++){
    const [x,y]=queue[i];for(const [dx,dy] of d4)reveal(x+dx,y+dy);
  }
  const out=data, dst=(x,y)=>((top+y)*stride+left+x)*4;
  const paint=(x,y,source,darkness)=>{
    const to=dst(x,y);
    for(let j=0;j<3;j++)out[to+j]=Math.round(rgba[source+j]*darkness+5);
    out[to+3]=255;
  };
  const marks=[], rimMarks=[];let count=0,outside=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const at=ix(x,y);
    if(!solid(x,y)){
      // Only the direct perimeter: no diagonal bridges across one-pixel gaps.
      const neighbors=d4.filter(([dx,dy])=>solid(x+dx,y+dy));
      if(neighbors.length!==1||!exterior[y*w+x])continue;
      const [nx,ny]=neighbors[0], sx=x+nx, sy=y+ny, rim=ix(sx,sy);
      const rimLight=luma(rgba,rim);
      // Never stack onto an existing dark rim. Require a contiguous edge;
      // tips and the little spaces between fingers, folds, and feet stay open.
      if(rimLight<66||!solid(sx+nx,sy+ny))continue;
      const inward=ix(sx+nx,sy+ny);
      if(luma(rgba,inward)-rimLight>=Math.max(14,rimLight*.2))continue;
      let along=0;
      for(const sign of [-1,1]){
        const ax=sx+ny*sign, ay=sy-nx*sign;
        if(solid(ax,ay)&&!solid(ax-nx,ay-ny)&&luma(rgba,ix(ax,ay))>=58)along++;
      }
      if(!along)continue;
      const [dx,dy]=neighbors.reduce((best,next)=>
        luma(rgba,ix(x+next[0],y+next[1]))<luma(rgba,ix(x+best[0],y+best[1]))?next:best);
      rimMarks.push({x,y,source:ix(x+dx,y+dy)});
      continue;
    }
    count++;
    // Leave silhouette-adjacent source highlights and letter/badge dots intact.
    if(!d4.every(([dx,dy])=>solid(x+dx,y+dy))||luma(rgba,at)<60)continue;
    let strongest=0;
    for(const [dx,dy] of d4){
      const q=ix(x+dx,y+dy), al=luma(rgba,at), ql=luma(rgba,q);
      if(al>ql)continue;  // draw on the shadow side of the authored seam
      // If the shadow already has a darker parallel seam, adding another
      // dark row simply makes the authored line look thicker.
      const back=ix(x-dx,y-dy), bl=luma(rgba,back);
      if(bl-al>12 || (bl-al>5&&ql-al>15))continue;
      const [contrast,chroma]=edge(rgba,at,q);
      if(contrast<p.base&&chroma<p.color)continue;
      let support=0;
      for(const offset of [-2,-1,1,2]){
        const xx=x-dy*offset, yy=y+dx*offset;
        if(!solid(xx,yy)||!solid(xx+dx,yy+dy))continue;
        const s=ix(xx,yy),t=ix(xx+dx,yy+dy);
        const [sl,sc]=edge(rgba,s,t);
        if(luma(rgba,s)<=luma(rgba,t)+2&&(sl>=p.base*.8||sc>=p.color*.85)&&range(rgba,at,s)<47) support++;
      }
      if(support>=3)strongest=Math.max(strongest,contrast+chroma*.35+support*9);
    }
    if(strongest)marks.push({x,y,at,value:strongest});
  }
  // Keep coherent strokes, not isolated dark specks when the frame moves.
  const byPixel=new Map(rimMarks.map(m=>[m.y*w+m.x,m]));
  const seen=new Set();
  for(const mark of rimMarks){
    if(seen.has(mark))continue;
    const cluster=[mark];seen.add(mark);
    for(let i=0;i<cluster.length;i++){
      const {x,y}=cluster[i];
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
        if(x+dx<0||x+dx>=w)continue;
        const near=byPixel.get((y+dy)*w+x+dx);
        if(near&&!seen.has(near)){seen.add(near);cluster.push(near);}
      }
    }
    if(cluster.length<3)continue;
    for(const m of cluster){paint(m.x,m.y,m.source,p.outside);outside++;}
  }
  marks.sort((a,b)=>b.value-a.value||a.at-b.at);
  const inside=Math.min(marks.length,Math.floor(count*p.budget));
  for(let i=0;i<inside;i++) {
    const m=marks[i];
    paint(m.x,m.y,m.at,1-p.inside);
  }
  return {inside,outside};
}

const PREVIOUS = {
  soldier:{base:18,color:56,inside:.18,outside:.43,budget:.12},
  vehicle:{base:23,color:60,inside:.17,outside:.46,budget:.10},
  enemy:{base:20,color:56,inside:.18,outside:.45,budget:.12},
  'boss-mid':{base:23,color:62,inside:.18,outside:.46,budget:.10},
  'boss-named':{base:23,color:62,inside:.18,outside:.46,budget:.10},
};
/** Pixel coordinates are isolated to the current frame, never sample another pose. */
export function inkPreviousFrame(data, stride, frame, group) {
  const p=PREVIOUS[group];
  if(!p) return {inside:0,outside:0};
  const [left,top,w,h]=frame;
  const rgba=new Uint8ClampedArray(w*h*4);
  for(let y=0;y<h;y++){
    const src=((top+y)*stride+left)*4;
    rgba.set(data.subarray(src,src+w*4),y*w*4);
  }
  const ix=(x,y)=>(y*w+x)*4;
  const solid=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&rgba[ix(x,y)+3]===255;
  const out=data, dst=(x,y)=>((top+y)*stride+left+x)*4;
  const paint=(x,y,source,darkness)=>{
    const to=dst(x,y);
    for(let j=0;j<3;j++)out[to+j]=Math.round(rgba[source+j]*darkness+5);
    out[to+3]=255;
  };
  const marks=[];let count=0,outside=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const at=ix(x,y);
    if(!solid(x,y)){
      // Only the direct perimeter: no diagonal bridges across one-pixel gaps.
      const neighbors=d4.filter(([dx,dy])=>solid(x+dx,y+dy));
      if(!neighbors.length)continue;
      const [dx,dy]=neighbors.reduce((best,next)=>
        luma(rgba,ix(x+next[0],y+next[1]))<luma(rgba,ix(x+best[0],y+best[1]))?next:best);
      paint(x,y,ix(x+dx,y+dy),p.outside);outside++;
      continue;
    }
    count++;
    // Leave silhouette-adjacent source highlights and letter/badge dots intact.
    if(!d4.every(([dx,dy])=>solid(x+dx,y+dy))||luma(rgba,at)<38)continue;
    let strongest=0;
    for(const [dx,dy] of d4){
      const q=ix(x+dx,y+dy), al=luma(rgba,at), ql=luma(rgba,q);
      if(al>ql)continue;  // draw on the shadow side of the authored seam
      const [contrast,chroma]=edge(rgba,at,q);
      if(contrast<p.base&&chroma<p.color)continue;
      let support=0;
      for(const offset of [-2,-1,1,2]){
        const xx=x-dy*offset, yy=y+dx*offset;
        if(!solid(xx,yy)||!solid(xx+dx,yy+dy))continue;
        const s=ix(xx,yy),t=ix(xx+dx,yy+dy);
        const [sl,sc]=edge(rgba,s,t);
        if(luma(rgba,s)<=luma(rgba,t)+2&&(sl>=p.base*.8||sc>=p.color*.85)&&range(rgba,at,s)<47) support++;
      }
      if(support>=2)strongest=Math.max(strongest,contrast+chroma*.35+support*9);
    }
    if(strongest)marks.push({x,y,at,value:strongest});
  }
  marks.sort((a,b)=>b.value-a.value||a.at-b.at);
  const inside=Math.min(marks.length,Math.floor(count*p.budget));
  for(let i=0;i<inside;i++) {
    const m=marks[i];
    paint(m.x,m.y,m.at,1-p.inside);
  }
  return {inside,outside};
}

export const linePassFor=(group,id)=>group==='boss-mid'&&id==='mid-mycelium'?'hand-retouched'
  : group==='enemy'&&REFINED.has(id)?'refined':'previous';

/** 도트 한 장에 그 그림에 맞는 외곽선 다듬기를 적용한다. */
export function inkNativeFrame(data,stride,frame,group,id) {
  const style=linePassFor(group,id);
  if(style==='hand-retouched')return {inside:0,outside:0}; // Never double-ink Mycelium.
  const pass=style==='refined'?inkRefinedFrame:inkPreviousFrame;
  return pass(data,stride,frame,group,id);
}
