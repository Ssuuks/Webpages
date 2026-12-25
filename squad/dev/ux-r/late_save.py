"""Shared browser fixture: a save fast-forwarded through the product owners to the chapter 1 ending.

Used by ux-r/mobile-review.py and ux-p/capture.py. No product test hooks or edited saves.
"""

# Late save for layouts that must hold up to the C2 ending: the same owner fixture through the
# whole of C1 (115 levels), scenes and join acknowledgements on the way, then the product's own
# M02 commands buy the two remaining support slots, fill them and raise the leader.
LATE = """async (last=115) => {
  const {bootProductApp}=await import('/squad/assets/app/product.js');
  const {sceneNow}=await import('/squad/assets/app/commands.js');
  const {pendingAcquisitions}=await import('/squad/assets/br.js');
  const {campaignFacts,campaignCtx,battleActive}=await import('/squad/tests/ar-a01/fixtures.mjs');
  const app=await bootProductApp({locks:null,Channel:null});
  const ok=(r,w)=>{if(!r.ok)throw Error(w+' '+JSON.stringify(r));};
  let n=0;
  const scenes=async()=>{
    const r0=app.game().app.sceneRoute; if(r0)ok(await app.dispatch({type:'scene.route.ack',id:r0.id}),'route');
    await app.dispatch({type:'scene.enqueue',where:{kind:'after'}});
    for(let i=0;i<300;i++){
      const id=sceneNow(app.catalog,app.game()).nextId; if(!id)break;
      const sessionId='ux-late-'+(n++);
      ok(await app.dispatch({type:'owner',owner:'N01',command:{type:'start-scene',id,sessionId}}),'start');
      ok(await app.dispatch({type:'scene.finish',id,sessionId,read:false}),'finish');
      const r=app.game().app.sceneRoute; if(r)ok(await app.dispatch({type:'scene.route.ack',id:r.id}),'ack');
    }
    for(const {token} of pendingAcquisitions(app.view()))
      ok(await app.dispatch({type:'owner',owner:'N03',command:{type:'ack-acquisition',token,chooseLead:false}}),'acq');
  };
  for(let L=1;L<=last;L++){
    const runId='ux-late-l'+L;
    ok(await app.dispatch({type:'run.launch',runId,source:'campaign',mode:'campaign',
      active:battleActive(runId),day:{expectedDay:app.game().village.town.day}}),'launch '+L);
    ok(await app.settle({runId,source:'campaign',payload:{type:'campaign',facts:campaignFacts(runId,{L,end:90,peak:120}),ctx:campaignCtx}}),'settle '+L);
    if(L%5===0)await scenes();
  }
  await scenes();
  // The C1 ending acknowledged (as the ending screen does) opens the post-ending support slots.
  {const r=app.game().app.sceneRoute; if(r)ok(await app.dispatch({type:'scene.route.ack',id:r.id}),'route');}
  ok(await app.dispatch({type:'scene.enqueue',where:{kind:'ending',cycle:1}}),'enqueue ending');
  for(let i=0;i<20;i++){
    const id=sceneNow(app.catalog,app.game()).nextId; if(!id)break;
    const sessionId='ux-late-end-'+i;
    ok(await app.dispatch({type:'owner',owner:'N01',command:{type:'start-scene',id,sessionId}}),'start end');
    ok(await app.dispatch({type:'scene.finish',id,sessionId,read:false}),'finish end');
    const r=app.game().app.sceneRoute; if(r)ok(await app.dispatch({type:'scene.route.ack',id:r.id}),'ack end');
  }
  ok(await app.dispatch({type:'campaign.ending',cycle:1}),'ending');
  const M=c=>app.dispatch({type:'owner',owner:'M02',command:c});
  ok(await M({type:'set-lead',id:'mate:mungchi'}),'lead');
  ok(await M({type:'buy-slot'}),'slot'); ok(await M({type:'buy-slot'}),'slot');
  for(const id of ['fox','bori','nabi'])ok(await M({type:'toggle-support',id:'mate:'+id}),'sup');
  for(let i=0;i<6;i++)ok(await M({type:'raise-lead',id:'mate:mungchi'}),'raise');
  for(const id of ['start','fire','coin'])for(let i=0;i<4;i++)await M({type:'raise-upgrade',id});
}"""

# Titles a save returning to the village can show, with the button that closes each.
BOOT_NOTICES = {
    "난이도가 새로 맞춰졌어요": "알겠어요",
    "마을과 이야기가 생겼어요": "알겠어요",
    "1장 엔딩": "확인",
    "진행을 지키는 방법": "다음에",
    "새로 열렸어요!": "확인",
    "비상!": "확인",
}
