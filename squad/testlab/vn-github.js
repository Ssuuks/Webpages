// Explicit, user-initiated snapshot commit. Never accept a host, branch or path from pasted JSON.
const repo='Ssuuks/Webpages';
const branch='vn-editor-history';
const api='https://api.github.com/repos/'+repo;
const shaOK=s=>typeof s==='string'&&/^[0-9a-f]{40}$/.test(s);

function encoded(bytes){
  let s='';
  for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384));
  return btoa(s);
}
export async function commitVN(record,token,request=fetch){
  if(!globalThis.isSecureContext&&typeof window!=='undefined')throw Error('HTTPS에서 연결하세요.');
  if(!/^github_pat_[A-Za-z0-9_]+$/.test(token))throw Error('GitHub의 fine-grained 토큰을 입력하세요.');
  if(!record?.history?.length||!record.history.some(x=>x.changes.length))throw Error('이 브라우저에 적용한 변경 기록이 없습니다.');
  const bytes=new TextEncoder().encode(JSON.stringify(record,null,2)+'\n');
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  const path='squad/work/base-remaster/vn-inbox/'+digest+'.json';
  const url='https://github.com/'+repo+'/blob/'+branch+'/'+path;
  async function call(route,method='GET',body,allowMissing=false){
    const response=await request(api+route,{
      method,redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',
      headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},
      ...(body?{body:JSON.stringify(body)}:{})
    });
    if(allowMissing&&response.status===404)return null;
    if(!response.ok){
      const reasons={401:'인증 실패 · 만료 여부를 확인하세요.',403:'저장소 권한 또는 API 한도를 확인하세요.',404:'Webpages 저장소 접근 권한을 확인하세요.',409:'동시 저장 충돌 · 저장 결과를 먼저 확인하세요.',422:'브랜치 규칙 또는 중복 저장 여부를 확인하세요.'};
      throw Error('GitHub '+response.status+' · '+(reasons[response.status]??'저장 결과를 확인하세요.'));
    }
    return response.json();
  }
  const ref=await call('/git/ref/heads/'+branch,'GET',undefined,true);
  if(!ref){
    const main=await call('/git/ref/heads/main');
    if(!shaOK(main?.object?.sha))throw Error('main 기준 커밋 확인 실패');
    await call('/git/refs','POST',{ref:'refs/heads/'+branch,sha:main.object.sha});
  }else{
    const file=await call('/contents/'+path+'?ref='+branch,'GET',undefined,true);
    if(file){
      if(file.path!==path||file.size!==bytes.length)throw Error('같은 경로의 파일이 다릅니다. 덮어쓰지 않았습니다.');
      return {url,existing:true};
    }
  }
  const result=await call('/contents/'+path,'PUT',{
    branch,message:'[VN] 서사 편집 기록 '+record.history.length+'회 · '+digest.slice(0,10),content:encoded(bytes)
  });
  if(!shaOK(result?.commit?.sha)||result?.content?.path!==path)throw Error('커밋 응답 확인 실패 · 브랜치를 확인하세요.');
  return {url:'https://github.com/'+repo+'/blob/'+result.commit.sha+'/'+path,existing:false};
}
