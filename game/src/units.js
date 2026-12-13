// Unit classes: silhouettes, stats, weapons and signature abilities.
export const CLASSES = {
  warden: {
    name: "Warden", hero: "Mara", glyph: "W", shape: "shield",
    hp: 34, move: 4, range: [1, 1], dmg: 11, hit: 90, speed: 7,
    ability: "Shield Wall", abilityText: "Adjacent allies take −6 damage for a round.",
    blurb: "Front-line keeper of the lantern road.",
  },
  ranger: {
    name: "Ranger", hero: "Tobin", glyph: "R", shape: "bow",
    hp: 24, move: 5, range: [2, 4], dmg: 9, hit: 85, speed: 10,
    ability: "Pinning Shot", abilityText: "A hit roots the target: it cannot move next turn.",
    blurb: "Long shots from high ground hit harder.",
  },
  pyre: {
    name: "Pyremancer", hero: "Sable", glyph: "P", shape: "flame",
    hp: 22, move: 4, range: [1, 3], dmg: 8, hit: 82, speed: 8,
    ability: "Cinder Nova", abilityText: "Blast a tile and its neighbours for 7 fire damage.",
    blurb: "Area fire that punishes clustered foes.",
  },
  mender: {
    name: "Mender", hero: "Ivo", glyph: "M", shape: "lantern",
    hp: 26, move: 5, range: [1, 2], dmg: 6, hit: 88, speed: 9,
    ability: "Kindle", abilityText: "Restore 14 HP to an ally within 3 tiles.",
    blurb: "Keeps the company standing, lantern first.",
  },
  husk: {
    name: "Ash Husk", glyph: "H", shape: "husk",
    hp: 20, move: 4, range: [1, 1], dmg: 8, hit: 80, speed: 6,
    ability: "—", blurb: "A shambling cinder in a coat of ash.",
  },
  spitter: {
    name: "Ember Spitter", glyph: "S", shape: "spitter",
    hp: 16, move: 4, range: [2, 3], dmg: 7, hit: 78, speed: 8,
    ability: "—", blurb: "Lobs burning slag from the back rank.",
  },
  wraith: {
    name: "Smoke Wraith", glyph: "W", shape: "wraith",
    hp: 18, move: 6, range: [1, 1], dmg: 10, hit: 86, speed: 11,
    ability: "—", blurb: "Fast, and hard to hit in the trees.",
  },
  brute: {
    name: "Cinder Brute", glyph: "B", shape: "brute",
    hp: 38, move: 3, range: [1, 1], dmg: 13, hit: 76, speed: 4,
    ability: "—", blurb: "Slow wall of slag and spite.",
  },
  tyrant: {
    name: "Gate Tyrant", glyph: "T", shape: "tyrant",
    hp: 52, move: 4, range: [1, 2], dmg: 14, hit: 84, speed: 7,
    ability: "Ashen Decree", blurb: "It closed the gate. Open it over its ashes.",
  },
};

export const HERO_ORDER = ["warden", "ranger", "pyre", "mender"];

let nextId = 1;
export function makeUnit(kind, side, x, y) {
  const c = CLASSES[kind];
  return {
    id: nextId++, kind, side, x, y,
    name: c.hero ? `${c.hero} · ${c.name}` : c.name,
    hp: c.hp, maxHp: c.hp, move: c.move, range: [...c.range],
    dmg: c.dmg, hit: c.hit, speed: c.speed, glyph: c.glyph, shape: c.shape,
    ability: c.ability, abilityText: c.abilityText || "", blurb: c.blurb,
    acted: false, moved: false, cooldown: 0, rooted: false, guard: 0, flash: 0,
  };
}
export function resetIds() { nextId = 1; }
