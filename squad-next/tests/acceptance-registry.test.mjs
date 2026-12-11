import test from "node:test";
// Integration/structure/milestone acceptance IDs (BR-C-DELIVERY-PLAN §2, §3.1 and
// br-c-design/traceability.md §3). All HOLD until the real application exists. A todo is never PASS.
const HOLD = {
  I01:"P01 prologue -> L1 (skip, CG fallback, resume)", I02:"P01 L5 fox discover -> win -> join once",
  I03:"P01 L15 boss -> CG -> settle -> town/growth open", I04:"P02 L5 first alarm (mandatory, direct only) -> guard -> direct defense -> chief",
  I05:"bori stars 49 medical / 50 grant once", I06:"joint events: guards, carry-over, no duplicates",
  I07:"bond/camp order, points, two answers, replay", I08:"C2 ammo development without barriers; heal ammo reveal",
  I09:"click: complete C1+C2 set all 3 stars", I10:"C2 ending -> eutteum grant -> endless open",
  I11:"new save independence and persistence", I12:"resume/determinism/replay",
  Q01:"interleaved battles, frame rate, render isolation", Q02:"settlement crash before/after commit, retries",
  Q03:"alarm direct/auto/delegate contention", Q04:"repeat triggers, absence, skip during choice, replay",
  Q05:"unknown NOT, draft/hold, duplicates, incomplete set", Q06:"old/new app same origin, two tabs, offline",
  Q07:"stale generated data; other-version save drops active battle/scene without settlement",
  A101:"P01 stages from catalog", A102:"fox join", A103:"bori accompany + medic", A104:"L15 town open",
  A105:"town hub & medical service before ownership", A106:"permanent upgrades", A107:"hero growth/leader/supports",
  A108:"bori star grant rule", A109:"town-pool daily scenes/highlights", A110:"bond points/stages/camp",
  A111:"codex/replay read-only", A112:"V1 persistence and retry safety",
  A201:"P02 stages", A202:"first alarm + raid_form", A203:"direct defense win", A204:"defense failure effects once",
  A205:"8 facilities buy/upgrade/slot/damage reset", A206:"guard classes/equipment/injury",
  A207:"P03 auto defense", A208:"per-alarm delegation unlock, cost, guaranteed success", A209:"alarm expiry and contention",
  A210:"nabi/penguin/cat lifecycle, services independent", A211:"dispatch", A212:"calls owned-only/shards/pity",
  A301:"all approved stages, release catalog", A302:"guaranteed ammo development", A303:"click grant",
  A304:"C2 ending + endless open", A305:"endless cards/relics/synergy", A306:"research vs development",
  A307:"55 bond scenes / camp mapped", A308:"shops/decor/visual tiers", A309:"guns/ammo/specials",
  A310:"asset release check", A311:"mobile performance & long session", A312:"final full regression on release head",
};
for (const [id, what] of Object.entries(HOLD)) test.todo(`${id} HOLD: ${what}`);
