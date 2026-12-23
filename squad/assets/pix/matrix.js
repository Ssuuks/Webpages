// Decode a fixed-size, preoutlined palette matrix once into the existing HD atlas source.
export function matrixHDSource({size,height=size,scale,anchor,palette,frames,animation}){
  if(!Number.isInteger(size)||size<1||!Number.isInteger(scale)||scale<1||size%scale||!Number.isInteger(height)||height<1||height%scale||
     !Array.isArray(anchor)||anchor.length!==2||anchor.some((v,i)=>!Number.isInteger(v)||v<0||v>=(i?height:size)||v%scale)||
     !Array.isArray(frames)||!frames.length||!palette||typeof palette!=='object') throw new Error('matrix dimensions/anchor');
  const colors=new Map();
  for(const [key,hex] of Object.entries(palette)){
    if(key.length!==1||key==='.'||!/^#[0-9a-f]{6}$/i.test(hex))throw new Error('matrix palette');
    colors.set(key,[parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16),255]);
  }
  if(animation&&(animation.mode!=='advance-fire'||frames.length!==8||!Number.isFinite(animation.fps)||animation.fps<=0||
     (animation.phaseGroups!==3&&animation.phaseGroups!==4)||!Number.isInteger(animation.idle)||animation.idle<0||animation.idle>=frames.length))throw new Error('matrix animation');
  const w=size*frames.length,h=height,data=new Uint8ClampedArray(w*h*4);
  const rects=frames.map((rows,i)=>{
    if(!Array.isArray(rows)||rows.length!==height)throw new Error('matrix height');
    rows.forEach((row,y)=>{
      if(typeof row!=='string'||row.length!==size)throw new Error('matrix width');
      for(let x=0;x<size;x++){
        const key=row[x];if(key==='.')continue;
        const c=colors.get(key);if(!c)throw new Error('matrix unknown color '+key);
        data.set(c,(y*w+i*size+x)*4);
      }
    });
    return [i*size,0,size,height,...anchor];
  });
  return {s:scale,px:{w,h,data},frames:rects,preoutlined:true,animation:animation?{...animation}:null};
}

// The art stays 1:1. One pixel of transparent padding on each edge aligns
// the 64px authored cell and its (32,62) anchor to the renderer's 3x grid.
export const BG3_HERO_FORMAT = Object.freeze({
  id:'bg3-hero64', art:64, cell:66, scale:3, anchor:Object.freeze([33,63]),
});
/** 64칸 영웅 도트를 전투 화면이 쓰는 원본 모양으로 바꾼다. */
export function hero64MatrixSource({frames,palette}){
  if(!Array.isArray(frames)||!frames.length||!frames.every(rows=>Array.isArray(rows)&&rows.length===64&&rows.every(row=>typeof row==='string'&&row.length===64)))throw new Error('hero64 art dimensions');
  const empty='.'.repeat(66);
  const {id,cell:size,scale,anchor}=BG3_HERO_FORMAT;
  return {...matrixHDSource({size,scale,anchor,palette,frames:frames.map(rows=>[empty,...rows.map(row=>'.'+row+'.'),empty])}),format:id};
}
