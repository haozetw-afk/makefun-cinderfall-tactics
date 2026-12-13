// All drawing: board, terrain, unit silhouettes, panels and overlays.
import { BOARD_X, BOARD_Y, COLS, ROWS, TILE, W, H, COLORS, TERRAIN, tileCenter, key } from "./config.js";
import { terrainAt } from "./pathfinding.js";

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function panel(ctx, x, y, w, h) {
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = COLORS.panel; ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge; ctx.lineWidth = 1.5; ctx.stroke();
}
function text(ctx, s, x, y, size = 16, color = COLORS.ink, align = "left", weight = "") {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, serif`.trim();
  ctx.textAlign = align; ctx.textBaseline = "alphabetic";
  ctx.fillText(s, x, y);
}
function wrap(ctx, s, x, y, maxW, size = 15, color = COLORS.dim, lh = 20) {
  ctx.font = `${size}px Georgia, serif`;
  const words = String(s).split(" ");
  let line = "", yy = y;
  for (const w of words) {
    if (ctx.measureText(line + " " + w).width > maxW && line) {
      text(ctx, line, x, yy, size, color); line = w; yy += lh;
    } else line = line ? line + " " + w : w;
  }
  if (line) text(ctx, line, x, yy, size, color);
  return yy + lh;
}

function drawTerrain(ctx, state) {
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const t = terrainAt(state.map, x, y);
    const px = BOARD_X + x * TILE, py = BOARD_Y + y * TILE;
    const shade = (x + y) % 2 ? 0.94 : 1;
    ctx.fillStyle = t.fill; ctx.globalAlpha = shade;
    ctx.fillRect(px, py, TILE, TILE); ctx.globalAlpha = 1;
    ctx.strokeStyle = "rgba(30,20,14,.45)"; ctx.lineWidth = 1;
    ctx.strokeRect(px + .5, py + .5, TILE - 1, TILE - 1);
    if (t.glyph) {
      ctx.fillStyle = "rgba(20,14,10,.5)";
      ctx.font = `${t.glyph === "♣" ? 34 : 24}px Georgia, serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(t.glyph, px + TILE / 2, py + TILE / 2 + 2);
      ctx.textBaseline = "alphabetic";
    }
  }
  // Ember motes drifting over the field.
  ctx.fillStyle = "rgba(255,170,80,.55)";
  for (let i = 0; i < 42; i++) {
    const mx = BOARD_X + ((i * 173 + state.tick * (6 + i % 5)) % (COLS * TILE));
    const my = BOARD_Y + ((i * 97 + Math.sin(state.tick / 700 + i) * 14) % (ROWS * TILE) + ROWS * TILE) % (ROWS * TILE);
    ctx.beginPath(); ctx.arc(mx, my, 1.6, 0, 7); ctx.fill();
  }
}

function drawHighlights(ctx, state) {
  const hl = (tiles, fill, stroke) => {
    for (const t of tiles) {
      const px = BOARD_X + t.x * TILE, py = BOARD_Y + t.y * TILE;
      ctx.fillStyle = fill; ctx.fillRect(px + 3, py + 3, TILE - 6, TILE - 6);
      ctx.strokeStyle = stroke; ctx.lineWidth = 2;
      ctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
    }
  };
  if (state.phase === "player" && state.selected && !state.selected.acted) {
    if (state.mode === "move") hl(state.moveTiles, COLORS.move, "rgba(160,230,255,.9)");
    if (state.mode === "attack") hl(state.attackTiles, COLORS.attack, "rgba(255,130,130,.95)");
    if (state.mode === "ability") hl(state.abilityTiles, COLORS.heal, "rgba(160,255,190,.95)");
  }
  if (state.hover && state.hover.x >= 0) {
    const px = BOARD_X + state.hover.x * TILE, py = BOARD_Y + state.hover.y * TILE;
    ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 3;
    ctx.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4);
  }
  if (state.pathPreview?.length) {
    ctx.strokeStyle = "rgba(255,209,102,.95)"; ctx.lineWidth = 4; ctx.setLineDash([8, 6]);
    ctx.beginPath();
    const s = tileCenter(state.selected.x, state.selected.y);
    ctx.moveTo(s.px, s.py);
    for (const p of state.pathPreview) { const c = tileCenter(p.x, p.y); ctx.lineTo(c.px, c.py); }
    ctx.stroke(); ctx.setLineDash([]);
  }
}

function drawUnit(ctx, state, u) {
  const { px, py } = tileCenter(u.x, u.y);
  const bob = Math.sin(state.tick / 480 + u.id * 1.7) * 2;
  const dead = u.hp <= 0;
  ctx.save();
  if (dead) ctx.globalAlpha = 0.35;
  if (u.acted && u.side === "player" && state.phase === "player") ctx.globalAlpha = 0.55;
  // shadow + base ring
  ctx.fillStyle = "rgba(0,0,0,.35)";
  ctx.beginPath(); ctx.ellipse(px, py + 24, 24, 8, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(px, py + bob, 27, 0, 7);
  const grad = ctx.createRadialGradient(px - 8, py - 12 + bob, 6, px, py + bob, 30);
  if (u.side === "player") { grad.addColorStop(0, "#ffd9a0"); grad.addColorStop(1, COLORS.playerDeep); }
  else { grad.addColorStop(0, "#ffb3c0"); grad.addColorStop(1, COLORS.enemyDeep); }
  ctx.fillStyle = u.flash > 0 ? "#ffffff" : grad; ctx.fill();
  ctx.lineWidth = state.selected?.id === u.id ? 4 : 2.5;
  ctx.strokeStyle = state.selected?.id === u.id ? COLORS.gold : "rgba(25,16,10,.85)";
  ctx.stroke();
  ctx.fillStyle = "#241610";
  ctx.font = "30px Georgia, serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(dead ? "✕" : u.glyph, px, py + bob + 1);
  ctx.textBaseline = "alphabetic";
  if (u.rooted && !dead) text(ctx, "⛓", px + 20, py - 16, 15, "#bfe9ff", "center");
  if (u.guard > 0 && !dead) text(ctx, "🛡", px - 20, py - 16, 14, "#ffe2a8", "center");
  // HP bar
  const w = 52, frac = Math.max(0, u.hp / u.maxHp);
  ctx.fillStyle = "rgba(0,0,0,.6)"; ctx.fillRect(px - w / 2, py + 28, w, 7);
  ctx.fillStyle = frac > .5 ? "#7dd87d" : frac > .25 ? "#ffd166" : "#ff6b6b";
  ctx.fillRect(px - w / 2 + 1, py + 29, (w - 2) * frac, 5);
  text(ctx, `${u.hp}`, px, py + 26, 11, "#fff", "center", "bold");
  ctx.restore();
}

function drawTopBar(ctx, state) {
  panel(ctx, 24, 16, W - 48, 86);
  text(ctx, "CINDERFALL COMPANY", 44, 52, 30, COLORS.gold, "left", "bold");
  text(ctx, state.map.name + "  ·  " + state.map.objective, 44, 80, 16, COLORS.dim);
  const phase = state.phase === "player" ? "YOUR TURN" : state.phase === "enemy" ? "ENEMY TURN" : "";
  text(ctx, `Round ${state.round}`, W - 44, 50, 22, COLORS.ink, "right", "bold");
  text(ctx, phase, W - 44, 80, 16, state.phase === "player" ? "#9be7ff" : "#ff9db0", "right", "bold");
}

function drawSidePanel(ctx, state) {
  const x = 852, w = 392;
  panel(ctx, x, BOARD_Y, w, 576);
  text(ctx, "TURN ORDER", x + 18, BOARD_Y + 30, 15, COLORS.gold, "left", "bold");
  const order = [...state.units].filter((u) => u.hp > 0)
    .sort((a, b) => b.speed - a.speed || a.id - b.id);
  order.forEach((u, i) => {
    const yy = BOARD_Y + 50 + i * 23;
    const active = state.phase === "player" ? (u.side === "player" && !u.acted) : u.side === "enemy";
    ctx.fillStyle = u.side === "player" ? "rgba(255,179,71,.16)" : "rgba(232,93,117,.16)";
    if (active) { rr(ctx, x + 12, yy - 16, w - 24, 21, 6); ctx.fill(); }
    text(ctx, `${u.glyph} ${u.name}`, x + 20, yy, 14.5, u.acted && u.side === "player" ? "#8d7c62" : COLORS.ink);
    text(ctx, `${u.hp}/${u.maxHp} HP · SPD ${u.speed}`, x + w - 20, yy, 13, COLORS.dim, "right");
  });
  const sel = state.focus;
  let yy = BOARD_Y + 50 + Math.max(order.length, 1) * 23 + 20;
  ctx.strokeStyle = COLORS.panelEdge; ctx.beginPath();
  ctx.moveTo(x + 16, yy - 14); ctx.lineTo(x + w - 16, yy - 14); ctx.stroke();
  if (sel) {
    text(ctx, `${sel.glyph} ${sel.name}`, x + 18, yy + 8, 20, sel.side === "player" ? COLORS.player : COLORS.enemy, "left", "bold");
    text(ctx, `HP ${sel.hp}/${sel.maxHp} · Move ${sel.move} · Range ${sel.range[0]}–${sel.range[1]} · Dmg ${sel.dmg} · Hit ${sel.hit}%`,
      x + 18, yy + 34, 14.5, COLORS.ink);
    const t = terrainAt(state.map, sel.x, sel.y);
    text(ctx, `On ${t.name}${t.cover ? ` (cover ${t.cover > 0 ? "−" : "+"}${Math.abs(t.cover)}% to be hit)` : ""}`,
      x + 18, yy + 56, 14, COLORS.dim);
    yy = wrap(ctx, sel.blurb, x + 18, yy + 80, w - 36, 14, COLORS.dim, 19);
    if (sel.ability && sel.ability !== "—") {
      text(ctx, `✦ ${sel.ability}${sel.cooldown ? ` (ready in ${sel.cooldown})` : ""}`, x + 18, yy + 6, 15, COLORS.gold, "left", "bold");
      yy = wrap(ctx, sel.abilityText, x + 18, yy + 28, w - 36, 13.5, COLORS.dim, 18);
    }
  } else {
    yy = wrap(ctx, state.map.brief, x + 18, yy + 8, w - 36, 15, COLORS.dim, 21);
  }
  if (state.forecast) {
    const f = state.forecast;
    const fy = BOARD_Y + 576 - 118;
    rr(ctx, x + 12, fy, w - 24, 104, 10);
    ctx.fillStyle = "rgba(90,30,25,.92)"; ctx.fill();
    ctx.strokeStyle = "#ff9d7a"; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, `⚔ ${f.attackerName} → ${f.defenderName}`, x + 24, fy + 28, 16, "#ffd9c9", "left", "bold");
    text(ctx, `${f.hit}% to hit · ${f.dmg} damage${f.lethal ? " · LETHAL" : ""}`, x + 24, fy + 56, 19, "#fff", "left", "bold");
    text(ctx, f.notes.join(" · ") || "clean shot, no modifiers", x + 24, fy + 82, 13.5, "#ffc9b0");
  }
}

function drawBottom(ctx, state) {
  panel(ctx, 24, 708, 804, 76);
  const lines = state.log.slice(-3);
  lines.forEach((l, i) => text(ctx, l, 44, 736 + i * 21, 15, i === lines.length - 1 ? COLORS.ink : COLORS.dim));
  state.buttons = [];
  const btn = (id, label, x, y, w, enabled = true, primary = false) => {
    rr(ctx, x, y, w, 52, 10);
    ctx.fillStyle = primary ? "#c96a1e" : "rgba(70,52,36,.95)";
    if (!enabled) ctx.fillStyle = "rgba(55,45,38,.7)";
    ctx.fill();
    ctx.strokeStyle = enabled ? COLORS.panelEdge : "rgba(255,255,255,.12)"; ctx.stroke();
    text(ctx, label, x + w / 2, y + 33, 16, enabled ? "#fff" : "#9a8a74", "center", "bold");
    state.buttons.push({ id, x, y, w, h: 52, enabled });
  };
  const sel = state.selected;
  const canAct = state.phase === "player" && sel && !sel.acted && sel.side === "player";
  btn("attack", "Attack (A)", 852, 708, 122, canAct);
  btn("ability", "Ability (Q)", 982, 708, 122, canAct && sel.cooldown === 0);
  btn("wait", "Wait (W)", 1112, 708, 62, canAct);
  btn("end", "End Turn", 1182, 708, 74, state.phase === "player", true);
}

function overlay(ctx, title, lines, accent = COLORS.gold) {
  ctx.fillStyle = "rgba(16,10,8,.78)"; ctx.fillRect(0, 0, W, H);
  panel(ctx, 290, 190, 700, 420);
  text(ctx, title, W / 2, 285, 46, accent, "center", "bold");
  let y = 340;
  for (const l of lines) { text(ctx, l, W / 2, y, 19, COLORS.ink, "center"); y += 34; }
}

export function drawGame(ctx, state) {
  ctx.clearRect(0, 0, W, H);
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#2b1d14"); bg.addColorStop(1, "#171008");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  drawTopBar(ctx, state);
  // board frame
  rr(ctx, BOARD_X - 8, BOARD_Y - 8, COLS * TILE + 16, ROWS * TILE + 16, 12);
  ctx.fillStyle = "#241a12"; ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge; ctx.lineWidth = 2; ctx.stroke();
  drawTerrain(ctx, state);
  drawHighlights(ctx, state);
  for (const u of [...state.units].sort((a, b) => a.y - b.y)) drawUnit(ctx, state, u);
  // floating combat text
  for (const f of state.floaters) {
    text(ctx, f.text, f.px, f.py - f.age * 0.045, 24, f.color, "center", "bold");
  }
  drawSidePanel(ctx, state);
  drawBottom(ctx, state);
  text(ctx, "♣ forest cover −25% · ▲ high ground · ≈ river exposed · ▦ wall blocks · R restart · Tab next hero",
    44, 796, 12.5, "rgba(201,180,143,.75)");
  if (state.screen === "title") {
    overlay(ctx, "CINDERFALL COMPANY", [
      "Four lantern-keepers. Three burning maps. One gate to reopen.",
      "",
      "Click a hero, then a blue tile to move. Attack red tiles,",
      "mind forest cover and high ground, and end your turn",
      "when every hero has acted. Abilities recharge in 3 rounds.",
      "",
      "▶  Click or press Enter to begin Battle I",
    ]);
  } else if (state.screen === "victory") {
    overlay(ctx, "★ VICTORY ★", [
      state.map.name + " is quiet again.",
      `Rounds taken: ${state.round} · Heroes standing: ${state.units.filter((u) => u.side === "player" && u.hp > 0).length}/4`,
      "",
      state.mapIndex < 2 ? "▶  Click or press Enter for the next battle" : "The Ashen Gate stands open. The road is lit again.",
      state.mapIndex >= 2 ? "▶  Click or press Enter to play again" : "",
    ], "#9be7a8");
  } else if (state.screen === "defeat") {
    overlay(ctx, "THE LANTERNS FALL", [
      "Ash covers the road on " + state.map.name + ".",
      `You held for ${state.round} rounds.`,
      "",
      "Tip: forest cover cuts enemy hit chance; flank for +10%.",
      "▶  Click or press Enter to retry this battle",
    ], "#ff9db0");
  }
}
export { key as tileKey };
