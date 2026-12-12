// Run: node squad/tests/ar-cd-e01/sim.mjs  — prints one fixture battle per representative attack.
import { allScenarios } from './harness.mjs';
const rows = allScenarios();
console.table(rows);
