// Reproduce A21–25 material rows from the exact original candidate PNGs.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
function inflateZlib(bytes,limit){const out=inflateSync(bytes,{maxOutputLength:limit});if(out.length!==limit)throw Error('PNG size mismatch');return out;}
function png(data){let w,h,depth,type,interlace,pal,alpha,parts=[];const u32=(p)=>((data[p]*16777216)+(data[p+1]<<16)+(data[p+2]<<8)+data[p+3]);if(data[0]!==137||data[1]!==80||data[2]!==78||data[3]!==71)throw Error("not PNG");for(let p=8;p+12<=data.length;){const n=u32(p),tag=String.fromCharCode(...data.subarray(p+4,p+8)),a=data.subarray(p+8,p+8+n);if(p+12+n>data.length)throw Error("chunk length");if(tag==="IHDR"){w=u32(p+8);h=u32(p+12);depth=a[8];type=a[9];interlace=a[12];}if(tag==="IDAT")parts.push(a);if(tag==="PLTE")pal=a;if(tag==="tRNS")alpha=a;p+=n+12;if(tag==="IEND")break;}if(depth!==8||interlace!==0||![2,3,6].includes(type)||!w||!h||w*h>4000000)throw Error(`unsupported PNG ${w}x${h} depth ${depth} type ${type} interlace ${interlace}`);const ch=type===6?4:type===2?3:1,row=w*ch,joined=new Uint8Array(parts.reduce((n,a)=>n+a.length,0));let o=0;for(const a of parts){joined.set(a,o);o+=a.length;}const raw=inflateZlib(joined,(row+1)*h),pix=new Uint8Array(row*h),rgba=new Uint8Array(w*h*4);
function paeth(a,b,c){const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c;}
for(let y=0;y<h;y++){const f=raw[y*(row+1)];if(f>4)throw Error("unknown PNG filter");for(let x=0;x<row;x++){const i=y*row+x,a=x>=ch?pix[i-ch]:0,b=y?pix[i-row]:0,c=y&&x>=ch?pix[i-row-ch]:0;pix[i]=(raw[y*(row+1)+1+x]+(f===0?0:f===1?a:f===2?b:f===3?Math.floor((a+b)/2):paeth(a,b,c)))&255;}}
for(let i=0;i<w*h;i++){let k=i*ch,j=i*4;if(type===3){if(!pal||pix[k]*3+2>=pal.length)throw Error("bad palette");rgba[j]=pal[pix[k]*3];rgba[j+1]=pal[pix[k]*3+1];rgba[j+2]=pal[pix[k]*3+2];rgba[j+3]=alpha?.[pix[k]]??255;}else{rgba[j]=pix[k];rgba[j+1]=pix[k+1];rgba[j+2]=pix[k+2];rgba[j+3]=type===6?pix[k+3]:255;}}return{w,h,rgba};}

function graft(img,frames,cw,ch){if(img.w!==cw*3||img.h!==ch*2)throw Error("grid");return frames.map((f,i)=>{const w=f[0].length,hh=f.length,ox=i%3*cw,oy=Math.floor(i/3)*ch;let l=cw,t=ch,rr=-1,b=-1;for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){if(img.rgba[((oy+y)*img.w+ox+x)*4+3]>=128){l=Math.min(l,x);t=Math.min(t,y);rr=Math.max(rr,x);b=Math.max(b,y)}}if(rr<l)throw Error("empty");let minX=w,minY=hh,maxX=-1,maxY=-1;for(let y=0;y<hh;y++)for(let x=0;x<w;x++)if(f[y][x]!=="."){minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y)}const samples=[];const groups=["hbB","oO"];for(let y=0;y<hh;y++)for(let x=0;x<w;x++){let k=f[y][x],g=groups.findIndex(s=>s.includes(k));if(g<0)continue;const sx=Math.round(l+(x-minX)*(rr-l)/Math.max(1,maxX-minX)),sy=Math.round(t+(y-minY)*(b-t)/Math.max(1,maxY-minY)),j=((oy+sy)*img.w+ox+sx)*4;if(img.rgba[j+3]<128)continue;const lum=.2126*img.rgba[j]+.7152*img.rgba[j+1]+.0722*img.rgba[j+2];samples.push({x,y,k,g,lum})}let rows=f.map(s=>s.split(""));for(let g=0;g<groups.length;g++){let a=samples.filter(x=>x.g===g).sort((x,y)=>x.lum-y.lum);if(a.length<6)continue;let lo=a[Math.floor(a.length*.24)].lum,hi=a[Math.floor(a.length*.80)].lum;if(hi-lo<12)continue;for(const v of a){const group=groups[g],idx=group.indexOf(v.k);let next=v.lum<=lo?Math.min(idx+1,group.length-1):v.lum>=hi?Math.max(idx-1,0):idx;rows[v.y][v.x]=group[next]}}return rows.map(s=>s.join(""))})}
const art=readFileSync('squad/assets/pix/art.js','utf8');
const src=art.slice(art.indexOf('const B12'),art.indexOf('/* 앞모습 병사'))+art.slice(art.indexOf('function over('),art.indexOf('/* ---------------- 좀비(앞모습)'));
const original=Function(src+'return {sq10:sq10Frames(),sq100:hvFrames(),sq1000:tankFrames(),medic:crowdFrames(MED_HEAD,MED_BODY,12),sniper:crowdFrames(SNP_HEAD,SNP_BODY,12)}')();
const specs=[
  {
    "id": "A21",
    "name": "sq10",
    "path": "squad/art-concepts/remaster/v13/allies/sq10/sq10-size-test-18x18-v01.png",
    "sha": "b470040cf4e803b12511d61746ddbb6040c7780e",
    "cell": [
      18,
      18
    ],
    "frames": 6,
    "changed": 110,
    "mask": "unchanged",
    "protectedKeys": "all except hbB/oO",
    "expr": "sq10Frames()"
  },
  {
    "id": "A22",
    "name": "sq100",
    "path": "squad/art-concepts/remaster/v13/allies/sq100/sq100-size-test-v01.png",
    "sha": "59f952047d2f0d684b15d521d212080e5380cfa1",
    "cell": [
      22,
      22
    ],
    "frames": 6,
    "changed": 177,
    "mask": "unchanged",
    "protectedKeys": "all except hbB/oO",
    "expr": "hvFrames()"
  },
  {
    "id": "A23",
    "name": "sq1000",
    "path": "squad/art-concepts/remaster/v13/allies/sq1000/sq1000-size-test-v01.png",
    "sha": "9076bf921ea4921d31349bc9896151e61fde8bbc",
    "cell": [
      30,
      22
    ],
    "frames": 6,
    "changed": 271,
    "mask": "unchanged",
    "protectedKeys": "all except hbB/oO",
    "expr": "tankFrames()"
  },
  {
    "id": "A24",
    "name": "medic",
    "path": "squad/art-concepts/remaster/v13/allies/medic/medic-size-test-v01.png",
    "sha": "ba65724ac8ebeffa748e9ab07c5061d4a2a8d6cb",
    "cell": [
      14,
      14
    ],
    "frames": 6,
    "changed": 48,
    "mask": "unchanged",
    "protectedKeys": "all except hbB/oO",
    "expr": "crowdFrames(MED_HEAD, MED_BODY, 12)"
  },
  {
    "id": "A25",
    "name": "sniper",
    "path": "squad/art-concepts/remaster/v13/allies/sniper/sniper-size-test-v01.png",
    "sha": "81393625ccc3589c3c36241cf260e700f83178fb",
    "cell": [
      14,
      14
    ],
    "frames": 6,
    "changed": 43,
    "mask": "unchanged",
    "protectedKeys": "all except hbB/oO",
    "expr": "crowdFrames(SNP_HEAD, SNP_BODY, 12)"
  }
];
for(const s of specs){const bytes=readFileSync(s.path),sha=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');if(sha!==s.sha)throw Error('source SHA mismatch '+s.id);console.log(s.name,JSON.stringify(graft(png(bytes),original[s.name],...s.cell)));}
