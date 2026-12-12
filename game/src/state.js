// Run state: the branching island map, the deck as card instances, gold,
// relics, potions and the end-of-run grade. Combat lives in combat.js.

import { CARDS, STARTER_DECK, REWARD_POOL, RELICS, POTIONS, DIFFICULTIES, MAP_ROWS, SHOP_PRICES } from './config.js';
import { Rng } from './random.js';

let uidCounter = 1;
export function makeCard(id, upgraded = false) {
  return { uid: uidCounter++, id, upgraded };
}
export function cardDef(card) {
  const base = CARDS[card.id];
  return card.upgraded ? { ...base, ...base.up, upgraded: true } : base;
}
export function cardName(card) {
  return CARDS[card.id].name + (card.upgraded ? '+' : '');
}

export function newRun(seedText, difficultyId) {
  const rng = new Rng(seedText);
  const run = {
    seed: seedText,
    difficulty: DIFFICULTIES[difficultyId] || DIFFICULTIES.voyage,
    rng,
    hp: 78,
    maxHp: 78,
    gold: 99,
    deck: STARTER_DECK.map((id) => makeCard(id)),
    relics: ['compass'],
    potions: ['fire'],
    floor: 0,
    map: generateMap(rng),
    currentNode: null,
    visited: [],
    stats: { fights: 0, elites: 0, cardsPlayed: 0, damageDealt: 0, goldEarned: 0, rests: 0 },
    over: false,
    won: false,
  };
  return run;
}

// A 15-row branching chart: 3-4 islands per row, edges to the row above,
// the Lightkeeper alone at the top. Row flavours follow deckbuilder custom:
// gentle first rows, a treasure midway, rests before the climb's end.
export function generateMap(rng) {
  const rows = [];
  for (let r = 0; r < MAP_ROWS; r++) {
    const width = r === MAP_ROWS - 1 ? 1 : rng.int(3, 4);
    const row = [];
    for (let c = 0; c < width; c++) {
      row.push({ id: `${r}-${c}`, row: r, col: c, type: nodeTypeFor(r, c, width, rng), next: [], x: 0, y: 0 });
    }
    rows.push(row);
  }
  for (let r = 0; r < MAP_ROWS - 1; r++) {
    const here = rows[r];
    const above = rows[r + 1];
    for (const node of here) {
      const targets = new Set();
      const nearest = Math.round((node.col / Math.max(1, here.length - 1)) * (above.length - 1));
      targets.add(above[Math.min(above.length - 1, nearest)].id);
      if (rng.chance(0.55)) {
        const neighbour = Math.max(0, Math.min(above.length - 1, nearest + (rng.chance(0.5) ? -1 : 1)));
        targets.add(above[neighbour].id);
      }
      node.next = [...targets];
    }
    // every island above must be reachable from somewhere
    for (const up of above) {
      const linked = here.some((n) => n.next.includes(up.id));
      if (!linked) {
        const nearest = Math.round((up.col / Math.max(1, above.length - 1)) * (here.length - 1));
        here[Math.min(here.length - 1, nearest)].next.push(up.id);
      }
    }
  }
  // layout coordinates on the 1280-wide chart, boss at the top; the side
  // panels (legend, deck summary) keep the outer columns clear
  for (const row of rows) {
    row.forEach((node, i) => {
      const spread = row.length === 1 ? 0.5 : 0.27 + (0.46 * i) / (row.length - 1);
      node.x = Math.round(spread * 1280 + (node.row % 2 ? 16 : -16));
      node.y = Math.round(612 - (node.row / (MAP_ROWS - 1)) * 492);
    });
  }
  return rows;
}

function nodeTypeFor(row, col, width, rng) {
  if (row === MAP_ROWS - 1) return 'boss';
  if (row === 0) return 'battle';
  if (row === 7 && col === Math.floor(width / 2)) return 'treasure';
  if (row === MAP_ROWS - 2 && col !== 0) return 'rest';
  const roll = rng.next();
  if (row >= 3 && roll < 0.13) return 'elite';
  if (roll < 0.30) return 'event';
  if (roll < 0.42) return 'shop';
  if (roll < 0.54) return 'rest';
  return 'battle';
}

export function reachableNodes(run) {
  if (!run.currentNode) return run.map[0];
  const flat = run.map.flat();
  return run.currentNode.next.map((id) => flat.find((n) => n.id === id)).filter(Boolean);
}

export function encounterTier(run, node) {
  if (node.type === 'boss') return 'boss';
  if (node.type === 'elite') return 'elite';
  if (node.row <= 3) return 'early';
  if (node.row <= 9) return 'mid';
  return 'late';
}

// Card reward: rarity-weighted, never a starter card, no duplicates in one offer.
export function rollCardRewards(run, count) {
  const pool = [];
  for (const id of REWARD_POOL) {
    const w = CARDS[id].rarity === 'rare' ? 1 : CARDS[id].rarity === 'uncommon' ? 3 : 6;
    for (let i = 0; i < w; i++) pool.push(id);
  }
  const offers = [];
  let guard = 0;
  while (offers.length < count && guard++ < 200) {
    const id = run.rng.pick(pool);
    if (!offers.includes(id)) offers.push(id);
  }
  return offers.map((id) => makeCard(id, run.rng.chance(0.12)));
}

export function rollRelic(run) {
  const owned = new Set(run.relics);
  const left = Object.keys(RELICS).filter((id) => !owned.has(id));
  return left.length ? run.rng.pick(left) : null;
}

export function gainRelic(run, id) {
  if (!id || run.relics.includes(id)) return false;
  run.relics.push(id);
  if (id === 'heart') {
    run.maxHp += 12;
    run.hp = Math.min(run.maxHp, run.hp + 12);
  }
  return true;
}

export function rollPotion(run) {
  return run.rng.pick(Object.keys(POTIONS));
}

export function shopStock(run) {
  const cards = rollCardRewards(run, 5).map((card) => ({
    kind: 'card', card, price: SHOP_PRICES[CARDS[card.id].rarity], sold: false,
  }));
  const relicId = rollRelic(run);
  const stock = [...cards];
  if (relicId) stock.push({ kind: 'relic', relic: relicId, price: SHOP_PRICES.relic, sold: false });
  stock.push({ kind: 'potion', potion: rollPotion(run), price: SHOP_PRICES.potion, sold: false });
  stock.push({ kind: 'potion', potion: rollPotion(run), price: SHOP_PRICES.potion, sold: false });
  return stock;
}

export function fightGold(run, tier) {
  const base = tier === 'boss' ? 120 : tier === 'elite' ? run.rng.int(55, 80) : run.rng.int(18, 34);
  let gold = Math.round(base * run.difficulty.gold);
  if (run.relics.includes('ledger')) gold = Math.round(gold * 1.3);
  return gold;
}

// End-of-run grade: depth, health, deck craft and storm-season bravado.
export function runGrade(run) {
  let score = run.floor * 60 + run.deck.filter((c) => c.upgraded).length * 25
    + run.relics.length * 40 + run.stats.elites * 90;
  if (run.won) score += 700 + run.hp * 6;
  if (run.difficulty.id === 'storm') score = Math.round(score * 1.35);
  const letter = score >= 1900 ? 'S' : score >= 1500 ? 'A' : score >= 1100 ? 'B' : score >= 700 ? 'C' : 'D';
  return { score, letter };
}

export function loadMeta() {
  try {
    return JSON.parse(localStorage.getItem('senja-kartu-meta') || '{}');
  } catch {
    return {};
  }
}
export function saveMeta(meta) {
  try {
    localStorage.setItem('senja-kartu-meta', JSON.stringify(meta));
  } catch { /* private mode: the run still plays */ }
}
