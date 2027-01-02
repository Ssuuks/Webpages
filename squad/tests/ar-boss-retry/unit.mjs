// Product-path regression: actual main.js with a DOM stub and file-backed IndexedDB.
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,copyFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

test('campaign boss retry restores exact arena entry, survives re-open, and settles only the chosen final outcome',()=>{
  const dir=mkdtempSync(join(tmpdir(),'boss-retry-'));
  const script=new URL('./phase.mjs',import.meta.url).pathname;
  const seed=join(dir,'seed.bin');
  const phase=(file,name)=>{
    const out=execFileSync(process.execPath,[script,file,name],{encoding:'utf8',timeout:180000,maxBuffer:1<<20});
    assert.match(out,new RegExp('@@PASS '+name+' '));
  };
  try{
    phase(seed,'seed'); // loss → duplicate retry taps → loss, then hard process close
    for(const name of ['win','full','menu','help']){
      const file=join(dir,name+'.bin');
      copyFileSync(seed,file);
      phase(file,name);
    }
  }finally{rmSync(dir,{recursive:true,force:true});}
});
