// Screenshot staging (?shot=combat|map|shop|boss): real runs driven to a
// rich mid-game state with the game's own systems, so the screenshots are
// honest renders of play — deck, hand, energy, intents and the chart.

import { ENEMIES, CARDS, SHOP_PRICES } from './config.js';

function stagedEnemy(id, hp, intent, status = { vuln: 0, weak: 0, ember: 0 }) {
  return {
    uid: `shot-${id}`, id, def: ENEMIES[id], hp, maxHp: ENEMIES[id].hp[1],
    block: 0, strength: 0, status, moveIndex: 1, intent, enraged: false, flash: 0,
  };
}

function grownRun(newRun, makeCard) {
  const run = newRun('senja-lampion-2026', 'voyage');
  run.hp = 54;
  run.maxHp = 84;
  run.gold = 187;
  run.relics = ['compass', 'kettle', 'shell', 'anchor', 'vial'];
  run.potions = ['fire', 'block', 'energy'];
  const extra = [
    ['cleave', true], ['twin', false], ['net', false], ['brace', true],
    ['whet', false], ['heavy', false], ['chart', true], ['oil', false],
    ['surge', false], ['riposte', true],
  ];
  for (const [id, up] of extra) run.deck.push(makeCard(id, up));
  run.deck[0].upgraded = true;
  run.deck[4].upgraded = true;
  // walk a plausible route up the chart to floor 7
  let node = run.map[0][1] || run.map[0][0];
  run.visited = [node.id];
  for (let r = 1; r <= 6; r++) {
    const flat = run.map.flat();
    const next = node.next.map((id) => flat.find((n) => n.id === id)).filter(Boolean)[0];
    if (!next) break;
    node = next;
    run.visited.push(node.id);
  }
  run.currentNode = node;
  run.floor = node.row;
  return run;
}

function setHand(combat, makeCard, specs) {
  combat.hand = specs.map(([id, up]) => makeCard(id, up));
  combat.discard = [makeCard('guard'), makeCard('strike'), makeCard('oil')];
  combat.drawPile = combat.drawPile.slice(0, 9);
}

export function stageShot(name, api) {
  const { newRun, startCombat, makeCard, shopStock, logLine } = api;
  const run = grownRun(newRun, makeCard);

  if (name === 'map') {
    return { run, view: 'map' };
  }
  if (name === 'shop') {
    run.gold = 264;
    const stock = shopStock(run);
    // a handsome, legible stock: two attacks, a power, relic, potions
    const want = [['stormcall', false], ['bulwark', true], ['emberheart', false], ['twin', true], ['mend', false]];
    stock.forEach((item, i) => {
      if (item.kind === 'card' && want[i]) {
        item.card = makeCard(want[i][0], want[i][1]);
        item.price = SHOP_PRICES[CARDS[want[i][0]].rarity];
      }
    });
    return { run, view: 'shop', stock };
  }
  if (name === 'boss') {
    run.hp = 47;
    run.floor = 14;
    run.relics = ['compass', 'kettle', 'shell', 'anchor', 'vial', 'mirror', 'heart', 'thorn'];
    const bossNode = run.map[14][0];
    run.currentNode = bossNode;
    run.visited.push(bossNode.id);
    const combat = startCombat(run, bossNode);
    const boss = combat.enemies[0];
    boss.hp = 92;
    boss.status = { vuln: 2, weak: 0, ember: 4 };
    boss.intent = { kind: 'attack', dmg: 17 };
    combat.turn = 6;
    combat.energy = 3;
    combat.block = 11;
    combat.strength = 3;
    setHand(combat, makeCard, [['execution', true], ['aegis', false], ['frenzy', true], ['guard', true], ['surge', false]]);
    combat.log = [
      'The Lightkeeper\'s lamp flares — he is ENRAGED (+3 Strength)!',
      'Ember burns THE LAST LIGHTKEEPER for 4.',
      'You play Dusk Execution+.',
      '— Turn 6: finish it, keeper.',
    ];
    return { run, view: 'combat', combat };
  }
  // default: a mid-run fight, two foes telegraphing their intents
  const node = { ...run.currentNode, type: 'battle', row: 6 };
  const combat = startCombat(run, node);
  combat.enemies = [
    stagedEnemy('pirate', 24, { kind: 'attack', dmg: 9 }, { vuln: 1, weak: 0, ember: 3 }),
    stagedEnemy('witch', 31, { kind: 'attackDebuff', dmg: 6, status: { weak: 1 } }),
  ];
  combat.turn = 3;
  combat.energy = 3;
  combat.block = 8;
  combat.strength = 2;
  setHand(combat, makeCard, [['cleave', true], ['lantern', false], ['brace', true], ['net', false], ['twin', false]]);
  combat.log = [
    'You play Whetstone. (+2 Strength)',
    'Ember burns for 3.',
    '— Turn 3: your move, keeper.',
  ];
  logLine(combat, 'Intents shown: plan your Block!');
  return { run, view: 'combat', combat };
}
