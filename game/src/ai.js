// Enemy planning: score every reachable tile + target pair, take the best.
import { manhattan } from "./config.js";
import { reachableTiles, terrainAt } from "./pathfinding.js";
import { canAttackFrom, forecast } from "./combat.js";

export function planEnemyTurn(state, unit) {
  const heroes = state.units.filter((u) => u.side === "player" && u.hp > 0);
  if (!heroes.length) return { moveTo: null, target: null };
  const reach = unit.rooted ? { dist: new Map([[`${unit.x},${unit.y}`, 0]]) } : reachableTiles(state, unit);
  let best = null;
  for (const k of reach.dist.keys()) {
    const [x, y] = k.split(",").map(Number);
    const from = { x, y };
    const cover = terrainAt(state.map, x, y).cover;
    for (const hero of heroes) {
      if (!canAttackFrom(unit, hero, from)) continue;
      const f = forecast(state, unit, hero, from);
      let score = (f.hit / 100) * f.dmg * 3 + cover * 0.08;
      if (f.lethal) score += 60;
      if (hero.kind === "mender") score += 9;   // hunt the healer
      if (hero.kind === "pyre") score += 6;
      score += (hero.maxHp - hero.hp) * 0.35;   // finish the wounded
      if (!best || score > best.score) best = { score, moveTo: from, target: hero };
    }
    // No shot from here: value closing distance and good cover.
    const nearest = Math.min(...heroes.map((h) => manhattan(from, h)));
    const advance = -nearest * 4 + cover * 0.12 + (state.map.rows[y][x] === "h" ? 3 : 0);
    if (!best || (best.target === null && advance > best.score)) {
      if (!best || best.target === null) best = { score: advance, moveTo: from, target: null };
    }
  }
  if (best && best.moveTo && best.moveTo.x === unit.x && best.moveTo.y === unit.y) best.moveTo = null;
  return best || { moveTo: null, target: null };
}
