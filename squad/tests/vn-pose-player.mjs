import test from 'node:test';
import assert from 'node:assert/strict';
import { poseVisual, VN_POSE_ART } from '../assets/vn-pose-player.js';

const frame = (art, extra = {}) => ({ who: 'mungchi', visual: {
  background: 'camp', actors: [{ who: 'mungchi', art, slot: 'center', ...extra }],
} });

test('available expressions use separate full-body pose assets', () => {
  for (const expression of ['happy', 'signature']) {
    const result = poseVisual(frame('fullbody.mungchi.vn.' + expression));
    assert.equal(result.visual.actors[0].art, 'pose:fullbody.mungchi.vn-pose.' + expression);
    assert.equal(result.visual.actors[0].fallbackArt, 'pose-normal:mungchi');
    assert.ok(VN_POSE_ART['fullbody.mungchi.vn-pose.' + expression]);
  }
});

test('missing poses, other actors, CG and motion preserve existing art', () => {
  const sad = frame('fullbody.mungchi.vn.sad');
  assert.deepEqual(poseVisual(sad), sad);
  const other = frame('fullbody.fox.vn.happy');
  assert.deepEqual(poseVisual(other), other);
  const motion = frame('fullbody.mungchi.vn.happy', { motion: 'idle' });
  assert.deepEqual(poseVisual(motion), motion);
  const cg = { ...frame('fullbody.mungchi.vn.happy'), visual: { cg: 'scene', actors: [] } };
  assert.deepEqual(poseVisual(cg), cg);
});
