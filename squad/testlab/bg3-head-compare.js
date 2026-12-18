// Lab-only rendering experiment. Edits only capped head pick regions in rear walk slots.
const pick={
  hero_nabi:{x:25,y:29,inside:(x,y)=>y>=7&&y<29&&x>=10&&x<=34-(y<14?1:0)},
  hero_bori:{x:24,y:28,inside:(x,y)=>y>=3&&y<28&&x>=9&&x<=38-(y>19?4:0)},
  hero_cat:{x:25,y:27,inside:(x,y)=>y>=3&&y<27&&x>=12&&x<=37-(y>16?2:0)},
};
export function enlargePilotHead(name,source) {
  const cell=pick[name];if(!cell || source.s!==3)return source;
  const rgba=new Uint8ClampedArray(source.px.data);
  const {w}=source.px;
  for(const [x0,y0,fw,fh] of source.frames.slice(0,8)){
    if(fw!==54||fh!==66)continue;
    const at=(x,y)=>((y0+y)*w+x0+x)*4;
    for(let y=1;y<cell.y;y++)for(let x=1;x<fw-1;x++){
      const sx=Math.round(cell.x+(x-cell.x)/1.08),sy=Math.round(cell.y+(y-cell.y)/1.08);
      if(cell.inside(sx,sy) && source.px.data[at(sx,sy)+3]!==0 &&
          (cell.inside(x,y)||source.px.data[at(x,y)+3]===0)){
        rgba.set(source.px.data.subarray(at(sx,sy),at(sx,sy)+4),at(x,y));
      }
    }
  }
  return {...source,px:{...source.px,data:rgba}};
}
