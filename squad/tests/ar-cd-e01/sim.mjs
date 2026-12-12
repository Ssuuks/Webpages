// Run: node squad/tests/ar-cd-e01/sim.mjs  — prints one fixture battle per representative and extended attack.
import { allScenarios, scenario, summarize } from './harness.mjs';
import { EXTENDED } from './fixtures.mjs';
console.table(allScenarios());
console.table(EXTENDED.map(k => summarize(k, scenario(k))));
