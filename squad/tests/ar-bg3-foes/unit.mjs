import assert from 'node:assert/strict';
import test from 'node:test';
import {matrixHDSource} from '../../assets/pix/matrix.js';
import {hdSheetSource} from '../../assets/pix/atlas.js';
import {createBG3PilotSource} from '../../testlab/bg3.js';
import runner from '../../testlab/bg3-candidates/p01-runner.mjs';
import brute from '../../testlab/bg3-candidates/p01-brute.mjs';
import shield from '../../testlab/bg3-candidates/p02-shield.mjs';
import ice from '../../testlab/bg3-candidates/p02-ice.mjs';
const candidate={runner,brute,bt_foe_shield:shield,bt_foe_ice:ice};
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
  assert.deepEqual(createBG3PilotSource(candidate).names(),['soldier','runner','brute','bt_foe_shield','bt_foe_ice']);
});
test('rectangular matrices independently validate both axes', () => {
  assert.throws(()=>matrixHDSource({...runner,height:44}));
  assert.throws(()=>matrixHDSource({...runner,anchor:[21,45]}));
  assert.throws(()=>matrixHDSource({...runner,anchor:[42,42]}));
});

test('Rejected grunt stays off the candidate atlas', () => {
  assert.equal(createBG3PilotSource(candidate).get('grunt'),null);
});
