import {readPackage} from './package.js'
const $=id=>document.getElementById(id)
const library=$('library'), page=$('page'), play=$('play'), status=$('notice')
let db,current,index,artUrl,timeout
const sample=':example'
function notify(message){
  clearTimeout(timeout)
  status.textContent=message
  status.hidden=false
  timeout=setTimeout(()=>status.hidden=true,3500)
}

function openDB(){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open('starlit-library',1)
    req.onupgradeneeded=()=>{
      for(const name of ['packages','shelf']) req.result.createObjectStore(name)
    }
    req.onsuccess=()=>resolve(req.result)
    req.onerror=()=>reject(req.error)
  })
}

// Metadata and payload commit together. Page turns only update metadata.
function transaction(action,write=false){
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(['packages','shelf'],write?'readwrite':'readonly')
    let req
    try {
      req=action(tx.objectStore('shelf'),tx.objectStore('packages'))
    } catch(error) {
      tx.abort()
      reject(error)
      return
    }
    tx.oncomplete=()=>resolve(req?.result)
    tx.onabort=()=>reject(tx.error)
  })
}
const list=async()=>db?(await transaction(s=>s.getAll())).sort((a,b)=>b.time-a.time):[]
function metadata(item,pos){
  const {key,book,media}=item
  return {key,title:book.title,pos,length:book.pages.length,cover:media.get(book.cover.file),time:Date.now(),revision:item.revision}
}
async function save(item){
  await transaction((s,p)=>{
    p.put(item,item.key)
    s.put(metadata(item,0),item.key)
  },true)
}
function progress(){
  if(!db) return
  const info=metadata(current,index)
  transaction(s=>{
    const request=s.get(info.key)
    request.onsuccess=()=>{
      if(request.result?.revision===info.revision) s.put(info,info.key)
    }
  },true).catch(()=>notify('읽던 쪽을 저장할 수 없어요. 저장 공간을 확인하세요.'))
}

const synth=window.speechSynthesis
const voice=()=>synth?.getVoices().find(v=>/^ko(-|_|$)/i.test(v.lang)&&v.localService)
let session=0,player,audioUrl,reading=false
function audioBlob(){return current?.media.get(current.book.pages[index-1]?.audio?.file)}
function updatePlay(){
  const message=audioBlob()?'책에 담긴 음성':voice()?'한국어 기기 음성':'한국어 기기 음성을 확인할 수 없어요'
  play.title=message
  play.setAttribute('aria-description',message)
  play.querySelector('use').setAttribute('href',reading?'#stop':'#volume')
  play.querySelector('span').textContent=reading?'멈추기':'읽어주기'
}
synth?.addEventListener('voiceschanged',updatePlay)
function stop(){
  session++
  if(reading) synth?.cancel()
  if(player){
    player.onended=player.onerror=null
    player.pause()
    player.removeAttribute('src')
    URL.revokeObjectURL(audioUrl)
    player=null
  }
  reading=false
  updatePlay()
}
function speak(){
  if(!current) return
  const token=++session
  reading=true
  updatePlay()
  const finish=()=>{
    if(token!==session) return
    if($('auto').checked && index<current.book.pages.length){
      turn(index+1)
      speak()
    }else stop()
  }
  function failed(){
    if(token!==session) return
    stop()
    notify('한국어 낭독을 사용할 수 없어요. 기기의 한국어 음성을 확인하세요.')
  }
  function tts(){
    if(token!==session) return
    const local=voice()
    if(!synth || (!local && synth.getVoices().length)) return failed()
    const utterance=new SpeechSynthesisUtterance($('text').textContent)
    utterance.lang='ko-KR'
    if(local) utterance.voice=local
    utterance.rate=.92
    utterance.onend=finish
    utterance.onerror=failed
    synth.speak(utterance)
  }
  const audio=audioBlob()
  if(!audio) return tts()
  player=new Audio()
  player.src=audioUrl=URL.createObjectURL(audio)
  player.onended=finish
  let fallback=false
  player.onerror=()=>{
    if(token===session&&!fallback){
      fallback=true
      tts()
    }
  }
  player.play().catch(player.onerror)
}
play.onclick=()=>reading?stop():speak()
window.addEventListener('pagehide',stop)
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})

function turn(pos){
  if(!current||pos<0||pos>current.book.pages.length) return
  stop()
  index=pos
  const {book,media}=current
  const item=book.pages[pos-1]
  const image=item?.image||book.cover
  URL.revokeObjectURL(artUrl)
  $('picture').src=artUrl=URL.createObjectURL(media.get(image.file))
  $('picture').alt=image.alt
  $('text').textContent=item?.text||book.title
  $('text').classList.toggle('cover',!pos)
  $('scroll').scrollTop=0
  $('number').textContent=pos||''
  $('prev').disabled=!pos
  $('next').disabled=pos===book.pages.length
  page.value=String(pos)
  $('count').textContent=(pos||'표지')+' / '+book.pages.length
  updatePlay()
  progress()
}
function openBook(item,pos=0){
  current=item
  const {book}=item
  $('title').textContent=book.title
  page.replaceChildren(new Option('표지','0'),...book.pages.map((_,i)=>new Option((i+1)+'쪽',i+1)))
  library.close()
  turn(pos)
}
page.onchange=()=>turn(Number(page.value))
$('next').onclick=()=>turn(index+1)
$('prev').onclick=()=>turn(index-1)
document.onkeydown=e=>{
  if(document.querySelector('dialog[open]')||e.target===page) return
  if(e.key==='ArrowLeft') turn(index-1)
  if(e.key==='ArrowRight') turn(index+1)
}
let start
$('spread').ontouchstart=e=>start=e.touches.length===1?e.touches[0]:null
$('spread').ontouchend=e=>{
  if(!start) return
  const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY
  if(Math.abs(dx)>Math.max(44,Math.abs(dy)*1.5))turn(index-Math.sign(dx))
  start=null
}
$('font').onclick=()=>$('settings').showModal()
const sizes=[...$('settings').querySelectorAll('.row button')]
function resize(i){
  document.documentElement.style.setProperty('--size',[.84,1,1.3][i])
  sizes.forEach((button,j)=>button.setAttribute('aria-pressed',i===j))
}
sizes.forEach((button,i)=>button.onclick=()=>{resize(i);$('settings').close()})
resize(1)
$('expand').onclick=async()=>{
  try{
    if(document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }catch{notify('이 브라우저는 전체 화면을 지원하지 않아요.')}
}
if(!document.fullscreenEnabled) $('expand').hidden=true
document.onfullscreenchange=()=>$('expand').setAttribute('aria-label',document.fullscreenElement?'전체 화면 종료':'전체 화면')

function button(text,action){
  const el=document.createElement('button')
  el.textContent=text
  el.onclick=action
  return el
}
let covers=[]
function freeCovers(){
  covers.forEach(url=>URL.revokeObjectURL(url))
  covers=[]
}
library.onclose=freeCovers
$('close').onclick=()=>library.close()
library.oncancel=e=>{if(!current||$('add').disabled)e.preventDefault()}
$('shelf').onclick=()=>showShelf()
async function showShelf(message=''){
  stop()
  $('error').textContent=message
  $('close').hidden=!current
  if(!library.open) library.showModal()
  const books=$('books')
  books.replaceChildren()
  freeCovers()
  const entries=await list()
  if(!entries.some(x=>x.key===sample)&&example) entries.push(metadata(example,0))
  entries.forEach(({key,title,pos,length,cover},i)=>{
    const card=document.createElement('div')
    card.className='book'
    const load=()=>key===sample?example:transaction((s,p)=>p.get(key))
    const read=button('',async()=>openBook(await load(),pos))
    const thumb=new Image()
    covers.push(thumb.src=URL.createObjectURL(cover))
    thumb.alt=''
    const label=document.createElement('span')
    label.textContent=title
    const details=document.createElement('small')
    details.textContent=(!i?'최근 읽은 책 · ':'')+(pos?pos+' / '+length+'쪽 · 이어 읽기':'표지부터 읽기')
    label.append(details)
    read.append(thumb,label)
    const actions=document.createElement('div')
    actions.className='row'
    actions.append(button('ZIP 내보내기',async()=>{
      const item=await load()
      const a=document.createElement('a')
      a.download=item.book.id+'.zip'
      a.href=URL.createObjectURL(item.zip)
      a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),60000)
    }))
    if(key!==sample) actions.append(button('삭제',async()=>{
      if(!confirm('「'+title+'」을 이 기기에서 삭제할까요?'))return
      try {
        await transaction((s,p)=>{s.delete(key);p.delete(key)},true)
        if(current?.key===key){
          current=null
          const first=(await list())[0]
          if(example) {
            const recent=first?await transaction((s,p)=>p.get(first.key)):example
            openBook(recent,first?.pos||0)
          }
          else $('close').hidden=true
        }
        if(library.open) await showShelf()
      }catch{$('error').textContent='책을 삭제할 수 없습니다.'}
    }))
    card.append(read,actions)
    books.append(card)
  })
}
$('add').onclick=()=>$('file').click()
$('file').onchange=async e=>{
  const file=e.target.files[0]
  if(!file)return
  e.target.value=''
  $('add').disabled=$('books').inert=$('close').disabled=true
  $('error').textContent='책을 확인하고 있어요…'
  try{
    const item=await readPackage(file)
    item.key=item.book.id
    item.revision=crypto.randomUUID()
    if(item.missing.length && !confirm('음성이 없거나 재생할 수 없습니다. '+item.missing.join(', ')+'\n한국어 기기 음성으로 대체할까요? (기기 지원 필요)'))return
    if((await list()).some(x=>x.key===item.key)&&!confirm('같은 ID의 책이 있습니다. 기존 책을 덮어쓸까요?')) return
    try{await save(item)}catch{throw Error('저장 공간이 부족하거나 저장할 수 없어요. 기존 책을 ZIP으로 내보내고 공간을 확보하세요.')}
    openBook(item)
  }catch(err){$('error').textContent=err instanceof TypeError||err instanceof RangeError?'파일이 손상되었거나 지원하지 않는 ZIP입니다.':err.message}
  finally{
    $('add').disabled=$('books').inert=$('close').disabled=false
    if($('error').textContent==='책을 확인하고 있어요…') $('error').textContent=''
  }
}

let example
async function init(){
  if('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(()=>notify('오프라인 저장을 사용할 수 없어요.'))
  try{
    db=await openDB()
    const first=(await list())[0]
    if(first){
      const item=await transaction((s,p)=>p.get(first.key))
      if(item) openBook(item,first.pos)
      example=await transaction((s,p)=>p.get(sample))
    }
  }catch{notify('기기 저장 공간을 사용할 수 없어요.')}
  if(!example){
    try{
      const response=await fetch('./example/sample.zip')
      example={...await readPackage(await response.blob()),key:sample,revision:'v1'}
      if(db) await save(example)
    }catch{notify('예제 책을 저장하지 못했어요.')}
  }
  if(!current && !library.open){
    if(example) openBook(example,1)
    else showShelf()
  }
}
init()
