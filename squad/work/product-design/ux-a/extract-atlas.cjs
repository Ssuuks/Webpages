// UX-A: deterministic extraction of painted PNG atlas pixels; no UI is synthesized.
// Usage in Node: node extract-atlas.cjs atlas.png output-directory [common|battle|management]
const u32=(a,p)=>((a[p]<<24)|(a[p+1]<<16)|(a[p+2]<<8)|a[p+3])>>>0;
const be=n=>[n>>>24,n>>>16&255,n>>>8&255,n&255];
function concat(xs){const a=new Uint8Array(xs.reduce((s,x)=>s+x.length,0));let p=0;for(const x of xs){a.set(x,p);p+=x.length}return a}
function inflate(a,size){let p=16,o=0;const out=new Uint8Array(size);
function bits(n){let v=0;for(let i=0;i<n;i++,p++)v|=((a[p>>3]>>(p&7))&1)<<i;return v}
function huff(ls){let count=Array(16).fill(0),next=Array(16).fill(0),m=Array.from({length:16},()=>new Map());for(const l of ls)if(l)count[l]++;for(let i=1;i<16;i++)next[i]=(next[i-1]+count[i-1])<<1;ls.forEach((l,s)=>{if(l)m[l].set(next[l]++,s)});return m}
function read(m){let c=0;for(let l=1;l<16;l++){c=(c<<1)|bits(1);if(m[l].has(c))return m[l].get(c)}throw Error("huffman")}
const lb=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],le=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0],db=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577],de=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
let final;do{final=bits(1);const t=bits(2);if(!t){p=(p+7)&~7;const n=bits(16);bits(16);for(let i=0;i<n;i++)out[o++]=bits(8);continue}let l,d;if(t===1){l=huff(Array.from({length:288},(_,i)=>i<144?8:i<256?9:i<280?7:8));d=huff(Array(32).fill(5))}else if(t===2){const nl=bits(5)+257,nd=bits(5)+1,nc=bits(4)+4,ord=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15],cl=Array(19).fill(0);for(let i=0;i<nc;i++)cl[ord[i]]=bits(3);const ch=huff(cl),lens=[];while(lens.length<nl+nd){const s=read(ch);if(s<16)lens.push(s);else{const n=s===16?bits(2)+3:s===17?bits(3)+3:bits(7)+11,v=s===16?lens.at(-1):0;for(let i=0;i<n;i++)lens.push(v)}}l=huff(lens.slice(0,nl));d=huff(lens.slice(nl))}else throw Error("block");while(true){const s=read(l);if(s<256)out[o++]=s;else if(s===256)break;else{const i=s-257,n=lb[i]+bits(le[i]),j=read(d),dist=db[j]+bits(de[j]);for(let k=0;k<n;k++){out[o]=out[o-dist];o++}}}}while(!final);if(o!==size)throw Error("inflate "+o+"/"+size);return out}
function decode(a){const w=u32(a,16),h=u32(a,20),bpp=a[25]===6?4:a[25]===2?3:0;if(!bpp||a[24]!==8||a[28])throw Error("PNG format");let chunks=[];for(let i=8;i<a.length;){const n=u32(a,i),t=String.fromCharCode(...a.slice(i+4,i+8));if(t==="IDAT")chunks.push(a.slice(i+8,i+8+n));i+=12+n}const stride=w*bpp,raw=inflate(concat(chunks),h*(stride+1)),pixels=new Uint8Array(h*stride);function pa(a,b,c){const p=a+b-c,x=Math.abs(p-a),y=Math.abs(p-b),z=Math.abs(p-c);return x<=y&&x<=z?a:y<=z?b:c}for(let y=0;y<h;y++){let k=y*(stride+1),f=raw[k++];for(let x=0;x<stride;x++){const i=y*stride+x,A=x>=bpp?pixels[i-bpp]:0,B=y?pixels[i-stride]:0,C=y&&x>=bpp?pixels[i-stride-bpp]:0;pixels[i]=raw[k+x]+(f===1?A:f===2?B:f===3?(A+B)>>1:f===4?pa(A,B,C):0)}}return {w,h,bpp,pixels}}
const ct=Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0);return n>>>0});
function chunk(name,data){const x=concat([Uint8Array.from([...name].map(c=>c.charCodeAt(0))),data]);let c=0xffffffff;for(const v of x)c=(c>>>8)^ct[(c^v)&255];return concat([be(data.length),x,be((c^0xffffffff)>>>0)])}
function encode(w,h,rgba){const raw=new Uint8Array(h*(w*4+1));for(let y=0;y<h;y++)raw.set(rgba.subarray(y*w*4,(y+1)*w*4),y*(w*4+1)+1);let a=1,b=0;for(const v of raw){a=(a+v)%65521;b=(b+a)%65521}const z=[[120,1]];for(let p=0;p<raw.length;){const n=Math.min(65535,raw.length-p),last=p+n===raw.length;z.push([last?1:0,n&255,n>>>8,(~n)&255,((~n)>>>8)&255],raw.subarray(p,p+n));p+=n}z.push(be((b<<16)|a));return concat([[137,80,78,71,13,10,26,10],chunk("IHDR",Uint8Array.from([...be(w),...be(h),8,6,0,0,0])),chunk("IDAT",concat(z)),chunk("IEND",new Uint8Array())])}
function sha256(bytes){const K=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2],H=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];const n=Math.ceil((bytes.length+9)/64)*64,raw=new Uint8Array(n);raw.set(bytes);raw[bytes.length]=128;raw.set(be(bytes.length*8),n-4);const rr=(x,n)=>(x>>>n)|(x<<(32-n)),W=new Int32Array(64);for(let p=0;p<n;p+=64){for(let i=0;i<16;i++)W[i]=u32(raw,p+i*4);for(let i=16;i<64;i++){const x=W[i-15],y=W[i-2];W[i]=W[i-16]+(rr(x,7)^rr(x,18)^(x>>>3))+W[i-7]+(rr(y,17)^rr(y,19)^(y>>>10))}let [a,b,c,d,e,f,g,h]=H;for(let i=0;i<64;i++){const t=(h+(rr(e,6)^rr(e,11)^rr(e,25))+((e&f)^(~e&g))+K[i]+W[i])|0,q=((rr(a,2)^rr(a,13)^rr(a,22))+((a&b)^(a&c)^(b&c)))|0;h=g;g=f;f=e;e=(d+t)|0;d=c;c=b;b=a;a=(t+q)|0}for(let i=0;i<8;i++)H[i]=(H[i]+[a,b,c,d,e,f,g,h][i])|0}return H.map(v=>(v>>>0).toString(16).padStart(8,"0")).join("")}
function inside(x,y,poly){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [a,b]=poly[i],[d,e]=poly[j];if((b>y)!==(e>y)&&x<(d-a)*(y-b)/(e-b)+a)c=!c}return c}
function crop(src,poly){const xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1]),x0=Math.floor(Math.min(...xs))-2,y0=Math.floor(Math.min(...ys))-2,w=Math.ceil(Math.max(...xs))-x0+2,h=Math.ceil(Math.max(...ys))-y0+2;const p=new Uint8Array(w*h*4);let transparent=0,partial=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){let hit=0;for(const yy of [.25,.75])for(const xx of [.25,.75])if(inside(x+x0+xx,y+y0+yy,poly))hit++;const i=(y*w+x)*4,j=((y+y0)*src.w+x+x0)*src.bpp;if(hit){p[i]=src.pixels[j];p[i+1]=src.pixels[j+1];p[i+2]=src.pixels[j+2];p[i+3]=Math.round(hit*255/4);if(hit<4)partial++}else transparent++}return {w,h,bytes:encode(w,h,p),transparent,partial,rect:[x0,y0,w,h]}}
const oct=(x,y,w,h,c)=>[[x+c,y],[x+w-c,y],[x+w,y+c],[x+w,y+h-c],[x+w-c,y+h],[x+c,y+h],[x,y+h-c],[x,y+c]];
const ell=(x,y,w,h)=>Array.from({length:64},(_,i)=>[x+w/2+Math.cos(i*Math.PI/32)*w/2,y+h/2+Math.sin(i*Math.PI/32)*h/2]);
function definitions(group){const a=[];const add=(id,cat,poly,use,display,safe=null,mode="fixed-ratio")=>a.push({id,cat,poly,use,display,safe,mode});
if(group==="common"){
add("button.decorated.navy","buttons",oct(20,25,350,75,23),"강조 보조 버튼",[175,38],[65,12,220,50]);
add("button.primary.gold","buttons",oct(20,114,350,75,23),"주요 행동",[175,38],[65,12,220,50]);
add("button.secondary.ivory","buttons",oct(23,202,342,66,19),"밝은 보조 버튼",[171,33],[65,10,210,46]);
add("button.disabled.gray","buttons",oct(24,283,340,54,15),"비활성 버튼",[170,27],[65,8,210,38]);
for(const [name,y] of [["next-double",26],["back",114],["close",200],["check",277]])add("icon.control."+name,"icons",oct(397,y,88,62,12),name,[44,31],null,"icon");
for(const [name,x] of [["attack",1116],["defense",1199],["aim",1283],["speed",1367],["scout",1450]])add("icon.action."+name,"icons",oct(x,593,70,68,9),name,[35,34],null,"icon");
for(const [name,x] of [["flag",1116],["records",1200],["roster",1284],["shop",1368],["facility",1451]])add("icon.menu."+name,"icons",oct(x,686,70,69,10),name,[35,35],null,"icon");
for(const [name,x] of [["chat",1126],["settings",1434]])add("icon.menu."+name,"icons",oct(x,75,88,76,12),name,[44,38],null,"icon");
add("panel.standard.navy","panels",[[628,359],[1066,359],[1083,375],[1083,578],[1068,591],[627,591],[612,574],[612,379]],"장식 정보 패널",[236,116],[30,25,410,175]);
add("panel.landscape.ivory","panels",[[1131,318],[1500,318],[1517,335],[1517,539],[1499,554],[1129,554],[1113,537],[1113,337]],"밝은 정보 카드",[202,118],[25,20,350,180]);
add("navigation.bottom.frame","navigation",oct(17,805,441,74,10),"하단 통합바 후보",[352,59],[18,10,405,54]);
add("ornament.speech.ivory","ornaments",[[44,636],[214,636],[226,652],[444,652],[456,664],[456,759],[442,772],[85,772],[68,783],[48,789],[57,772],[36,772],[21,758],[21,658]],"서사 말칸 후보",[348,122],[26,44,390,82]);
for(const [name,x] of [["back",24],["forward",90]])add("navigation.page."+name,"navigation",oct(x,896,42,41,7),"페이지 이동",[28,28],null,"icon");
for(const [name,x] of [["unchecked",25],["checked",91],["ivory",156]])add("control.checkbox."+name,"controls",oct(x,966,37,37,5),"체크박스",[24,24],null,"icon");
for(const [name,x] of [["off",237],["on",287]])add("control.radio."+name,"controls",ell(x,969,31,32),"라디오 버튼",[24,24],null,"icon");
add("control.toggle.on","controls",[[372,966],[405,966],[418,971],[425,984],[420,998],[407,1004],[371,1004],[358,998],[352,985],[357,974]],"토글 ON",[52,27]);
add("control.toggle.off","controls",[[462,966],[497,966],[510,971],[516,984],[511,998],[498,1004],[462,1004],[450,998],[445,985],[450,973]],"토글 OFF",[52,27]);
}
if(group==="battle"){
add("hud.pause","hud",ell(1391,20,127,128),"전투 일시정지",[44,44],null,"icon");
for(const [name,x,y] of [["attack",1236,215],["defense",1335,215],["movement",1434,215],["growth",1236,326],["aim",1335,326],["duration",1434,326]])add("icon.battle."+name,"icons",oct(x,y,85,85,12),name,[32,32],null,"icon");
for(const [name,x] of [["attack",258],["burst",499],["flag",739],["recovery",980]])add("card.tactical."+name,"cards",[[x+14,203],[x+87,203],[x+109,189],[x+130,203],[x+204,203],[x+218,217],[x+218,453],[x+203,470],[x+126,470],[x+109,483],[x+92,470],[x+14,470],[x,454],[x,218]],"전술 카드 주제별 프레임(등급 아님)",[110,147],[15,200,192,65]);
add("hud.info.navy","hud",oct(655,844,329,144,13),"전투 정보 패널",[164,72],[17,30,295,100]);
for(const [name,x] of [["retry",1017],["next",1206],["home",1376]])add("button.result."+name,"buttons",oct(x,868,name==="home"?145:name==="next"?150:168,100,18),"결과 화면 행동",[84,50]);
add("panel.modal.titled","panels",[[39,841],[165,841],[195,818],[440,818],[469,841],[606,841],[626,860],[626,979],[607,998],[37,998],[17,980],[17,860]],"제목 있는 정보 프레임",[305,90],[26,70,565,100]);
}
if(group==="menu"){
for(const [id,x,y] of [["icon.menu.campfire",113,113],["icon.menu.map",606,113],["icon.menu.roster",1097,113],["icon.resource.coins",113,587],["icon.menu.settings",606,587],["icon.menu.records",1097,587]])add(id,"icons",oct(x,y,324,324,67),"공통 메뉴 아이콘",[40,40],null,"icon");
}
if(group==="management"){
add("button.secondary.navy","buttons",[[1243,517],[1494,517],[1521,549],[1494,582],[1243,582],[1215,549]],"보조 버튼",[154,33],[35,10,238,48]);
add("button.secondary.paper","buttons",[[1243,599],[1494,599],[1521,631],[1494,664],[1243,664],[1215,631]],"밝은 보조 버튼",[154,33],[35,10,238,48]);
for(const [name,x] of [["navy",1221],["ivory",1325],["disabled",1425]])add("button.compact."+name,"buttons",oct(x,704,97,43,9),"소형 버튼",[64,29],[10,7,77,28]);
for(const [name,x] of [["back",1230],["forward",1307],["home",1383],["settings",1459]])add("navigation.control."+name,"navigation",oct(x,778,56,56,10),"관리 화면 제어",[32,32],null,"icon");
}
return a}
function extract(bytes,group,start=0,end=Infinity){const img=decode(bytes);if(img.w!==1536||img.h!==1024)throw Error("Unexpected source dimensions");return definitions(group).slice(start,end).map(d=>({...d,...crop(img,d.poly)}))}
if(typeof module!=="undefined")module.exports={extract,sha256,decode,definitions};
if(typeof require!=="undefined"&&typeof module!=="undefined"&&require.main===module){const fs=require("node:fs"),path=require("node:path");const [source,out,group="common"]=process.argv.slice(2);for(const a of extract(fs.readFileSync(source),group)){const dir=path.join(out,a.cat);fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,a.id.replaceAll(".","-")+".png"),a.bytes)}}
