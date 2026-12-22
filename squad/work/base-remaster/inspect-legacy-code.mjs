#!/usr/bin/env node
// Static source analysis only. Do not execute old product code or open images.
import {execFileSync} from "node:child_process";
import {readFileSync} from "node:fs";
import {resolve,dirname,relative,posix,sep} from "node:path";
import {fileURLToPath} from "node:url";
import {createRequire} from "node:module";
const here=dirname(fileURLToPath(import.meta.url)),root=resolve(here,"../../..");
const manifest=JSON.parse(readFileSync(resolve(here,"BR-C-DESIGN-INPUTS.json"),"utf8"));
const pin=manifest.legacyPin,args=process.argv.slice(2);
const git=(...a)=>execFileSync("git",a,{cwd:root,encoding:"utf8",maxBuffer:32*1024*1024});
let ts;
try{ts=createRequire(resolve(root,"squad/archive/squad-next/package.json"))("typescript");}
catch{console.error("Install existing dev dependency: npm --prefix squad/archive/squad-next install --ignore-scripts");process.exit(1);}
const paths=new Set(git("ls-tree","-r","--name-only",pin,"squad/assets","squad/tests","squad/tools").split("\n").filter(x=>/\.(js|mjs)$/.test(x)));
const cache=new Map(),norm=p=>relative(root,p).split(sep).join("/");
function allowed(p){return paths.has(p)&&/^squad\/(?:assets|tests|tools)\/[A-Za-z0-9_./-]+$/.test(p)&&!p.split("/").includes("..");}
function modelCode(p){if(!allowed(p)||p.startsWith("squad/assets/pix/"))throw Error("Select non-pixel legacy JS/MJS source");}
function raw(p){if(!allowed(p))throw Error("Unknown pinned source "+p);if(!cache.has(p))cache.set(p,git("show",pin+":"+p));return cache.get(p);}
function source(p){modelCode(p);return ts.createSourceFile(resolve(root,p),raw(p),ts.ScriptTarget.ESNext,true,ts.ScriptKind.JS);}
const line=(sf,n)=>sf.getLineAndCharacterOfPosition(n.getStart(sf)).line+1;
const endLine=(sf,n)=>sf.getLineAndCharacterOfPosition(Math.max(n.getStart(sf),n.end-1)).line+1;
let pr;
function program(p){
  modelCode(p);if(!p.startsWith("squad/assets/"))throw Error("deps accepts asset modules");
  if(!pr){
    const opts={allowJs:true,checkJs:false,noLib:true,noEmit:true,target:ts.ScriptTarget.ESNext,module:ts.ModuleKind.ESNext};
    const host=ts.createCompilerHost(opts,true);
    host.getSourceFile=(file,version)=>{const x=norm(file);return allowed(x)?ts.createSourceFile(file,raw(x),version,true,ts.ScriptKind.JS):undefined;};
    host.fileExists=file=>allowed(norm(file));host.readFile=file=>allowed(norm(file))?raw(norm(file)):undefined;
    host.resolveModuleNames=(names,file)=>names.map(name=>{
      if(!name.startsWith("."))return undefined;
      const rel=posix.normalize(posix.join(posix.dirname(norm(file)),name));
      const p=[rel,rel+".js",rel+".mjs"].find(allowed);
      return p?{resolvedFileName:resolve(root,p),extension:p.endsWith(".mjs")?ts.Extension.Mjs:ts.Extension.Js}:undefined;
    });
    pr=ts.createProgram([...paths].filter(x=>/^squad\/assets\/[^/]+\.js$/.test(x)).map(x=>resolve(root,x)),opts,host);
  }
  const sf=pr.getSourceFile(resolve(root,p));if(!sf)throw Error("Could not parse "+p);return {sf,checker:pr.getTypeChecker()};
}
function declarations(sf){
  const out=new Map();
  for(const n of sf.statements){
    if((ts.isFunctionDeclaration(n)||ts.isClassDeclaration(n))&&n.name)out.set(n.name.text,n);
    else if(ts.isVariableStatement(n))for(const d of n.declarationList.declarations)if(ts.isIdentifier(d.name))out.set(d.name.text,d);
  }return out;
}
function getDecl(sf,name){const d=declarations(sf).get(name);if(!d)throw Error("No top-level declaration: "+name+" in "+norm(sf.fileName));return d;}
function topLevel(n){
  if(ts.isVariableDeclaration(n))return ts.isVariableStatement(n.parent.parent)&&ts.isSourceFile(n.parent.parent.parent);
  return (ts.isFunctionDeclaration(n)||ts.isClassDeclaration(n))&&ts.isSourceFile(n.parent);
}
function skipName(n){
  const p=n.parent;
  return (ts.isPropertyAccessExpression(p)&&p.name===n)||(ts.isPropertyAssignment(p)&&p.name===n)||(ts.isMethodDeclaration(p)&&p.name===n)||(ts.isVariableDeclaration(p)&&p.name===n)||(ts.isParameter(p)&&p.name===n)||(ts.isFunctionDeclaration(p)&&p.name===n)||(ts.isBindingElement(p)&&(p.name===n||p.propertyName===n));
}
function access(n){
  const keys=[];
  while(ts.isPropertyAccessExpression(n)||ts.isElementAccessExpression(n)){
    if(ts.isPropertyAccessExpression(n))keys.unshift(n.name.text);
    else if(n.argumentExpression&&(ts.isStringLiteral(n.argumentExpression)||ts.isNumericLiteral(n.argumentExpression)))keys.unshift(n.argumentExpression.text);
    else keys.unshift("[dynamic]");
    n=n.expression;
  }return ts.isIdentifier(n)?{base:n.text,keys}:null;
}
function deps(p,name){
  const {sf,checker}=program(p),d=getDecl(sf,name),refs=new Map(),state=new Set(),globals=new Set();
  const callable=ts.isVariableDeclaration(d)?d.initializer:d;
  const params=new Set((callable?.parameters??[]).filter(x=>ts.isIdentifier(x.name)).map(x=>x.name.text));
  function visit(n){
    if(ts.isPropertyAccessExpression(n)||ts.isElementAccessExpression(n)){
      if(!(ts.isPropertyAccessExpression(n.parent)||ts.isElementAccessExpression(n.parent))||n.parent.expression!==n){const a=access(n);if(a&&params.has(a.base))state.add([a.base,...a.keys].join("."));}
    }
    if(ts.isIdentifier(n)&&!skipName(n)){
      let sym=checker.getSymbolAtLocation(n);
      if(ts.isShorthandPropertyAssignment(n.parent)&&n.parent.name===n)sym=checker.getShorthandAssignmentValueSymbol(n.parent)??sym;
      if(!sym){if(["Math","Date","performance","localStorage","document","window","crypto","structuredClone","setTimeout","fetch"].includes(n.text))globals.add(n.text);}
      else{
        if(sym.flags&ts.SymbolFlags.Alias)sym=checker.getAliasedSymbol(sym);
        for(const decl of sym.declarations??[]){
          if(decl===d||!topLevel(decl))continue;
          const ds=decl.getSourceFile(),path=norm(ds.fileName),id=decl.name&&ts.isIdentifier(decl.name)?decl.name.text:null;
          if(!id||!allowed(path))continue;
          const key=path+":"+id;
          if(!refs.has(key))refs.set(key,{name:id,path,line:line(ds,decl),end:endLine(ds,decl),references:0,mutable:ts.isVariableDeclaration(decl)&&!(decl.parent.flags&ts.NodeFlags.Const)});
          refs.get(key).references++;
        }
      }
    }ts.forEachChild(n,visit);
  }
  visit(d);
  const all=[...refs.values()].sort((a,b)=>b.references-a.references||a.path.localeCompare(b.path)||a.line-b.line);
  return {kind:"direct-static-references",path:p,symbol:name,start:line(sf,d),end:endLine(sf,d),parameters:[...params],totalDependencies:all.length,dependencies:all.slice(0,65),omittedDependencies:Math.max(0,all.length-65),parameterAccessCount:state.size,parameterAccesses:[...state].sort().slice(0,35),globalHints:[...globals],limitation:"Direct lexical refs, not transitive calls or side-effect proof. Mutable marks let/var binding only. Parameter access excludes aliases. No source bodies or pixel payload."};
}
function modules(p){
  const sf=source(p),imports=[];
  for(const n of sf.statements)if(ts.isImportDeclaration(n)&&ts.isStringLiteral(n.moduleSpecifier)){
    const c=n.importClause,names=[];
    if(c?.name)names.push(c.name.text);
    if(c?.namedBindings){if(ts.isNamespaceImport(c.namedBindings))names.push("* as "+c.namedBindings.name.text);else for(const e of c.namedBindings.elements)names.push(e.propertyName?e.propertyName.text+" as "+e.name.text:e.name.text);}
    imports.push({module:n.moduleSpecifier.text,line:line(sf,n),count:names.length,names:names.slice(0,35),omitted:Math.max(0,names.length-35)});
  }return {kind:"static-imports",path:p,imports,topLevelDeclarations:declarations(sf).size};
}
function propName(p){return ts.isIdentifier(p)||ts.isStringLiteral(p)||ts.isNumericLiteral(p)?p.text:null;}
function unwrap(n){
  while(n&&ts.isParenthesizedExpression(n))n=n.expression;
  if(n&&ts.isCallExpression(n)&&n.arguments.length===1&&ts.isPropertyAccessExpression(n.expression)&&ts.isIdentifier(n.expression.expression)&&n.expression.expression.text==="Object"&&n.expression.name.text==="freeze")return unwrap(n.arguments[0]);
  return n;
}
function select(n,keys){
  for(const k of keys){
    n=unwrap(n);
    if(n&&ts.isObjectLiteralExpression(n)){
      const matches=n.properties.filter(p=>p.name&&propName(p.name)===k);
      if(matches.length!==1||!ts.isPropertyAssignment(matches[0]))throw Error("Not a unique literal field: "+k);n=matches[0].initializer;
    }else if(n&&ts.isArrayLiteralExpression(n)&&/^(0|[1-9]\d*)$/.test(k)){
      n=n.elements[Number(k)];if(!n)throw Error("Array index missing "+k);
    }else throw Error("Cannot traverse computed value at "+k);
  }return unwrap(n);
}
function literal(n,depth=0){
  n=unwrap(n);if(!n)return {unresolved:"missing"};
  if(ts.isNumericLiteral(n))return Number(n.text);
  if(ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n))return n.text.length<=240?n.text:{truncatedStringChars:n.text.length,preview:n.text.slice(0,240)};
  if(n.kind===ts.SyntaxKind.TrueKeyword)return true;if(n.kind===ts.SyntaxKind.FalseKeyword)return false;if(n.kind===ts.SyntaxKind.NullKeyword)return null;
  if(ts.isPrefixUnaryExpression(n)&&ts.isNumericLiteral(n.operand)&&(n.operator===ts.SyntaxKind.MinusToken||n.operator===ts.SyntaxKind.PlusToken))return Number(n.operand.text)*(n.operator===ts.SyntaxKind.MinusToken?-1:1);
  if(depth>=4)return {unresolved:"depth limit",syntax:ts.SyntaxKind[n.kind]};
  if(ts.isArrayLiteralExpression(n)){if(n.elements.length>20)return {length:n.elements.length,first:n.elements.slice(0,20).map(v=>literal(v,depth+1)),omitted:n.elements.length-20};return n.elements.map(v=>literal(v,depth+1));}
  if(ts.isObjectLiteralExpression(n)){
    const entries=[],omitted=[];
    for(const p of n.properties){const k=p.name?propName(p.name):null;if(k===null||!ts.isPropertyAssignment(p)||entries.length>=24){omitted.push(k??ts.SyntaxKind[p.kind]);continue;}if(entries.some(([key])=>key===k))throw Error("Duplicate literal key "+k);entries.push([k,literal(p.initializer,depth+1)]);}
    return {fields:Object.fromEntries(entries),...(omitted.length?{omitted}:{})};
  }return {unresolved:"computed or executable expression",syntax:ts.SyntaxKind[n.kind]};
}
function data(p,name,pointer=""){
  const sf=source(p),d=getDecl(sf,name);if(!ts.isVariableDeclaration(d)||!d.initializer)throw Error("Select a variable initializer");if(pointer&&!pointer.startsWith("/"))throw Error("Use /field/child");
  const n=select(d.initializer,pointer.split("/").slice(1).map(x=>x.replace(/~1/g,"/").replace(/~0/g,"~")));
  return {kind:"literal-source-only",path:p,symbol:name,pointer,start:line(sf,n),end:endLine(sf,n),value:literal(n),limitation:"Historical literal data, not approval or evaluated runtime value. Computed/getter/function/spread fields omitted or marked."};
}
function tests(p,query=""){
  if(!/^squad\/tests\/[A-Za-z0-9_-]+\.mjs$/.test(p))throw Error("Select legacy test file");
  const sf=source(p),matches=[];
  function visit(n){
    if(ts.isCallExpression(n)){
      const x=n.expression,direct=ts.isIdentifier(x)&&["test","it"].includes(x.text),flagged=ts.isPropertyAccessExpression(x)&&ts.isIdentifier(x.expression)&&["test","it"].includes(x.expression.text),a=n.arguments[0];
      if((direct||flagged)&&a&&(ts.isStringLiteral(a)||ts.isNoSubstitutionTemplateLiteral(a))&&a.text.includes(query))matches.push({name:a.text,line:line(sf,n),end:endLine(sf,n),flag:flagged?x.name.text:"normal"});
    }ts.forEachChild(n,visit);
  }visit(sf);
  if(query&&!matches.length)throw Error("No static test name matches "+query);
  const escaped=[...query].map(c=>"\\^$.*+?()[]{}|".includes(c)?"\\"+c:c).join("");
  return {kind:"static-test-locators",path:p,query,total:matches.length,tests:matches.slice(0,20),omitted:Math.max(0,matches.length-20),argv:["node","--test",...(query?["--test-name-pattern="+escaped]:[]),p],limitation:"Legacy reference only; no test executed. Dynamic names may be absent. Browser tests need Playwright/Chromium."};
}
function execute(a){
  if(a[0]==="deps"&&a.length===3)return deps(a[1],a[2]);
  if(a[0]==="modules"&&a.length===2)return modules(a[1]);
  if(a[0]==="data"&&(a.length===3||a.length===4))return data(a[1],a[2],a[3]);
  if(a[0]==="tests"&&(a.length===2||a.length===3))return tests(a[1],a[2]);
  throw Error("deps PATH SYMBOL | modules PATH | data PATH SYMBOL [/field] | tests PATH [substring]");
}
try{
  if(args[0]==="--check"){
    let count=0;
    for(const p of manifest.packs)for(const probe of p.codeProbes??[]){const result=execute(probe.argv);if(result.kind==="literal-source-only"&&result.value?.unresolved)throw Error("Unresolved selected literal "+probe.argv.join(" "));count++;}
    if(count===0)throw Error("No registered static probes");
    console.log(JSON.stringify({status:"PASS_STATIC_PROBES_ONLY",pin,probes:count,packages:manifest.packs.length},null,2));
  }else{
    const out=JSON.stringify({pin,...execute(args)},null,2);if(out.length>24000)throw Error("Output exceeds 24000 characters; narrow selection");console.log(out);
  }
}catch(e){console.error(e.message);process.exitCode=1;}
