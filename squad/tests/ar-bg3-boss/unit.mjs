import assert from 'node:assert/strict';
import test from 'node:test';
import {matrixHDSource} from '../../assets/pix/matrix.js';
import {hdSheetSource} from '../../assets/pix/atlas.js';
import {SHEETS} from '../../assets/pix/art.js';
import {createBG3PilotSource} from '../../testlab/bg3.js';
import king from '../../testlab/bg3-candidates/p01-desert-king.mjs';
test('BG3-06 king uses the original boss walk, anticipation, slam, roar, stomp and collapse index contract', () => {
  const source=matrixHDSource(king);
  assert.equal(hdSheetSource('bg3_desert_king',source,SHEETS.boss),source);
  assert.equal(source.s,3);
  assert.equal(source.frames.length,11);
  assert.ok(source.frames.every(f=>JSON.stringify(f.slice(2))==='[330,318,165,312]'));
  assert.equal(new Set(king.frames.map(rows=>rows.join(''))).size,11);
  assert.ok(king.frames[4].slice(0,26).some(row=>/[^.]/.test(row)),'raised club windup occupies upper rows');
  assert.ok(king.frames[10].slice(0,84).every(row=>/^\.+$/.test(row)),'collapse shape stays grounded and visibly lower');
});
test('BG3-06 remains isolated from default gameplay and baseline Test Lab source', () => {
  assert.equal(createBG3PilotSource().get('bg3_desert_king'),null);
  assert.deepEqual(createBG3PilotSource({bg3_desert_king:king}).names(),['soldier','bg3_desert_king']);
});
