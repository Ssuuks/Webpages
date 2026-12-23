import test from 'node:test';
import assert from 'node:assert/strict';
import { compileL2Catalog, DEFENSE_TYPES } from '../../assets/battle/l2/contracts.js';
import { l2, AFFINITY_ID } from '../../assets/catalog/battle-common.js';
test('E06-0 shared product definitions compile; 7x4 affinity covers each class', () => {
  const catalog = compileL2Catalog({ profile: 'product', definitions: structuredClone(l2) });
  const classes = catalog.list('l2attack').map(d => d.id);
  assert.equal(classes.length, 7); // APPROVED-DIFF 2026-12-23: the squad's 소총 and 산탄총 have their own affinity rows
  const { rows } = catalog.require('l2affinity', AFFINITY_ID).data;
  assert.equal(rows.length, 7);
  for (const row of rows) {
    assert.ok(classes.includes(row.attack));
    for (const key of DEFENSE_TYPES) assert.ok(Number.isFinite(row[key]));
  }
  assert.equal(catalog.require('l2effect', 'l2effect:direct').data.op.mode, 'damage');
  assert.equal(catalog.require('l2effect', 'l2effect:mend').data.op.mode, 'heal');
});
