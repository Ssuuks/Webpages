import assert from 'node:assert/strict';
import test from 'node:test';
import {appIdentity,appCatalog,PRE_C02_ROSTER_IDENTITY,PRE_PUPPY_RETIMING_IDENTITY} from '../../assets/app/catalog.js';
import {createRepository} from '../../assets/persistence/repository.js';
import {createMemoryAdapter} from '../../assets/app/memory.js';
import {createGame,validGame} from '../../assets/app/game.js';
import {verify} from '../../assets/persistence/envelope.js';

test('additive C02 heroes preserve verified pre-roster saves, writer lineage and receipts',async()=>{
  const after=await appIdentity(),before=PRE_C02_ROSTER_IDENTITY;
  assert.notEqual(after.catalogDigest,before.catalogDigest);
  const adapter=createMemoryAdapter(), old=createRepository({adapter,identity:before,writerId:'before',newLineage:()=> 'lineage-1'});
  const game=createGame(appCatalog);
  assert.ok(validGame(appCatalog,game));
  const first=await old.create(game);
  const changed=await old.update(first.token,game,{command:{cmdId:'preserved',outcome:{ok:true}}});
  const next=createRepository({adapter,identity:after,writerId:'after',priorIdentities:[before]});
  const read=await next.read();
  assert.deepEqual(read.envelope,changed.envelope);
  assert.equal(read.readOnly,true);
  const written=await next.takeover(read.token);
  assert.equal(written.envelope.catalogDigest,after.catalogDigest);
  assert.equal(written.envelope.revision,read.envelope.revision+1);
  assert.equal(written.envelope.lineage,'lineage-1');
  assert.deepEqual(written.envelope.game,game);
  assert.deepEqual(written.envelope.commands,read.envelope.commands);
  assert.deepEqual(written.envelope.receipts,read.envelope.receipts);
  assert.equal((await verify(written.envelope,after)).lineage,'lineage-1');
  assert.equal((await old.read()).code,'incompatible-catalog');
  const damaged=structuredClone(read.envelope);
  damaged.game.progress.maxL=99;
  const malicious=createRepository({adapter:{read:async()=>damaged},identity:after,writerId:'after',priorIdentities:[before]});
  assert.equal((await malicious.read()).code,'corrupt');
});

import {boot} from '../ar-a01/fixtures.mjs';

test('product boot accepts exact pre-Puppy-retiming save and reseals without losing progress or receipts',async()=>{
  const before=PRE_PUPPY_RETIMING_IDENTITY, after=await appIdentity();
  assert.notEqual(after.catalogDigest,before.catalogDigest);
  const adapter=createMemoryAdapter(),old=createRepository({adapter,identity:before,writerId:'before',newLineage:()=> 'pre-puppy-lineage'});
  const game=structuredClone(createGame(appCatalog));
  game.progress.maxL=6;game.progress.cur=6;
  assert.ok(validGame(appCatalog,game));
  const first=await old.create(game);
  const saved=await old.update(first.token,game,{command:{cmdId:'prior-win',outcome:{ok:true}}});
  assert.equal(saved.ok,true);
  const app=await boot({adapter,writerId:'after'});
  assert.equal(app.status,'ready');assert.deepEqual(app.game(),game);
  const written=await adapter.read();
  assert.equal(written.catalogDigest,after.catalogDigest);
  assert.equal(written.lineage,'pre-puppy-lineage');
  assert.deepEqual(written.commands,saved.envelope.commands);
  assert.deepEqual(written.receipts,saved.envelope.receipts);
  assert.equal((await boot({adapter,writerId:'reload'})).view().maxL,6);
});

test('pre-retiming saves that already own Puppy retain the exact acquired member and deck',async()=>{
  const before=PRE_PUPPY_RETIMING_IDENTITY;
  const adapter=createMemoryAdapter(),old=createRepository({adapter,identity:before,writerId:'prior'});
  const game=structuredClone(createGame(appCatalog));
  game.progress.maxL=116;game.progress.cur=115;game.progress.endSeen=1;
  game.roster.members['mate:puppy']={level:3,star:2,resonance:0};
  game.roster.deck.lead='mate:puppy';
  assert.ok(validGame(appCatalog,game));
  assert.equal((await old.create(game)).ok,true);
  const app=await boot({adapter,writerId:'after'});
  assert.equal(app.status,'ready');
  assert.deepEqual(app.game().roster,game.roster);
  assert.deepEqual((await adapter.read()).game,game);
});
