// Dijkstra movement over terrain costs; occupied tiles block passage.
import { COLS, ROWS, TERRAIN, inBoard, key } from "./config.js";

export function terrainAt(map, x, y) {
  return TERRAIN[map.rows[y][x]] || TERRAIN["."];
}

export function reachableTiles(state, unit) {
  const occupied = new Set(
    state.units.filter((u) => u.hp > 0 && u.id !== unit.id).map((u) => key(u.x, u.y)),
  );
  const dist = new Map([[key(unit.x, unit.y), 0]]);
  const prev = new Map();
  const queue = [{ x: unit.x, y: unit.y, d: 0 }];
  while (queue.length) {
    queue.sort((a, b) => a.d - b.d);
    const cur = queue.shift();
    if (cur.d !== dist.get(key(cur.x, cur.y))) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!inBoard(nx, ny) || occupied.has(key(nx, ny))) continue;
      const cost = terrainAt(state.map, nx, ny).move;
      if (cost >= 99) continue;
      const nd = cur.d + cost;
      if (nd > unit.move) continue;
      if (nd < (dist.get(key(nx, ny)) ?? Infinity)) {
        dist.set(key(nx, ny), nd);
        prev.set(key(nx, ny), key(cur.x, cur.y));
        queue.push({ x: nx, y: ny, d: nd });
      }
    }
  }
  return { dist, prev };
}

export function pathTo(reach, unit, x, y) {
  const path = [];
  let cur = key(x, y);
  if (!reach.dist.has(cur)) return path;
  while (cur && cur !== key(unit.x, unit.y)) {
    const [cx, cy] = cur.split(",").map(Number);
    path.unshift({ x: cx, y: cy });
    cur = reach.prev.get(cur);
  }
  return path;
}

export function tilesInRange(unit, from = unit) {
  const out = [];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const d = Math.abs(x - from.x) + Math.abs(y - from.y);
    if (d >= unit.range[0] && d <= unit.range[1]) out.push({ x, y });
  }
  return out;
}
