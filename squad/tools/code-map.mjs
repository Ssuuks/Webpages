// 제품 코드의 함수 지도. 게임 진입점(index.html → main.js)에서 실제로 닿는 이름만 '사용'으로 본다.
// 글자 검색이 아니라 문법 분석(vendor/acorn)이며, 확실하지 않으면 '사용' 쪽으로 판정한다.
import {readFileSync,readdirSync} from 'node:fs';
import {posix as path} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parse} from './vendor/acorn.mjs';

/** 이름은 남아 있지만 게임은 다른 곳을 쓰는 것. 대상이 사라지거나 게임이 안 쓰게 되면 분석이 멈춘다. */
const REPLACED_FILES={
  'assets/save.js':['진행 중인 판과 백업 코드의 옛 저장 경로. 지금 쓰는 함수는 방어전 결과 재전달용뿐이다','assets/app/app.js','assets/app/backup.js','assets/persistence/repository.js'],
  'assets/store.js':['진행 상태를 읽는 계산은 지금도 쓰지만, 저장·불러오기·구매 함수는 옛 경로다','assets/app/product.js','assets/app/commands.js','assets/persistence/repository.js','assets/domain/roster.js'],
  'assets/guard.js':['수비대 계산은 지금도 쓰지만, 모집·승급·결과 확정 함수는 옛 경로다','assets/domain/defense.js','assets/domain/settlement.js'],
  'assets/defense.js':['시설 정의와 계산은 지금도 쓰지만, 건설·훈련·장비·자동 방어를 확정하는 함수는 옛 경로다','assets/domain/defense.js'],
  'assets/mates.js':['동료 조회는 지금도 쓰지만, 호출·구매·편성을 바꾸는 함수는 옛 경로다','assets/domain/roster.js'],
  'assets/village.js':['소식 글은 지금도 쓰지만, 대화·보상을 확정하는 함수는 옛 경로다','assets/domain/relationship.js','assets/domain/village.js'],
};
const REPLACED_NAMES={
  'assets/catalog/combat-tuning.js#AMMO_NUM':['옛 규칙의 탄종 수치라 고쳐도 전투가 바뀌지 않는다','assets/catalog/combat-tuning.js#AMMO_LIVE'],
  'assets/roster.js#AMMO':['이름·별 조건·색만 현재 값이다. 함께 들어 있는 피해·사거리·감속 수치는 옛 규칙이라 고쳐도 전투가 바뀌지 않는다','assets/catalog/combat-tuning.js#AMMO_LIVE'],
  'assets/roster.js#ammoText':['옛 수치로 만드는 설명. 화면에는 현재 수치 설명이 나온다','assets/catalog/combat-tuning.js#ammoLiveText'],
};

const root=fileURLToPath(new URL('../',import.meta.url));
const walk=d=>readdirSync(root+d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(d+'/'+e.name):[d+'/'+e.name]);
const isNode=x=>x&&typeof x.type==='string';
const kids=n=>Object.keys(n).filter(k=>k!=='type').flatMap(k=>Array.isArray(n[k])?n[k].filter(isNode):isNode(n[k])?[n[k]]:[]);
const isFn=n=>/Function/.test(n?.type??'');
const patNames=p=>!p?[]:p.type==='Identifier'?[p.name]:p.type==='ObjectPattern'?p.properties.flatMap(x=>patNames(x.type==='RestElement'?x.argument:x.value))
  :p.type==='ArrayPattern'?p.elements.flatMap(patNames):p.type==='AssignmentPattern'?patNames(p.left):p.type==='RestElement'?patNames(p.argument):[];
const lexical=body=>body.flatMap(s=>s.type==='VariableDeclaration'&&s.kind!=='var'?s.declarations.flatMap(d=>patNames(d.id)):/^(Function|Class)Declaration$/.test(s.type)?[s.id.name]:[]);
const vars=n=>isFn(n)?[]:(n.type==='VariableDeclaration'&&n.kind==='var'?n.declarations.flatMap(d=>patNames(d.id)):[]).concat(kids(n).flatMap(vars));

/** 노드가 바깥에서 가져다 쓰는 이름. use(이름, 속성|null). 안쪽에서 새로 선언한 같은 이름은 뺀다. */
function refs(node,use,dynamic){
  const go=(n,sc)=>{
    if(!n)return;
    const id=name=>{if(!sc.some(s=>s.has(name)))use(name,null);};
    const pat=(p)=>{if(!p)return;if(p.type==='Identifier')return;if(p.type==='AssignmentPattern'){pat(p.left);go(p.right,sc);}
      else if(p.type==='ObjectPattern')for(const x of p.properties){if(x.computed)go(x.key,sc);pat(x.type==='RestElement'?x.argument:x.value);}
      else if(p.type==='ArrayPattern')p.elements.forEach(pat);else if(p.type==='RestElement')pat(p.argument);else go(p,sc);};
    switch(n.type){
      case 'Identifier':return id(n.name);
      case 'MemberExpression':
        if(n.object.type==='Identifier'&&!n.computed){if(!sc.some(s=>s.has(n.object.name)))use(n.object.name,n.property.name);return;}
        go(n.object,sc);if(n.computed)go(n.property,sc);return;
      case 'Property':if(n.computed)go(n.key,sc);return go(n.value,sc);
      case 'MethodDefinition':case 'PropertyDefinition':if(n.computed)go(n.key,sc);return go(n.value,sc);
      case 'LabeledStatement':return go(n.body,sc);
      case 'BreakStatement':case 'ContinueStatement':case 'MetaProperty':return;
      case 'ImportExpression':dynamic?.(n.source);return;
      case 'VariableDeclarator':pat(n.id);return go(n.init,sc);
      case 'FunctionDeclaration':case 'FunctionExpression':case 'ArrowFunctionExpression':{
        const own=new Set(['arguments',...n.params.flatMap(patNames),...(n.type==='FunctionExpression'&&n.id?[n.id.name]:[]),...(n.body.type==='BlockStatement'?[...n.body.body.flatMap(vars),...lexical(n.body.body)]:[])]);
        const next=[...sc,own];n.params.forEach(p=>{const s=sc;sc=next;pat(p);sc=s;});
        return n.body.type==='BlockStatement'?n.body.body.forEach(s=>go(s,next)):go(n.body,next);
      }
      case 'ClassDeclaration':case 'ClassExpression':go(n.superClass,sc);return go(n.body,n.id?[...sc,new Set([n.id.name])]:sc);
      case 'BlockStatement':case 'StaticBlock':return n.body.forEach(((s2)=>s=>go(s,s2))([...sc,new Set(lexical(n.body))]));
      case 'SwitchStatement':{go(n.discriminant,sc);const s2=[...sc,new Set(lexical(n.cases.flatMap(c=>c.consequent)))];return n.cases.forEach(c=>{go(c.test,s2);c.consequent.forEach(s=>go(s,s2));});}
      case 'ForStatement':case 'ForInStatement':case 'ForOfStatement':{const h=n.init??n.left,s2=[...sc,new Set(h?.type==='VariableDeclaration'?h.declarations.flatMap(d=>patNames(d.id)):[])];return kids(n).forEach(k=>go(k,s2));}
      case 'CatchClause':{const s2=[...sc,new Set(patNames(n.param))];pat(n.param);return go(n.body,s2);}
      default:kids(n).forEach(k=>go(k,sc));
    }
  };
  go(node,[]);
}
const SAFE=new Set(['Object','Array','Map','Set','WeakMap','WeakSet','Symbol','Number','String','Math','JSON','RegExp','Float32Array','Uint8Array','Int8Array','Uint16Array','Uint32Array','Int32Array','Intl','Date','URL']);
/** 불러올 때 제품 함수를 실제로 실행하는 초기값인가. 그렇다면 결과를 안 써도 그 함수는 실행된다. */
const runsAtLoad=n=>!n||isFn(n)?false:(['CallExpression','NewExpression','TaggedTemplateExpression'].includes(n.type)&&!SAFE.has((c=>{while(c?.type==='MemberExpression')c=c.object;return c?.name;})(n.callee??n.tag))&&!(n.callee?.type==='MemberExpression'&&n.callee.object.type!=='Identifier'))||kids(n).some(runsAtLoad);

const clean=s=>s.replace(/\s*\n\s*\*?\s*/g,' ').replace(/^[\s*/=-]+|[\s*/=-]+$/g,'').replace(/<[^>]*>/g,'').trim();
const firstSentence=s=>{const t=clean(s).replace(/@\w+.*$/,'').trim();const cut=t.match(/^.{12,}?(?:[.。](?=\s|$)|다(?=[.\s]|$)(?=\. ))/)?.[0]??t;const v=cut.length>110?cut.slice(0,108).replace(/\s+\S*$/,'')+'…':cut;return v.replace(/\.$/,'');};

function readModule(file){
  const text=readFileSync(root+file,'utf8'), comments=[];
  const ast=parse(text,{ecmaVersion:'latest',sourceType:'module',onComment:comments,locations:true});
  const m={file,text,ast,decls:new Map(),imports:new Map(),exports:new Map(),stars:[],effects:[],lines:text.split('\n').length};
  const abs=s=>path.normalize(path.join(path.dirname(file),s.split('?')[0]));
  const blank=(a,b)=>/^\s*$/.test(text.slice(a,b));
  const lead=(node)=>{ // 바로 위(빈 줄 없이 붙은) 주석, 없으면 같은 줄 뒤 주석
    let at=node.start,parts=[];
    for(let i=comments.length-1;i>=0;i--){const c=comments[i];if(c.end>at)continue;const gap=text.slice(c.end,at);if(!/^\s*$/.test(gap)||(gap.match(/\n/g)??[]).length>1)break;
      const before=text.slice(text.lastIndexOf('\n',c.start-1)+1,c.start);if(before.trim())break;parts.unshift(c.value);at=c.start;if(c.type==='Block')break;}
    if(parts.length)return parts.join('\n');
    const eol=text.indexOf('\n',node.end), tail=comments.find(c=>c.start>=node.end&&c.start<(eol<0?text.length:eol)&&/^[;,\s]*$/.test(text.slice(node.end,c.start)));
    return tail?.value??'';
  };
  const head=comments[0]&&blank(0,comments[0].start)?comments.slice(0,comments[0].type==='Block'?1:Math.max(1,comments.findIndex((c,i)=>i&&!blank(comments[i-1].end,c.start)))).map(c=>c.value).join('\n'):'';
  // 첫 줄이 import라면, import들 사이나 바로 뒤에 따로 떨어진 주석을 파일 설명으로 본다.
  const imports=ast.body.filter(x=>x.type==='ImportDeclaration'), rest=ast.body.find(x=>x.type!=='ImportDeclaration');
  const late=!head&&imports.length?comments.find(c=>c.start>=imports[0].end&&(!rest||c.end<=rest.start)&&/^[ \t]*$/.test(text.slice(text.lastIndexOf('\n',c.start-1)+1,c.start))&&(!rest||c.end<imports.at(-1).start||/\n\s*\n/.test(text.slice(c.end,rest.start)))):null;
  m.role=firstSentence((head||(late?.value??'')).replace(/^\s*(?:@ts-check|eslint.*)$/gm,''));
  const add=(name,node,stmt,kind,init)=>{const c=lead(stmt);m.decls.set(name,{name,file,kind,line:node.loc.start.line,node,init,comment:c===head&&stmt===ast.body[0]&&!/^\s*\*/.test(c)?'':c,doc:firstSentence(c),exported:false});};
  for(const s of ast.body){
    const d=s.type==='ExportNamedDeclaration'||s.type==='ExportDefaultDeclaration'?s.declaration:s;
    if(s.type==='ImportDeclaration'){for(const x of s.specifiers)m.imports.set(x.local.name,{file:abs(s.source.value),name:x.type==='ImportNamespaceSpecifier'?'*':x.type==='ImportDefaultSpecifier'?'default':x.imported.name});m.imports.set('#'+s.source.value,{file:abs(s.source.value),name:null});continue;}
    if(s.type==='ExportAllDeclaration'){m.stars.push(abs(s.source.value));continue;}
    if(s.type==='ExportNamedDeclaration'&&!d){for(const x of s.specifiers)m.exports.set(x.exported.name,s.source?{file:abs(s.source.value),name:x.local.name}:{local:x.local.name});if(s.source)m.imports.set('#'+s.source.value,{file:abs(s.source.value),name:null});continue;}
    let names=[];
    if(d?.type==='FunctionDeclaration'||d?.type==='ClassDeclaration'){const n=d.id?.name??'default';add(n,d,s,d.type[0]==='F'?'함수':'클래스',null);names=[n];}
    else if(d?.type==='VariableDeclaration')for(const v of d.declarations)for(const n of patNames(v.id)){add(n,v,s,isFn(v.init)?'함수':'값',v.init);names.push(n);}
    else if(s.type==='ExportDefaultDeclaration'){m.effects.push(d);continue;}
    else {m.effects.push(s);continue;}
    if(s!==d)for(const n of names){m.exports.set(s.type==='ExportDefaultDeclaration'?'default':n,{local:n});m.decls.get(n).exported=true;}
  }
  for(const [,e] of m.exports)if(e.local&&m.decls.has(e.local))m.decls.get(e.local).exported=true;
  return m;
}

/** @returns 파일별 모듈과 이름별 판정: use = '사용' | '시험·도구' | '미사용' */
export function analyze(){
  const mods=new Map(walk('assets').filter(f=>/\.m?js$/.test(f)).sort().map(f=>[f,readModule(f)]));
  const html=readFileSync(root+'index.html','utf8');
  const entries=[...html.matchAll(/["'(]\.?\/?(assets\/[\w./-]+\.m?js)/g)].map(m=>m[1]).filter(f=>mods.has(f));
  if(!entries.includes('assets/main.js'))throw Error('index.html에서 assets/main.js 진입점을 찾지 못했습니다.');
  const live=new Set(), loaded=new Set(), queue=[], callers=new Map(), calls=new Map();
  const target=(file,name,seen=new Set())=>{const m=mods.get(file);if(!m||seen.has(file+name))return null;seen.add(file+name);
    const e=m.exports.get(name);if(e?.local)return m.decls.has(e.local)?file+'#'+e.local:m.imports.has(e.local)?target(m.imports.get(e.local).file,m.imports.get(e.local).name,seen):null;
    if(e)return target(e.file,e.name,seen);for(const s of m.stars){const t=target(s,name,seen);if(t)return t;}return null;};
  const all=file=>{const m=mods.get(file);return m?[...[...m.exports.keys()].map(n=>target(file,n)),...m.stars.flatMap(all)].filter(Boolean):[];};
  const resolve=(m,node)=>{const out=new Set();refs(node,(name,prop)=>{
      if(m.decls.has(name))out.add(m.file+'#'+name);
      else if(m.imports.has(name)){const i=m.imports.get(name);if(i.name==='*'){const t=prop&&target(i.file,prop);if(t)out.add(t);else if(!prop)all(i.file).forEach(x=>out.add(x));}else{const t=target(i.file,i.name);if(t)out.add(t);}}
    },src=>{const v=src.type==='Literal'?src.value:null;if(v&&v.startsWith('.')){const f=path.normalize(path.join(path.dirname(m.file),v.split('?')[0]));load(f);all(f).forEach(x=>out.add(x));}});return out;};
  const mark=k=>{if(!live.has(k)){live.add(k);queue.push(k);}};
  const load=file=>{const m=mods.get(file);if(!m||loaded.has(file))return;loaded.add(file);for(const [,i] of m.imports)load(i.file);m.stars.forEach(load);
    for(const s of m.effects)resolve(m,s).forEach(mark);
    for(const d of m.decls.values())if(d.kind==='값'&&runsAtLoad(d.init))resolve(m,d.init).forEach(mark);};
  // 호출 관계는 닿는지와 상관없이 전부 기록한다.
  for(const m of mods.values()){
    for(const d of m.decls.values()){const k=m.file+'#'+d.name, r=resolve(m,d.node);r.delete(k);calls.set(k,r);for(const t of r)(callers.get(t)??callers.set(t,new Set()).get(t)).add(k);}
    for(const s of m.effects)for(const t of resolve(m,s))(callers.get(t)??callers.set(t,new Set()).get(t)).add(m.file+'#(불러올 때)');
  }
  loaded.clear();live.clear();queue.length=0;entries.forEach(load);
  while(queue.length)for(const t of calls.get(queue.pop())??[])mark(t);
  const outside=['tests','tools','testlab','dev'].flatMap(d=>walk(d)).filter(f=>/\.(m?js|html|py)$/.test(f)&&!f.startsWith('tools/vendor/')&&!/^tools\/(code-map|build-code-map)/.test(f)).map(f=>({f,t:readFileSync(root+f,'utf8')}));
  const words=new Map();for(const {f,t} of outside)for(const w of new Set(t.match(/[A-Za-z_$][\w$]*/g)??[]))(words.get(w)??words.set(w,[]).get(w)).push(f);
  const items=[];
  for(const m of mods.values())for(const d of m.decls.values()){
    const key=m.file+'#'+d.name, helpers=words.get(d.name)??[];
    items.push({...d,key,use:live.has(key)?'사용':helpers.length?'시험·도구':'미사용',helpers,callers:[...callers.get(key)??[]],calls:[...calls.get(key)]});
  }
  // 시험만 쓰는 함수가 부르는 함수도 '시험·도구'다. 아무도 안 부르는 것과 구분한다.
  const by=new Map(items.map(i=>[i.key,i])), q=items.filter(i=>i.use==='시험·도구');
  while(q.length)for(const t of q.pop().calls){const x=by.get(t);if(x?.use==='미사용'){x.use='시험·도구';q.push(x);}}
  const must=(ok,m)=>{if(!ok)throw Error('code-map.mjs 대체 경로 표를 고치세요: '+m);};
  const unusedOf=f=>items.filter(i=>i.file===f&&i.kind==='함수'&&i.use!=='사용');
  const replaced=new Map();
  for(const [f,[why,...to]] of Object.entries(REPLACED_FILES)){must(mods.has(f)&&unusedOf(f).length,f+'에 안 쓰는 함수가 더 이상 없습니다');for(const t of to)must(loaded.has(t),t+'를 게임이 불러오지 않습니다');replaced.set(f,{why,to});}
  for(const [k,[why,t]] of Object.entries(REPLACED_NAMES)){must(by.has(k),k+'가 없습니다');must(by.get(t)?.use==='사용',t+'를 게임이 쓰지 않습니다');by.get(k).replaced={why,to:t};}
  return {mods,items,by,loaded,replaced,unusedOf,entries:[...new Set(entries)]};
}
/** 공장 함수(createRenderer처럼 긴 함수) 안에 이름을 가진 함수. */
export function innerFunctions(item,text){
  const fn=isFn(item.node)?item.node:isFn(item.init)?item.init:null;
  if(!fn||fn.body.type!=='BlockStatement'||fn.loc.end.line-fn.loc.start.line<150)return [];
  return fn.body.body.flatMap(s=>s.type==='FunctionDeclaration'?[{name:s.id.name,line:s.loc.start.line}]:s.type==='VariableDeclaration'?s.declarations.filter(v=>isFn(v.init)&&v.id.type==='Identifier').map(v=>({name:v.id.name,line:v.loc.start.line})):[]);
}
