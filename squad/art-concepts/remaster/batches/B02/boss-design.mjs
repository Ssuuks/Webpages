/* B02 — hand-authored pixel-art costume redraws.
   Inputs: the exact A41–A46 indexed RGBA pose cells (v01 at a143dc3e).
   Output: complete indexed RGBA cells, NOT per-pixel lighting overlays.
   Preserve every pose's alpha geometry/footline; new costume silhouettes within
   the existing body mask, palette families, armor/garment patterns and emblems.
   Original face expressions, weapon pose and separate crown remain readable. */
const W=108,H=104, BOB=[0,1,0,1,-1,3,0,-1,-1,2,2];
const OUT='#2B1D2E';
const schemes={
 boss:{
  normal:{7:'#4B9681',10:'#285F58',13:'#A0D3AF',16:'#713F59',19:'#46304D',22:'#A76572',25:'#C3A16D',28:'#886643',67:'#DEB67D',70:'#936842',73:'#644A37',76:'#B89764'},
  rage:{7:'#DEAB62',10:'#936336',13:'#F1D293',16:'#69344F',19:'#43283D',22:'#AB657C',25:'#C3A16D',28:'#886643',67:'#DEB67D',70:'#936842',73:'#644A37',76:'#B89764'},
  trim:['#5D3B35','#9B663B','#D9A65C','#FFE3A0'],cloth:['#382B40','#654051','#8F5267'],hot:['#49303F','#855166','#BE7890','#F8D5A0'],crest:['#30243B','#4F8E74','#ABE0B1']},
 boss_snow:{
  normal:{7:'#A2B4B5',10:'#718C96',13:'#577680',16:'#3F626D',19:'#B4C9D7',22:'#728394',25:'#CED9E0',28:'#D9E7E5',31:'#83B9B7',40:'#59687D',43:'#46586D',55:'#A0B7BC',58:'#B7D2D1',61:'#748E99'},
  rage:{7:'#E4C2A3',10:'#AE817D',13:'#905E72',16:'#70465F',19:'#E4B6C0',22:'#B17E9A',25:'#F1D4CE',28:'#F5E0CC',31:'#D8AC92',40:'#A46990',43:'#754E76',55:'#BBA5A7',58:'#D9C0AC',61:'#9F828E'},
  trim:['#304F5D','#628F96','#A1D0C8','#E6F3DC'],cloth:['#31404C','#486473','#75919A'],hot:['#603B51','#AC7180','#E8B9A0','#FFF1CC'],crest:['#304F5D','#77B3AA','#D9F1DC']},
 boss_city:{
  normal:{7:'#779267',10:'#495F43',13:'#C2D399',16:'#D3A63B',19:'#9A6B22',22:'#F0CD70',28:'#D17E31',31:'#9B552C',34:'#C4C8C7',37:'#727B78',40:'#4D5557',43:'#31393D',46:'#69594A',49:'#443E35',67:'#838D8D',70:'#505D60',73:'#B5C0BE'},
  rage:{7:'#D9AB78',10:'#8E6242',13:'#F0CF9F',16:'#E9E1D5',19:'#A9949C',22:'#FFF5E3',28:'#E8D9AC',31:'#A38A68',34:'#E0C9C9',37:'#AA8B9C',40:'#8E587A',43:'#57364E',46:'#8A536B',49:'#573447',67:'#C69DAA',70:'#825E72',73:'#E4CAD4'},
  trim:['#403537','#935321','#DA8733','#FFE4A0'],cloth:['#2F383A','#4E5958','#88978F'],hot:['#593447','#A36586','#FFF1CB','#FFFFFF'],crest:['#30383C','#CCA35D','#FFF4CB']},
 boss_forest:{
  normal:{7:'#407A69',10:'#285644',13:'#7DB492',16:'#2B4B45',19:'#F7E6BE',22:'#CEAC78',25:'#E1C294',28:'#A8794B',31:'#E1B879',34:'#C09360',37:'#F8E2AE',40:'#916541',43:'#5F8F4F',46:'#345C3F',49:'#9DC66D',61:'#699D62',64:'#466D47'},
  rage:{7:'#D5A841',10:'#A17430',13:'#F2D37A',16:'#674027',19:'#F7E6BE',22:'#D9B08B',25:'#E3B69A',28:'#AD7654',31:'#E2A56D',34:'#C78A51',37:'#FFE0A9',40:'#A86742',43:'#B67F39',46:'#704F2C',49:'#D7AA57',61:'#93A751',64:'#666E37'},
  trim:['#304C39','#678747','#A8BA68','#E7DDB0'],cloth:['#573E36','#876044','#B88A58'],hot:['#523C2E','#A47530','#D8AC57','#F9E7A1'],crest:['#304D38','#94B95B','#E1DF91']},
 boss_lava:{
  normal:{7:'#282637',10:'#46405B',13:'#77617D',16:'#A58B9D',19:'#DE943F',22:'#F3C169',25:'#F6D985',28:'#FFF1C3',31:'#776C85',34:'#534B65',37:'#FFF1C3',40:'#F4B45B',43:'#DE943F',46:'#EFC16B',49:'#F6D985',52:'#FFF1C3'},
  rage:{7:'#5D3C2E',10:'#92653E',13:'#D0A35C',16:'#E2C894',19:'#F4CF87',22:'#FFE9B6',25:'#FFF4D3',28:'#FFFFFF',31:'#B28E68',34:'#85664B',37:'#FFFFFF',40:'#FFE4A8',43:'#F4CC83',46:'#F7D390',49:'#FFEBC1',52:'#FFFFFF'},
  trim:['#352D47','#6E5D7F','#9A83A2','#E4C4A3'],cloth:['#282637','#49415D','#786581'],hot:['#57382D','#A77B41','#E8C779','#FFF2BF'],crest:['#6B3E38','#F4B05B','#FFF3BE']},
 boss_park:{
  normal:{7:'#8577A0',10:'#595071',13:'#BDB0D0',16:'#493D60',19:'#E4CCB6',22:'#C6ABC5',25:'#E7C363',28:'#B88E42',31:'#4E405F',34:'#649A8E',37:'#3C6E6C',40:'#332D48',43:'#8B7B9F',49:'#649A8E',52:'#3C6E6C',55:'#E7C363',58:'#B88E42',61:'#C2DFCC',64:'#70A99C',67:'#B8BEC8',70:'#3B2F49'},
  rage:{7:'#D8B66D',10:'#A07840',13:'#F0D69A',16:'#755333',19:'#F5E4C5',22:'#E9C28C',25:'#E7C363',28:'#B88E42',31:'#654631',34:'#AB6F91',37:'#784766',40:'#4E334D',43:'#BC91AA',49:'#AB6F91',52:'#784766',55:'#E7C363',58:'#B88E42',61:'#F1D0C7',64:'#C99C9F',67:'#D5C5CA',70:'#513748'},
  trim:['#3B304B','#71577B','#B48DB0','#F3D9B5'],cloth:['#354E51','#528477','#81AD99'],hot:['#52374E','#9D6687','#D5A0B7','#FFE6BC'],crest:['#4F394E','#DBB760','#FFF0B8']}
};
const clamp=n=>Math.min(255,Math.max(0,Math.round(n)));
function shift(hex, f){const v=parseInt(hex.slice(1),16);return '#'+[(v>>16)&255,(v>>8)&255,v&255].map(n=>clamp(n*f+(f>1?8:0)).toString(16).padStart(2,'0')).join('').toUpperCase()}
function recolor(pal,map){const p=pal.slice();for(const [s,c] of Object.entries(map)){const i=+s;if(i+2>=p.length)throw Error('palette group '+s);p[i]=shift(c,.79);p[i+1]=c;p[i+2]=shift(c,1.13)}return p;}
function unpack(raw){let b=atob(raw),a=new Uint8Array(W*H),p=0;for(let j=0;j<b.length;j+=2){a.fill(b.charCodeAt(j+1),p,p+b.charCodeAt(j));p+=b.charCodeAt(j)}if(p!==a.length)throw Error('bad input');return a;}
function encode(a){let raw='';for(let i=0;i<a.length;){let j=i+1;while(j<a.length&&a[j]===a[i]&&j-i<255)j++;raw+=String.fromCharCode(j-i,a[i]);i=j}return btoa(raw);}
function designFrame(name, pose, source, colors, scheme, rage){
 const a=unpack(source), out=Array.from(a,k=>colors[k]), by=BOB[pose], dead=pose===10;
 const t=rage?scheme.hot:scheme.trim, c=rage&&name==='boss_city'?['#4D2B47','#AD789C','#E1C7D5']:rage&&name==='boss_park'?['#58374F','#A3698C','#D9A6BB']:scheme.cloth, g=scheme.crest;
 // Source mask and dark perimeter remain untouched. All new graphics are
 // original solid graphic shapes, not changes to source lighting.
 const put=(x,y,col)=>{if(x<0||x>=W||y<0||y>=H)return;let i=y*W+x;if(a[i]>3)out[i]=col;};
 const rect=(x,y,w,h,col)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)put(i,j,col)};
 const poly=(pts,col)=>{let minx=Math.floor(Math.min(...pts.map(p=>p[0]))),maxx=Math.ceil(Math.max(...pts.map(p=>p[0]))),miny=Math.floor(Math.min(...pts.map(p=>p[1]))),maxy=Math.ceil(Math.max(...pts.map(p=>p[1])));for(let y=miny;y<=maxy;y++)for(let x=minx;x<=maxx;x++){let inside=false;for(let j=0,k=pts.length-1;j<pts.length;k=j++){let [xi,yi]=pts[j],[xk,yk]=pts[k];if((yi>y+.5)!==(yk>y+.5)&&x+.5<(xk-xi)*(y+.5-yi)/(yk-yi)+xi)inside=!inside;}if(inside)put(x,y,col);}};
 const shape=(pts,col)=>poly(pts.map(([x,y])=>[x,y+by]),col);
 const box=(x,y,w,h,col)=>rect(x,y+by,w,h,col);
 const diamond=(x,y,w,h,col)=>shape([[x,y-h],[x+w,y],[x,y+h],[x-w,y]],col);
 const ellipse=(x,y,rx,ry,col)=>{for(let j=Math.floor(y-ry);j<=y+ry;j++)for(let i=Math.floor(x-rx);i<=x+rx;i++)if(((i-x)/rx)**2+((j-y)/ry)**2<=1)put(i,j+by,col)};
 const rivet=(x,y)=>{box(x-1,y-1,3,3,t[0]);box(x,y,1,1,t[3]);};
 // Preserve center face & weapon swing; costumes sit on the torso, clear of
 // crown head anchors. Slam and death use the same frame geometry.
 if(name==='boss'){
  // Bronze lamellar armor, angular shoulder straps, large tribal shield.
  shape([[27,51],[40,48],[54,56],[68,48],[81,51],[78,67],[68,76],[40,76],[30,67]],t[0]);
  shape([[30,53],[40,51],[54,60],[68,51],[78,53],[74,66],[65,72],[43,72],[34,66]],t[1]);
  for(let y=57;y<=68;y+=6){box(35,y,38,3,t[2]);box(36,y+3,36,1,t[0]);}
  diamond(54,62,12,13,t[0]);diamond(54,62,10,11,t[3]);diamond(54,62,7,8,g[1]);diamond(54,62,3,5,g[2]);
  box(34,75,40,5,c[0]);box(37,76,34,2,t[2]);rivet(39,54);rivet(69,54);
 }else if(name==='boss_snow'){
  // Crystal glacier chest plate and two stepped shoulder guards.
  shape([[25,52],[39,46],[49,54],[54,48],[59,54],[69,46],[83,52],[78,70],[54,83],[30,70]],t[0]);
  for(let s of [-1,1]){const x=54+s*19;diamond(x,56,13,12,t[1]);diamond(x,55,10,8,t[2]);diamond(x-2,53,5,4,t[3]);}
  diamond(54,64,15,18,t[0]);diamond(54,63,12,15,t[2]);shape([[54,48],[54,78],[43,63]],t[3]);shape([[54,48],[66,63],[54,78]],t[1]);diamond(54,63,4,7,g[2]);
 }else if(name==='boss_city'){
  // High-vis salvage exosuit: safety-striped shoulders, utility bib and badge.
  shape([[24,48],[40,47],[45,54],[63,54],[68,47],[84,48],[82,76],[26,76]],c[0]);
  shape([[26,50],[39,50],[42,58],[42,74],[28,74]],t[2]);shape([[69,50],[82,50],[80,74],[66,74],[66,58]],t[2]);
  for(let s of [-1,1])for(let i=0;i<3;i++){const x=s<0?28:68,y=52+i*7;shape([[x,y],[x+11,y+4],[x+11,y+7],[x,y+3]],c[0]);}
  box(44,55,20,20,c[1]);box(47,57,14,10,c[0]);box(49,59,10,6,t[3]);box(51,61,6,2,c[0]);
  box(29,76,50,4,t[0]);rivet(35,72);rivet(73,72);
 }else if(name==='boss_forest'){
  // Woodland shaman: layered oak-leaf mantle and acorn medallion.
  shape([[22,55],[39,48],[54,55],[69,48],[86,55],[75,72],[54,82],[33,72]],t[0]);
  for(let s of [-1,1])for(let i=0;i<3;i++){let x=54+s*(12+i*7),y=57+i*3;shape([[x-s*9,y-8],[x+s*8,y-5],[x+s*10,y+6],[x,y+12],[x-s*9,y+4]],i%2?t[1]:t[2]);shape([[x-s*7,y-6],[x+s*7,y+6],[x+s*6,y+8],[x-s*7,y-4]],t[0]);}
  diamond(54,66,11,13,c[0]);ellipse(54,67,8,9,c[2]);box(47,59,14,5,t[2]);box(52,55,4,4,t[0]);box(51,66,2,6,t[3]);
 }else if(name==='boss_lava'){
  // Obsidian segmented torso, angular molten crystal reactor (not round core).
  shape([[24,48],[41,51],[54,44],[67,51],[84,48],[80,76],[68,83],[40,83],[28,76]],t[0]);
  for(let s of [-1,1]){let x=54+s*22;shape([[x-11,54],[x,49],[x+11,54],[x+9,66],[x-9,66]],t[1]);shape([[x-9,55],[x,52],[x+8,56],[x-7,60]],t[2]);shape([[x-9,68],[x+9,68],[x+7,76],[x-7,79]],t[1]);}
  diamond(54,64,16,19,c[0]);diamond(54,64,13,16,g[0]);diamond(54,64,10,13,rage?t[3]:g[1]);shape([[54,51],[54,77],[44,64]],g[2]);diamond(54,64,3,8,'#FFF4CC');
 }else if(name==='boss_park'){
  // Patchwork circus vest, contrasting lapels and oversized bow tie.
  shape([[26,51],[39,47],[54,55],[69,47],[82,51],[79,77],[54,83],[29,77]],t[0]);
  shape([[29,53],[39,50],[53,58],[51,78],[32,75]],c[1]);shape([[69,50],[79,53],[76,75],[57,78],[55,58]],rage?t[2]:t[2]);
  for(let y=56;y<76;y+=7)for(let x=31;x<49;x+=7)if(((x-31)/7+(y-56)/7)%2===0)box(x,y,6,6,c[2]);
  shape([[39,51],[52,59],[49,69],[42,65]],t[3]);shape([[69,51],[56,59],[59,69],[66,65]],t[3]);
  shape([[42,50],[54,54],[66,50],[66,60],[54,57],[42,60]],g[0]);shape([[44,52],[54,55],[64,52],[64,58],[54,56],[44,58]],g[1]);diamond(54,55,3,3,g[2]);
  for(let y of [66,74]){ellipse(54,y,3,3,g[0]);box(53,y-1,2,2,g[2]);}
 }
 return out;
}
export function redesignBossData(input){
 const result={};
 for(const [name,variants] of Object.entries(input)){
  const scheme=schemes[name];if(!scheme)throw Error('unknown boss '+name);result[name]={};
  for(const [variant,v] of Object.entries(variants)){
   const rage=variant==='rage',colors=recolor(v.palette,rage?scheme.rage:scheme.normal);
   const palette=[null],indices=new Map([[null,0]]);
   const frames=v.frames.map((source,i)=>{const frame=designFrame(name,i,source,colors,scheme,rage),a=new Uint8Array(frame.length);for(let j=0;j<a.length;j++){const color=frame[j];if(!indices.has(color)){if(palette.length>=256)throw Error('too many colors');indices.set(color,palette.length);palette.push(color)}a[j]=indices.get(color)}return encode(a)});
   result[name][variant]={palette,frames,sha:v.sha,design:'B02-costume-redraw'};
  }
 }
 return result;
}
