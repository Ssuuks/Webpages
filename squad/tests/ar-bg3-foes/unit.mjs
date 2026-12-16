import assert from 'node:assert/strict';
import test from 'node:test';
import {matrixHDSource} from '../../assets/pix/matrix.js';
import {hdSheetSource} from '../../assets/pix/atlas.js';
import {createBG3PilotSource} from '../../testlab/bg3.js';
import grunt from '../../testlab/bg3-candidates/p01-grunt.mjs';
import runner from '../../testlab/bg3-candidates/p01-runner.mjs';
import brute from '../../testlab/bg3-candidates/p01-brute.mjs';
const candidate={grunt,runner,brute};
test('BG3-05 retains four gaits plus the two contact/death-source slots', () => {
  for (const [name, art] of Object.entries(candidate)) {
    const source=matrixHDSource(art);
    assert.equal(hdSheetSource(name,source),source);
    assert.equal(source.s,3);
    assert.equal(source.frames.length,name==='brute'?4:6);
    assert.ok(source.frames.every(f=>JSON.stringify(f.slice(2))===(name==='brute'?'[90,99,45,96]':'[42,45,21,42]')));
    assert.equal(new Set(art.frames.map(rows=>rows.join(''))).size,source.frames.length);
    assert.ok(art.frames.every(rows=>rows[0].match(/^\.+$/)&&rows.at(-1).match(/^\.+$/)));
  }
});
test('BG3-05 is opt-in only; no mixed assets on the baseline', () => {
  assert.deepEqual(createBG3PilotSource().names(),['soldier']);
  assert.deepEqual(createBG3PilotSource(candidate).names(),['soldier','grunt','runner','brute']);
});
test('rectangular matrices independently validate both axes', () => {
  assert.throws(()=>matrixHDSource({...grunt,height:44}));
  assert.throws(()=>matrixHDSource({...grunt,anchor:[21,45]}));
  assert.throws(()=>matrixHDSource({...grunt,anchor:[42,42]}));
});
