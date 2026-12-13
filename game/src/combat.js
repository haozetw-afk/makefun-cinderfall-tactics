// Hit/damage forecast and resolution, with terrain and guard modifiers.
import { manhattan } from "./config.js";
import { terrainAt } from "./pathfinding.js";

export function forecast(state, attacker, defender, from = attacker) {
  const cover = terrainAt(state.map, defender.x, defender.y).cover;
  const high = state.map.rows[from.y][from.x] === "h" ? 10 : 0;
  const flank = state.units.some((u) =>
    u.side === attacker.side && u.hp > 0 && u.id !== attacker.id &&
    manhattan(u, defender) === 1);
  let hit = attacker.hit - cover + high + (flank ? 10 : 0);
  if (defender.kind === "wraith" && state.map.rows[defender.y][defender.x] === "f") hit -= 15;
  hit = Math.max(35, Math.min(98, hit));
  let dmg = attacker.dmg + (high ? 2 : 0) + (flank ? 2 : 0);
  if (defender.guard > 0) dmg = Math.max(1, dmg - 6);
  const notes = [];
  if (cover > 0) notes.push(`cover −${cover}%`);
  if (cover < 0) notes.push("exposed in the river");
  if (high) notes.push("high ground +10%, +2 dmg");
  if (flank) notes.push("flanking +10%, +2 dmg");
  if (defender.guard > 0) notes.push("shield wall −6 dmg");
  return { hit, dmg, notes, lethal: dmg >= defender.hp };
}

export function rollAttack(state, attacker, defender, rng) {
  const f = forecast(state, attacker, defender);
  const roll = Math.floor(rng() * 100) + 1;
  const hit = roll <= f.hit;
  let dealt = 0;
  if (hit) {
    dealt = f.dmg + (roll <= 10 ? 4 : 0); // a clean strike crits
    defender.hp = Math.max(0, defender.hp - dealt);
    defender.flash = 1;
  }
  return { ...f, roll, hit, dealt, crit: hit && roll <= 10, killed: defender.hp <= 0 };
}

export function canAttackFrom(unit, target, from = unit) {
  const d = Math.abs(target.x - from.x) + Math.abs(target.y - from.y);
  return d >= unit.range[0] && d <= unit.range[1];
}
