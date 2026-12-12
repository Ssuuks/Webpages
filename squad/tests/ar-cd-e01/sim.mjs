// Run: node squad/tests/ar-cd-e01/sim.mjs  — prints one fixture battle per representative and extended attack,
// then the user's initial 5x4 / weapon candidates as a comparison (coefficient 1 per shot: NOT balance).
import { allScenarios, scenario, summarize, candidateMatrix } from './harness.mjs';
import { EXTENDED } from './fixtures.mjs';
console.table(allScenarios());
console.table(EXTENDED.map(k => summarize(k, scenario(k))));
console.log('initial candidates, 10 s, attack 1, 15 m, stationary target');
console.table(candidateMatrix());
console.log('initial candidates, 10 s, attack 1, 15 m, target strafing 4 m/s');
console.table(candidateMatrix({ strafe: 4 }));
