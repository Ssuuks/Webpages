// Decode a fixed-size, preoutlined palette matrix once into the existing HD atlas source.
export function matrixHDSource({size,scale,anchor,palette,frames,animation}){
  if(!Number.isInteger(size)||size<1||!Number.isInteger(scale)||scale<1||size%scale||
     !Array.isArray(anchor)||anchor.length!==2||anchor.some(v=>!Number.isInteger(v)||v<0||v>=size||v%scale)||
     !Array.isArray(frames)||!frames.length||!palette||typeof palette!=='object') throw new Error('matrix dimensions/anchor');
  const colors=new Map();
  for(const [key,hex] of Object.entries(palette)){
    if(key.length!==1||key==='.'||!/^#[0-9a-f]{6}$/i.test(hex))throw new Error('matrix palette');
    colors.set(key,[parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16),255]);
  }
  if(animation&&(animation.mode!=='advance-fire'||frames.length!==8||!Number.isFinite(animation.fps)||animation.fps<=0||
     !Number.isInteger(animation.idle)||animation.idle<0||animation.idle>=frames.length))throw new Error('matrix animation');
  const w=size*frames.length,h=size,data=new Uint8ClampedArray(w*h*4);
  const rects=frames.map((rows,i)=>{
    if(!Array.isArray(rows)||rows.length!==size)throw new Error('matrix height');
    rows.forEach((row,y)=>{
      if(typeof row!=='string'||row.length!==size)throw new Error('matrix width');
      for(let x=0;x<size;x++){
        const key=row[x];if(key==='.')continue;
        const c=colors.get(key);if(!c)throw new Error('matrix unknown color '+key);
        data.set(c,(y*w+i*size+x)*4);
      }
    });
    return [i*size,0,size,size,...anchor];
  });
  return {s:scale,px:{w,h,data},frames:rects,preoutlined:true,animation:animation?{...animation}:null};
}
// Stable per-unit phase; no RNG or battle state mutation.
export function advanceFireFrame(animation,stride,id,moving){
  if(!moving)return animation.idle;
  const phase=(Math.imul(id|0,0x9e3779b1)>>>0)&7;
  return ((Math.floor(stride*animation.fps)+phase)%8+8)%8;
}
