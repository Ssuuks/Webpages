import assert from 'node:assert/strict';
import test from 'node:test';
import {matrixHDSource} from '../../assets/pix/matrix.js';
import {hdSheetSource} from '../../assets/pix/atlas.js';
import {SHEETS} from '../../assets/pix/art.js';
import {createBG3PilotSource} from '../../testlab/bg3.js';
import king from '../../testlab/bg3-candidates/p01-desert-king.mjs';
import normal from '../../testlab/bg3-candidates/p01-urak-normal.mjs';
import mid from '../../testlab/bg3-candidates/p01-lost-giant.mjs';
import yeti from '../../testlab/bg3-candidates/p02-yeti.mjs';
import snowKing from '../../testlab/bg3-candidates/p02-bingsu-king.mjs';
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

test('BG3-06 ordinary Urak and Lost Giant have distinct, existing atlas contracts', () => {
  for(const [name,data,base,params] of [['bg3_desert_normal',normal,'boss',[11,330,318,165,312]],['bg3_mid_lost_giant',mid,'brute',[4,90,99,45,96]],['bg3_mid_yeti',yeti,'brute_snow',[4,90,99,45,96]],['bg3_snow_king',snowKing,'boss_snow',[11,330,318,165,312]]]) {
    const source=matrixHDSource(data);
    assert.equal(hdSheetSource(name,source,SHEETS[base]),source);
    assert.equal(source.s,3);
    assert.deepEqual([source.frames.length,...source.frames[0].slice(2)],params);
    assert.equal(new Set(data.frames.map(rows=>rows.join(''))).size,source.frames.length);
  }
});
