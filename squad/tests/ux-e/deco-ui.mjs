// Isolated DOM/port test, not a browser or actual M05 settlement test.
import test from 'node:test';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../../assets/decoview.js',import.meta.url),'utf8');
const compile=new Function('BUILDINGS','decoInfo','joyInfo','decoRaster','document',source.replace(/^import .*;\n/gm,'').replace('export function createDecoView','function createDecoView')+'\nreturn createDecoView;');
test('deco UI lock, pending, committed refresh and rejection',async()=>{

const check = (condition, label) => { if (!condition) throw new Error(label); };
class Element {
  constructor(){this.children=[];this.style={};this.listeners={};this.disabled=false;this.textContent='';}
  append(...children){this.children.push(...children);}
  prepend(...children){this.children.unshift(...children);}
  replaceChildren(...children){this.children=children;}
  get childElementCount(){return this.children.length;}
  setAttribute(){}
  addEventListener(type,fn){this.listeners[type]=fn;}
  click(){if(!this.disabled)this.listeners.click?.();}
}
const els=new Map();
const document={createElement:()=>new Element(),getElementById:id=>{if(!els.has(id))els.set(id,new Element());return els.get(id);}};
const state={coins:1000,town:{place:{plaza:[]}}};
const owned={id:'bench',name:'벤치',from:'상점',n:1,placed:0};
const shopItem={id:'bench',name:'벤치',price:800,n:1,max:3};
const shop={open:true,why:'',items:[shopItem]};
const info={slots:{plaza:2},place:{plaza:[]},owned:[owned],shop};
const calls=[],messages=[];
let resolveCommand;
const view=compile([],()=>info,()=>({name:'보통',score:0,coin:0,shops:[]}),()=>null,document)({
  data:()=>state,open(){},sfx:{click(){},buy(){},deny(){}},toast:m=>messages.push(m),
  village:cmd=>{calls.push(cmd);return new Promise(resolve=>{resolveCommand=resolve;});}
});
const get=id=>document.getElementById(id);
const buy=()=>get('decoShopItems').children[0].children.at(-1);
const flush=async()=>{await Promise.resolve();await Promise.resolve();};
view.open();
check(!buy().disabled,'available purchase');
shop.why='비상';view.open();check(buy().disabled,'emergency lock');
shop.why='';state.coins=799;view.open();check(buy().disabled&&buy().textContent==='코인 부족','wallet lock');
state.coins=1000;view.open();
const original=buy();original.click();original.click();
check(calls.length===1&&calls[0].expectedCount===1&&buy().disabled,'pending purchase / double click');
state.coins=200;shopItem.n=2;owned.n=2;resolveCommand({ok:true});await flush();
check(buy().disabled&&buy().textContent==='코인 부족'&&get('decoJoyDetail').textContent.includes('200코인'),'committed purchase refresh');
get('decoInventory').children[0].click();const slot=get('decoSlots').children[0];slot.click();slot.click();
check(calls.length===2&&calls[1].type==='place-decor'&&calls[1].id==='bench','pending place');
info.place.plaza.push('bench');state.town.place.plaza.push('bench');owned.placed=1;resolveCommand({ok:true});await flush();
const occupied=get('decoSlots').children[0];check(occupied.textContent.includes('빼기'),'committed placement refresh');
occupied.click();occupied.click();
check(calls.length===3&&calls[2].expectedId==='bench'&&calls[2].index===0,'pending remove');
resolveCommand({ok:false,why:'상태 변경'});await flush();
check(!get('decoSlots').children[0].disabled&&messages.includes('상태 변경'),'rejected action refresh and feedback');
get('decoSlots').children[0].click();info.place.plaza=[];state.town.place.plaza=[];owned.placed=0;resolveCommand({ok:true});await flush();
check(get('decoSlots').children[0].textContent==='빈 칸','committed removal refresh');

});
