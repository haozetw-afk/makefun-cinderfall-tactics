// Cinderfall Company: game state, input, turns, abilities and shot scenes.
import { BOARD_X, BOARD_Y, TILE, COLS, ROWS, tileCenter } from "./config.js";
import { MAPS } from "./maps.js";
import { HERO_ORDER, makeUnit, resetIds } from "./units.js";
import { reachableTiles, pathTo, tilesInRange } from "./pathfinding.js";
import { forecast, rollAttack, canAttackFrom } from "./combat.js";
import { planEnemyTurn } from "./ai.js";
import { drawGame } from "./render.js";
import { sfx, ensureAudio } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status");
const params = new URLSearchParams(location.search);
let seed = Number(params.get("seed") || 7);
function rng() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }

const state = {
  screen: "title", phase: "player", mapIndex: 0, map: MAPS[0], units: [],
  round: 1, selected: null, focus: null, hover: null, mode: "move",
  moveTiles: [], attackTiles: [], abilityTiles: [], pathPreview: [],
  forecast: null, log: [], floaters: [], buttons: [], tick: 0, busy: false,
};

function logLine(s) {
  state.log.push(s);
  statusEl.textContent = s;
}
function floater(unit, text, color = "#ffd166") {
  const c = tileCenter(unit.x, unit.y);
  state.floaters.push({ text, color, px: c.px, py: c.py - 34, age: 0 });
}
function unitAt(x, y) {
  return state.units.find((u) => u.hp > 0 && u.x === x && u.y === y) || null;
}
function heroes() { return state.units.filter((u) => u.side === "player"); }
function foes() { return state.units.filter((u) => u.side === "enemy"); }

function startBattle(index) {
  state.mapIndex = index;
  state.map = MAPS[index];
  resetIds();
  state.units = [
    ...HERO_ORDER.map((kind, i) => makeUnit(kind, "player", ...state.map.heroes[i])),
    ...state.map.foes.map(([kind, x, y]) => makeUnit(kind, "enemy", x, y)),
  ];
  state.round = 1;
  state.phase = "player";
  state.screen = "battle";
  state.log = [];
  logLine(`${state.map.name} — ${state.map.objective}.`);
  logLine("Select a hero: blue tiles are moves, then attack or use an ability.");
  selectUnit(heroes()[0]);
}
function selectUnit(u) {
  state.selected = u;
  state.focus = u;
  refreshTiles();
}
function refreshTiles() {
  const u = state.selected;
  state.moveTiles = []; state.attackTiles = []; state.abilityTiles = [];
  state.pathPreview = []; state.forecast = null;
  if (!u || u.acted || u.side !== "player" || state.phase !== "player") return;
  if (!u.moved && !u.rooted) {
    const reach = reachableTiles(state, u);
    state.moveTiles = [...reach.dist.keys()]
      .map((k) => { const [x, y] = k.split(",").map(Number); return { x, y }; })
      .filter((t) => !(t.x === u.x && t.y === u.y));
    state.reach = reach;
  }
  state.attackTiles = tilesInRange(u).filter((t) => {
    const target = unitAt(t.x, t.y);
    return target && target.side === "enemy";
  });
  if (state.mode === "ability") state.abilityTiles = abilityTargets(u);
  if (state.mode === "move" && !state.moveTiles.length) state.mode = "attack";
}
function abilityTargets(u) {
  const out = [];
  const radius = u.kind === "mender" ? 3 : u.kind === "pyre" ? 3 : u.kind === "ranger" ? 4 : 0;
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const d = Math.abs(x - u.x) + Math.abs(y - u.y);
    if (u.kind === "warden") { if (d === 0) out.push({ x, y }); continue; }
    if (d > radius || (u.kind === "ranger" && d < 2)) continue;
    const t = unitAt(x, y);
    if (u.kind === "mender" && !(t && t.side === "player" && t.hp < t.maxHp)) continue;
    if (u.kind === "ranger" && !(t && t.side === "enemy")) continue;
    out.push({ x, y });
  }
  return out;
}

function checkEnd() {
  if (foes().every((u) => u.hp <= 0)) {
    state.screen = "victory"; sfx.win();
    logLine("Victory — every enemy has fallen.");
    return true;
  }
  if (heroes().every((u) => u.hp <= 0)) {
    state.screen = "defeat"; sfx.lose();
    logLine("Defeat — the lanterns fall.");
    return true;
  }
  return false;
}
function afterHeroActs() {
  refreshTiles();
  if (checkEnd()) return;
  const next = heroes().find((u) => u.hp > 0 && !u.acted);
  if (next) { state.mode = "move"; selectUnit(next); }
  else logLine("Every hero has acted — press End Turn (Enter).");
}

function doAttack(attacker, defender) {
  const r = rollAttack(state, attacker, defender, rng);
  if (r.hit) {
    sfx.hit();
    floater(defender, `-${r.dealt}${r.crit ? " CRIT" : ""}`, "#ff8a7a");
    logLine(`${attacker.name} hits ${defender.name} for ${r.dealt} (rolled ${r.roll} ≤ ${r.hit}%).`);
    if (attacker.kind === "ranger" && attacker.abilityArmed) {
      defender.rooted = true;
      logLine(`${defender.name} is pinned and cannot move next turn.`);
    }
    if (r.killed) { sfx.death(); floater(defender, "☠", "#ffffff"); logLine(`${defender.name} falls into ash.`); }
  } else {
    sfx.miss();
    floater(defender, "MISS", "#bfe9ff");
    logLine(`${attacker.name} misses ${defender.name} (rolled ${r.roll} > ${r.hit}%${r.notes.length ? "; " + r.notes.join(", ") : ""}).`);
  }
  attacker.abilityArmed = false;
  return r;
}

function useAbility(u, x, y) {
  const target = unitAt(x, y);
  if (u.kind === "warden") {
    for (const ally of heroes()) {
      if (ally.hp > 0 && Math.abs(ally.x - u.x) + Math.abs(ally.y - u.y) <= 1) ally.guard = 1;
    }
    floater(u, "🛡 SHIELD WALL", "#ffe2a8"); sfx.turn();
    logLine(`${u.name} raises a Shield Wall: nearby allies take −6 damage.`);
  } else if (u.kind === "mender") {
    if (!target) return false;
    const healed = Math.min(14, target.maxHp - target.hp);
    target.hp += healed;
    floater(target, `+${healed} HP`, "#9be7a8"); sfx.heal();
    logLine(`${u.name} kindles ${target.name} back to ${target.hp} HP.`);
  } else if (u.kind === "pyre") {
    sfx.nova();
    let hitAny = false;
    for (const foe of foes()) {
      if (foe.hp > 0 && Math.abs(foe.x - x) + Math.abs(foe.y - y) <= 1) {
        foe.hp = Math.max(0, foe.hp - 7); foe.flash = 1; hitAny = true;
        floater(foe, "-7 🔥", "#ffb347");
        if (foe.hp <= 0) logLine(`${foe.name} burns away in the Cinder Nova.`);
      }
    }
    logLine(`${u.name} detonates a Cinder Nova${hitAny ? "" : " on empty ash"}.`);
  } else if (u.kind === "ranger") {
    if (!target) return false;
    u.abilityArmed = true;
    logLine(`${u.name} looses a Pinning Shot at ${target.name}.`);
    doAttack(u, target);
  }
  u.cooldown = 3;
  u.acted = true;
  state.mode = "move";
  afterHeroActs();
  return true;
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function enemyPhase() {
  if (state.phase !== "player" || state.screen !== "battle" || state.busy) return;
  state.phase = "enemy"; state.busy = true; state.forecast = null;
  logLine("— Enemy turn —");
  sfx.turn();
  await wait(450);
  for (const foe of foes().filter((u) => u.hp > 0)) {
    if (state.screen !== "battle") break;
    state.focus = foe;
    const plan = planEnemyTurn(state, foe);
    if (plan.moveTo && !foe.rooted) {
      foe.x = plan.moveTo.x; foe.y = plan.moveTo.y; foe.moved = true;
      sfx.move();
      await wait(420);
    }
    if (plan.target && plan.target.hp > 0 && canAttackFrom(foe, plan.target)) {
      doAttack(foe, plan.target);
      await wait(620);
    } else {
      logLine(`${foe.name} advances through the ash.`);
      await wait(300);
    }
    if (checkEnd()) break;
  }
  for (const u of state.units) {
    u.acted = false; u.moved = false;
    if (u.guard > 0 && u.side === "player") u.guard = 0;
    if (u.cooldown > 0) u.cooldown--;
  }
  for (const foe of foes()) foe.rooted = false;
  state.round++;
  state.phase = "player"; state.busy = false; state.mode = "move";
  if (state.screen === "battle") {
    logLine(`— Round ${state.round}: your turn —`);
    const first = heroes().find((u) => u.hp > 0);
    if (first) selectUnit(first);
  }
}

function tileFromEvent(e) {
  const rect = canvas.getBoundingClientRect();
  const px = (e.clientX - rect.left) * (canvas.width / rect.width);
  const py = (e.clientY - rect.top) * (canvas.height / rect.height);
  return {
    px, py,
    x: Math.floor((px - BOARD_X) / TILE),
    y: Math.floor((py - BOARD_Y) / TILE),
  };
}

function handleButton(id) {
  const u = state.selected;
  if (id === "end") { enemyPhase(); return; }
  if (!u || u.acted || state.phase !== "player") return;
  if (id === "attack") { state.mode = "attack"; sfx.select(); refreshTiles(); }
  if (id === "ability" && u.cooldown === 0) {
    if (u.kind === "warden") useAbility(u, u.x, u.y);
    else { state.mode = "ability"; sfx.select(); refreshTiles(); }
  }
  if (id === "wait") {
    u.acted = true;
    logLine(`${u.name} holds position and waits.`);
    state.mode = "move"; afterHeroActs();
  }
}

canvas.addEventListener("pointermove", (e) => {
  const t = tileFromEvent(e);
  state.hover = (t.x >= 0 && t.x < COLS && t.y >= 0 && t.y < ROWS) ? t : null;
  state.forecast = null; state.pathPreview = [];
  if (!state.hover || state.phase !== "player" || !state.selected) return;
  const target = unitAt(t.x, t.y);
  if (target) state.focus = target;
  const u = state.selected;
  if (state.mode === "move" && state.reach && state.moveTiles.some((m) => m.x === t.x && m.y === t.y)) {
    state.pathPreview = pathTo(state.reach, u, t.x, t.y);
  }
  if (target && target.side === "enemy" && !u.acted && canAttackFrom(u, target)) {
    const f = forecast(state, u, target);
    state.forecast = { ...f, attackerName: u.name, defenderName: target.name };
  }
});

canvas.addEventListener("pointerdown", (e) => {
  ensureAudio();
  const t = tileFromEvent(e);
  if (state.screen === "title") { startBattle(0); return; }
  if (state.screen === "victory") {
    startBattle(state.mapIndex < 2 ? state.mapIndex + 1 : 0);
    return;
  }
  if (state.screen === "defeat") { startBattle(state.mapIndex); return; }
  const btn = state.buttons.find((b) => b.enabled && t.px >= b.x && t.px <= b.x + b.w && t.py >= b.y && t.py <= b.y + b.h);
  if (btn) { handleButton(btn.id); return; }
  if (state.phase !== "player" || state.busy) return;
  if (!(t.x >= 0 && t.x < COLS && t.y >= 0 && t.y < ROWS)) return;
  const clicked = unitAt(t.x, t.y);
  const u = state.selected;
  if (clicked && clicked.side === "player") {
    state.mode = "move"; sfx.select(); selectUnit(clicked); return;
  }
  if (!u || u.acted) return;
  if (state.mode === "ability") {
    if (state.abilityTiles.some((a) => a.x === t.x && a.y === t.y)) useAbility(u, t.x, t.y);
    return;
  }
  if (clicked && clicked.side === "enemy" && canAttackFrom(u, clicked)) {
    doAttack(u, clicked);
    u.acted = true; state.mode = "move"; afterHeroActs();
    return;
  }
  if (state.mode === "move" && state.moveTiles.some((m) => m.x === t.x && m.y === t.y)) {
    u.x = t.x; u.y = t.y; u.moved = true;
    sfx.move();
    logLine(`${u.name} moves — now attack, use an ability, or wait.`);
    state.mode = "attack";
    refreshTiles();
  }
});

window.addEventListener("keydown", (e) => {
  ensureAudio();
  if (e.key === "Enter") {
    if (state.screen === "title") startBattle(0);
    else if (state.screen === "victory") startBattle(state.mapIndex < 2 ? state.mapIndex + 1 : 0);
    else if (state.screen === "defeat") startBattle(state.mapIndex);
    else enemyPhase();
  }
  const k = e.key.toLowerCase();
  if (k === "r" && state.screen === "battle") { startBattle(state.mapIndex); return; }
  if (k === "a") handleButton("attack");
  if (k === "q") handleButton("ability");
  if (k === "w") handleButton("wait");
  if (k === "tab") {
    e.preventDefault();
    const ready = heroes().filter((u) => u.hp > 0 && !u.acted);
    if (ready.length) {
      const i = ready.findIndex((u) => u.id === state.selected?.id);
      state.mode = "move"; selectUnit(ready[(i + 1) % ready.length]);
    }
  }
  if (["1", "2", "3", "4"].includes(k)) {
    const hero = heroes()[Number(k) - 1];
    if (hero && hero.hp > 0) { state.mode = "move"; selectUnit(hero); }
  }
});

// Deterministic screenshot scenes: ?shot=battle|forecast|ability|victory
function setupShot(name) {
  startBattle(name === "ability" ? 1 : 0);
  const [warden, ranger, pyre, mender] = heroes();
  if (name === "battle" || name === "forecast") {
    warden.x = 5; warden.y = 3; ranger.x = 4; ranger.y = 1;
    pyre.x = 6; pyre.y = 5; mender.x = 3; mender.y = 4;
    const foesNow = foes();
    foesNow[0].x = 8; foesNow[0].y = 3; foesNow[0].hp = 13;
    foesNow[2].x = 8; foesNow[2].y = 4;
    foesNow[3].x = 9; foesNow[3].y = 6; foesNow[3].hp = 29;
    state.round = 3;
    logLine("Mara hits Ash Husk for 11 — flanking bonus applied.");
    logLine("Tobin pins the Ember Spitter: it cannot move next turn.");
    if (name === "battle") {
      state.mode = "move"; selectUnit(ranger);
      state.hover = { x: 6, y: 1 };
      state.pathPreview = [{ x: 5, y: 1 }, { x: 6, y: 1 }];
    } else {
      state.mode = "attack"; selectUnit(pyre);
      const target = foesNow[2];
      const f = forecast(state, pyre, target);
      state.forecast = { ...f, attackerName: pyre.name, defenderName: target.name };
      state.hover = { x: target.x, y: target.y };
      state.focus = target;
    }
  } else if (name === "ability") {
    warden.x = 4; warden.y = 3; ranger.x = 3; ranger.y = 1;
    pyre.x = 5; pyre.y = 4; mender.x = 4; mender.y = 5;
    warden.hp = 19; pyre.hp = 15;
    const foesNow = foes();
    foesNow[0].x = 7; foesNow[0].y = 3; foesNow[1].x = 8; foesNow[1].y = 4;
    state.round = 4;
    state.mode = "ability"; selectUnit(pyre);
    logLine("Sable readies Cinder Nova — clustered foes beware.");
    logLine("Forest cover: wraiths are harder to hit in the pines.");
  } else if (name === "victory") {
    for (const foe of foes()) foe.hp = 0;
    state.round = 6;
    state.screen = "victory";
  } else if (name === "title") {
    state.screen = "title";
  }
}

if (params.get("shot")) setupShot(params.get("shot"));
else startBattle(0), state.screen = "title";

function frame(now) {
  state.tick = now;
  for (const u of state.units) if (u.flash > 0) u.flash = Math.max(0, u.flash - 0.04);
  for (const f of state.floaters) f.age++;
  state.floaters = state.floaters.filter((f) => f.age < 70);
  drawGame(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
