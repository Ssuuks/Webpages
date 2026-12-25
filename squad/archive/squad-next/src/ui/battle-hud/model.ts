// Battle HUD read model (DIP-09 §1 ui/battle-hud). Pure: BattleProjection.hud/phase → display values.
// The HUD never computes rules; every number comes from the projection.
import type { BattleProjection } from "../../contracts/battle.ts";

export type SkillButton =
  | Readonly<{ kind: "hidden" }>
  | Readonly<{ kind: "ready"; label: string }>
  | Readonly<{ kind: "active"; label: string; remainingSec: number }>
  | Readonly<{ kind: "charging"; label: string; charge: number }>;

export type HudModel = Readonly<{
  troops: string;
  troopsFull: boolean;
  /** 0..100, course progress */
  progressPct: number;
  boss: Readonly<{ pct: number; text: string }> | null;
  skill: SkillButton;
  /** terminal banner (the settlement screen follows, V0-09/V0-10) */
  banner: "won" | "lost" | null;
}>;

const pct = (v: number) => Math.round(Math.max(0, Math.min(1, v)) * 1000) / 10;

export function hudModel(p: BattleProjection): HudModel {
  const h = p.hud;
  const s = h.skill;
  const skill: SkillButton = s === null ? { kind: "hidden" }
    : s.active ? { kind: "active", label: `발동 ${s.remainingSec.toFixed(1)}s`, remainingSec: s.remainingSec }
    : s.ready ? { kind: "ready", label: "스킬" }
    : { kind: "charging", label: `${Math.floor(pct(s.charge))}%`, charge: s.charge };
  return {
    troops: String(h.troops),
    troopsFull: h.troops >= h.troopCap,
    progressPct: pct(h.progress),
    boss: h.boss === null ? null : { pct: pct(h.boss.maxHp > 0 ? h.boss.hp / h.boss.maxHp : 0), text: `${Math.ceil(h.boss.hp)} / ${Math.ceil(h.boss.maxHp)}` },
    skill,
    banner: p.phase === "won" ? "won" : p.phase === "lost" ? "lost" : null,
  };
}
