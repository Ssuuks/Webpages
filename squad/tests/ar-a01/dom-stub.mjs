// Forgiving DOM stub for the A01 product-path run. NOT a browser: no layout, no paint, no IndexedDB
// (the app falls back to its in-memory store), so reload/reconnect and real input are not covered here.
const store=new WeakMap();
function stub(name='el'){
  const fn=function(){};
  const props=Object.create(null);
  const p=new Proxy(fn,{
    get(t,k){
      if(k===Symbol.toPrimitive)return ()=>0;
      if(k===Symbol.iterator)return function*(){};
      if(k==='then')return undefined;
      if(k in props)return props[k];
      if(k==='addEventListener')return (type,f)=>{(props.__ls??=[]).push([type,f]);};
      if(k==='removeEventListener')return ()=>{};
      if(k==='__fire')return (type,ev={})=>{for(const [t,f] of props.__ls??[])if(t===type)f({preventDefault(){},stopPropagation(){},target:p,currentTarget:p,button:0,pointerId:1,clientX:0,clientY:0,key:'',...ev});};
      if(k==='hidden'||k==='disabled'||k==='checked')return false;
      if(k==='textContent'||k==='innerHTML'||k==='value'||k==='className'||k==='id')return '';
      if(['width','height','clientWidth','clientHeight','offsetWidth','offsetHeight','length','scrollTop','left','top','right','bottom'].includes(k))return k==='length'?0:100;
      if(k==='style'||k==='dataset'||k==='classList'){props[k]=k==='classList'?stub('cl'):{setProperty(){},removeProperty(){}};return props[k];}
      if(k==='children'||k==='childNodes'){props[k]=[stub('c0'),stub('c1'),stub('c2')];return props[k];}
      if(k==='getBoundingClientRect')return ()=>({left:0,top:0,width:100,height:100,right:100,bottom:100});
      if(k==='getContext')return ()=>stub('ctx');
      if(k==='querySelectorAll'||k==='getElementsByTagName'||k==='getElementsByClassName')return ()=>[];
      if(k==='measureText')return ()=>({width:10});
      if(k==='getImageData'||k==='createImageData')return ()=>({data:new Uint8ClampedArray(4*100*100),width:100,height:100});
      if(k==='contains')return ()=>false;
      if(k==='matches')return ()=>false;
      if(k==='closest')return (q)=>String(q).startsWith('.')?stub('closest'):null;   // ancestors by class exist; id lookups miss
      return stub(String(k));
    },
    set(t,k,v){props[k]=v;return true;},
    apply(){return stub(name+'()');},
    construct(){return stub('new '+name);},
  });
  return p;
}
// Elements marked hidden in squad/index.html start hidden here too (screens, dialogs, notices).
import { readFileSync } from 'node:fs';
function hiddenIds(){
  const html=readFileSync(new URL('../../index.html',import.meta.url),'utf8');
  const ids=new Set();
  for(const m of html.matchAll(/<[a-z][^>]*>/g)){const id=/\bid="([^"]+)"/.exec(m[0]);if(id&&/\shidden(\s|>|=)/.test(m[0]))ids.add(id[1]);}
  return ids;
}
export function install(){
  const els=new Map();
  const startHidden=hiddenIds();
  const listeners=[];
  const doc=stub('document');
  const el=id=>{if(!els.has(id)){const e=stub('#'+id);if(startHidden.has(id))e.hidden=true;els.set(id,e);}return els.get(id);};
  const document=new Proxy({},{get(t,k){
    if(k==='getElementById')return el;
    if(k==='querySelector')return s=>el(s);
    if(k==='createElement')return tag=>{const e=stub('<'+tag+'>');return e;};
    if(k==='addEventListener')return (type,fn)=>listeners.push([type,fn]);
    if(k==='visibilityState')return 'visible';
    if(k==='hidden')return false;
    if(k==='fonts')return {ready:Promise.resolve(),load:()=>Promise.resolve()};
    return doc[k];
  }});
  globalThis.document=document;
  globalThis.window=globalThis;
  globalThis.addEventListener=(type,fn)=>listeners.push([type,fn]);
  globalThis.removeEventListener=()=>{};
  globalThis.matchMedia=()=>({matches:false,addEventListener(){},addListener(){}});
  globalThis.__raf=[];globalThis.requestAnimationFrame=(f)=>{globalThis.__raf.push(f);return globalThis.__raf.length;};globalThis.cancelAnimationFrame=()=>{};
  globalThis.devicePixelRatio=1;globalThis.innerWidth=400;globalThis.innerHeight=800;
  const m=new Map();
  globalThis.localStorage={getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),key:i=>[...m.keys()][i]??null,get length(){return m.size;}};
  globalThis.sessionStorage=globalThis.localStorage;
  globalThis.Image=class{constructor(){this._s='';this.style={setProperty(){},removeProperty(){}};this.classList=stub('cl');}remove(){}addEventListener(t,f){if(t==='load')this._l=f;}removeEventListener(){}decode(){return Promise.resolve();}get src(){return this._s;}set src(v){this._s=String(v);queueMicrotask(()=>{this.onload?.();this._l?.();});}};
  // The default VD04 map observes its host even before settlement. This stub
  // has no layout engine, so deliver the initial observation asynchronously.
  globalThis.ResizeObserver=class{
    constructor(callback){this.callback=callback;this.targets=new Set();}
    observe(target){
      if(this.targets.has(target))return;
      this.targets.add(target);
      queueMicrotask(()=>{if(this.targets.has(target))this.callback([{target,contentRect:target.getBoundingClientRect()}],this);});
    }
    unobserve(target){this.targets.delete(target);}
    disconnect(){this.targets.clear();}
  };
  globalThis.OffscreenCanvas=class{constructor(){return stub('offscreen');}};
  globalThis.HTMLElement=class{};globalThis.Path2D=class{constructor(){return stub('path');}};
  globalThis.AudioContext=undefined;
  globalThis.ImageData=class{constructor(a,w,h){if(typeof a==='number'){h=w;w=a;a=new Uint8ClampedArray(4*w*h);}this.data=a;this.width=w;this.height=h??a.length/4/w;}};
  globalThis.history={pushState(){},replaceState(){},back(){}};
  Object.defineProperty(globalThis,'location',{value:{search:'',hash:'',href:'http://localhost/squad/',reload(){}},configurable:true});
  globalThis.screen={orientation:{type:'portrait'}};
  return {els,listeners};
}
