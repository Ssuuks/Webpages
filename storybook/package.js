// ZIP32 only. Never extract to disk or resolve untrusted strings as URLs.
const limit = 150_000_000
const utf8 = new TextDecoder('utf-8', {fatal:true, ignoreBOM:true})
const image = /^(cover|images\/[\w-]+)\.(webp|png|jpe?g)$/
const sound = /^audio\/[\w-]+\.(mp3|wav|m4a|ogg)$/
const mime = {png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',mp3:'audio/mpeg',wav:'audio/wav',m4a:'audio/mp4',ogg:'audio/ogg'}
function check(ok, reason='손상되었거나 지원하지 않는 ZIP입니다.') {
  if (!ok) throw Error(reason)
}

const table = Uint32Array.from({length:256}, (_,v)=>{
  for(let k=0;k<8;k++) v=(v>>>1)^((v&1)?0xedb88320:0)
  return v
})
async function unpack(entry) {
  const {data,size,method,crc} = entry
  let stream = data.stream()
  if(method===8) stream=stream.pipeThrough(new DecompressionStream('deflate-raw'))
  const reader=stream.getReader()
  const output=new Uint8Array(size)
  let offset=0,sum=-1
  try {
    while(true){
      const {done,value}=await reader.read()
      if(done) break
      check(offset+value.length<=size,'압축 해제 크기가 표시와 다릅니다.')
      output.set(value,offset)
      offset+=value.length
      for(const byte of value) sum=(sum>>>8)^table[(sum^byte)&255]
    }
  } finally { await reader.cancel().catch(()=>{}) }
  check(offset===size && (~sum>>>0)===crc,'ZIP 파일의 내용이 손상되었습니다.')
  return output
}

async function directory(file) {
  check(file.size>=22 && file.size<=limit+1_000_000,'ZIP 크기를 확인하세요. 최대 용량은 150MB입니다.')
  const view=new DataView(await file.arrayBuffer())
  const u=i=>view.getUint16(i,true), n=i=>view.getUint32(i,true)
  const name=(i,len)=>utf8.decode(new Uint8Array(view.buffer,i,len))
  let end=file.size-22
  while(end>=0 && end>=file.size-65557 && n(end)!==0x06054b50) end--
  check(end>=0 && n(end)===0x06054b50 && end+22+u(end+20)===file.size && !n(end+4))
  const count=u(end+10), start=n(end+16)
  check(count<=124 && count===u(end+8) && start+n(end+12)===end,'ZIP 목록이 잘못되었거나 124개를 초과합니다.')
  let p=start,total=0
  const files=new Map(), seen=new Set(), ranges=[]
  for(let i=0;i<count;i++){
    check(n(p)===0x02014b50)
    const flags=u(p+8),method=u(p+10),crc=n(p+16),len=n(p+20),size=n(p+24),local=n(p+42)
    const key=name(p+46,u(p+28)), folder=['images/','audio/'].includes(key)
    check((flags&~0x80e)===0 && [0,8].includes(method) && !u(p+34))
    check((folder && !size) || key==='book.json' || image.test(key) || sound.test(key),'허용되지 않은 파일 이름 또는 경로입니다.')
    check(!seen.has(key.toLowerCase()),'중복 파일 경로가 있습니다.')
    seen.add(key.toLowerCase())
    total+=size
    check(total<=limit && (key!=='book.json'||size<=2_000_000),'압축 해제 한도 150MB 또는 book.json 한도 2MB를 초과했습니다.')
    check(n(local)===0x04034b50 && u(local+6)===flags && u(local+8)===method && name(local+30,u(local+26))===key)
    if(!(flags&8)) check(n(local+14)===crc && n(local+18)===len && n(local+22)===size)
    const begin=local+30+u(local+26)+u(local+28)
    check(begin+len<=start && !ranges.some(([a,b])=>local<b && begin+len>a))
    ranges.push([local,begin+len])
    files.set(key,{data:file.slice(begin,begin+len),size,method,crc})
    p+=46+u(p+28)+u(p+30)+u(p+32)
  }
  check(p===end && files.has('book.json'),'ZIP 맨 위에 book.json이 필요합니다.')
  return files
}

function validate(book){
  const shape=(v,keys)=>v && typeof v==='object' && !Array.isArray(v) && Object.keys(v).every(k=>keys.includes(k))
  const str=(v,len)=>typeof v==='string' && v.trim() && [...v].length<=len
  const id=v=>typeof v==='string' && /^[a-z0-9][a-z0-9-]{0,63}$/.test(v)
  const picture=v=>shape(v,['file','alt']) && str(v.alt,300) && typeof v.file==='string' && image.test(v.file)
  check(shape(book,['formatVersion','id','title','language','cover','pages']) && book.formatVersion===1 && id(book.id) &&
    str(book.title,120) && typeof book.language==='string' && /^[a-zA-Z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(book.language) &&
    picture(book.cover) && Array.isArray(book.pages) && book.pages.length && book.pages.length<=60,'책 정보, 표지 또는 페이지 수(1~60)를 확인하세요.')
  const ids=new Set()
  for(const page of book.pages){
    check(shape(page,['id','text','image','audio']) && id(page.id) && !ids.has(page.id) && str(page.text,1500) && picture(page.image),'페이지 ID가 중복되었거나 본문 또는 그림 정보가 잘못되었습니다.')
    ids.add(page.id)
    if('audio' in page){
      const a=page.audio
      check(shape(a,['file','durationMs']) && typeof a.file==='string' && sound.test(a.file) &&
        (!('durationMs' in a) || (Number.isInteger(a.durationMs)&&a.durationMs>0&&a.durationMs<=600000)),'음성 파일 정보를 확인하세요.')
    }
  }
}

async function decode(blob, audio){
  const url=URL.createObjectURL(blob)
  const el=audio?new Audio():new Image()
  let timer
  try {
    await new Promise((resolve,reject)=>{
      timer=setTimeout(reject,15000)
      el.onerror=reject
      el.onload=el.onloadeddata=resolve
      if(audio) el.preload='auto'
      el.src=url
    })
    if(audio) check(Number.isFinite(el.duration)&&el.duration>0&&el.duration<=600)
    else {
      check(el.naturalWidth*el.naturalHeight<=32000000)
      await el.decode()
    }
  } finally {
    clearTimeout(timer)
    el.removeAttribute('src')
    URL.revokeObjectURL(url)
  }
}

export async function readPackage(zip){
  const files=await directory(zip)
  let book
  const raw=await unpack(files.get('book.json'))
  try { book=JSON.parse(utf8.decode(raw).replace(/^\uFEFF/,'')) }
  catch { throw Error('book.json을 UTF-8 JSON으로 읽을 수 없습니다.') }
  validate(book)
  const required=new Set([book.cover.file,...book.pages.map(p=>p.image.file)])
  const audio=new Set(book.pages.flatMap(p=>p.audio?[p.audio.file]:[]))
  for(const key of required) check(files.has(key),'그림 파일이 없습니다. '+key)
  const media=new Map()
  for(const [key,entry] of files){
    if(key==='book.json') continue
    const bytes=await unpack(entry)
    if(key.endsWith('/')) continue
    const ext=key.split('.').pop()
    const blob=new Blob([bytes],{type:mime[ext]})
    const tag=String.fromCharCode(...bytes.slice(0,12))
    const signatures={png:'\x89PNG\r\n\x1a\n',jpg:'\xff\xd8\xff',jpeg:'\xff\xd8\xff',ogg:'OggS'}
    try {
      if(ext in signatures) check(tag.startsWith(signatures[ext]))
      if(ext==='webp'||ext==='wav') check(tag.startsWith('RIFF')&&tag.slice(8)===(ext==='webp'?'WEBP':'WAVE'))
      if(ext==='m4a') check(tag.slice(4,8)==='ftyp')
      if(ext==='mp3') check(tag.startsWith('ID3')||(bytes[0]===255&&(bytes[1]&224)===224))
      await decode(blob,sound.test(key))
      media.set(key,blob)
    } catch {
      check(audio.has(key),'읽을 수 없는 미디어입니다. '+key)
    }
  }
  return {book,zip,media,missing:[...audio].filter(k=>!media.has(k))}
}
