/* Line art candidate for admitted HD3 sprites. Decorates decoded preview
 * frames only; the source PNG, footprint, weapon anchors and pose stay intact. */
const PRESET = {
  soldier:{base:18,color:56,inside:.18,outside:.43,budget:.12},
  vehicle:{base:23,color:60,inside:.17,outside:.46,budget:.10},
  enemy:{base:20,color:56,inside:.18,outside:.45,budget:.12},
  'boss-mid':{base:23,color:62,inside:.18,outside:.46,budget:.10},
  'boss-named':{base:23,color:62,inside:.18,outside:.46,budget:.10},
};
const d4=[[1,0],[-1,0],[0,1],[0,-1]];
const luma=(a,p)=>.22*a[p]+.70*a[p+1]+.08*a[p+2];
const range=(a,p,q)=>Math.max(Math.abs(a[p]-a[q]),Math.abs(a[p+1]-a[q+1]),Math.abs(a[p+2]-a[q+2]));
const edge=(a,p,q)=>[Math.abs(luma(a,p)-luma(a,q)),range(a,p,q)];

/** Pixel coordinates are isolated to the current frame, never sample another pose. */
export function inkNativeFrame(data, stride, frame, group) {
  const p=PRESET[group];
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
