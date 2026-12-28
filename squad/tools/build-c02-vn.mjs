import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {C02_VN_PLAN} from '../work/base-remaster/c02-vn-preview-plan.js';
import {WHO} from '../assets/story.js';
import {resolvePoseArt} from '../assets/vn-pose.js';
import {compileCatalog} from '../assets/catalog/compile.js';
import {narrativeContracts} from '../assets/catalog/narrative-data.js';
import {productNarrativeDefinitions} from '../assets/catalog/narrative-product.js';
import {applySlots} from './lib/vn-art-slots.mjs';

const SOURCE='lore/SCENARIO.md';
const castOwners=new Set(['puppy','click','eutteum','cat']);
const castSpeakerAliases=Object.freeze({moru:'fox'});
const ROOT=new URL('../',import.meta.url);
const OUTPUT=new URL('assets/catalog/c02-vn.generated.js',ROOT);
const META_OUTPUT=new URL('assets/catalog/c02-regions.generated.js',ROOT);
const validPhase=new Set(['entry','preBoss','postClear','safeReturn','ending']);
// Shipped = already staged in C1, or an approved background in the delivery ledger.
const approvedBg=JSON.parse(readFileSync(new URL('art-concepts/ART-DELIVERY.json',ROOT),'utf8')).bindings
  .filter(b=>b.status==='APPROVED_ASSET'&&b.assetKey.startsWith('background.vn.')).map(b=>b.assetKey.slice('background.vn.'.length));
const knownBg=new Set(['black',...approvedBg,...productNarrativeDefinitions().flatMap(s=>s.data.frames.map(f=>f.visual?.background).filter(Boolean))]);
const noPortrait=new Set(['cmd','haru','bcast','urak','bingsu','jangchang']);
const sourceLines=readFileSync(new URL(SOURCE,ROOT),'utf8').split(/\r?\n/);
const cueKeys=new Set(['type','framing','emphasis','blackout','effects','bgm']);
const quoteText=/“([^”]+)”|'([^']+)'/g;

function readCast(owner,id) {
  if(!castOwners.has(owner))throw Error('Unknown C02 preview cast source: '+owner);
  const path='work/base-remaster/cast/'+owner+'.md';
  const lines=readFileSync(new URL(path,ROOT),'utf8').split(/\r?\n/);
  const starts=lines.flatMap((line,i)=>line==='### '+id||line.startsWith('### '+id+' — ')?[i]:[]);
  if(starts.length!==1)throw Error('C02 cast scene not unique: '+id);
  const start=starts[0], open=lines.indexOf('```yaml',start+1), end=lines.indexOf('```',open+1);
  if(open<0||end<0||lines.slice(start+1,open).some(line=>line.startsWith('### ')))throw Error('C02 cast YAML not found: '+id);
  const at=lines.slice(open+1,end).flatMap((line,i)=>line.startsWith('lines: ')?[open+1+i]:[]);
  if(at.length!==1)throw Error('C02 cast lines not unique: '+id);
  const rows=JSON.parse(lines[at[0]].slice(7));
  if(!Array.isArray(rows)||!rows.length)throw Error('Invalid C02 cast lines: '+id);
  return {path,at:at[0]+1,rows};
}

function select(scope, f) {
  const lines=scope.filter(({line})=>line.startsWith(f.line));
  if(lines.length!==1)throw Error('C02 preview source not unique: '+f.line+' ('+lines.length+')');
  const [row]=lines;
  const pieces=[...row.line.matchAll(quoteText)].map(m=>m[1]??m[2]);
  const text=Number.isInteger(f.quote)?pieces[f.quote]:row.line.includes(f.quote)?f.quote:null;
  if(!text||!Object.hasOwn(WHO,f.who))throw Error('Invalid C02 preview excerpt: '+f.line);
  return {text,at:row.at};
}

// Explicit staging: 'mungchi:happy' picks a pose, 'urak!king' an approved boss form.
function stagedActors(list) {
  return list.map((entry,i)=>{
    const [person,expression]=entry.split(':'), [who,form]=person.split('!');
    const art=form?'fullbody.'+who+'.vn.'+form:who;
    if((!form&&noPortrait.has(who))||!resolvePoseArt(art))throw Error('Unshipped C02 portrait: '+entry);
    return {who,art,slot:list.length===1?'center':i?'right':'left',...(expression?{expression}:{})};
  });
}

// The night broadcast is a voice from the park, never a person: every line sits mid-screen with nobody shown.
export const HEARD={type:'center_text',blackout:false};

// Keep short sentences of one utterance on one beat; narration stays one sight or sound per beat.
const BEAT=34; // under two lines on a phone
export function beatsOf(who,text) {
  const parts=text.split(/(?<=[.!?])\s+/u);
  if(['narr','bcast','haru'].includes(who))return parts;
  return parts.reduce((out,part)=>{
    const last=out.at(-1);
    if(last&&(last+' '+part).length<=BEAT)out[out.length-1]=last+' '+part;else out.push(part);
    return out;
  },[]);
}

export function compileC02Preview({plan=C02_VN_PLAN,lines=sourceLines}={}) {
  const defs=[], prior=new Set(), maps=new Set();
  const indexed=lines.map((line,i)=>({line,at:i+1}));
  const sectionOf=id=>{
    const head='### C2-'+id.slice(4)+' ';
    const start=indexed.findIndex(x=>x.line.startsWith(head));
    const end=indexed.findIndex((x,i)=>i>start&&/^### C2-P0[1-6] /.test(x.line)&&!x.line.startsWith(head));
    return start<0?[]:indexed.slice(start,end<0?undefined:end);
  };
  const entries=Object.entries(plan);
  if(entries.length!==6)throw Error('Expected six C02 preview regions');
  const regions=entries.map(([id,r],i)=>{
    const ordinal=i+1, local='P0'+ordinal;
    if(id!=='C02-'+local||maps.has(r.mapId)||!Number.isSafeInteger(r.provisionalStageCount)||r.provisionalStageCount<1||
        !r.scenes?.length||!Array.isArray(r.rewardCandidates))throw Error('Invalid C02 preview region: '+id);
    maps.add(r.mapId);
    const scope=sectionOf(id);
    if(!scope.length)throw Error('No source heading: '+id);
    const rewardIds=new Set();
    const rewardCandidates=r.rewardCandidates.map(([key,label,afterStage])=>{
      if(!/^[a-z][a-z0-9-]*$/.test(key)||!label||rewardIds.has(key))throw Error('Invalid C02 reward candidate: '+key);
      if(afterStage!==undefined&&(!Number.isSafeInteger(afterStage)||afterStage<1||afterStage>r.provisionalStageCount))throw Error('Invalid C02 reward stage: '+key);
      rewardIds.add(key);return {id:key,label,status:'pending',...(afterStage?{afterStage}:{})};
    });
    for(const s of r.scenes)if(s.opens){
      const reward=rewardCandidates.find(x=>x.id===s.opens);
      if(!reward||reward.scene||reward.afterStage!==s.afterStage)throw Error('Invalid C02 unlock event: '+s.id);
      reward.scene=s.id;
    }
    const scenes=r.scenes.map(s=>{
      if(!/^[a-z][a-z0-9_]*$/.test(s.id)||!s.title||!validPhase.has(s.phase)||prior.has(s.id)||
        (prior.size===0?s.after!==null:!prior.has(s.after)))throw Error('Invalid C02 preview scene: '+s.id);
      if(s.afterStage!==undefined&&(s.phase!=='safeReturn'||!Number.isSafeInteger(s.afterStage)||s.afterStage<1||s.afterStage>r.provisionalStageCount))
        throw Error('Invalid C02 scene stage: '+s.id);
      if((s.optional||s.opens)&&!s.afterStage||r.scenes.some(x=>(x.optional||x.opens)&&x.id===s.after))throw Error('Invalid optional C02 scene: '+s.id);
      if(s.joins&&(!Object.hasOwn(WHO,s.joins)||noPortrait.has(s.joins)||!s.afterStage))throw Error('Invalid C02 join scene: '+s.id);
      if(productNarrativeDefinitions().some(x=>x.id==='narrative-scene:'+s.id))throw Error('C02 preview shadows a shipped scene: '+s.id);
      if(s.until&&(!s.optional||!Object.values(plan).some(x=>x.scenes.some(y=>y.id===s.until))))throw Error('Invalid C02 until: '+s.id);
      prior.add(s.id);
      const cast=s.cast?readCast(s.cast,s.id):null;
      // Played in another region than the one that owns the text: the source section stays where it was written.
      const from=s.from?sectionOf(s.from):scope;
      if(s.from===id||!from.length)throw Error('Invalid C02 source region: '+s.id);
      const path=cast?.path??SOURCE,sourceLineNumbers=[];
      const authored=s.frames.flatMap(f=>{
        const row=cast?.rows[f.row];
        const castWho=Object.hasOwn(castSpeakerAliases,row?.who)?castSpeakerAliases[row.who]:row?.who;
        if(cast&&(!Number.isInteger(f.row)||castWho!==f.who||!Object.hasOwn(WHO,f.who)||
          typeof row?.text!=='string'||!row.text.trim()))throw Error('Invalid C02 cast excerpt: '+s.id+' row '+f.row);
        const x=cast?{text:row.text,at:cast.at}:select(from,f);
        sourceLineNumbers.push(x.at);
        const background=f.background??s.background;
        if(!knownBg.has(background))throw Error('Unshipped preview background: '+background);
        const who=f.who, art=noPortrait.has(who)?null:resolvePoseArt(who);
        const visualFor=beat=>{
          const bg=beat.background??background, list=beat.actors??f.actors;
          if(!knownBg.has(bg))throw Error('Unshipped preview background: '+bg);
          if(list)return list.length?{background:bg,actors:stagedActors(list)}:{background:bg};
          return art?{background:bg,actors:[{who,art:who,slot:'center'}]}:{background:bg};
        };
        // Wrap only at authored sentence boundaries so selectable captions are still source text.
        const texts=beatsOf(who,x.text), beats=f.beats??{};
        if(Object.keys(beats).some(k=>!(Number(k)<texts.length)))throw Error('Unknown C02 beat: '+s.id+' '+x.text);
        return texts.map((text,i)=>{
          // Effects fire once, but a close shot holds until the speaker finishes or the beat is restaged.
          const held=f.cue?.framing&&!beats[i]?.actors?{framing:f.cue.framing}:{};
          const cue=i===0||!f.cue?{...f.cue,...beats[i]?.cue}:{...held,...beats[i]?.cue};
          if(Object.keys(cue).some(k=>!cueKeys.has(k)))throw Error('Invalid C02 cue: '+s.id);
          return {who,text,...(who==='bcast'?HEARD:{}),...cue,visual:visualFor(beats[i]??{})};
        });
      });
      if(!authored.length)throw Error('Empty C02 preview scene: '+s.id);
      const frames=plan===C02_VN_PLAN?applySlots(s.id,authored):authored;
      const source={path,lines:[...new Set(sourceLineNumbers)]};
      const condition={kind:'compare',metric:{kind:'trigger-event'},op:'eq',value:'lab:c02:'+s.id};
      defs.push({namespace:'narrative-scene',id:'narrative-scene:'+s.id,source:path+':'+source.lines[0],
        data:{title:s.title,trigger:'event',condition,priority:defs.length,...(s.bgm?{bgm:s.bgm}:{}),frames}});
      return {id:s.id,title:s.title,phase:s.phase,...(s.afterStage?{afterStage:s.afterStage}:{}),...(s.optional?{optional:true}:{}),...(s.opens?{opens:s.opens}:{}),...(s.joins?{joins:s.joins}:{}),...(s.until?{until:s.until}:{}),...(s.bgm?{bgm:s.bgm}:{}),after:s.after,source,frames};
    });
    return {id,title:r.title,mapId:r.mapId,provisionalStageCount:r.provisionalStageCount,rewardCandidates,scenes};
  });
  // Use the game's typed VN compiler. These events are test-only: only the lab
  // imports the output and plays frames through the same renderer without owner effects.
  compileCatalog({schemaVersion:1,rulesVersion:1,profile:'product',definitions:defs},
    {schemas:narrativeContracts.schemas,variables:narrativeContracts.variables});
  return regions;
}

const generated=(key,data)=>'// Generated by tools/build-c02-vn.mjs from the C02 authoring plan.\nexport const '+key+' = '+JSON.stringify(data,null,2)+';\n';
export function renderC02Preview(regions=compileC02Preview()) { return generated('C02_PREVIEW_REGIONS',regions); }
export function renderC02Regions(regions=compileC02Preview()) {
  return generated('C02_REGION_DESIGN',regions.map(({scenes,...metadata})=>metadata));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const regions=compileC02Preview();
  for(const [output,content] of [[OUTPUT,renderC02Preview(regions)],[META_OUTPUT,renderC02Regions(regions)]]){
    if(process.argv.includes('--check')){
      if(readFileSync(output,'utf8')!==content)throw Error('STALE C02 authored data; run node squad/tools/build-c02-vn.mjs');
    }else writeFileSync(output,content);
    console.log((process.argv.includes('--check')?'PASS: ':'Generated ')+fileURLToPath(output));
  }
}
