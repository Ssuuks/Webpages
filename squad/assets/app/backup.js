// AR-I-A01 backup code: a P01 backup (canonical JSON with its own checksum)
// carried as a short copyable text. Integrity is P01's; this layer only
// compresses and catches typos. Older SQD0/SQD1 progress codes are not
// accepted (legacy save migration is out of scope by user decision).
const PREFIX_Z='SQD2.',PREFIX_P='SQD3.';
function toB64url(bytes){
  let bin='';
  for(let i=0;i<bytes.length;i+=0x8000)bin+=String.fromCharCode.apply(null,bytes.subarray(i,i+0x8000));
  return btoa(bin).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
function fromB64url(s){
  const b=s.replace(/-/g,'+').replace(/_/g,'/');
  const bin=atob(b+'==='.slice((b.length+3)%4));
  const out=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++)out[i]=bin.charCodeAt(i);
  return out;
}
async function pipe(bytes,stream){
  const res=new Response(new Blob([bytes]).stream().pipeThrough(stream));
  return new Uint8Array(await res.arrayBuffer());
}
function check(text){
  let h=2166136261>>>0;
  for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619)>>>0;}
  return h.toString(36).padStart(7,'0').slice(-6);
}
/** 백업 코드를 읽지 못했을 때의 오류. code로 이유를 구분한다. */
export class BackupCodeError extends Error{constructor(message,code){super(message);this.name='BackupCodeError';this.code=code;}}
/** P01 backup text → copyable code. */
export async function encodeBackupCode(backup){
  if(typeof backup!=='string'||!backup)throw new TypeError('backup text required');
  const bytes=new TextEncoder().encode(backup);
  let body=null,prefix=PREFIX_P;
  if(typeof CompressionStream!=='undefined'){
    try{body=toB64url(await pipe(bytes,new CompressionStream('deflate-raw')));prefix=PREFIX_Z;}catch{body=null;}
  }
  body??=toB64url(bytes);
  return `${prefix}${body}.${check(body)}`;
}
/** copyable code → P01 backup text (unverified; P01 verifies on restore). */
export async function decodeBackupCode(code){
  const text=String(code||'').replace(/\s+/g,'');
  if(/^SQD[01]\./.test(text))throw new BackupCodeError('옛 버전 백업 코드라 사용 불가','legacy-code');
  const m=/^(SQD[23])\.([A-Za-z0-9_-]+)\.([0-9a-z]{6})$/.exec(text);
  if(!m)throw new BackupCodeError('코드 모양이 맞지 않아요. SQD로 시작하는 코드를 통째로 붙여 넣어 주세요.','shape');
  if(check(m[2])!==m[3])throw new BackupCodeError('코드 일부가 빠졌거나 바뀌었어요. 다시 복사해 주세요.','checksum');
  let bytes;
  try{bytes=fromB64url(m[2]);}catch{throw new BackupCodeError('코드를 읽지 못했어요.','decode');}
  if(m[1]==='SQD2'){
    if(typeof DecompressionStream==='undefined')throw new BackupCodeError('지원하지 않는 브라우저\n최신 브라우저 필요','unsupported');
    try{bytes=await pipe(bytes,new DecompressionStream('deflate-raw'));}catch{throw new BackupCodeError('코드를 읽지 못했어요.','decode');}
  }
  return new TextDecoder().decode(bytes);
}
/** Preview only: the envelope's lineage/game for the compare table. */
export function peekBackup(text){
  try{const o=JSON.parse(text);const e=o?.envelope;return e&&typeof e==='object'?{lineage:e.lineage,game:e.game,revision:e.revision}:null;}
  catch{return null;}
}
