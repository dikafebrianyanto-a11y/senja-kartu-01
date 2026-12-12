// Senja Kartu — every card, enemy, relic, potion and event the run can deal.
// Data only: combat.js reads these tables, render.js paints them.

export const GAME_TITLE = 'SENJA KARTU';
export const GAME_SUBTITLE = 'Lanterns over the Dusk Archipelago';

export const DIFFICULTIES = {
  voyage: { id: 'voyage', name: 'Voyage', blurb: 'A fair wind. Enemies as charted, full rewards.', enemyHp: 0.9, enemyDmg: 0.85, gold: 1.0 },
  storm: { id: 'storm', name: 'Storm Season', blurb: 'Rougher seas: tougher foes, richer salvage, better grade.', enemyHp: 1.1, enemyDmg: 1.05, gold: 1.45 },
};

// Card fields: cost, kind (attack|skill|power), rarity, target (enemy|all|self),
// dmg/hits/block/draw/energy/heal, status applied to target (vuln|weak|ember),
// selfStatus, strength, exhaust, text shown on the card face.
// `up` is the upgraded version merged over the base when the card is smithied.
export const CARDS = {
  strike:    { name: 'Kris Strike', cost: 1, kind: 'attack', rarity: 'starter', target: 'enemy', dmg: 6, icon: '🗡', text: 'Deal 6 damage.', up: { dmg: 9, text: 'Deal 9 damage.' } },
  guard:     { name: 'Rattan Guard', cost: 1, kind: 'skill', rarity: 'starter', target: 'self', block: 5, icon: '🛡', text: 'Gain 5 Block.', up: { block: 8, text: 'Gain 8 Block.' } },
  lantern:   { name: 'Lantern Flare', cost: 1, kind: 'attack', rarity: 'starter', target: 'enemy', dmg: 4, status: { ember: 2 }, icon: '🏮', text: 'Deal 4 damage. Apply 2 Ember.', up: { dmg: 6, status: { ember: 3 }, text: 'Deal 6 damage. Apply 3 Ember.' } },
  cleave:    { name: 'Tide Cleave', cost: 1, kind: 'attack', rarity: 'common', target: 'all', dmg: 5, icon: '🌊', text: 'Deal 5 damage to ALL enemies.', up: { dmg: 8, text: 'Deal 8 damage to ALL enemies.' } },
  twin:      { name: 'Twin Sails', cost: 1, kind: 'attack', rarity: 'common', target: 'enemy', dmg: 4, hits: 2, icon: '⛵', text: 'Deal 4 damage twice.', up: { dmg: 5, text: 'Deal 5 damage twice.' } },
  jab:       { name: 'Harbour Jab', cost: 0, kind: 'attack', rarity: 'common', target: 'enemy', dmg: 4, icon: '👊', text: 'Deal 4 damage.', up: { dmg: 6, text: 'Deal 6 damage.' } },
  brace:     { name: 'Brace the Mast', cost: 1, kind: 'skill', rarity: 'common', target: 'self', block: 8, icon: '⚓', text: 'Gain 8 Block.', up: { block: 11, text: 'Gain 11 Block.' } },
  sidestep:  { name: 'Reef Sidestep', cost: 1, kind: 'skill', rarity: 'common', target: 'self', block: 4, draw: 1, icon: '🪸', text: 'Gain 4 Block. Draw 1 card.', up: { block: 6, draw: 2, text: 'Gain 6 Block. Draw 2 cards.' } },
  oil:       { name: 'Lamp Oil', cost: 1, kind: 'skill', rarity: 'common', target: 'enemy', status: { ember: 4 }, icon: '🫙', text: 'Apply 4 Ember.', up: { status: { ember: 6 }, text: 'Apply 6 Ember.' } },
  net:       { name: 'Fishing Net', cost: 1, kind: 'skill', rarity: 'common', target: 'enemy', status: { weak: 2, vuln: 1 }, icon: '🕸', text: 'Apply 2 Weak and 1 Vulnerable.', up: { status: { weak: 3, vuln: 2 }, text: 'Apply 3 Weak and 2 Vulnerable.' } },
  ration:    { name: 'Sago Ration', cost: 1, kind: 'skill', rarity: 'common', target: 'self', heal: 4, exhaust: true, icon: '🍚', text: 'Heal 4 HP. Exhaust.', up: { heal: 7, text: 'Heal 7 HP. Exhaust.' } },
  chart:     { name: 'Star Chart', cost: 1, kind: 'skill', rarity: 'common', target: 'self', draw: 2, icon: '✦', text: 'Draw 2 cards.', up: { draw: 3, text: 'Draw 3 cards.' } },
  surge:     { name: 'Trade Wind', cost: 0, kind: 'skill', rarity: 'uncommon', target: 'self', energy: 1, exhaust: true, icon: '💨', text: 'Gain 1 Energy. Exhaust.', up: { energy: 2, text: 'Gain 2 Energy. Exhaust.' } },
  heavy:     { name: 'Anchor Drop', cost: 2, kind: 'attack', rarity: 'uncommon', target: 'enemy', dmg: 14, icon: '⚓', text: 'Deal 14 damage.', up: { dmg: 19, text: 'Deal 19 damage.' } },
  riposte:   { name: 'Lantern Riposte', cost: 1, kind: 'attack', rarity: 'uncommon', target: 'enemy', dmg: 7, block: 4, icon: '🏮', text: 'Deal 7 damage. Gain 4 Block.', up: { dmg: 10, block: 6, text: 'Deal 10 damage. Gain 6 Block.' } },
  barrage:   { name: 'Signal Barrage', cost: 2, kind: 'attack', rarity: 'uncommon', target: 'all', dmg: 7, status: { vuln: 1 }, icon: '🎆', text: 'Deal 7 damage to ALL. Apply 1 Vulnerable.', up: { dmg: 10, text: 'Deal 10 damage to ALL. Apply 1 Vulnerable.' } },
  bulwark:   { name: 'Coral Bulwark', cost: 2, kind: 'skill', rarity: 'uncommon', target: 'self', block: 13, icon: '🪸', text: 'Gain 13 Block.', up: { block: 17, text: 'Gain 17 Block.' } },
  whet:      { name: 'Whetstone', cost: 1, kind: 'power', rarity: 'uncommon', target: 'self', strength: 2, icon: '🪨', text: 'Gain 2 Strength.', up: { strength: 3, text: 'Gain 3 Strength.' } },
  emberheart:{ name: 'Ember Heart', cost: 1, kind: 'power', rarity: 'uncommon', target: 'self', selfStatus: { emberAura: 1 }, icon: '🔥', text: 'At turn start, apply 1 Ember to ALL enemies.', up: { selfStatus: { emberAura: 2 }, text: 'At turn start, apply 2 Ember to ALL enemies.' } },
  mend:      { name: 'Mend the Sails', cost: 1, kind: 'skill', rarity: 'uncommon', target: 'self', block: 6, heal: 3, icon: '🧵', text: 'Gain 6 Block. Heal 3 HP.', up: { block: 9, heal: 5, text: 'Gain 9 Block. Heal 5 HP.' } },
  gamble:    { name: 'Dice of the Deep', cost: 0, kind: 'skill', rarity: 'uncommon', target: 'self', draw: 2, exhaust: true, icon: '🎲', text: 'Draw 2 cards. Exhaust.', up: { draw: 3, text: 'Draw 3 cards. Exhaust.' } },
  execution: { name: 'Dusk Execution', cost: 2, kind: 'attack', rarity: 'rare', target: 'enemy', dmg: 12, bonusLow: 10, icon: '🌇', text: 'Deal 12 damage. +10 if the enemy is below half HP.', up: { dmg: 16, bonusLow: 14, text: 'Deal 16 damage. +14 if the enemy is below half HP.' } },
  stormcall: { name: 'Storm Call', cost: 3, kind: 'attack', rarity: 'rare', target: 'all', dmg: 13, icon: '⛈', text: 'Deal 13 damage to ALL enemies.', up: { dmg: 18, text: 'Deal 18 damage to ALL enemies.' } },
  aegis:     { name: 'Aegis of Dawn', cost: 2, kind: 'power', rarity: 'rare', target: 'self', blockPerTurn: 4, icon: '🌅', text: 'At turn start, gain 4 Block.', up: { blockPerTurn: 6, text: 'At turn start, gain 6 Block.' } },
  frenzy:    { name: 'Monsoon Frenzy', cost: 2, kind: 'attack', rarity: 'rare', target: 'enemy', dmg: 5, hits: 3, icon: '🌀', text: 'Deal 5 damage 3 times.', up: { dmg: 7, text: 'Deal 7 damage 3 times.' } },
  phoenix:   { name: 'Phoenix Lantern', cost: 2, kind: 'skill', rarity: 'rare', target: 'self', heal: 10, draw: 1, exhaust: true, icon: '🐦', text: 'Heal 10 HP. Draw 1 card. Exhaust.', up: { heal: 14, draw: 2, text: 'Heal 14 HP. Draw 2 cards. Exhaust.' } },
  sunder:    { name: 'Sunder the Reef', cost: 1, kind: 'attack', rarity: 'rare', target: 'enemy', dmg: 8, status: { vuln: 2 }, icon: '💥', text: 'Deal 8 damage. Apply 2 Vulnerable.', up: { dmg: 11, status: { vuln: 3 }, text: 'Deal 11 damage. Apply 3 Vulnerable.' } },
  tideform:  { name: 'Tide Form', cost: 1, kind: 'power', rarity: 'rare', target: 'self', drawPerTurn: 1, icon: '🌙', text: 'Draw 1 extra card each turn.', up: { cost: 0, text: 'Draw 1 extra card each turn.' } },
};

export const STARTER_DECK = ['strike', 'strike', 'strike', 'strike', 'guard', 'guard', 'guard', 'guard', 'lantern', 'chart'];
export const REWARD_POOL = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== 'starter');

// Enemy intent cycles: each step is {kind:'attack',dmg,hits} | {kind:'block',n} |
// {kind:'buff',strength} | {kind:'debuff',status} | {kind:'attackDebuff',...}
export const ENEMIES = {
  crab:    { name: 'Reef Crab', hp: [24, 30], icon: '🦀', hue: 14, moves: [{ kind: 'attack', dmg: 6 }, { kind: 'block', n: 7 }, { kind: 'attack', dmg: 8 }] },
  gull:    { name: 'Thieving Gull', hp: [18, 23], icon: '🕊', hue: 200, moves: [{ kind: 'attack', dmg: 5, hits: 2 }, { kind: 'debuff', status: { weak: 1 } }, { kind: 'attack', dmg: 7 }] },
  acolyte: { name: 'Dusk Acolyte', hp: [26, 32], icon: '🕯', hue: 270, moves: [{ kind: 'buff', strength: 2 }, { kind: 'attack', dmg: 7 }, { kind: 'attack', dmg: 9 }] },
  jelly:   { name: 'Lantern Jelly', hp: [20, 26], icon: '🪼', hue: 320, moves: [{ kind: 'debuff', status: { weak: 1, vuln: 1 } }, { kind: 'attack', dmg: 6 }, { kind: 'block', n: 6 }] },
  pirate:  { name: 'Salt Pirate', hp: [34, 42], icon: '🏴', hue: 0, moves: [{ kind: 'attack', dmg: 9 }, { kind: 'attack', dmg: 5, hits: 2 }, { kind: 'block', n: 9 }] },
  turtle:  { name: 'Old Reef Turtle', hp: [44, 54], icon: '🐢', hue: 130, moves: [{ kind: 'block', n: 12 }, { kind: 'attack', dmg: 10 }, { kind: 'buff', strength: 1 }] },
  witch:   { name: 'Tide Witch', hp: [30, 38], icon: '🔮', hue: 250, moves: [{ kind: 'attackDebuff', dmg: 6, status: { weak: 1 } }, { kind: 'buff', strength: 2 }, { kind: 'attack', dmg: 11 }] },
  serpent: { name: 'Mangrove Serpent', hp: [36, 44], icon: '🐍', hue: 90, moves: [{ kind: 'attack', dmg: 8 }, { kind: 'attack', dmg: 4, hits: 3 }, { kind: 'debuff', status: { vuln: 2 } }] },
  // Elites: bigger, meaner, drop a relic.
  captain: { name: 'ELITE · Captain Bara', hp: [78, 88], icon: '⚔', hue: 350, elite: true, moves: [{ kind: 'attack', dmg: 11 }, { kind: 'buff', strength: 2 }, { kind: 'attack', dmg: 7, hits: 2 }, { kind: 'block', n: 12 }] },
  golem:   { name: 'ELITE · Coral Golem', hp: [95, 110], icon: '🗿', hue: 170, elite: true, moves: [{ kind: 'block', n: 16 }, { kind: 'attack', dmg: 14 }, { kind: 'attack', dmg: 9, hits: 2 }] },
  // The boss at the top of the map; enrages below half HP.
  keeper:  { name: 'THE LAST LIGHTKEEPER', hp: [150, 150], icon: '🗼', hue: 40, boss: true, moves: [{ kind: 'attack', dmg: 12 }, { kind: 'debuff', status: { weak: 2, vuln: 1 } }, { kind: 'attack', dmg: 8, hits: 2 }, { kind: 'buff', strength: 2 }, { kind: 'attack', dmg: 17 }] },
};

export const ENCOUNTERS = {
  early: [['crab'], ['gull', 'gull'], ['acolyte'], ['jelly', 'crab'], ['gull', 'jelly']],
  mid: [['pirate'], ['turtle'], ['witch', 'gull'], ['serpent'], ['pirate', 'jelly'], ['acolyte', 'acolyte']],
  late: [['serpent', 'witch'], ['turtle', 'pirate'], ['witch', 'acolyte', 'gull'], ['pirate', 'pirate']],
  elite: [['captain'], ['golem']],
  boss: [['keeper']],
};

export const RELICS = {
  compass:  { name: 'Brass Compass', icon: '🧭', text: 'Draw 1 extra card on turn 1 of each fight.' },
  kettle:   { name: 'Ember Kettle', icon: '🫖', text: 'Start each fight with 1 extra Energy.' },
  shell:    { name: 'Turtle Shell', icon: '🐚', text: 'Start each fight with 8 Block.' },
  ledger:   { name: 'Harbour Ledger', icon: '📒', text: 'Gain 30% more gold from fights.' },
  whetRelic:{ name: 'Ancestor Whetstone', icon: '🪨', text: 'Start each fight with 1 Strength.' },
  vial:     { name: 'Dawn Vial', icon: '🧪', text: 'Heal 3 HP after each fight.' },
  anchor:   { name: 'Lucky Anchor', icon: '⚓', text: 'The first attack each fight deals +6 damage.' },
  mirror:   { name: 'Tide Mirror', icon: '🪞', text: 'Every 3rd card each turn draws 1 card.' },
  heart:    { name: 'Second Heart', icon: '❤', text: 'Gain +12 Max HP and heal 12.' },
  thorn:    { name: 'Mangrove Thorn', icon: '🌿', text: 'Attackers take 3 damage back.' },
  drum:     { name: 'War Drum', icon: '🥁', text: 'Elite and boss fights: +1 Energy on turn 1.' },
  pearl:    { name: 'Moon Pearl', icon: '🦪', text: 'Card rewards offer a 4th card.' },
};

export const POTIONS = {
  fire:    { name: 'Fire Flask', icon: '🧨', text: 'Deal 16 damage to an enemy.', target: 'enemy', dmg: 16 },
  block:   { name: 'Stone Draught', icon: '🧱', text: 'Gain 14 Block.', target: 'self', block: 14 },
  energy:  { name: 'Gale Tonic', icon: '🌪', text: 'Gain 2 Energy.', target: 'self', energy: 2 },
  heal:    { name: 'Dawn Cordial', icon: '🍶', text: 'Heal 12 HP.', target: 'self', heal: 12 },
  draw:    { name: 'Clarity Tea', icon: '🍵', text: 'Draw 3 cards.', target: 'self', draw: 3 },
};

export const EVENTS = [
  {
    id: 'shrine', title: 'Shrine of the Ninth Lantern', icon: '🏮',
    body: 'Nine lanterns burn on the rocks. The ninth is dark, and a brass bowl waits for an offering.',
    choices: [
      { label: 'Offer 40 gold — light the ninth lantern', hint: 'Gain a random relic', cost: 40, effect: 'relic' },
      { label: 'Pray quietly', hint: 'Heal 10 HP', effect: 'heal10' },
      { label: 'Take the bowl and run', hint: 'Gain 55 gold, lose 6 HP', effect: 'steal' },
    ],
  },
  {
    id: 'wreck', title: 'Wreck of the Sinar Pagi', icon: '🚢',
    body: 'A mail ship split on the reef. Crates bob in the shallows; something glints in the hold.',
    choices: [
      { label: 'Dive the hold', hint: 'Gain a rare card, lose 5 HP', effect: 'rareCard' },
      { label: 'Salvage the crates', hint: 'Gain 45 gold', effect: 'gold45' },
      { label: 'Rest on the warm deck', hint: 'Heal 14 HP', effect: 'heal14' },
    ],
  },
  {
    id: 'gambler', title: 'The Dice Gambler', icon: '🎲',
    body: 'An old sailor rattles bone dice. "One throw, keeper. The sea decides."',
    choices: [
      { label: 'Bet 30 gold', hint: '50%: win 80 gold · else lose the bet', cost: 30, effect: 'gamble' },
      { label: 'Trade a card for his charm', hint: 'Remove a random card, gain a relic', effect: 'trade' },
      { label: 'Walk on', hint: 'Nothing happens', effect: 'nothing' },
    ],
  },
  {
    id: 'forge', title: 'Volcano Forge', icon: '🌋',
    body: 'A smith works a forge fed by the island itself. "Your deck, keeper. I can make one card sing."',
    choices: [
      { label: 'Smith a random card', hint: 'Upgrade a random card', effect: 'smith' },
      { label: 'Buy a potion for 25 gold', hint: 'Gain a random potion', cost: 25, effect: 'potion' },
      { label: 'Warm your hands', hint: 'Heal 8 HP', effect: 'heal8' },
    ],
  },
];

export const NODE_META = {
  battle:   { icon: '⚔', label: 'Battle' },
  elite:    { icon: '☠', label: 'Elite' },
  event:    { icon: '?', label: 'Mystery' },
  shop:     { icon: '🪙', label: 'Shop' },
  rest:     { icon: '🔥', label: 'Rest' },
  treasure: { icon: '🎁', label: 'Treasure' },
  boss:     { icon: '🗼', label: 'THE LIGHTKEEPER' },
};

export const SHOP_PRICES = { common: 45, uncommon: 70, rare: 115, relic: 150, potion: 40, remove: 75 };
export const MAP_ROWS = 15;
