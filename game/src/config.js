// Board geometry and terrain rules for Cinderfall Company.
export const COLS = 11;
export const ROWS = 8;
export const TILE = 72;
export const BOARD_X = 36;
export const BOARD_Y = 118;
export const W = 1280;
export const H = 800;

export const TERRAIN = {
  ".": { name: "Ashfield", move: 1, cover: 0, glyph: "", fill: "#8a7a5c", edge: "#77684e" },
  "f": { name: "Cinderwood", move: 2, cover: 25, glyph: "♣", fill: "#4d6b45", edge: "#3d5738" },
  "h": { name: "High ground", move: 2, cover: 10, glyph: "▲", fill: "#a68a5f", edge: "#8d734e" },
  "r": { name: "Ruin wall", move: 99, cover: 40, glyph: "■", fill: "#6d625a", edge: "#554b45" },
  "~": { name: "Ember river", move: 3, cover: -10, glyph: "≈", fill: "#3f7d8c", edge: "#336672" },
  "b": { name: "Stone bridge", move: 1, cover: 0, glyph: "═", fill: "#9b8d77", edge: "#7e7260" },
  "g": { name: "Gate shrine", move: 1, cover: 15, glyph: "★", fill: "#b08a4f", edge: "#94713e" },
};

export const COLORS = {
  ink: "#f4e7cf",
  dim: "#c9b48f",
  panel: "rgba(35,26,20,.92)",
  panelEdge: "rgba(255,190,120,.35)",
  player: "#ffb347",
  playerDeep: "#c96a1e",
  enemy: "#e85d75",
  enemyDeep: "#8e2f45",
  move: "rgba(120,220,255,.34)",
  attack: "rgba(255,84,84,.38)",
  heal: "rgba(130,255,170,.34)",
  gold: "#ffd166",
};

export function tileCenter(x, y) {
  return { px: BOARD_X + x * TILE + TILE / 2, py: BOARD_Y + y * TILE + TILE / 2 };
}
export function inBoard(x, y) {
  return x >= 0 && y >= 0 && x < COLS && y < ROWS;
}
export function manhattan(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}
export function key(x, y) { return `${x},${y}`; }
