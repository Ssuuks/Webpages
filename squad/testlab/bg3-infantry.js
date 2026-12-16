// BG3-02 pilot. New hand-authored integer pixel geometry, not an upscale of legacy art.
export const MASTER=64, FRAME=48, ENGINE=42, FRAMES=6;
const P={
 ink:'#2c2431', dark:'#493643', metal:['#362e3d','#514653','#716370','#a18b88','#d3b7a2'],
 helmet:['#302b3b','#403748','#58495c','#756370','#9c8184','#d2afa0'],
 khaki:['#69503d','#997448','#c69a62','#dfb67c','#f3d4a1'],
 bag:['#483239','#69483f','#8c5d48','#ad7959','#ce976e'],
 boot:['#322b39','#493f4c','#66555c','#89716d'],
 wood:['#4b3028','#784a31','#ad7448','#d49a60'],
 gold:['#8e592d','#d69b43','#ffda84','#fff1b4']
};
const rgba=c=>[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16),255];
const cache=new Map();
function color(c){if(!cache.has(c))cache.set(c,rgba(c));return cache.get(c);}
function frame(i){
 const data=new Uint8ClampedArray(MASTER*MASTER*4);
 function dot(x,y,c){if(x>=0&&y>=0&&x<MASTER&&y<MASTER)data.set(color(c),(y*MASTER+x)*4);}
 function rect(x,y,w,h,c){for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)dot(xx,yy,c);}
 function ell(cx,cy,rx,ry,ramp,edge=1){
  for(let y=Math.ceil(cy-ry);y<=cy+ry;y++)for(let x=Math.ceil(cx-rx);x<=cx+rx;x++){
   const dx=(x-cx)/rx,dy=(y-cy)/ry,q=dx*dx+dy*dy;
   if(q>1)continue;
   const inner=((x-cx)/Math.max(1,rx-edge))**2+((y-cy)/Math.max(1,ry-edge))**2;
   const light=Math.max(0,Math.min(.999, .62-dx*.23-dy*.30-q*.13));
   dot(x,y,inner>1?P.ink:ramp[Math.floor(light*ramp.length)]);
  }
 }
 function box(x,y,w,h,ramp,r=2){
  for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){
   if((xx<r||xx>=w-r)&&(yy<r||yy>=h-r)&&((Math.max(r-xx,xx-w+r+1,0))**2+(Math.max(r-yy,yy-h+r+1,0))**2>r*r))continue;
   const rim=xx===0||yy===0||xx===w-1||yy===h-1;
   const v=Math.max(0,Math.min(ramp.length-1,Math.floor((1-yy/h*.65-xx/w*.22)*ramp.length)));
   dot(x+xx,y+yy,rim?P.ink:ramp[v]);
  }
 }
 function poly(points,c){const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  for(let y=Math.min(...ys);y<=Math.max(...ys);y++)for(let x=Math.min(...xs);x<=Math.max(...xs);x++){
   let inside=false;for(let a=0,b=points.length-1;a<points.length;b=a++){
    const [ax,ay]=points[a],[bx,by]=points[b];
    if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
   }if(inside)dot(x,y,c);
  }
 }
 const bob=[1,0,1,0,1,2][i], left=[0,-6,-2,0,0,0][i],right=[-2,0,0,-6,0,0][i];
 // planted / passing feet, with a stable maximum baseline at y=59.
 for(const [x,step] of [[19,left],[32,right]]){
   box(x,42+bob,12,Math.max(7,12+step-bob),P.khaki,3);
   box(x-1,51+step,12,9,P.boot,3);
   rect(x+1,52+step,8,2,P.boot[2]);rect(x+1,57+step,8,1,P.boot[0]);
 }
 // Rifle silhouette, barrel, steel receiver and wood stock behind shoulder.
 box(48,5+bob,7,34,P.metal,2);
 box(47,5+bob,9,5,P.metal,2);
 rect(49,6+bob,4,1,P.metal[4]);rect(49,11+bob,2,12,P.metal[3]);
 box(46,24+bob,10,17,P.wood,2);
 rect(48,26+bob,2,9,P.wood[3]);rect(49,35+bob,5,2,P.wood[0]);
 // Torso and sleeves.
 ell(31,38+bob,16,13,P.khaki,1);
 ell(15,36+bob,5,8,P.khaki,1);ell(45,36+bob,5,8,P.khaki,1);
 ell(14,41+bob,4,4,P.khaki,1);ell(46,40+bob,4,4,P.khaki,1);
 rect(19,31+bob,4,13,P.dark);rect(39,31+bob,4,13,P.dark);
 // Main rucksack, flap, buckles, straps and separate rolled blanket.
 box(18,31+bob,26,16,P.bag,4);box(19,32+bob,21,11,P.bag,3);
 rect(21,33+bob,16,1,P.bag[4]);rect(21,41+bob,16,1,P.bag[0]);
 box(27,37+bob,7,7,P.gold,1);rect(29,39+bob,3,3,P.bag[0]);dot(30,39+bob,P.gold[3]);
 box(39,36+bob,7,10,P.bag,2);rect(41,38+bob,3,2,P.gold[2]);dot(42,41+bob,P.gold[1]);
 box(16,43+bob,30,7,P.bag,3);ell(43,46+bob,3,3,P.bag,1);
 rect(19,44+bob,17,1,P.bag[4]);rect(21,44+bob,2,5,P.bag[0]);rect(35,44+bob,2,5,P.bag[0]);
 // Rear helmet: broad rim, large shaded dome, warm upper-left reflection.
 ell(29,26+bob,21,9,P.helmet,1);
 ell(29,18+bob,20,16,P.helmet,1);
 // Curved rear brim, dark seam and warm reflective lower edge.
 poly([[9,24+bob],[12,27+bob],[18,30+bob],[29,31+bob],[39,30+bob],[47,26+bob],[49,28+bob],[47,31+bob],[39,34+bob],[29,35+bob],[18,34+bob],[12,31+bob]],P.ink);
 poly([[10,28+bob],[14,31+bob],[20,33+bob],[29,34+bob],[39,33+bob],[47,29+bob],[46,31+bob],[39,34+bob],[29,35+bob],[18,34+bob],[12,31+bob]],P.helmet[4]);
 // Discrete highlight clusters at the upper-left, no smooth gradients.
 poly([[13,14+bob],[15,9+bob],[19,6+bob],[25,5+bob],[23,8+bob],[19,9+bob],[16,12+bob],[15,16+bob]],P.helmet[4]);
 poly([[15,11+bob],[18,8+bob],[21,7+bob],[22,8+bob],[19,10+bob],[17,13+bob]],P.helmet[5]);
 // Star and rear identity plate.
 const star=[];for(let j=0;j<10;j++){const a=-Math.PI/2+j*Math.PI/5,r=j%2?3.4:7;star.push([Math.round(37+Math.cos(a)*r),Math.round(17+bob+Math.sin(a)*r)]);}
 poly(star,P.gold[2]);poly([[37,10+bob],[38,15+bob],[43,15+bob],[39,18+bob],[36,17+bob]],P.gold[3]);
 box(23,25+bob,12,5,P.gold,1);
 return data;
}
function resize(src,from,to){
 const out=new Uint8ClampedArray(to*to*4);
 for(let y=0;y<to;y++)for(let x=0;x<to;x++){
   const a=(Math.min(from-1,Math.floor((y+.5)*from/to))*from+Math.min(from-1,Math.floor((x+.5)*from/to)))*4;
   out.set(src.subarray(a,a+4),(y*to+x)*4);
 }return out;
}
export function infantryFrames(size=FRAME){
 if(![MASTER,FRAME,ENGINE].includes(size))throw new RangeError('BG3 infantry size');
 return Array.from({length:FRAMES},(_,i)=>size===MASTER?frame(i):resize(frame(i),MASTER,size));
}
export function infantrySource(){
 const w=ENGINE*FRAMES,h=ENGINE,data=new Uint8ClampedArray(w*h*4);
 infantryFrames(ENGINE).forEach((f,i)=>{for(let y=0;y<h;y++)data.set(f.subarray(y*h*4,(y+1)*h*4),(y*w+i*h)*4);});
 return {s:3,px:{w,h,data},frames:Array.from({length:FRAMES},(_,i)=>[i*ENGINE,0,ENGINE,ENGINE,21,39])};
}
// Existing muzzle events are unchanged; only the rendered gun-tip position is moved.
export const INFANTRY_MUZZLES=[[10,2],[10,2],[10,2],[10,2],[10,2],[10,3]];
