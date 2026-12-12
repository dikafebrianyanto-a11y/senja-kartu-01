// Combat engine: turns, energy, block, statuses (Vulnerable / Weak / Ember),
// enemy intent cycles and every relic hook. Pure state transitions —
// render.js paints the result and main.js routes the clicks.

import { ENEMIES, ENCOUNTERS, POTIONS } from './config.js';
import { cardDef, encounterTier } from './state.js';

export function startCombat(run, node) {
  const tier = encounterTier(run, node);
  const group = run.rng.pick(ENCOUNTERS[tier]);
  const enemies = group.map((id, i) => spawnEnemy(run, id, i));
  const combat = {
    run,
    node,
    tier,
    enemies,
    drawPile: run.rng.shuffle(run.deck),
    hand: [],
    discard: [],
    exhaustPile: [],
    energy: 3,
    maxEnergy: 3,
    block: 0,
    strength: 0,
    powers: { emberAura: 0, blockPerTurn: 0, drawPerTurn: 0 },
    turn: 0,
    cardsThisTurn: 0,
    firstAttackBonus: run.relics.includes('anchor') ? 6 : 0,
    log: [],
    floaters: [],
    over: false,
    won: false,
  };
  if (run.relics.includes('shell')) combat.block += 8;
  if (run.relics.includes('whetRelic')) combat.strength += 1;
  beginPlayerTurn(combat, true);
  return combat;
}

function spawnEnemy(run, id, index) {
  const def = ENEMIES[id];
  const hp = Math.round(run.rng.int(def.hp[0], def.hp[1]) * run.difficulty.enemyHp);
  return {
    uid: `${id}-${index}-${Math.floor(run.rng.next() * 1e6)}`,
    id,
    def,
    hp,
    maxHp: hp,
    block: 0,
    strength: 0,
    status: { vuln: 0, weak: 0, ember: 0 },
    dmgScale: run.difficulty.enemyDmg,
    moveIndex: run.rng.int(0, def.moves.length - 1),
    intent: null,
    enraged: false,
    flash: 0,
  };
}

export function aliveEnemies(combat) {
  return combat.enemies.filter((e) => e.hp > 0);
}

function chooseIntent(combat, enemy) {
  const move = enemy.def.moves[enemy.moveIndex % enemy.def.moves.length];
  enemy.moveIndex++;
  enemy.intent = { ...move };
  if (enemy.def.boss && !enemy.enraged && enemy.hp <= enemy.maxHp / 2) {
    enemy.enraged = true;
    enemy.strength += 3;
    pushLog(combat, 'The Lightkeeper\'s lamp flares — he is ENRAGED (+3 Strength)!');
  }
}

export function intentText(enemy) {
  const m = enemy.intent;
  if (!m) return '';
  if (m.kind === 'attack') return `⚔ ${attackDamage(enemy, m.dmg)}${m.hits > 1 ? `×${m.hits}` : ''}`;
  if (m.kind === 'attackDebuff') return `⚔ ${attackDamage(enemy, m.dmg)} + debuff`;
  if (m.kind === 'block') return `🛡 Block ${m.n}`;
  if (m.kind === 'buff') return `⬆ +${m.strength} Strength`;
  if (m.kind === 'debuff') return '☠ Debuff';
  return m.kind;
}

function attackDamage(enemy, base) {
  let dmg = Math.round(base * (enemy.dmgScale ?? 1)) + enemy.strength;
  if (enemy.status.weak > 0) dmg = Math.floor(dmg * 0.75);
  return Math.max(0, dmg);
}

function pushLog(combat, line) {
  combat.log.push(line);
  if (combat.log.length > 7) combat.log.shift();
}
export function logLine(combat, line) { pushLog(combat, line); }

function floater(combat, target, text, cls) {
  combat.floaters.push({ target, text, cls, id: Math.random().toString(36).slice(2) });
}

export function drawCards(combat, n) {
  for (let i = 0; i < n; i++) {
    if (!combat.drawPile.length) {
      if (!combat.discard.length) return;
      combat.drawPile = combat.run.rng.shuffle(combat.discard);
      combat.discard = [];
      pushLog(combat, 'Discard shuffled into the draw pile.');
    }
    if (combat.hand.length >= 10) return;
    combat.hand.push(combat.drawPile.pop());
  }
}

function beginPlayerTurn(combat, first = false) {
  combat.turn++;
  combat.cardsThisTurn = 0;
  combat.block = first ? combat.block : 0;
  combat.energy = combat.maxEnergy;
  if (first && combat.run.relics.includes('kettle')) combat.energy += 1;
  if (first && combat.run.relics.includes('drum') && (combat.tier === 'elite' || combat.tier === 'boss')) combat.energy += 1;
  if (combat.powers.blockPerTurn) combat.block += combat.powers.blockPerTurn;
  if (combat.powers.emberAura) {
    for (const e of aliveEnemies(combat)) applyStatus(combat, e, { ember: combat.powers.emberAura });
  }
  let draw = 5 + combat.powers.drawPerTurn;
  if (first && combat.run.relics.includes('compass')) draw += 1;
  drawCards(combat, draw);
  for (const e of aliveEnemies(combat)) chooseIntent(combat, e);
  pushLog(combat, `— Turn ${combat.turn}: your move, keeper.`);
}

function applyStatus(combat, enemy, status) {
  for (const [key, n] of Object.entries(status || {})) {
    enemy.status[key] = (enemy.status[key] || 0) + n;
    floater(combat, enemy.uid, `${key === 'ember' ? '🔥' : key === 'vuln' ? '💔' : '🌀'} ${n}`, 'status');
  }
}

export function damageEnemy(combat, enemy, base, { ignoreVuln = false } = {}) {
  let dmg = base;
  if (!ignoreVuln && enemy.status.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const dealt = dmg - blocked;
  enemy.hp -= dealt;
  enemy.flash = 1;
  combat.run.stats.damageDealt += dealt;
  floater(combat, enemy.uid, dealt > 0 ? `-${dealt}` : 'Blocked', dealt > 0 ? 'dmg' : 'blocked');
  if (enemy.hp <= 0) pushLog(combat, `${enemy.def.name} goes dark.`);
  checkCombatEnd(combat);
  return dealt;
}

function damagePlayer(combat, base, source) {
  const blocked = Math.min(combat.block, base);
  combat.block -= blocked;
  const dealt = base - blocked;
  combat.run.hp -= dealt;
  floater(combat, 'player', dealt > 0 ? `-${dealt}` : 'Blocked', dealt > 0 ? 'hurt' : 'blocked');
  if (dealt > 0 && source && combat.run.relics.includes('thorn') && source.hp > 0) {
    damageEnemy(combat, source, 3, { ignoreVuln: true });
  }
  if (combat.run.hp <= 0) {
    combat.run.hp = 0;
    combat.over = true;
    combat.won = false;
  }
  return dealt;
}

export function canPlay(combat, card) {
  return !combat.over && cardDef(card).cost <= combat.energy;
}

// Play a hand card. `target` is an enemy for target:'enemy' cards.
export function playCard(combat, card, target) {
  const def = cardDef(card);
  if (!canPlay(combat, card)) return false;
  const idx = combat.hand.indexOf(card);
  if (idx < 0) return false;
  combat.hand.splice(idx, 1);
  combat.energy -= def.cost;
  combat.cardsThisTurn++;
  combat.run.stats.cardsPlayed++;
  pushLog(combat, `You play ${def.name}${card.upgraded ? '+' : ''}.`);

  if (def.block) { combat.block += def.block; floater(combat, 'player', `🛡 +${def.block}`, 'block'); }
  if (def.heal) {
    combat.run.hp = Math.min(combat.run.maxHp, combat.run.hp + def.heal);
    floater(combat, 'player', `+${def.heal} HP`, 'heal');
  }
  if (def.energy) combat.energy += def.energy;
  if (def.strength) combat.strength += def.strength;
  if (def.blockPerTurn) combat.powers.blockPerTurn += def.blockPerTurn;
  if (def.drawPerTurn) combat.powers.drawPerTurn += def.drawPerTurn;
  if (def.selfStatus?.emberAura) combat.powers.emberAura += def.selfStatus.emberAura;

  const targets = def.target === 'all' ? aliveEnemies(combat)
    : def.target === 'enemy' && target ? [target] : [];
  for (const enemy of targets) {
    if (def.dmg) {
      const hits = def.hits || 1;
      for (let h = 0; h < hits && enemy.hp > 0; h++) {
        let base = def.dmg + combat.strength;
        if (def.bonusLow && enemy.hp <= enemy.maxHp / 2) base += def.bonusLow;
        if (combat.firstAttackBonus) { base += combat.firstAttackBonus; combat.firstAttackBonus = 0; }
        damageEnemy(combat, enemy, base);
      }
    }
    if (def.status && enemy.hp > 0) applyStatus(combat, enemy, def.status);
  }
  if (def.draw) drawCards(combat, def.draw);
  if (combat.run.relics.includes('mirror') && combat.cardsThisTurn % 3 === 0) drawCards(combat, 1);

  if (def.kind === 'power' || def.exhaust) combat.exhaustPile.push(card);
  else combat.discard.push(card);
  checkCombatEnd(combat);
  return true;
}

export function usePotion(combat, potionId, target) {
  const def = POTIONS[potionId];
  if (!def || combat.over) return false;
  pushLog(combat, `You quaff ${def.name}.`);
  if (def.dmg && target) damageEnemy(combat, target, def.dmg, { ignoreVuln: true });
  if (def.block) combat.block += def.block;
  if (def.energy) combat.energy += def.energy;
  if (def.heal) combat.run.hp = Math.min(combat.run.maxHp, combat.run.hp + def.heal);
  if (def.draw) drawCards(combat, def.draw);
  checkCombatEnd(combat);
  return true;
}

// End turn: hand discards, Ember burns, enemies act on their intents,
// statuses tick down, then a fresh hand is dealt.
export function endTurn(combat) {
  if (combat.over) return;
  combat.discard.push(...combat.hand);
  combat.hand = [];
  for (const enemy of aliveEnemies(combat)) {
    if (enemy.status.ember > 0) {
      pushLog(combat, `Ember burns ${enemy.def.name} for ${enemy.status.ember}.`);
      damageEnemy(combat, enemy, enemy.status.ember, { ignoreVuln: true });
      enemy.status.ember = Math.max(0, enemy.status.ember - 1);
    }
  }
  if (combat.over) return;
  for (const enemy of aliveEnemies(combat)) {
    enemy.block = 0;
    const m = enemy.intent;
    if (!m) continue;
    if (m.kind === 'attack' || m.kind === 'attackDebuff') {
      const hits = m.hits || 1;
      for (let h = 0; h < hits; h++) damagePlayer(combat, attackDamage(enemy, m.dmg), enemy);
      pushLog(combat, `${enemy.def.name} hits you.`);
      if (m.status) applyPlayerDebuff(combat, m.status);
    } else if (m.kind === 'block') {
      enemy.block += m.n;
      pushLog(combat, `${enemy.def.name} braces (+${m.n} Block).`);
    } else if (m.kind === 'buff') {
      enemy.strength += m.strength;
      pushLog(combat, `${enemy.def.name} gathers strength (+${m.strength}).`);
    } else if (m.kind === 'debuff') {
      applyPlayerDebuff(combat, m.status);
      pushLog(combat, `${enemy.def.name} curses your lantern.`);
    }
    if (combat.over) return;
    if (enemy.status.vuln > 0) enemy.status.vuln--;
    if (enemy.status.weak > 0) enemy.status.weak--;
  }
  beginPlayerTurn(combat);
}

function applyPlayerDebuff(combat, status) {
  // Player-side Weak/Vulnerable are tracked as a simple incoming-damage tax
  // and a strength sap, kept readable in the log.
  if (status?.weak) {
    combat.strength = Math.max(-3, combat.strength - 1);
    floater(combat, 'player', '🌀 Weak', 'status');
  }
  if (status?.vuln) {
    combat.block = Math.max(0, combat.block - 3);
    floater(combat, 'player', '💔 Exposed', 'status');
  }
}

function checkCombatEnd(combat) {
  if (combat.over) return;
  if (aliveEnemies(combat).length === 0) {
    combat.over = true;
    combat.won = true;
    combat.run.stats.fights++;
    if (combat.tier === 'elite') combat.run.stats.elites++;
    if (combat.run.relics.includes('vial')) {
      combat.run.hp = Math.min(combat.run.maxHp, combat.run.hp + 3);
    }
    pushLog(combat, 'The shore is quiet. You win the fight!');
  }
}
