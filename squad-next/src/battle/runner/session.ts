/** V0-06 Runner session (C05): DIP-04 §4 tick order, §5 boss, §8 result/projection, snapshot/restore,
 * RunnerFactory. Legacy core.step (squad/assets/core.js @ 750602fb L4045) order is kept; its globals
 * become RunnerState fields or explicit parameters (PR #261 table).
 *
 * Determinism (DIP-04 §4 결정론 규칙, SV02): the battle RNG (mulberry32, state.rs) is called ONLY at
 *   step 5 (spread spawn x, one call per foe, spawns in data order) and
 *   step 13 (boss: one call per slam warning for SLAM_OTHER, one per summoned foe x — inside stepBoss).
 * Walker/runner/brute (step 6) use no RNG; ammo effect `none` (step 11) uses no RNG.
 * project()/drainCues()/snapshot()/result() never call the RNG and never change state.
 * Entity order = array order = creation order. Cues are presentation only: not in state, not hashed.
 *
 * V0 scope: see course.ts — the factory refuses (UnsupportedBattleError) any feature not implemented here,
 * so steps 4 (hazards), 7 (enemy projectiles/pools) and 12 (specials) have nothing to run in V0.
 * Pure layer: no Math.random/Date/DOM/storage/timers.
 */
import type { Catalog } from "../../contracts/catalog.ts";
import type {
  BattleFactory, BattleProjection, EntityProjection, RunnerCheckpoint, RunnerConfig, RunnerInput, RunnerResult,
  RunnerSession, VisualCue, LossCause,
} from "../../contracts/battle.ts";
import { stateHash } from "../../contracts/determinism.ts";
import { applyGate, contactCost, createRng, nextRandom } from "../common/math.ts";
import { BULLET_HALF, BULLET_SPEED, DT, EPS, RECENT_TICKS, SPAWN_AHEAD } from "../common/constants.ts";
import { cellSpan, pickCell, squadBody, stepMove } from "../common/move.ts";
import { pickBulletTarget, squadDps, stepFire, volleyLayout, type BulletTarget } from "../common/fire.ts";
import { contactLoss, createFoe, damageFoe, foeTouches, stepEnemy, type EnemyDef } from "../common/enemy.ts";
import { bossNoExit, bossView, bossWarning, damageBoss, initBoss, stepBoss, type BossState } from "../common/boss.ts";
import { activeEffects, applyGateKit, damageMul, stepSkill } from "../common/kit.ts";
import { starsFor } from "../common/stars.ts";
import { buildRows, resolveCourse, type Course } from "./course.ts";
import type { BossRec, CellState, FoeRec, RunnerOutcome, RunnerState } from "./state.ts";

export type { RunnerState } from "./state.ts";
export { UnsupportedBattleError } from "./course.ts";

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

function bossRec(id: number, b: BossState): BossRec {
  return { ...clone(b), id };                      // plain JSON copy (a BossRec's own id is replaced)
}

type HitRef =
  | Readonly<{ kind: "foe"; id: number }>
  | Readonly<{ kind: "boss" }>
  | Readonly<{ kind: "cell"; cell: CellState }>;

class Runner implements RunnerSession<RunnerState> {
  readonly config: RunnerConfig;
  private readonly course: Course;
  private readonly s: RunnerState;
  private cues: VisualCue[] = [];

  constructor(config: RunnerConfig, course: Course, state: RunnerState) {
    this.config = config; this.course = course; this.s = state;
  }

  /* ---------- helpers (state writes happen only inside step/abort) ---------- */
  private rand(): number {
    const r = { rs: this.s.rs };
    const v = nextRandom(r);
    this.s.rs = r.rs;
    return v;
  }
  private cue(c: VisualCue): void { this.cues.push(c); }
  private enemy(id: string): EnemyDef {
    const d = this.course.enemies.get(id);
    if (!d) throw new TypeError(`runner: unknown enemy ${id}`);
    return d;
  }
  /** Record a loss already applied to count (gate) or apply and record one (everything else). */
  private recordLoss(cause: LossCause, n: number): void {
    if (n <= 0) return;
    const s = this.s;
    s.stats.lossByCause[cause] = (s.stats.lossByCause[cause] ?? 0) + n;
    s.recent.push([s.tick, n]);
    this.cue({ kind: "loss", tick: s.tick, x: s.x, z: s.z });
  }
  private lose(cause: LossCause, n: number): void {
    const s = this.s;
    const actual = Math.min(s.count, Math.max(0, n));
    s.count -= actual;
    this.recordLoss(cause, actual);
  }
  private end(outcome: RunnerOutcome): void {
    const s = this.s;
    s.outcome = outcome;
    s.phase = outcome === "win" ? "won" : "lost";
  }

  /* ---------- one tick (DIP-04 §4; numbers = DIP step numbers) ---------- */
  step(input: RunnerInput): void {
    const s = this.s;
    if (s.outcome !== null) return;                       // terminal: no-op
    if (input.tick !== s.tick + 1) throw new RangeError(`runner: input.tick ${input.tick} ≠ ${s.tick + 1}`);
    const cfg = this.config, L = cfg.loadout, enc = this.course.encounter, cap = cfg.troopCap;
    s.tick += 1;
    while (s.recent.length > 0 && s.recent[0]![0] <= s.tick - RECENT_TICKS) s.recent.shift();

    // 1 이동
    const m = stepMove({ x: s.x, vx: s.vx }, input.move, enc.edge);
    s.x = m.x; s.vx = m.vx;

    // 2 전진: arenaZ 도달 → arena, 보스 생성, 남은 코스 적 제거
    if (s.phase === "run") {
      s.z += enc.speed * DT;
      if (s.z >= enc.arenaZ - EPS) {
        s.z = enc.arenaZ; s.phase = "arena"; s.foes = [];
        s.boss = bossRec(s.nextId++, initBoss(this.course.boss, 0, enc.lengthM));
      }
    }

    // 3 행 통과 (pickCell 경계 = 왼쪽 칸)
    let effects = activeEffects(L, s.skill.activeLeft > 0);
    for (const row of s.rows) {
      if (row.done || row.z > s.z + EPS) continue;
      row.done = true;
      const c = row.cells[pickCell(s.x, row.cells.length, enc.edge)]!;
      if (c.kind === "gate" || c.kind === "fire-gate") {
        const op = c.op ?? "add";
        const value = c.kind === "gate" ? applyGateKit(op, c.value, effects) : Math.floor(c.value + EPS);
        const before = s.count;
        s.count = applyGate(s.count, { kind: op, value }, cap);
        this.cue({ kind: "gate", tick: s.tick, x: s.x, z: row.z, op, value, before, after: s.count });
        if (s.count < before) this.recordLoss("gate", before - s.count);
      } else if (c.kind === "wall" && (c.hp ?? 0) > 0) {
        this.lose("wall", contactCost(c.hp ?? 0, enc.soldierHp));
      }
      // crate (hp > 0): no effect — it must be shot open. empty: nothing.
      if (s.count === 0) { this.end("loss"); return; }
    }

    // 4 위험물: none in V0 (hazards refused by resolveCourse)

    // 5 등장 (run only; RNG #1: spread x, one call per foe, spawns in data order)
    if (s.phase === "run") {
      enc.spawns.forEach((sp, i) => {
        if (s.spawned[i] || sp.z > s.z + SPAWN_AHEAD) return;
        s.spawned[i] = true;
        const def = this.enemy(sp.enemyId);
        for (let k = 0; k < sp.count; k++) {
          const x = sp.x === "spread" ? -enc.edge + 2 * enc.edge * this.rand() : sp.x;
          s.foes.push({ ...createFoe(s.nextId++, def, x, sp.z) });
        }
      });
    }

    // 6 적 update (배열 순서) + 분대 접촉 → contactCost(foe.hp) [foe], 제거. Passed foes are dropped.
    {
      const keep: FoeRec[] = [];
      let body = squadBody(s.count);
      for (const foe of s.foes) {
        const def = this.enemy(foe.enemyId);
        const stepFn = stepEnemy[def.behavior];
        if (!stepFn) throw new TypeError(`runner: behavior ${def.behavior} not implemented`);
        const out = stepFn(foe, def, { squadX: s.x, squadZ: s.z });
        if (out.spawned.length || out.projectiles.length) throw new TypeError(`runner: ${def.behavior} spawns/projectiles not implemented`);
        const f = out.foe;
        if (s.count > 0 && foeTouches(f, def, s.x, s.z, body)) {
          this.lose("foe", contactLoss(f, enc.soldierHp));
          if (s.count > 0) body = squadBody(s.count);
          continue;
        }
        if (f.z + def.radius < s.z - body.hz) continue;   // behind the squad: can never touch again
        keep.push({ ...f });
      }
      s.foes = keep;
    }

    // 7 적 투사체/장판: none in V0
    // 8 전멸
    if (s.count === 0) { this.end("loss"); return; }

    // 9 스킬
    const active = L.leader?.active ?? null;
    const sk = stepSkill(s.skill, active ? { cooldownSec: active.cooldownSec, durationSec: active.durationSec } : null, input.skill);
    s.skill = { charge: sk.skill.charge, activeLeft: sk.skill.activeLeft, uses: sk.skill.uses };
    const actorId = L.leader?.actorId ?? "";
    if (sk.ended) this.cue({ kind: "skill-end", tick: s.tick, x: s.x, z: s.z, actorId });
    if (sk.ready) this.cue({ kind: "skill-ready", tick: s.tick, x: s.x, z: s.z, actorId });
    if (sk.cast) this.cue({ kind: "skill-cast", tick: s.tick, x: s.x, z: s.z, actorId });
    // V0 kit kinds (damage-mul, gate-add-mul) are durational: no instant cast effect.
    effects = activeEffects(L, s.skill.activeLeft > 0);

    // 10 사격 (fire-rate-mul is not a V0 kit kind → rate multiplier 1)
    const fr = stepFire(s.fire.cooldown, s.count, L.gun.intervalSec, 1);
    s.fire.cooldown = fr.cooldown;
    if (fr.volleys > 0) {
      const R = squadBody(s.count).R;
      const dps = squadDps(s.count, L.gun.damage, L.fireMul, damageMul(effects, "bullet"));
      for (let v = 0; v < fr.volleys; v++) {
        const lay = volleyLayout(s.count, s.x, s.z, R, dps, L.gun.intervalSec);
        for (const bx of lay.xs) s.bullets.push({ id: s.nextId++, x: bx, z: lay.z, dmg: lay.dmg, left: L.gun.rangeM, hits: [] });
        this.cue({ kind: "shot", tick: s.tick, x: s.x, z: lay.z });
      }
    }

    // 11 탄 update: 첫 충돌(앞쪽 z 순, 동률은 생성 순), pierce 소모
    this.stepBullets(effects);

    // 12 특수병: none in V0 (cage cells refused)

    // 13 보스 (RNG #2: inside stepBoss — slam SLAM_OTHER roll, summon x)
    if (s.phase === "arena" && s.boss && s.boss.hp > 0) {
      const def = this.course.boss, R = squadBody(s.count).R;
      const { boss, events } = stepBoss(s.boss, def, { squadX: s.x, vx: s.vx, squadZ: s.z, count: s.count, R, edge: enc.edge, random: () => this.rand() });
      s.boss = bossRec(s.boss.id, boss);
      for (const ev of events) {
        switch (ev.kind) {
          case "phase": this.cue({ kind: "boss-phase", tick: s.tick, x: boss.x, z: boss.z, phase: ev.phase }); break;
          case "warn": this.cue({ kind: "boss-warn", tick: s.tick, x: ev.x, z: s.z, pattern: ev.pattern }); break;
          case "strike": if (ev.hit) this.lose("boss", ev.loss); break;
          case "stomp": this.lose("boss", ev.loss); break;      // clashed boss (legacy L5792~5794)
          case "clash": break;                                  // shown by the projection's action
          case "summon": {
            const sd = this.enemy(ev.enemyId);
            for (const x of ev.xs) s.foes.push({ ...createFoe(s.nextId++, sd, x, ev.z) });
            break;
          }
          case "shield": break;
          case "crown-break": this.cue({ kind: "crown-break", tick: s.tick, x: boss.x, z: boss.z }); break;
        }
      }
    }

    // 14 종료
    if (s.boss && s.boss.hp <= 0) {
      this.cue({ kind: "boss-defeat", tick: s.tick, x: s.boss.x, z: s.boss.z });
      this.end("win");
    } else if (s.count === 0) this.end("loss");
    else if (s.tick >= cfg.maxTicks) this.end("loss");          // time out
  }

  private stepBullets(effects: ReturnType<typeof activeEffects>): void {
    const s = this.s, L = this.config.loadout, edge = this.course.encounter.edge, cap = this.config.troopCap;
    // targets for this tick, in creation order: rows (course order), foes, boss
    const targets: BulletTarget[] = [];
    const refs = new Map<number, HitRef>();
    for (const row of s.rows) {
      if (row.done) continue;
      row.cells.forEach((c, i) => {
        const blocks = c.kind === "fire-gate" || ((c.kind === "wall" || c.kind === "crate") && (c.hp ?? 0) > 0);
        if (!blocks) return;
        const [lo, hi] = cellSpan(i, row.cells.length, edge);
        targets.push({ id: c.id, lo, hi, zNear: row.z, zFar: row.z, key: row.z });
        refs.set(c.id, { kind: "cell", cell: c });
      });
    }
    for (const f of s.foes) {
      const r = this.enemy(f.enemyId).radius, w = r + BULLET_HALF;
      targets.push({ id: f.id, lo: f.x - w, hi: f.x + w, zNear: f.z - r, zFar: f.z + r, key: f.z - r });
      refs.set(f.id, { kind: "foe", id: f.id });
    }
    if (s.boss && s.boss.hp > 0) {
      const d = this.course.boss, b = s.boss;
      targets.push({ id: b.id, lo: b.x - d.hitHalfWidth, hi: b.x + d.hitHalfWidth, zNear: b.z - d.radius, zFar: b.z + d.radius, key: b.z - d.radius });
      refs.set(b.id, { kind: "boss" });
    }
    const dropTarget = (id: number): void => {
      const i = targets.findIndex(t => t.id === id);
      if (i >= 0) targets.splice(i, 1);
    };
    const gateRise = damageMul(effects, "gate-fire");
    const keep: typeof s.bullets = [];
    for (const b of s.bullets) {
      const travel = Math.min(BULLET_SPEED * DT, b.left);
      const z0 = b.z, z1 = b.z + travel;
      let alive = true;
      for (;;) {
        const idx = pickBulletTarget(b.x, z0, z1, targets, b.hits);
        if (idx < 0) break;
        const t = targets[idx]!, ref = refs.get(t.id)!;
        b.hits.push(t.id);
        this.cue({ kind: "hit", tick: s.tick, x: b.x, z: t.zNear });
        if (ref.kind === "foe") {
          const fi = s.foes.findIndex(f => f.id === ref.id);
          const foe = s.foes[fi]!;
          const res = damageFoe(foe, this.enemy(foe.enemyId), b.dmg);
          if (res.killed) {
            s.stats.kills += 1;
            this.cue({ kind: "kill", tick: s.tick, x: foe.x, z: foe.z });
            s.foes.splice(fi, 1); dropTarget(t.id);
          } else s.foes[fi] = { ...res.foe };
        } else if (ref.kind === "boss") {
          s.boss = bossRec(s.boss!.id, damageBoss(s.boss!, b.dmg).boss);
          if (s.boss.hp <= 0) dropTarget(t.id);
        } else {
          const c = ref.cell;
          if (c.kind === "fire-gate") c.value = Math.min(c.max, c.value + c.perHit * gateRise);
          else {
            c.hp = Math.max(0, (c.hp ?? 0) - b.dmg);
            if (c.hp <= 0) {
              c.hp = 0; dropTarget(t.id);
              if (c.kind === "crate") {
                const gain = Math.floor(c.troops * L.supplyMul + EPS);
                const before = s.count;
                s.count = Math.min(cap, s.count + gain);
                if (s.count > before) this.cue({ kind: "heal", tick: s.tick, x: s.x, z: s.z });
              }
            }
          }
        }
        if (b.hits.length > L.gun.pierce) { alive = false; break; }
      }
      if (!alive) continue;
      b.z = z1; b.left -= travel;
      if (b.left > EPS) keep.push(b);
    }
    s.bullets = keep;
  }

  /* ---------- read-only views ---------- */
  project(): BattleProjection {
    const s = this.s, cfg = this.config, L = cfg.loadout, enc = this.course.encounter;
    const R = squadBody(s.count).R;
    const effects = activeEffects(L, s.skill.activeLeft > 0);
    const entities: EntityProjection[] = [];
    for (const row of s.rows) {
      if (row.done) continue;
      row.cells.forEach((c, i) => {
        const [lo, hi] = cellSpan(i, row.cells.length, enc.edge);
        const x = (lo + hi) / 2, width = hi - lo;
        if (c.kind === "gate") entities.push({ id: c.id, x, z: row.z, kind: "gate", op: c.op ?? "add", value: applyGateKit(c.op ?? "add", c.value, effects), width });
        else if (c.kind === "fire-gate") entities.push({ id: c.id, x, z: row.z, kind: "fire-gate", value: Math.floor(c.value + EPS), max: c.max, width });
        else if ((c.kind === "wall" || c.kind === "crate") && (c.hp ?? 0) > 0)
          entities.push({ id: c.id, x, z: row.z, kind: c.kind, hp: c.hp ?? 0, maxHp: c.maxHp ?? 0, width, specialId: null });
      });
    }
    for (const f of s.foes)
      entities.push({ id: f.id, x: f.x, z: f.z, kind: "enemy", enemyId: f.enemyId, hp: f.hp, maxHp: f.maxHp, radius: this.enemy(f.enemyId).radius, state: "move" });
    if (s.boss) {
      const b = s.boss;
      entities.push({ id: b.id, x: b.x, z: b.z, kind: "boss", bossId: b.bossId, hp: b.hp, maxHp: b.maxHp, radius: this.course.boss.radius,
        phase: b.phase, warn: b.hp > 0 ? bossWarning(b) : null,
        ...(b.hp > 0 ? bossView(b, this.course.boss, s.z, R, enc.edge) : { warnZones: [], shield: null, action: "hold" as const }) });
    }
    for (const b of s.bullets) entities.push({ id: b.id, x: b.x, z: b.z, kind: "projectile", owner: "squad" });
    const act = L.leader?.active ?? null;
    return {
      tick: s.tick, mode: cfg.mode, phase: s.phase,
      squad: { x: s.x, z: s.z, radius: R, count: s.count, specials: [] },
      entities,
      hud: {
        troops: s.count, troopCap: cfg.troopCap, progress: Math.min(1, s.z / enc.arenaZ),
        skill: act ? { ready: s.skill.charge >= 1 && s.skill.activeLeft === 0, charge: s.skill.charge, active: s.skill.activeLeft > 0, remainingSec: s.skill.activeLeft } : null,
        boss: s.boss ? { hp: s.boss.hp, maxHp: s.boss.maxHp } : null,
      },
      offer: null,
    };
  }
  drainCues(): readonly VisualCue[] {
    const out = this.cues;
    this.cues = [];
    return out;
  }
  snapshot(): RunnerCheckpoint<RunnerState> {
    const state = clone(this.s);
    return { config: clone(this.config), tick: state.tick, rngState: state.rs, state, hash: stateHash(state) };   // PR #261 N2: no shared config
  }
  result(): RunnerResult | null {
    const s = this.s, cfg = this.config, L = cfg.loadout;
    if (s.outcome === null) return null;
    const base = {
      runId: cfg.runId, catalogId: cfg.catalogId,
      leaderId: L.leader?.actorId ?? null, supportIds: L.supports.map(x => x.actorId), coinGainPct: L.coinGainPct,
      ticks: s.tick, kills: s.stats.kills, collectedCoins: s.stats.collectedCoins, skillUses: s.skill.uses,
      lossByCause: { ...s.stats.lossByCause }, finalHash: stateHash(s),
      mode: cfg.mode, stageId: cfg.stageId, remainingTroops: s.count, specialsAlive: 0,
      bossDefeated: s.outcome === "win",
    };
    if (s.outcome === "win") {
      const stars = starsFor("win", s.count, cfg.par, cfg.starTwoFrac, cfg.starThreeFrac);
      return { ...base, outcome: "win", stars: stars === 0 ? 1 : stars };
    }
    return { ...base, outcome: s.outcome, stars: 0 };
  }
  abort(): RunnerResult {
    if (this.s.outcome === null) this.end("aborted");
    return this.result()!;
  }
}

/** Config × course checks shared by create and restore. */
function validate(config: RunnerConfig, course: Course): void {
  const L = config.loadout, enc = course.encounter;
  if (!Number.isSafeInteger(config.troopCap) || config.troopCap < 1) throw new RangeError("runner: troopCap");
  if (!Number.isSafeInteger(config.maxTicks) || config.maxTicks < 1) throw new RangeError("runner: maxTicks");
  if (!Number.isSafeInteger(L.startTroops) || L.startTroops < 0) throw new RangeError("runner: startTroops");
  if (!(L.gun.intervalSec > 0) || !(L.gun.rangeM > 0) || !(L.gun.damage >= 0) || !Number.isSafeInteger(L.gun.pierce) || L.gun.pierce < 0)
    throw new RangeError("runner: gun");
  // PR #261 P1-4: the squad stops at arenaZ. A walking boss comes to the squad (DIP-04 §5, 사용자 확인
  // 2026-12-11); one that stands still (walkSpeed 0) stays at lengthM, so a bullet leaving arenaZ + muzzle
  // offset (≥ 0) and flying rangeM must get to its front, or the run could never be won.
  if (course.boss.walkSpeed === 0 && enc.arenaZ + L.gun.rangeM < enc.lengthM - course.boss.radius - EPS)
    throw new RangeError(`runner: gun range ${L.gun.rangeM} cannot reach the boss (needs ≥ lengthM − arenaZ − boss radius)`);
  // DIP-04 §5 회피 가능성 (PR #268 ⑦ P1-5): every boss attack must leave an exit on the road for the biggest
  // squad this run can field (count ≤ troopCap, R grows with count).
  const blocked = bossNoExit(course.boss, enc.edge, squadBody(config.troopCap).R);
  if (blocked.length > 0) {
    const p = blocked[0]!;
    throw new RangeError(`runner: boss ${course.boss.id} phase ${p.phase} ${p.kind} hit width ${p.width.toFixed(2)} m leaves no exit on a ${2 * enc.edge} m road`);
  }
  for (const r of enc.rows) if (r.z > enc.arenaZ) throw new TypeError("runner: row beyond arenaZ");
}

function initialState(config: RunnerConfig, course: Course): RunnerState {
  const L = config.loadout;
  validate(config, course);
  const rng = createRng(config.seed);
  const { rows, nextId } = buildRows(course.encounter, 1);
  return {
    rs: rng.rs, tick: 0, phase: "run", outcome: null,
    z: 0, x: 0, vx: 0, count: Math.min(config.troopCap, L.startTroops),
    recent: [], skill: { charge: 0, activeLeft: 0, uses: 0 }, fire: { cooldown: 0 },
    bullets: [], rows, spawned: course.encounter.spawns.map(() => false), foes: [], boss: null,
    stats: { kills: 0, collectedCoins: 0, lossByCause: {} }, nextId,
    configHash: stateHash(config),
  };
}

/** RunnerFactory (D05): the only way to obtain a campaign/patrol session. */
export const runnerFactory: BattleFactory<RunnerConfig, RunnerInput, RunnerResult, RunnerState> = {
  create(config: RunnerConfig, catalog: Catalog): RunnerSession<RunnerState> {
    const own = clone(config);                                  // PR #261 N2: the session keeps its own copy
    const course = resolveCourse(own, catalog);
    return new Runner(own, course, initialState(own, course));
  },
  restore(cp: RunnerCheckpoint<RunnerState>, catalog: Catalog): RunnerSession<RunnerState> {
    if (cp.config.catalogId !== catalog.catalogId) throw new TypeError("runner restore: catalogId differs (cross-version → op:discard-active)");
    if (stateHash(cp.state) !== cp.hash) throw new TypeError("runner restore: checkpoint hash mismatch (corrupted)");
    if (cp.rngState !== cp.state.rs || cp.tick !== cp.state.tick) throw new TypeError("runner restore: checkpoint header ≠ state");
    // PR #261 N1: the checkpoint hash covers the state only (contract), so the state carries its config's hash
    if (stateHash(cp.config) !== cp.state.configHash) throw new TypeError("runner restore: config differs from the one this state was made with");
    const own = clone(cp.config);
    const course = resolveCourse(own, catalog);
    validate(own, course);
    return new Runner(own, course, clone(cp.state));
  },
};
