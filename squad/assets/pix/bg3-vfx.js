/* BG3 common VFX visual-only primitives. Coordinates are logical pixels; p is normalized age.
 * Does not own simulation, damage, projectile movement, scheduling or RNG. */
const DEFAULT_COLORS={ink:'#24221e',white:'#fff9d5',yellow:'#ffdc68',orange:'#f59a37',red:'#d34b29',rust:'#923c2a',smoke:'#77756a',dark:'#44463e',green:'#84e28d',cyan:'#9ce6f2'};
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const rand=n=>{const v=Math.sin(n*91.173+17.23)*43758.5453;return v-Math.floor(v)};
const defs={
 pistol:['권총탄','투사체',.45],rifle:['소총탄','투사체',.38],heavy:['중기관총탄','투사체',.4],pellet:['샷건 화염구','투사체',.60],sniper:['저격 예광탄','투사체',.22],rocket:['로켓','투사체',.8],grenade:['유탄','투사체',.75],shell:['전차·박격포탄','투사체',.65],
 bolt:['석궁 볼트','투사체',.38],impactBolt:['충격탄','투사체',.38],roots:['가시 뿌리','지속',.48],trapRing:['침식 트랩','지속',.4],
 muzzle:['총구 폭발','발사',.105],shotgunFlash:['샷건 발사 폭발','발사',.16],heavyFlash:['중화기 발사 폭발','발사',.15],casing:['탄피 배출','발사',.55],thrust:['추진 화염','발사',.15],smoke:['추진·잔류 연기','발사',.8],
 hit:['일반 피격','피격',.18],armorHit:['장갑 피격','피격',.25],heavyHit:['중화기 피격','피격',.3],dustHit:['지형 피격','피격',.5],snipeHit:['저격 관통','피격',.30],bossImpact:['보스 피격','피격',.26],explosion:['폭발','피격',.75],death:['적 사망 먼지','피격',.6],shockwave:['충격파','피격',.42],
 flame:['화염 분사','지속',.7],fireArea:['화염 지대','지속',1.5],poison:['독성 구름','지속',1.5],electric:['전격','지속',.28],frost:['냉기','지속',.55],
 heal:['회복','지원',.8],buff:['강화','지원',.7],shield:['보호막','지원',1],reinforce:['증원','지원',.65],execute:['처형 발동','지원',.35]
};
// Semantic overrides, not a canvas tint. Smoke, casing, dust and metal keep their material palette.
const hex=c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c)?c:null;
const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
function colorOptions(opt){return {color:hex(opt.color),coreColor:hex(opt.coreColor),trailColor:hex(opt.trailColor)};}
function semanticColors(opt){
  const {color,coreColor,trailColor}=colorOptions(opt);
  if(!color&&!coreColor&&!trailColor)return DEFAULT_COLORS;
  const trail=trailColor??(color?mix(color,'#171717',.33):null);
  return {...DEFAULT_COLORS,white:coreColor??DEFAULT_COLORS.white,yellow:color??DEFAULT_COLORS.yellow,
    green:color??DEFAULT_COLORS.green,cyan:color??DEFAULT_COLORS.cyan,
    orange:trail??DEFAULT_COLORS.orange,red:trail??DEFAULT_COLORS.red,
    rust:trail?mix(trail,'#171717',.33):DEFAULT_COLORS.rust};
}
function tintRamp(base,opt){
  const {color,coreColor,trailColor}=colorOptions(opt);
  if(!color&&!coreColor&&!trailColor)return base;
  const main=color??base[Math.round((base.length-1)*.60)];
  const dark=trailColor??(color?mix(color,'#171717',.60):base[0]);
  const core=coreColor??base.at(-1);
  return base.map((c,i)=>{const t=i/(base.length-1);return t<=.6?mix(dark,main,t/.6):mix(main,core,(t-.6)/.4);});
}
/** 효과가 이어지는 시간(초). */
function effectDuration(key,opt={}){return Number.isFinite(opt.duration)&&opt.duration>0?opt.duration:defs[key]?.[2]??0;}
/* Muzzle-flash shape cache (performance only). The non-tank flash body and embers depend only on
 * (key, phase, seed, palette), not on continuous age, so the per-pixel lobe search runs once per shape and
 * later frames replay the very same fillRect calls (same integers, colours and order) under the live transform.
 * Continuous parts (residual puffs, rotation, position, alpha) are still drawn every frame. */
const FLASH_SHAPES=new Map(), FLASH_SHAPES_MAX=384;
function flashShape(id,pal,build){
  let e=FLASH_SHAPES.get(id);
  if(e){FLASH_SHAPES.delete(id);FLASH_SHAPES.set(id,e);return e;}
  const xy=[],ci=[];let ok=true;
  build((x,y,w,h,c)=>{const i=pal.indexOf(c);if(i<0)ok=false;xy.push(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));ci.push(i);});
  if(!ok)return null;
  e={xy:Int16Array.from(xy),ci:Uint8Array.from(ci)};
  if(FLASH_SHAPES.size>=FLASH_SHAPES_MAX)FLASH_SHAPES.delete(FLASH_SHAPES.keys().next().value);
  FLASH_SHAPES.set(id,e);
  return e;
}
function replayShape(g,e,pal){const {xy,ci}=e;let last=-1;for(let i=0,j=0;j<ci.length;i+=4,j++){const c=ci[j];if(c!==last){g.fillStyle=pal[c];last=c;}g.fillRect(xy[i],xy[i+1],xy[i+2],xy[i+3]);}}
/** 이름으로 고른 효과의 한 순간(p는 0~1)을 그린다. */
function draw(g,key,x,y,p=0,opt={}){if(!defs[key]||p<0||p>1)return;const C=semanticColors(opt);let k=opt.scale??1,seed=opt.seed??0;g.save();g.translate(Math.round(x+(opt.offsetX??0)),Math.round(y+(opt.offsetY??0)));g.rotate(opt.angle??0);g.scale(k,k);g.globalAlpha*=opt.alpha??1;
let sink=null;
const rect=(x,y,w,h,c)=>{if(sink){sink(x,y,w,h,c);return;}g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)))};
const poly=(points,c)=>{g.fillStyle=c;g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(Math.round(x),Math.round(y)):g.moveTo(Math.round(x),Math.round(y)));g.closePath();g.fill()};
// scanline disks keep the stepped pixel silhouette at native resolution
const disk=(x,y,r,c,sy=1)=>{r=Math.max(1,Math.round(r));for(let j=-r;j<=r;j++){let w=Math.floor(Math.sqrt(r*r-j*j));rect(x-w,y+j*sy,2*w+1,Math.max(1,sy),c)}};
const line=(x1,y1,x2,y2,c,w=1)=>{let d=Math.max(1,Math.ceil(Math.hypot(x2-x1,y2-y1)));for(let i=0;i<=d;i++)rect(x1+(x2-x1)*i/d-w/2,y1+(y2-y1)*i/d-w/2,w,w,c)};
const ring=(r,c,sy=.55,w=1)=>{for(let j=0;j<64;j++){let a=j*Math.PI/32;rect(Math.cos(a)*r-w/2,Math.sin(a)*r*sy-w/2,w,w,c)}};
const plus=(x,y,c,s=1)=>{rect(x-s,y-3*s,2*s+1,6*s+1,c);rect(x-3*s,y-s,6*s+1,2*s+1,c)};
const star=(x,y,r,c,inner=.25,spikes=7)=>{let pts=[];for(let i=0;i<spikes*2;i++){let a=i*Math.PI/spikes-.8,rr=i%2?r*inner:r*(.8+.2*rand(i+seed));pts.push([x+Math.cos(a)*rr,y+Math.sin(a)*rr])}poly(pts,c)};
const sparks=(n,R,c,w=1,fall=0)=>{for(let i=0;i<n;i++){let a=rand(i+seed)*6.283,rr=R*(.4+.6*rand(i*3+seed+3)),xx=Math.cos(a)*rr*p,yy=Math.sin(a)*rr*p+fall*p*p;line(xx,yy,xx-Math.cos(a)*(2+3*(1-p)),yy-Math.sin(a)*(2+3*(1-p)),c,w)}};
const bullet=(w,l,body=C.yellow,tail=C.orange)=>{poly([[-w/2,-l/2+2],[0,-l/2-1],[w/2,-l/2+2],[w/2,l/2],[-w/2,l/2]],C.ink);rect(-w/2+1,-l/2+2,w-2,l-2,tail);rect(-w/2+1,-l/2+1,w-2,Math.max(2,l*.55),body);rect(-1,-l/2+1,Math.max(1,w-3),Math.max(1,l*.25),C.white)};
const fire=(x,y,r,age)=>{disk(x,y,r+1,age<.65?C.rust:C.dark,.8);disk(x,y,r,age<.4?C.red:age<.7?C.orange:C.smoke,.8);if(age<.75){disk(x-1,y-1,r*.75,age<.35?C.yellow:C.orange,.8);disk(x-1,y-2,r*.4,age<.4?C.white:C.yellow,.8)}};
const puff=(x,y,r,age)=>{disk(x,y,r+1,C.dark,.75);disk(x,y,r,age<.45?'#9c9a87':C.smoke,.75);disk(x-1,y-2,r*.55,age<.45?'#c1bb9d':'#8e8b79',.7)};
switch(key){
case'pistol':rect(-1,-1,2,2,C.yellow);rect(0,-1,1,1,C.white);break;
case'rifle':rect(-1,-1,3,3,C.yellow);rect(-1,-1,2,2,C.white);break;
case'bolt':line(0,-8,0,8,'#ad7749',2);poly([[-3,-4],[0,-9],[3,-4]],'#ddd0a5');rect(-2,4,4,3,'#826e56');break;
case'impactBolt':rect(-2,-3,4,7,'#784bb1');rect(-1,-4,2,5,'#fff1bd');rect(0,4,1,5,'#e89cff');break;
case'roots':for(let i=-2;i<=2;i++){const x=i*6,h=Math.max(1,Math.sin(p*Math.PI)*(15-Math.abs(i)*3));line(x,4,x+i*2,-h,'#565a2b',2);poly([[x+i*2-3,-h+3],[x+i*2,-h-4],[x+i*2+2,-h+2]],'#a6b75c');}break;
case'trapRing':{const r=19-p*12;ring(r,'#554271',.55,1);ring(r-3,'#a989dc',.55,1);
 for(let i=0;i<6;i++){const a=i*Math.PI/3+seed;line(Math.cos(a)*r,Math.sin(a)*r*.55,Math.cos(a)*(r-5),Math.sin(a)*(r-5)*.55,'#c4acdb',1);}break;}
case'heavy':{ // Arcade tracer: bright rounded head, perfectly straight tail.
  const L=opt.length??24, w=opt.width??5;
  const palette=tintRamp(['#9c451f','#d06d2c','#f39d42','#ffd06c','#fff0b7','#fffce6'],opt);
  for(let yy=-3;yy<=L;yy++){
    let half=yy<0?Math.max(0,w/2-(Math.abs(yy)-1)*.65):yy<6?w/2:Math.max(.15,w/2*(1-(yy-6)/(L-5)));
    for(let xx=-Math.floor(half);xx<=Math.floor(half);xx++){
      let edge=Math.abs(xx)/Math.max(half,1),heat=yy<6?5:Math.max(0,4-Math.floor((yy-6)*4/(L-5)));
      let index=Math.max(0,Math.min(5,heat-(edge>.82?2:edge>.52?1:0)));
      rect(xx,yy,1,1,palette[index]);
    }
  }
  break;
}
case'pellet':{ // Upward blast. Narrow root at (0,0), rounded broad leading cap toward -Y.
  const a=clamp(p), hot=tintRamp(['#96341b','#ce551c','#f58c23','#ffc248','#ffe783','#fff4b9','#fffde9'],opt);
  const ash=['#34342d','#4b493d','#646152','#817d69','#a19a81','#c2b89a'];
  const grow=Math.min(1,a/.19), fade=clamp((a-.35)/.31), L=(8+47*Math.sin(grow*Math.PI/2))*(1-.12*fade), W=(4+18*grow)*(1+.10*fade);
  // Dense turbulent smoke, left and right of the muzzle and behind the hot front.
  if(a>.07){let age=clamp((a-.07)/.93);for(let j=0;j<12;j++){
    let side=j%2?1:-1, v=rand(j+seed+12), xx=side*(2+age*(8+v*13))+Math.sin(age*6+j)*1.7, yy=-4-age*(8+rand(j+32)*19), r=2+age*(3+rand(j+seed+25)*5);
    for(let dy=-Math.ceil(r);dy<=r;dy++)for(let dx=-Math.ceil(r);dx<=r;dx++){
      let d=Math.hypot(dx,dy*1.12)/r,n=rand((dx+31)*13+(dy+31)*67+j*411+seed);
      if(d>1||n<Math.max(0,(age-.62)*2.5)+(d>.82?.1:0))continue;
      rect(xx+dx,yy+dy,1,1,ash[Math.max(0,Math.min(5,Math.floor(4.7*(1-d)+n*1.4-age)))]);
    }
  }}
  if(a<.67){
    for(let yy=0;yy<=L;yy++){
      let u=yy/L, half=W*Math.pow(u,.82)*Math.sqrt(Math.max(0,1-Math.pow(u,6)))*1.24+Math.max(0,1-u*4)*1.5;
      let sway=Math.sin(u*5+a*12+seed)*1.4*u;
      for(let xx=-Math.ceil(half+1);xx<=half+1;xx++){
        let n=rand((xx+80)*19+(yy+80)*47+seed*17), edge=Math.abs(xx)/Math.max(.55,half);
        if(edge>1.02+n*.16||n<fade*.7*(.22+.78*edge))continue;
        let rim=Math.max(edge,Math.pow(u,10));let idx=Math.max(0,Math.min(6,Math.floor(7.8-rim*6.6+(n-.5)*1.7-fade*3.6)));
        rect(sway+xx,-yy,1,1,hot[idx]);
      }
    }
    for(let i=0;i<24;i++){let u=.38+.62*rand(i*7+seed),side=i%2?1:-1,x=side*W*(.75+rand(i*11+seed+91)*.45),y=-L*u;if(rand(i+seed+74)>fade)rect(x,y,1,1,hot[1+Math.floor(rand(i+31)*4)]);}
  }
  break;
}
case'sniper':{let l=opt.length??34;for(let i=l;i>=-3;i--){let w=i<3?3:i<l*.65?2:1;let xx=i>3?Math.sin(i*.14+p*7+seed)*Math.min(.9,i*.04):0;rect(xx-w/2,i,w,1,i<8?C.white:i<l*.55?(C.yellow):i<l*.85?C.orange:C.rust);}rect(-1,-4,2,3,C.white);break}

case'rocket':{ // Nose stays forward; visible fin and body highlights roll around the axis.
  const roll=p*6.283*2.2+seed*.7, fin=2+4*Math.abs(Math.cos(roll)), shine=Math.sin(roll)*1.8;
  if(opt.trail!==false)for(let i=5;i>0;i--)puff(Math.sin(i*1.9+seed+p*8)*i*.55,7+i*4,2+i*.65,i/6);
  poly([[0,-12],[4,-5],[4,6],[fin+2,10],[2,8],[-2,8],[-fin-2,10],[-4,6],[-4,-5]],C.ink);
  rect(-3,-4,7,12,'#777e65');rect(shine-1,-6,2,12,'#c3c6a3');rect(-3,-4,7,3,hex(opt.color)??C.red);
  rect(-fin,6,Math.max(1,fin-2),3,'#a6ab89');rect(3,6,Math.max(1,fin-2),3,'#6b745c');
  let l=8+Math.min(12,p*22)+rand(seed+Math.floor(p*31))*4;
  poly([[-3,8],[Math.sin(roll)*1.6,8+l],[3,8]],C.red);poly([[-2,8],[0,8+l*.8],[2,8]],C.orange);rect(-1,8,3,Math.max(3,l*.45),C.white);break;
}
case'grenade':for(let i=3;i>0;i--)puff(Math.sin(i*1.8+p*7+seed)*i*.8,5+i*4,1+i*.65,i/4);g.rotate(p*6.28);disk(0,0,5,C.ink);disk(0,0,4,'#747e62');rect(-3,-3,5,2,'#b8b99a');rect(-2,-6,4,2,C.ink);break;
case'shell':{ // Dynamic schlieren-inspired pressure field; forward is -Y.
  const t=opt.seconds??p*.18, phase=t*22, strength=0.78+0.22*Math.sin(Math.min(1,p)*Math.PI);
  // The wake advects downstream continuously: the same eddies grow, break and fade.
  for(let j=0;j<19;j++){
    const u=((t*2.8+j/19)%1), z=7+u*40;
    const side=j%2?1:-1, r=1+u*3.2, cx=side*(.8+u*2.8)+Math.sin(j*2.3+u*7+seed)*(1+u*2);
    for(let q=0;q<14;q++){
      const a=q*Math.PI/7+u*4+seed+j, n=rand(j*113+q*19+seed*3);
      if(n<.13+u*.38)continue;
      g.save();g.globalAlpha*=strength*(1-u)*(.28+n*.40);
      rect(cx+Math.cos(a)*r,z+Math.sin(a)*r*.8,1,1,q%3?'#b5c0b0':'#e0e8d7');g.restore();
    }
  }
  // No forward sonic bow in front of the shell. Keep only a rear turbulent pressure wash.
  for(let side of [-1,1])for(let k=0;k<3;k++){
    const v=(t*4.5+k/3)%1;
    for(let j=0;j<24;j++){
      let u=j/24, xx=side*(4+v*6+j*(.75+v*.15)), yy=2+v*19+j*1.38+Math.sin(j*.4-phase)*u*1.3;
      if(rand(j*17+k*43+side*11+seed)<.08+u*.32)continue;
      g.save();g.globalAlpha*=.46*(1-u)*(1-v);rect(xx,yy,1,1,'#d8e0d2');g.restore();
    }
  }
  // Dense metal body, no rocket exhaust. A small optical highlight shifts, not the trajectory.
  poly([[0,-12],[4,-8],[5,3],[3,7],[-3,7],[-5,3],[-4,-8]],C.ink);
  poly([[0,-10],[3,-7],[3,4],[-3,4],[-3,-7]],'#baa673');
  rect(-2+Math.sin(phase)*.6,-7,2,10,'#f6deb0');rect(-4,4,8,2,'#976539');rect(-2,5,4,1,hex(opt.color)??'#d7b06a');
  break;
}
case'muzzle':case'shotgunFlash':case'heavyFlash':{
  if(opt.tank){ // Evolving propellant gas: bright transverse sheet, forward jet, torn lobes, embers.
    const a=clamp(p), hot=tintRamp(['#923b25','#d65a2c','#f78c38','#ffbd63','#ffe3a3','#fff6d7','#fffef2'],opt);
    const expand=1-Math.exp(-a*13), burn=clamp((a-.30)/.52), width=3+30*expand, depth=3+13*expand, center=-2-19*a;
    // Continuous growth and breakup with persistent lobe identities, not independently randomized frames.
    if(a<.82){
      const lobes=[];
      for(let i=0;i<13;i++){let theta=i*6.283/13, n=rand(seed*31+i*19), r=(.65+n*.3);lobes.push([Math.cos(theta)*width*r+Math.sin(theta*3+a*8)*a*3,center+Math.sin(theta)*depth*r,2+expand*(3+n*4)]);}
      for(let yy=Math.floor(center-depth-8);yy<=center+depth+8;yy++)for(let xx=-Math.ceil(width+8);xx<=width+8;xx++){
        let d=Math.hypot(xx/width,(yy-center)/depth);for(const [lx,ly,r] of lobes)d=Math.min(d,.55+Math.hypot(xx-lx,yy-ly)/r*.46);
        let noise=rand((xx+100)*67+(yy+100)*131+seed*17), ripple=Math.sin(xx*.44+yy*.21-a*21)*.045;
        if(d>1.01+(noise-.5)*.23+ripple||noise<burn*.83*Math.max(.20,d))continue;
        let heat=Math.floor(8.1-d*3.7+(noise-.5)*1.6-burn*4.4);rect(xx,yy,1,1,hot[Math.max(0,Math.min(6,heat))]);
      }
      const jet=8+50*(1-Math.exp(-a*16))*(1-burn*.60);
      for(let j=0;j<jet;j++){
        let u=j/jet, half=(1-u)*3.4+1.1+Math.sin(u*15-a*19+seed)*.9, shift=Math.sin(u*8-a*11)*u*2;
        for(let i=-Math.floor(half);i<=half;i++){let n=rand(i*17+j*39+seed);if(n<burn*.72)continue;rect(i+shift,-j,1,1,hot[Math.max(0,Math.min(6,Math.floor(7-Math.abs(i)/Math.max(.6,half)*2-u*1.7-burn*3))) ]);}
      }
    }
    for(let i=0;i<28;i++){
      const n=rand(i*31+seed), theta=(i%2?1:-1)*(.65+n*1.3), u=clamp((a-.09)/.91);if(a<.09||u>.70+n*.30)continue;
      const d=(8+51*u)*(0.45+n*.55), x=Math.sin(theta)*d, y=-Math.cos(theta)*d-5;
      line(x,y,x-Math.sin(theta)*(1+n*4),y+Math.cos(theta)*(1+n*4),hot[Math.max(0,Math.min(5,Math.floor(5-u*6)))],1);
    }
    break;
  }
  // Discrete ignition / expanding gas jets / detached incandescent fragments / smoke.
  // Each shot has stable seeded lobe paths; time changes their topology, not a scaled polygon.
  const wide=key==='shotgunFlash', heavy=key==='heavyFlash';
  const m=wide?1.55:heavy?1.45:1, spread=wide?1.38:heavy?.88:.72;
  const phase=Math.min(5,Math.floor(p*6)), R=(wide?17:heavy?22:15);
  const pal=tintRamp(['#a53b20','#ed6724','#ffa234','#ffe05e','#fff3b0','#fffef1'],opt);
  const body=()=>{
  const paths=[];
  const count=wide?8:heavy?7:5;
  for(let i=0;i<count;i++){
    const a=(i/(count-1)-.5)*2*spread+(rand(seed*13+i*17)-.5)*.35;
    const len=R*(.48+.52*rand(seed*23+i*7+2))*(1+(i===Math.floor(count/2)?.15:0));
    paths.push([a,len,2.5+rand(seed*5+i*11)*2.4]);
  }
  // A noisy union of forward-traveling gas lobes. Early frames are attached at the muzzle;
  // later frames detach at the root, break into asymmetrical tongues, and lose their white core.
  if(phase<5){
    const grow=[.40,.85,1.08,1.24,1.36][phase], head=[.46,.80,.94,1.06,1.15][phase];
    const lobes=[];
    for(let i=0;i<paths.length;i++){
      let [a,len,w]=paths[i];
      if(phase>=3 && rand(seed*9+i*19+phase)<(phase===3?.19:.43))continue;
      const bend=(rand(seed+i*4+8)-.5)*.25*phase;
      const d=len*grow, start=phase<2?0:len*[0,0,.14,.38,.63][phase];
      for(let j=0;j<5;j++){
        const u=j/4, z=start+(d-start)*u;
        const r=w*(.72+.48*Math.sin(Math.PI*u))*(phase<2?1:phase===2?1.02:phase===3?.82:.58)*(1-.38*u);
        lobes.push([Math.sin(a+bend*u)*z,-Math.cos(a+bend*u)*z,r]);
      }
    }
    if(phase<3)lobes.push([0,-2-phase*2,(3.5+phase*.7)*m]);
    const lim=Math.ceil(R*1.5+7);
    for(let yy=-lim;yy<=3;yy++)for(let xx=-lim;xx<=lim;xx++){
      let d=9;for(const [cx,cy,r] of lobes)d=Math.min(d,Math.hypot(xx-cx,(yy-cy)*.92)/r);
      const noise=rand(seed*59+(xx+64)*83+(yy+64)*137+phase*19);
      if(d>1.02+(noise-.5)*.28|| (phase>=3&&noise<.15+(phase-3)*.14&&d>.48))continue;
      const heat=Math.max(0,Math.min(5,Math.floor(6.5-d*5.6+noise*.8-[0,0,.5,1.8,3.2][phase])));
      rect(xx,yy,1,1,pal[heat]);
    }
  }
  // Small irregular embers shoot ahead and sideways; no star or scaling of a single outline.
  if(phase>0){for(let i=0;i<(heavy?19:wide?22:12);i++){
    let a=(rand(seed*37+i*29)-.5)*2.7, speed=R*(.48+rand(i*31+seed)*1.15), age=(phase+.5)/5;
    let xx=Math.sin(a)*speed*age, yy=-Math.cos(a)*speed*age-3;
    if(rand(seed*41+i*17+phase)<(phase>=4?.45:.13))continue;
    let col=pal[Math.max(0,Math.min(5,5-phase+Math.floor(rand(i*21+seed)*2)))];
    line(xx,yy,xx-Math.sin(a)*(phase<4?3:1),yy+Math.cos(a)*(phase<4?3:1),col,1);
  }}
  };
  const shape=flashShape(key+'|'+phase+'|'+seed+'|'+pal.join(),pal,emit=>{sink=emit;try{body();}finally{sink=null;}});
  if(shape)replayShape(g,shape,pal);else body();
  // Torn gas front leaves small dark puffs, which continue in gunMuzzle's residual smoke.
  if(phase>=3){for(let i=0;i<4;i++){
    let a=(rand(seed*11+i*13)-.5)*2, d=R*(.22+rand(i*7+seed)*.5)*p;
    puff(Math.sin(a)*d,-Math.cos(a)*d,1.4+(phase-3)*.8+rand(i+seed),.35+p*.5);
  }}
  break;
}
case'casing':{ // Eject from receiver; tumble, bounce once, then lie on the ground.
  const u=Math.min(1,p/.72), bounce=p<.50?Math.sin(Math.PI*p/.50)*8:p<.72?Math.sin(Math.PI*(p-.50)/.22)*3:0;
  const side=opt.side??1, drift=opt.drift??1;
  g.translate(side*(5+20*(1-Math.pow(1-u,2)))*drift,11*u-bounce);g.rotate(seed*.8+side*(p<.72?p*13:9.36));
  if(opt.shotgun){rect(-2,-4,5,8,C.ink);rect(-1,-3,3,5,'#a74630');rect(-1,-3,1,4,'#e07b50');rect(-1,2,3,2,'#d5a44c');}
  else{rect(-2,-4,5,8,C.ink);rect(-1,-3,3,6,'#b88835');rect(-1,-3,1,5,'#ffe49a');rect(-2,2,5,1,'#e9b957');}break;}
case'thrust':poly([[-3,0],[0,10+6*rand(seed+Math.floor(p*30))],[3,0]],C.red);poly([[-2,0],[0,10],[2,0]],C.yellow);rect(-1,0,2,5,C.white);break;
case'smoke':for(let i=0;i<6;i++){let a=rand(seed+i)*6.28,r=2+p*(8+rand(i)*6);puff(Math.cos(a)*r*.8,Math.sin(a)*r*.5+p*8,3+p*4,p)}break;
case'hit':case'armorHit':case'heavyHit':{let R=key==='hit'?8:key==='armorHit'?11:16;let cc=hex(opt.color)??(key==='armorHit'?'#f8eac5':C.yellow); if(p<.65){star(0,0,R*(.55+.45*Math.sin(p*Math.PI)),key==='armorHit'?C.orange:C.red,.18,6);star(0,0,R*.72,cc,.22,7);star(0,0,R*.35,C.white,.25,6)}sparks(key==='hit'?4:8,R*2,cc,key==='heavyHit'?2:1,3);break}
case'snipeHit':{ // 가늘고 긴 십자 섬광 + 탄이 뚫고 나가는 위쪽 불꽃
  const R=Math.max(6,opt.radius??14),e=1-Math.pow(1-p,3);
  if(p<.55){const L=R*(1.5-p*1.3),w=p<.22?2:1;
    rect(-w,-L*1.25,w*2,L*2.2,C.cyan);rect(-L*.8,-w/2,L*1.6,w,C.cyan);rect(-w/2,-L,w,L*1.8,C.white);disk(0,0,R*(p<.22?.30:.16),C.white);}
  for(let i=0;i<9;i++){const a=-Math.PI/2+(rand(i+seed)-.5)*1.5,v=R*(1+1.7*rand(i*3+seed))*e,l=5*(1-p);
    if(p<.9)line(Math.cos(a)*v,Math.sin(a)*v+R*p*p,Math.cos(a)*(v-l),Math.sin(a)*(v-l)+R*p*p,i%2?C.cyan:C.white,p<.4?2:1);}
  break}
case'bossImpact':{ // Native pixel size: opt.radius is measured from the drawn boss, never a shrunken common hit.
  const R=Math.max(4,opt.radius??9), turn=rand(seed+5)*6.283;
  const burst=(r,c,inner,n)=>{const pts=[];for(let i=0;i<n*2;i++){const a=turn+i*Math.PI/n,rr=i%2?r*inner:r*(.72+.42*rand(i+seed));pts.push([Math.cos(a)*rr,Math.sin(a)*rr])}poly(pts,c)};
  if(p<.20){burst(R*1.25,C.orange,.42,8);burst(R*.98,C.yellow,.46,8);disk(0,0,R*.36,C.white);}
  else if(p<.42){burst(R*1.12,C.red,.34,8);burst(R*.84,C.orange,.40,8);disk(0,0,R*.34,C.yellow);disk(0,0,R*.16,C.white);}
  else if(p<.62){for(let i=0;i<5;i++){const a=turn+i*1.257;fire(Math.cos(a)*R*.42,Math.sin(a)*R*.36,R*.20,.55+p*.4)}}
  for(let i=0;i<7;i++){const a=turn+i*.898+rand(i+seed)*.5,v=R*(1.0+1.5*rand(i*3+seed)),e=1-Math.pow(1-p,2);
    const xx=Math.cos(a)*v*e,yy=Math.sin(a)*v*e*.8+R*1.1*p*p,l=(1-p)*4;if(p<.85)line(xx,yy,xx-Math.cos(a)*l,yy-Math.sin(a)*l,p<.4?C.white:i%2?C.yellow:C.orange,p<.45?2:1);}
  break}
case'dustHit':case'death':{let R=key==='death'?19:13;for(let i=0;i<7;i++){let a=rand(i+seed)*6.28;let r=R*p*(.45+rand(i+1)*.55);disk(Math.cos(a)*r,Math.sin(a)*r*.55,2+p*3,'#6e6651',.7);disk(Math.cos(a)*r-1,Math.sin(a)*r*.55-1,2+p*2,'#b8a17b',.7)}sparks(7,R*1.5,'#c4ad86',2,10);break}
case'explosion':{let R=5+25*Math.sin(Math.PI*Math.min(.96,p*.85+.12));if(p<.22){star(0,0,R*1.4,C.orange,.33,10);star(0,0,R,C.white,.45,9)}for(let i=0;i<11;i++){let a=i*2.39996+seed,rr=R*(.25+.48*rand(i+seed));let x=Math.cos(a)*rr,y=Math.sin(a)*rr*.7;let r=R*(.28+.16*rand(i+5));if(p<.62)fire(x,y,r,p);else puff(x,y+(p-.6)*4,r,p)}if(p<.3)disk(0,0,R*.4,C.white,.8);if(p<.65)sparks(10,R*1.6,C.yellow,2,8);break}
case'shockwave':{let R=6+p*32;for(let i=0;i<40;i++){let a=-2.8+i*2.45/39;rect(Math.cos(a)*R,Math.sin(a)*R,2,2,p<.5?C.white:C.orange);if(p<.75)rect(Math.cos(a)*(R-4),Math.sin(a)*(R-4),1,2,C.yellow)}break}
case'flame':for(let i=15;i>=0;i--){let u=(p*2+i/16)%1;let xx=Math.sin(i*4.31+seed)*(2+u*12),yy=-u*55;fire(xx,yy,2+u*6,u)}break;
case'fireArea':for(let i=0;i<11;i++){let a=i*2.39996,rr=18*(.3+rand(i+seed)*.7),u=(p*3+i*.17)%1;fire(Math.cos(a)*rr,Math.sin(a)*rr*.52-u*9,3+u*4,u)}break;
case'poison':for(let i=0;i<10;i++){let a=i*2.4+seed,rr=(8+p*15)*(.3+rand(i)*.7);disk(Math.cos(a)*rr,Math.sin(a)*rr*.6,4+p*3,hex(opt.trailColor)??(hex(opt.color)?mix(opt.color,'#171717',.55):'#414d2c'),.8);disk(Math.cos(a)*rr-1,Math.sin(a)*rr*.6-1,3+p*2,hex(opt.color)??'#78964a',.7);rect(Math.cos(a)*rr,Math.sin(a)*rr*.6-p*8,2,2,hex(opt.coreColor)??'#c1e579')}break;
case'electric':{let xx=0,yy=0;for(let i=1;i<=6;i++){let x=(rand(i+seed+Math.floor(p*8))- .5)*25,y=-i*6;line(xx,yy,x,y,hex(opt.trailColor)??hex(opt.color)??'#438dbb',3);line(xx,yy,x,y,C.white,1);xx=x;yy=y}sparks(6,19,C.cyan);break}
case'frost':{for(let i=0;i<8;i++){let a=i*.785,rr=4+p*19;let x=Math.cos(a)*rr,y=Math.sin(a)*rr;line(x,y,x+Math.cos(a)*5,y+Math.sin(a)*5,hex(opt.trailColor)??hex(opt.color)??'#8dc7df',2);line(x,y,x+Math.cos(a)*3,y+Math.sin(a)*3,hex(opt.coreColor)??'#e6fbff',1)}break}
case'heal':case'buff':{let c=key==='heal'?C.green:C.yellow;ring(8+p*22,c,.5,1);for(let i=0;i<5;i++){let a=i*2.4+seed,xx=Math.cos(a)*16,yy=Math.sin(a)*8-p*20;if(key==='heal')plus(xx,yy,c);else{line(xx-3,yy+2,xx,yy-2,c,2);line(xx,yy-2,xx+3,yy+2,c,2)}}break}
case'shield':ring(23,hex(opt.trailColor)??hex(opt.color)??'#6fbcb5',.72,2);ring(21,hex(opt.color)??'#b7ede3',.72,1);for(let i=0;i<4;i++){let a=p*6.28+i*1.57;plus(Math.cos(a)*23,Math.sin(a)*16,hex(opt.coreColor)??'#d9fff0',.5)}break;
case'reinforce':ring(5+p*25,C.yellow,.5,1);for(let i=0;i<5;i++)puff((i-2)*7,5,2+p*3,p);if(p<.5)star(0,-5,10*(1-p),C.white,.3,6);break;
case'execute':star(0,0,18*(1-p*.5),hex(opt.color)??C.red,.23,7);star(0,0,10*(1-p*.5),C.white,.2,6);sparks(7,28,hex(opt.color)??C.red,2);break;
}g.restore();}
// Presentation-only shot cycle: muzzle flash, recoil offset, drifting residual smoke, optional casing.
const gunProfiles={pistol:[.090,.30,.74,.9],rifle:[.083,.25,.68,.8],heavy:[.105,.39,1.05,1.35],pellet:[.12,.48,1.3,1.5],sniper:[.10,.42,.98,1.3],rocket:[.12,.55,1.2,1.6],grenade:[.10,.34,.9,1.1],shell:[.23,1.25,1.45,1.8]};
function recoil(key,age,seed=0){const r=gunProfiles[key]??gunProfiles.rifle;let v=age<.13?Math.exp(-age*26)*r[3]:0;return {x:Math.sin(seed*2.3+age*45)*v*.8,y:v*2.4};}
function gunCasing(g,key,x,y,age,opt={}){
  if(!['pistol','rifle','heavy','pellet','sniper'].includes(key))return;
  const delay=key==='sniper'?.16:.045, life=.88, p=(age-delay)/life;if(p<0||p>=1)return;
  const seed=opt.seed??0, k=opt.scale??1;
  draw(g,'casing',x,y,p,{scale:k*(key==='heavy'?.92:key==='pellet'?.92:.79),seed,shotgun:key==='pellet',side:opt.side??1,drift:.86+rand(seed+13)*.28,alpha:p<.78?1:(1-p)/.22});
}
function tankMuzzle(g,x,y,age,opt={}){
  if(age<0||age>=1.25)return;const seed=opt.seed??0,k=opt.scale??1;
  g.save();g.translate(x,y);if(opt.angle)g.rotate(opt.angle);g.scale(k,k);
  // Ground dust expands sideways from the blast, then disperses; gas stays at the muzzle in world space.
  for(let i=0;i<19;i++){
    const n=rand(seed*17+i*11), side=i%2?1:-1, delay=.025+n*.11, life=.72+n*.39, t=(age-delay)/life;
    if(t<0||t>=1)continue;
    const d=1-Math.exp(-t*3.4), xx=side*(4+d*(24+n*17))+Math.sin(t*4+i)*2, yy=5+d*(9+n*12);
    g.save();g.globalAlpha*=Math.sin(Math.PI*Math.min(1,t*1.5))*(1-t)*.80;
    puffDust(xx,yy,2+t*6,seed+i);g.restore();
  }
  // Independent vortices in the propellant cloud: rolling edges, drift and decay.
  for(let i=0;i<17;i++){
    const n=rand(seed*23+i*11), delay=.055+n*.13, life=.65+n*.45, t=(age-delay)/life;
    if(t<0||t>=1)continue;
    const side=i%2?1:-1, d=1-Math.exp(-t*3), x1=side*(3+d*(9+n*21))+Math.sin(i+t*7)*(1+t*3), y1=-5-d*(13+n*19)+Math.cos(i+t*5)*3;
    draw(g,'smoke',x1,y1,t,{scale:.23+t*.32,alpha:Math.min(1,t*7)*Math.pow(1-t,.9)*.72,seed:seed*11+i});
  }
  // Brief blast front runs away from the muzzle. Not attached to the projectile.
  if(age<.32){let u=age/.32,r=5+43*(1-Math.exp(-u*4));g.save();g.globalAlpha*=.56*(1-u);for(let i=0;i<54;i++){let theta=i*6.283/54;if(rand(i*11+seed)<u*.65)continue;let x1=Math.cos(theta)*r,y1=Math.sin(theta)*r*.48-5;g.fillStyle='#e3d6b5';g.fillRect(Math.round(x1),Math.round(y1),1,1);}g.restore();}
  if(age<.23)draw(g,'heavyFlash',0,0,age/.23,{...colorOptions(opt),tank:true,seed,scale:1});
  g.restore();
  function puffDust(x,y,r,s){draw(g,'smoke',x,y,.25,{scale:r/10,seed:s});}
}
/** 총구의 불꽃 · 연기 · 탄피를 그린다. */
function gunMuzzle(g,key,x,y,age,opt={}){let [flash,smoke,size]=gunProfiles[key]??gunProfiles.rifle;let seed=opt.seed??0,k=opt.scale??1,rot=opt.angle??0;
  x+=opt.offsetX??0;y+=opt.offsetY??0;
  if(Number.isFinite(opt.duration)&&opt.duration>0){
    const hasCasing=opt.casing!==false&&['pistol','rifle','heavy','pellet','sniper'].includes(key);
    const cycle=key==='shell'?1.25:Math.max(smoke,hasCasing?.88+(key==='sniper'?.16:.045):0);
    age*=cycle/opt.duration;
  }
  g.save();g.globalAlpha*=opt.alpha??1;
  if(key==='shell'){tankMuzzle(g,x,y,age,opt);g.restore();return;}
  g.save();g.translate(x,y);g.rotate(rot);g.scale(k,k);
  if(age>=.035&&age<smoke){let a=(age-.035)/(smoke-.035);for(let j=0;j<3;j++){let u=clamp(a-j*.085);if(a<j*.085)continue;let sway=(rand(seed*9+j*17)-.5)*10*u+Math.sin(seed*2+u*7+j)*u*2;draw(g,'smoke',sway,-3-u*(9+j*3),u,{scale:size*(.17+j*.06),alpha:(1-u)*(1-u)*.60,seed:seed*7+j});}}
  if(age>=0&&age<flash)draw(g,key==='pellet'?'shotgunFlash':key==='heavy'||key==='shell'||key==='rocket'?'heavyFlash':'muzzle',0,0,age/flash,{...colorOptions(opt),scale:size*(key==='pellet'?.42:.74),seed,angle:Math.sin(seed+age*22)*.08});
  g.restore();
  if(opt.casing!==false)gunCasing(g,key,opt.receiverX??x,opt.receiverY??(y+9*k),age,opt);g.restore();}
export {defs,draw,gunMuzzle,gunCasing,tankMuzzle,recoil,effectDuration};
