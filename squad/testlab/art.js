const $=id=>document.getElementById(id);
const img=$('image'),meta=$('assetMeta'),query=new URLSearchParams(location.search);
let records=[],generation=0;
function assetUrl(path){if(typeof path!=='string'||!/^squad\/(?:assets|art-concepts)\/[a-zA-Z0-9_./-]+\.(?:webp|png|gif|jpe?g)$/i.test(path)||path.split('/').includes('..'))return null;return new URL(path.slice(6),document.baseURI);}
function zoom(){const z=$('zoom').value;img.className=($('filter').value==='pixel'?'pixel ':'')+(z==='fit'?'fit':'');img.style.width=z==='fit'?'auto':Math.max(1,img.naturalWidth*Number(z))+'px';img.style.height='auto';}
function share(){const url=new URL(location.href);for(const id of ['asset','zoom','filter'])url.searchParams.set(id,$(id).value);history.replaceState(null,'',url);return url.href;}
$('share').onclick=async()=>{const u=share();try{await navigator.clipboard.writeText(u);$('share').textContent='복사 완료';}catch{$('share').textContent='주소창에 기록됨';}};
function display(restart=false){const r=records.find(x=>x.assetId===$('asset').value);if(!r)return;const u=assetUrl(r.file.path),g=++generation;
  img.hidden=true;meta.textContent=r.assetId+' · '+r.file.path+' · '+(r.file.width||'?')+'×'+(r.file.height||'?')+' · '+(r.review?.adoption||'미기록');
  img.onload=()=>{if(g!==generation)return;img.hidden=false;zoom();};img.onerror=()=>{if(g!==generation)return;meta.textContent+=' · 파일 로드 실패';};
  if(restart)u.searchParams.set('reload',String(Date.now()));img.alt=r.assetId;img.src=u.href;share();
}
$('asset').onchange=()=>display();$('restart').onclick=()=>display(true);$('zoom').onchange=$('filter').onchange=()=>{zoom();share();};
try{const r=await fetch('./art-concepts/ART-DELIVERY.json',{cache:'no-store'});if(!r.ok)throw new Error('납품 원장 '+r.status);const m=await r.json();
  records=m.assets.filter(x=>assetUrl(x.file?.path));for(const x of records)$('asset').add(new Option((x.category||'asset')+' · '+x.assetId,x.assetId));
  for(const id of ['asset','zoom','filter'])if([...$(id).options].some(o=>o.value===query.get(id)))$(id).value=query.get(id);
  if(records.length)display();else meta.textContent='등록된 이미지 납품 파일이 없습니다.';
}catch(e){meta.textContent='오류: '+e.message;meta.classList.add('error');}