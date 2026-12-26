// UX-13 줄나눔: 효과 하나에 한 줄, 떨어지면 못 읽는 말은 붙인다.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {keepTogether,effectLines,packLines,summaryLines} from '../../assets/text-lines.js';
import {productContentDescriptions} from '../../assets/battle/product.js';
import {ammoLiveText,AMMO_LIVE} from '../../assets/catalog/combat-tuning.js';
import {GUN_EVO_TEXT,GUNS,unitVal} from '../../assets/roster.js';
import {diffParts} from '../../assets/insight.js';
const read=p=>fs.readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const plain=t=>t.replaceAll('\u00a0',' ').replaceAll('\u2060','');
test('gluing never changes the words',()=>{
  for(const t of [...Object.values(productContentDescriptions),'산탄총 Lv2 → Lv3','좀비·보스에게 잃은 병사의 80→88%가 돌아와요'])assert.equal(plain(keepTogether(t)),t);
});
test('values stay with their name, arrows and short brackets stay whole',()=>{
  const nb=t=>t.replaceAll('_','\u00a0');
  assert.equal(keepTogether('산탄총 Lv2 → Lv3'),nb('산탄총 Lv2_→_Lv3'));
  assert.equal(keepTogether('주변 1.6m 다른 적에게 공격력 60% 피해 (최대 8마리)'),nb('주변_1.6m 다른 적에게 공격력_60%_피해 (최대_8마리)'));
  assert.equal(keepTogether('충돌 손실 −15%'),nb('충돌 손실_−15%'));
  assert.equal(keepTogether('부품 +8 · 새 주민'),nb('부품_+8_· 새_주민'));   // 점은 앞줄 끝에
});
test('one effect per line, short values share a line',()=>{
  assert.deepEqual(effectLines('가 · 나\n다','',null),['가','나','다']);
  assert.deepEqual(packLines(GUNS.shotgun.text()),['짧은 사거리(16m)','좀비 3마리까지 관통','몰려오는 적·벽에 유리','방패병·거구·먼 보스에 불리']);
  assert.deepEqual(packLines('새로: 위력 ×1.16 · 새로: 관통'),['새로: 위력 ×1.16','새로: 관통']);
  assert.deepEqual(summaryLines(['새로: 위력 ×1.16','새로: 탄 분포 폭 ×0.79','전설 강화: 가','짧은 사거리']),['새로: 위력 ×1.16 · 탄 분포 폭 ×0.79','전설 강화: 가']);
});
test('medic reward summary keeps the complete recovery rate and scope before secondary effects',()=>{
  const original=lv=>`좀비·보스에게 잃은 병사의 ${Math.round(unitVal('medic','share',lv)*100)}%가 돌아와요 · 돌아오는 속도 ×${1+0.5*Math.min(lv,5)}`;
  const {hi}=diffParts(original(3),original(5));
  assert.equal(hi[0],'좀비·보스에게 잃은 병사의 80→88%가 돌아와요');
  const short=summaryLines(hi);
  assert.deepEqual(short,['좀비·보스 손실 80→88% 회복','회복 속도 ×2.5→3.5']);
  // A rare/legendary card keeps the whole first amount ahead of its other
  // stats, and the underlying detailed description remains intact.
  const enhanced=summaryLines([...hi,'전설 강화: 추가 효과']);
  assert.ok(enhanced[0].startsWith('좀비·보스 손실 80→88% 회복'));
  assert.equal(enhanced[1],'전설 강화: 추가 효과');
  assert.equal(hi[0],'좀비·보스에게 잃은 병사의 80→88%가 돌아와요');
  assert.equal(summaryLines(['좀비·보스에게 잃은 병사의 60%가 돌아와요'])[0],'좀비·보스 손실 60% 회복');
});
test('a condition never loses its second effect to the next line',()=>{
  // ' · '는 줄이 나뉘는 자리다. 조건 하나에 딸린 효과는 쉼표로 잇는다
  for(const [id,t] of Object.entries(productContentDescriptions))assert.doesNotMatch(t,/ · /,id);
  for(const t of Object.values(GUN_EVO_TEXT))assert.doesNotMatch(t,/ · /);
  for(const tier of AMMO_LIVE.frost.keys())assert.doesNotMatch(ammoLiveText('frost',tier),/ · /);
});
test('words are never cut in the middle',()=>{
  assert.match(read('index.html'),/body \{ word-break: keep-all;[^}]*text-wrap: pretty/);
  const css=read('assets/ssd7.css');
  assert.doesNotMatch(css,/word-break:(normal|break-all)/);
});
