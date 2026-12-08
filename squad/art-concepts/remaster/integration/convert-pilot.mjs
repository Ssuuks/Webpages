// Offline candidate-only PNG to logical rows. No runtime registration.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
function inflateZlib(bytes,limit){const out=inflateSync(bytes,{maxOutputLength:limit});if(out.length!==limit)throw Error('PNG size mismatch');return out;}
function png(data){let w,h,depth,type,interlace,pal,alpha,parts=[];const u32=(p)=>((data[p]*16777216)+(data[p+1]<<16)+(data[p+2]<<8)+data[p+3]);if(data[0]!==137||data[1]!==80||data[2]!==78||data[3]!==71)throw Error("not PNG");for(let p=8;p+12<=data.length;){const n=u32(p),tag=String.fromCharCode(...data.subarray(p+4,p+8)),a=data.subarray(p+8,p+8+n);if(p+12+n>data.length)throw Error("chunk length");if(tag==="IHDR"){w=u32(p+8);h=u32(p+12);depth=a[8];type=a[9];interlace=a[12];}if(tag==="IDAT")parts.push(a);if(tag==="PLTE")pal=a;if(tag==="tRNS")alpha=a;p+=n+12;if(tag==="IEND")break;}if(depth!==8||interlace!==0||![2,3,6].includes(type)||!w||!h||w*h>4000000)throw Error(`unsupported PNG ${w}x${h} depth ${depth} type ${type} interlace ${interlace}`);const ch=type===6?4:type===2?3:1,row=w*ch,joined=new Uint8Array(parts.reduce((n,a)=>n+a.length,0));let o=0;for(const a of parts){joined.set(a,o);o+=a.length;}const raw=inflateZlib(joined,(row+1)*h),pix=new Uint8Array(row*h),rgba=new Uint8Array(w*h*4);
function paeth(a,b,c){const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c;}
for(let y=0;y<h;y++){const f=raw[y*(row+1)];if(f>4)throw Error("unknown PNG filter");for(let x=0;x<row;x++){const i=y*row+x,a=x>=ch?pix[i-ch]:0,b=y?pix[i-row]:0,c=y&&x>=ch?pix[i-row-ch]:0;pix[i]=(raw[y*(row+1)+1+x]+(f===0?0:f===1?a:f===2?b:f===3?Math.floor((a+b)/2):paeth(a,b,c)))&255;}}
for(let i=0;i<w*h;i++){let k=i*ch,j=i*4;if(type===3){if(!pal||pix[k]*3+2>=pal.length)throw Error("bad palette");rgba[j]=pal[pix[k]*3];rgba[j+1]=pal[pix[k]*3+1];rgba[j+2]=pal[pix[k]*3+2];rgba[j+3]=alpha?.[pix[k]]??255;}else{rgba[j]=pix[k];rgba[j+1]=pix[k+1];rgba[j+2]=pix[k+2];rgba[j+3]=type===6?pix[k+3]:255;}}return{w,h,rgba};}
function convert(img,spec){
const [cw,ch]=spec.cell,[tw,th]=spec.logical,[cols,rows]=spec.grid;if(img.w!==cw*cols||img.h!==ch*rows)throw Error("grid mismatch");const palette=Object.entries(spec.pal).map(([key,hex])=>[key,[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))]);const all=[];let left=cw,right=-1,top=ch,bottom=-1;
for(let i=0;i<spec.frames.length;i++){const ox=(i%cols)*cw,oy=Math.floor(i/cols)*ch;let l=cw,r=-1,t=ch,b=-1;for(let y=0;y<ch;y++)for(let x=0;x<cw;x++)if(img.rgba[((oy+y)*img.w+ox+x)*4+3]>=128){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}if(r<l)throw Error("empty source "+i);all.push({ox,oy,bounds:[l,t,r,b]});left=Math.min(left,l);right=Math.max(right,r);top=Math.min(top,t);bottom=Math.max(bottom,b);}
const scale=Math.min(tw/(right-left+1),th/(bottom-top+1));const sx=(left+right+1)/2,sy=bottom+1;
const res=all.map(({ox,oy,bounds},i)=>{let grid=[],l=tw,r=-1,t=th,b=-1,count=0;for(let y=0;y<th;y++){let line="";for(let x=0;x<tw;x++){let cr=0,cg=0,cb=0,weight=0;const S=6;for(let v=0;v<S;v++)for(let u=0;u<S;u++){const xx=Math.floor(sx+(x+(u+.5)/S-tw/2)/scale),yy=Math.floor(sy+(y+(v+.5)/S-th)/scale);if(xx<0||xx>=cw||yy<0||yy>=ch)continue;const p=((oy+yy)*img.w+ox+xx)*4,a=img.rgba[p+3]/255;weight+=a;cr+=a*img.rgba[p];cg+=a*img.rgba[p+1];cb+=a*img.rgba[p+2];}if(weight< S*S*.32){line+=".";continue;}const rgb=[cr/weight,cg/weight,cb/weight];let best="K",d=Infinity;for(const [k,c] of palette){const q=(c[0]-rgb[0])**2+(c[1]-rgb[1])**2+(c[2]-rgb[2])**2;if(q<d){d=q;best=k;}}line+=best;count++;l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}grid.push(line);}if(!count)throw Error("empty converted frame");return{pose:spec.frames[i],sourceBounds:bounds,logicalBounds:[l,t,r,b],opaque:count,rows:grid};});return {scale,sourceUnion:[left,top,right,bottom],logical:spec.logical,sourceCell:spec.cell,frames:res};}
const specs=[
  {
    "id": "soldier",
    "source": "squad/art-concepts/remaster/v13/allies/soldier/soldier-size-test-14x14-v01.png",
    "sha": "d607cbbda7cbe0bfd2e5cd73c701bf886bf88691",
    "cell": [
      14,
      14
    ],
    "grid": [
      3,
      2
    ],
    "logical": [
      12,
      12
    ],
    "frames": [
      "walk0",
      "walk1",
      "walk2",
      "walk3",
      "idle0",
      "idle1"
    ],
    "pal": {
      "K": "#2B1D2E",
      "W": "#FFFFFF",
      "s": "#FFD2AE",
      "S": "#EDB08C",
      "p": "#FF8FA8",
      "k": "#5A3B2E",
      "g": "#596277",
      "G": "#8A93A6",
      "H": "#DDF3FF",
      "h": "#6CC0FF",
      "b": "#3E8BEA",
      "B": "#2B5EB8",
      "c": "#3567C9",
      "n": "#2D3D74",
      "o": "#E2AE62",
      "O": "#A8733C"
    }
  },
  {
    "id": "grunt",
    "source": "squad/art-concepts/remaster/v13/enemies/grunt/grunt-size-test-14x15-v01.png",
    "sha": "4454deffcee3ea2a2bbf7c8475c70db46df4879c",
    "cell": [
      14,
      15
    ],
    "grid": [
      3,
      2
    ],
    "logical": [
      12,
      13
    ],
    "frames": [
      "walk0",
      "walk1",
      "walk2",
      "walk3",
      "lunge0",
      "lunge1"
    ],
    "pal": {
      "K": "#2B1D2E",
      "W": "#FFFFFF",
      "s": "#FFD2AE",
      "S": "#EDB08C",
      "p": "#FF8FA8",
      "k": "#5A3B2E",
      "g": "#8FD16A",
      "G": "#5E9E4B",
      "L": "#F2E6C8",
      "u": "#9A73D1",
      "U": "#6A4BA0",
      "l": "#4A3D6E",
      "f": "#3A3348",
      "t": "#FF7F9E",
      "m": "#7A2E4A"
    }
  },
  {
    "id": "hero_mungchi",
    "source": "squad/art-concepts/remaster/batches/A06/hero-mungchi-15f-v01.png",
    "sha": "8d430ab6710937ff09df92d39630b5b77898ed91",
    "cell": [
      72,
      88
    ],
    "grid": [
      5,
      3
    ],
    "logical": [
      16,
      20
    ],
    "frames": [
      "walk0",
      "walk1",
      "walk2",
      "walk3",
      "flap0",
      "flap1",
      "flap2",
      "flap3",
      "idle0",
      "idle1",
      "ko",
      "skill0",
      "skill1",
      "look",
      "blink"
    ],
    "pal": {
      "K": "#2B1D2E",
      "W": "#FFFFFF",
      "s": "#FFD2AE",
      "S": "#EDB08C",
      "p": "#FF8FA8",
      "k": "#5A3B2E",
      "m": "#9E4A6E",
      "M": "#7A2E4A",
      "t": "#FF8FA8",
      "H": "#FFD08A",
      "h": "#FF9F43",
      "b": "#E0782A",
      "B": "#B4561A",
      "i": "#F0A030",
      "I": "#B86A1A",
      "j": "#4A2A10",
      "n": "#3A4C8C",
      "N": "#1F2A55",
      "v": "#1B1F3A",
      "V": "#4A5A9A",
      "c": "#3567C9",
      "C": "#2B5EB8",
      "y": "#FFD84A",
      "Y": "#FFF09A",
      "d": "#D08A12",
      "e": "#FF9F43",
      "E": "#D9731F",
      "w": "#FFF1DE",
      "L": "#FFF1DE"
    }
  }
];
const candidates=specs.map(s=>{const bytes=readFileSync(s.source);const sha=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');if(sha!==s.sha)throw Error('Source changed: '+s.source);return {id:s.id,source:s.source,sha:s.sha,...convert(png(bytes),s)};});
writeFileSync(new URL('./pilot-rows.json',import.meta.url),JSON.stringify({status:'candidate-only; runtime geometry and visual gates pending',candidates,errors:[]},null,2)+'\n');
