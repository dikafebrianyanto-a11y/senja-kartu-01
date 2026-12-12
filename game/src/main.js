// Senja Kartu — screen flow and input. Title → island chart → fights,
// shops, rests and mysteries → the Last Lightkeeper. Mouse and keyboard:
// click a card (then an enemy), or press 1-9; E / Space ends the turn,
// D views the deck, Esc closes panels.

import { CARDS, RELICS, POTIONS, EVENTS, DIFFICULTIES, SHOP_PRICES, GAME_TITLE, GAME_SUBTITLE } from './config.js';
import { newRun, reachableNodes, rollCardRewards, rollRelic, gainRelic, rollPotion, shopStock, fightGold, runGrade, cardName, loadMeta, saveMeta, makeCard } from './state.js';
import { startCombat, playCard, endTurn, usePotion, canPlay, aliveEnemies, logLine } from './combat.js';
import { paintBackdrop, hudHtml, cardHtml, enemyHtml, heroHtml, mapHtml, fitStage } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';
import { randomSeedText } from './random.js';
import { stageShot } from './shots.js';

const screenEl = document.getElementById('screen');
const hudEl = document.getElementById('hud');
const overlayEl = document.getElementById('overlay');
const toastEl = document.getElementById('toast');

let run = null;
let combat = null;
let view = 'title';
let difficultyId = 'voyage';
let selectedCard = null;
let pendingPotion = null;
let reward = null;
let stock = null;
let currentEvent = null;
let eventResult = null;
let overlayMode = null; // {kind:'deck'|'pile'|'smith'|'remove', cards}
let toastTimer = 0;

function toast(text) {
  toastEl.textContent = text;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2400);
}

function setHud(extra = '') {
  const buttons = run && view !== 'title'
    ? `<button data-action="view-deck" title="View deck (D)">🂠 Deck</button>
       <button data-action="toggle-sound" title="Sound on/off">${isMuted() ? '🔇' : '🔊'}</button>`
    : `<button data-action="toggle-sound" title="Sound on/off">${isMuted() ? '🔇' : '🔊'}</button>`;
  hudEl.innerHTML = hudHtml(run, buttons + extra);
}

// ------------------------------------------------------------------ title
function showTitle() {
  view = 'title';
  run = null;
  combat = null;
  setHud();
  const meta = loadMeta();
  const diffCards = Object.values(DIFFICULTIES).map((d) => `
    <div class="panel diff-card ${difficultyId === d.id ? 'selected' : ''}" data-action="difficulty" data-id="${d.id}">
      <h3>${d.id === 'storm' ? '⛈' : '⛵'} ${d.name}</h3><p>${d.blurb}</p>
    </div>`).join('');
  screenEl.innerHTML = `
  <div class="center-col">
    <div>
      <h1 class="title">🏮 ${GAME_TITLE}</h1>
      <div class="subtitle">${GAME_SUBTITLE} — a roguelike deckbuilder</div>
    </div>
    <div class="hint" style="max-width:820px;font-size:17.5px;line-height:1.55">
      You are <b>Nara, the last lantern keeper</b>. Sail a branching chart of 15 islands, build a deck
      from card rewards, spend gold in harbour shops, rest and smith at campfires, gather relics —
      and relight the great lamp by defeating <b>the Last Lightkeeper</b> at the top of the chart.
    </div>
    <div class="row">${diffCards}</div>
    <button class="btn big" data-action="start">⛵ Set Sail — Start Run</button>
    <div class="hint">
      🖱 Click a card, then an enemy · <kbd>1</kbd>–<kbd>9</kbd> play cards · <kbd>E</kbd> end turn · <kbd>D</kbd> deck
      ${meta.bestGrade ? ` · Best grade so far: <b>${meta.bestGrade}</b> (${meta.wins || 0} wins / ${meta.runs || 0} runs)` : ''}
    </div>
  </div>`;
}

// -------------------------------------------------------------------- map
function showMap() {
  view = 'map';
  combat = null;
  selectedCard = null;
  setHud();
  const reachable = reachableNodes(run).map((n) => n.id);
  screenEl.innerHTML = mapHtml(run, reachable);
}

function enterNode(node) {
  run.currentNode = node;
  run.floor = node.row;
  if (!run.visited.includes(node.id)) run.visited.push(node.id);
  sfx.select();
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    combat = startCombat(run, node);
    if (node.type === 'boss') sfx.boss();
    showCombat();
  } else if (node.type === 'shop') {
    stock = shopStock(run);
    showShop();
  } else if (node.type === 'rest') {
    showRest();
  } else if (node.type === 'event') {
    currentEvent = run.rng.pick(EVENTS);
    eventResult = null;
    showEvent();
  } else if (node.type === 'treasure') {
    const relicId = rollRelic(run);
    const gold = run.rng.int(35, 60);
    run.gold += gold;
    run.stats.goldEarned += gold;
    gainRelic(run, relicId);
    sfx.reward();
    showTreasure(relicId, gold);
  }
}

// ----------------------------------------------------------------- combat
function showCombat() {
  view = 'combat';
  setHud();
  const targetable = Boolean(selectedCard && needsTarget(selectedCard)) || pendingPotion !== null;
  const foes = combat.enemies.map((e) => enemyHtml(e, targetable)).join('');
  const hand = combat.hand.map((card, i) => {
    const mid = (combat.hand.length - 1) / 2;
    const rot = (i - mid) * 3.2;
    const lift = Math.abs(i - mid) * 7;
    return `<div style="transform:rotate(${rot}deg) translateY(${lift}px)">${cardHtml(card, {
      key: String(i + 1), action: 'card', playable: canPlay(combat, card),
      cls: selectedCard === card ? 'selected' : '',
    })}</div>`;
  }).join('');
  const banner = combat.node.type === 'boss'
    ? '🗼 THE LAST LIGHTKEEPER — relight the great lamp!'
    : combat.node.type === 'elite'
      ? `☠ ELITE FIGHT · Floor ${combat.node.row + 1} · Turn ${combat.turn}`
      : `⚔ Floor ${combat.node.row + 1} · Turn ${combat.turn} · ${selectedCard ? 'Choose a target…' : 'Play cards, then end your turn'}`;
  screenEl.innerHTML = `
  <div class="combat">
    <div class="turn-banner">${banner}</div>
    <div class="foes">${foes}</div>
    ${heroHtml(run, combat)}
    <div class="panel log-box">${combat.log.map((l) => `<div>${l}</div>`).join('')}</div>
    <div class="hand-zone">
      <div class="energy-orb" title="Energy: spend it on cards, refills each turn">
        <div class="num">${combat.energy}/${combat.maxEnergy}</div><div class="lbl">ENERGY</div>
      </div>
      <div class="pile draw" data-action="pile" data-id="draw" title="Draw pile — click to view">
        <span class="count">${combat.drawPile.length}</span>🂠 DRAW<br>PILE
      </div>
      <div class="hand">${hand || '<div class="hint" style="padding-bottom:90px">Hand empty — end your turn.</div>'}</div>
      <div class="pile discard" data-action="pile" data-id="discard" title="Discard pile — click to view">
        <span class="count">${combat.discard.length}</span>🗑 DISCARD<br>PILE
      </div>
      <button class="btn end-turn" data-action="end-turn">End Turn ⏭<br><small style="font-size:13px">key E</small></button>
    </div>
  </div>`;
  paintFloaters();
  for (const e of combat.enemies) e.flash = 0;
}

function paintFloaters() {
  for (const f of combat.floaters) {
    const anchor = f.target === 'player'
      ? document.getElementById('hero-box')
      : screenEl.querySelector(`.enemy[data-uid="${f.target}"] .enemy-art`);
    if (!anchor) continue;
    const stage = document.getElementById('stage').getBoundingClientRect();
    const scale = stage.width / 1280;
    const r = anchor.getBoundingClientRect();
    const el = document.createElement('div');
    el.className = `floater ${f.cls}`;
    el.textContent = f.text;
    el.style.left = `${(r.left - stage.left) / scale + r.width / scale / 2 - 24 + (Math.random() * 36 - 18)}px`;
    el.style.top = `${(r.top - stage.top) / scale + 26}px`;
    document.getElementById('stage').appendChild(el);
    setTimeout(() => el.remove(), 1200);
  }
  combat.floaters = [];
}

function needsTarget(card) {
  return CARDS[card.id].target === 'enemy';
}

function tryPlayCard(card, target = null) {
  if (!canPlay(combat, card)) { toast('Not enough Energy!'); return; }
  if (needsTarget(card) && !target) {
    selectedCard = selectedCard === card ? null : card;
    sfx.select();
    showCombat();
    return;
  }
  selectedCard = null;
  const wasAttack = CARDS[card.id].kind === 'attack';
  if (playCard(combat, card, target)) {
    if (wasAttack) sfx.hit(); else sfx.card();
    afterCombatAction();
  }
}

function afterCombatAction() {
  if (combat.over) {
    if (combat.won) {
      sfx.reward();
      showCombat();
      setTimeout(showReward, 650);
    } else {
      sfx.death();
      showCombat();
      setTimeout(() => showEnd(false), 800);
    }
    return;
  }
  showCombat();
}

// ----------------------------------------------------------------- reward
function showReward() {
  view = 'reward';
  const tier = combat.tier;
  const gold = fightGold(run, tier);
  run.gold += gold;
  run.stats.goldEarned += gold;
  const offerCount = run.relics.includes('pearl') ? 4 : 3;
  const offers = tier === 'boss' ? [] : rollCardRewards(run, offerCount);
  const relicId = tier === 'elite' ? rollRelic(run) : null;
  if (relicId) gainRelic(run, relicId);
  const potionId = run.potions.length < 3 && run.rng.chance(0.4) ? rollPotion(run) : null;
  if (potionId) run.potions.push(potionId);
  reward = { gold, offers, relicId, potionId, boss: tier === 'boss' };
  setHud();
  if (reward.boss) { showEnd(true); return; }
  screenEl.innerHTML = `
  <div class="center-col">
    <div class="panel sheet">
      <h2>🏆 Victory on Floor ${combat.node.row + 1}!</h2>
      <div class="sub">
        Salvage: <b style="color:#ffd98a">🪙 +${gold} gold</b>
        ${relicId ? ` · Elite relic: <b>${RELICS[relicId].icon} ${RELICS[relicId].name}</b> — ${RELICS[relicId].text}` : ''}
        ${potionId ? ` · Potion: <b>${POTIONS[potionId].icon} ${POTIONS[potionId].name}</b>` : ''}
        <br>Add <b>one card</b> to your deck (${run.deck.length} cards) — or skip to keep it lean.
      </div>
      <div class="offer-row">${offers.map((c) => cardHtml(c, { cls: 'offer static', action: 'reward-card' })).join('')}</div>
      <div style="margin-top:20px"><button class="btn ghost" data-action="reward-skip">Skip — keep the deck lean</button></div>
    </div>
  </div>`;
}

// ------------------------------------------------------------------- shop
function showShop() {
  view = 'shop';
  setHud();
  const items = stock.map((item, i) => {
    let body = '';
    if (item.kind === 'card') body = cardHtml(item.card, { cls: 'static mini-card', action: item.sold ? '' : 'buy' });
    if (item.kind === 'relic') body = `<div class="goods" ${item.sold ? '' : `data-action="buy" data-uid="item-${i}"`}><div class="gname">${RELICS[item.relic].name}</div><div class="gicon">${RELICS[item.relic].icon}</div><div class="gtext">${RELICS[item.relic].text}</div></div>`;
    if (item.kind === 'potion') body = `<div class="goods" ${item.sold ? '' : `data-action="buy" data-uid="item-${i}"`}><div class="gname">${POTIONS[item.potion].name}</div><div class="gicon">${POTIONS[item.potion].icon}</div><div class="gtext">${POTIONS[item.potion].text}</div></div>`;
    if (item.kind === 'card') body = body.replace('data-uid="', `data-item="${i}" data-uid="`);
    return `<div class="shop-item ${item.sold ? 'sold' : ''}">${body}<div class="price">${item.sold ? 'SOLD' : `🪙 ${item.price}`}</div></div>`;
  }).join('');
  screenEl.innerHTML = `
  <div class="center-col">
    <div class="panel sheet">
      <h2>🪙 Harbour Shop</h2>
      <div class="sub">"Cards, relics, tonics, keeper. You hold <b style="color:#ffd98a">🪙 ${run.gold} gold</b> and a deck of ${run.deck.length}."</div>
      <div class="shop-grid">${items}</div>
      <div class="row" style="margin-top:18px">
        <button class="btn" data-action="shop-remove" ${run.gold < SHOP_PRICES.remove ? 'disabled' : ''}>✂ Remove a card — 🪙 ${SHOP_PRICES.remove}</button>
        <button class="btn big" data-action="leave">⛵ Sail On</button>
      </div>
    </div>
  </div>`;
}

function buyItem(index) {
  const item = stock[index];
  if (!item || item.sold) return;
  if (run.gold < item.price) { toast('Not enough gold!'); return; }
  if (item.kind === 'potion' && run.potions.length >= 3) { toast('Potion belt full (3)!'); return; }
  run.gold -= item.price;
  item.sold = true;
  if (item.kind === 'card') { run.deck.push(item.card); toast(`Added ${cardName(item.card)} to your deck.`); }
  if (item.kind === 'relic') { gainRelic(run, item.relic); toast(`Relic gained: ${RELICS[item.relic].name}`); }
  if (item.kind === 'potion') { run.potions.push(item.potion); toast(`Potion gained: ${POTIONS[item.potion].name}`); }
  sfx.coin();
  showShop();
}

// ------------------------------------------------------------- rest/event
function showRest() {
  view = 'rest';
  setHud();
  const heal = Math.floor(run.maxHp * 0.3);
  screenEl.innerHTML = `
  <div class="center-col">
    <div class="event-icon">🔥</div>
    <div class="panel sheet" style="width:760px">
      <h2>Campfire Rest</h2>
      <div class="sub">Driftwood crackles. The next islands wait beyond the firelight. HP ${run.hp}/${run.maxHp}.</div>
      <div class="choice-list">
        <button class="choice" data-action="rest-heal">😴 Rest — heal ${heal} HP<span class="chint">30% of max HP</span></button>
        <button class="choice" data-action="rest-smith">🔨 Smith — upgrade a card<span class="chint">Pick a card from your deck; it gains its + form forever</span></button>
      </div>
    </div>
  </div>`;
}

function showEvent() {
  view = 'event';
  setHud();
  const ev = currentEvent;
  const body = eventResult
    ? `<div class="sub" style="font-size:20px">${eventResult}</div>
       <button class="btn big" data-action="leave">⛵ Sail On</button>`
    : `<div class="sub">${ev.body}</div>
       <div class="choice-list">${ev.choices.map((c, i) => `
         <button class="choice" data-action="event-choice" data-id="${i}" ${c.cost && run.gold < c.cost ? 'disabled' : ''}>
           ${c.label}<span class="chint">${c.hint}${c.cost && run.gold < c.cost ? ' — not enough gold' : ''}</span>
         </button>`).join('')}</div>`;
  screenEl.innerHTML = `
  <div class="center-col">
    <div class="event-icon">${ev.icon}</div>
    <div class="panel sheet" style="width:820px"><h2>${ev.title}</h2>${body}</div>
  </div>`;
}

function resolveEvent(choice) {
  if (choice.cost) run.gold -= choice.cost;
  const fx = choice.effect;
  if (fx === 'relic' || fx === 'trade') {
    if (fx === 'trade' && run.deck.length > 5) {
      const removed = run.deck.splice(run.rng.int(0, run.deck.length - 1), 1)[0];
      const id = rollRelic(run); gainRelic(run, id);
      eventResult = `You hand over ${cardName(removed)}. The charm is yours: ${id ? `${RELICS[id].icon} ${RELICS[id].name} — ${RELICS[id].text}` : 'a warm feeling'}.`;
    } else {
      const id = rollRelic(run); gainRelic(run, id);
      eventResult = id ? `The ninth lantern blooms with light. Relic gained: ${RELICS[id].icon} <b>${RELICS[id].name}</b> — ${RELICS[id].text}` : 'The lanterns glow warmly. You feel complete.';
    }
  } else if (fx === 'steal') {
    run.gold += 55; run.hp = Math.max(1, run.hp - 6);
    eventResult = 'You sprint down the rocks, bowl clanking: 🪙 +55 gold, but a fall costs 6 HP.';
  } else if (fx === 'rareCard') {
    const rares = Object.keys(CARDS).filter((id) => CARDS[id].rarity === 'rare');
    const card = makeCard(run.rng.pick(rares));
    run.deck.push(card); run.hp = Math.max(1, run.hp - 5);
    eventResult = `In the hold: a waterlogged chart-case holding <b>${cardName(card)}</b>, added to your deck. The dive costs 5 HP.`;
  } else if (fx === 'gold45') {
    run.gold += 45; eventResult = 'Tea, lamp oil and coin: 🪙 +45 gold of salvage.';
  } else if (fx === 'gamble') {
    if (run.rng.chance(0.5)) { run.gold += 80; eventResult = '🎲 Sixes! The old sailor laughs and pays 🪙 80 gold.'; }
    else eventResult = '🎲 Snake eyes. "The sea provides, keeper. Just not today." Your bet is gone.';
  } else if (fx === 'smith') {
    const plain = run.deck.filter((c) => !c.upgraded);
    if (plain.length) { const c = run.rng.pick(plain); c.upgraded = true; eventResult = `Sparks fly — <b>${cardName(c)}</b> now sings. Card upgraded!`; }
    else eventResult = 'Every card already sings. The smith nods with respect.';
  } else if (fx === 'potion') {
    if (run.potions.length < 3) { const p = rollPotion(run); run.potions.push(p); eventResult = `A stoppered flask: ${POTIONS[p].icon} <b>${POTIONS[p].name}</b> — ${POTIONS[p].text}`; }
    else { run.gold += 25; eventResult = 'Your belt is full; the smith refunds your 25 gold.'; }
  } else if (fx.startsWith('heal')) {
    const n = Number(fx.slice(4));
    run.hp = Math.min(run.maxHp, run.hp + n);
    eventResult = `You breathe in the salt and dusk. ❤ Healed ${n} HP (now ${run.hp}/${run.maxHp}).`;
  } else {
    eventResult = 'You sail on, lanterns swaying. The chart unrolls ahead.';
  }
  sfx.reward();
  showEvent();
}

function showTreasure(relicId, gold) {
  view = 'treasure';
  setHud();
  screenEl.innerHTML = `
  <div class="center-col">
    <div class="event-icon">🎁</div>
    <div class="panel sheet" style="width:760px">
      <h2>Treasure Island</h2>
      <div class="sub">A cedar chest under a banyan root: 🪙 <b>+${gold} gold</b>
      ${relicId ? `<br>and ${RELICS[relicId].icon} <b>${RELICS[relicId].name}</b> — ${RELICS[relicId].text}` : ''}</div>
      <button class="btn big" data-action="leave">⛵ Sail On</button>
    </div>
  </div>`;
}

// -------------------------------------------------------------------- end
function showEnd(won) {
  view = 'end';
  run.won = won;
  run.over = true;
  const grade = runGrade(run);
  const meta = loadMeta();
  meta.runs = (meta.runs || 0) + 1;
  if (won) meta.wins = (meta.wins || 0) + 1;
  if (!meta.bestScore || grade.score > meta.bestScore) { meta.bestScore = grade.score; meta.bestGrade = grade.letter; }
  saveMeta(meta);
  setHud();
  screenEl.innerHTML = `
  <div class="center-col">
    <div class="panel sheet" style="width:860px">
      <h2>${won ? '🌅 THE GREAT LAMP BURNS AGAIN' : '🌑 THE LANTERN GOES DARK'}</h2>
      <div class="sub">${won
        ? 'The Last Lightkeeper bows and steps aside. Dawn breaks over a lit archipelago — every island a small, brave star.'
        : `Your light fails on floor ${run.floor + 1}. The sea keeps your chart… this time. Seed <b>${run.seed}</b> can be sailed again.`}</div>
      <div class="row" style="align-items:flex-start;gap:44px">
        <div><div class="grade">${grade.letter}</div><div class="hint">RUN GRADE · ${grade.score} pts</div></div>
        <div class="stats-table" style="text-align:left">
          Floors charted <b>${run.floor + 1}/15</b> · Fights won <b>${run.stats.fights}</b><br>
          Elites felled <b>${run.stats.elites}</b> · Cards played <b>${run.stats.cardsPlayed}</b><br>
          Damage dealt <b>${run.stats.damageDealt}</b> · Gold earned <b>🪙 ${run.stats.goldEarned}</b><br>
          Final deck <b>${run.deck.length} cards</b> (${run.deck.filter((c) => c.upgraded).length} upgraded)<br>
          Relics <b>${run.relics.map((id) => RELICS[id].icon).join(' ')}</b> · ${run.difficulty.name}
        </div>
      </div>
      <div class="row" style="margin-top:20px">
        <button class="btn big" data-action="start">⛵ New Run</button>
        <button class="btn ghost big" data-action="title">Title</button>
      </div>
    </div>
  </div>`;
}

// ---------------------------------------------------------------- overlay
function openOverlay(mode) {
  overlayMode = mode;
  const titles = {
    deck: `🂠 Your Deck — ${run.deck.length} cards`,
    draw: `🂠 Draw Pile — ${mode.cards.length} cards`,
    discard: `🗑 Discard Pile — ${mode.cards.length} cards`,
    smith: '🔨 Smith — choose a card to upgrade',
    remove: `✂ Remove — choose a card to cut (🪙 ${SHOP_PRICES.remove})`,
  };
  const sorted = [...mode.cards].sort((a, b) => cardName(a).localeCompare(cardName(b)));
  overlayEl.innerHTML = `
  <div class="panel sheet" style="width:1120px">
    <h2>${titles[mode.kind]}</h2>
    <div class="deck-grid">${sorted.map((c) => cardHtml(c, {
      cls: 'static', action: (mode.kind === 'smith' && !c.upgraded) || mode.kind === 'remove' ? 'overlay-card' : '',
      playable: mode.kind !== 'smith' || !c.upgraded,
    })).join('') || '<div class="hint">Empty.</div>'}</div>
    <button class="btn" data-action="close-overlay" style="margin-top:14px">Close (Esc)</button>
  </div>`;
  overlayEl.classList.add('open');
}
function closeOverlay() {
  overlayMode = null;
  overlayEl.classList.remove('open');
  overlayEl.innerHTML = '';
}

// ------------------------------------------------------------------ input
function onAction(action, el) {
  if (action === 'toggle-sound') { setMuted(!isMuted()); setHud(); return; }
  if (action === 'difficulty') { difficultyId = el.dataset.id; sfx.select(); showTitle(); return; }
  if (action === 'title') { showTitle(); return; }
  if (action === 'start') {
    run = newRun(randomSeedText(), difficultyId);
    sfx.reward();
    toast(`Seed ${run.seed} — good sailing, keeper!`);
    showMap();
    return;
  }
  if (!run) return;
  if (action === 'view-deck') openOverlay({ kind: 'deck', cards: run.deck });
  if (action === 'close-overlay') closeOverlay();
  if (action === 'node' && view === 'map') {
    const node = run.map.flat().find((n) => n.id === el.dataset.id);
    if (node && reachableNodes(run).includes(node)) enterNode(node);
    else toast('That island is not on your route — pick a glowing one.');
  }
  if (action === 'leave') showMap();
  if (action === 'card' && view === 'combat') {
    const card = combat.hand.find((c) => c.uid === Number(el.dataset.uid));
    if (card) tryPlayCard(card);
  }
  if (action === 'enemy' && view === 'combat') {
    const enemy = combat.enemies.find((e) => e.uid === el.dataset.uid && e.hp > 0);
    if (!enemy) return;
    if (pendingPotion !== null) {
      const id = run.potions[pendingPotion];
      run.potions.splice(pendingPotion, 1);
      pendingPotion = null;
      usePotion(combat, id, enemy);
      sfx.hit();
      afterCombatAction();
    } else if (selectedCard) {
      tryPlayCard(selectedCard, enemy);
    } else {
      toast(`${enemy.def.name}: intent ${enemy.intent ? 'shown above it' : ''} — pick a card first.`);
    }
  }
  if (action === 'potion' && view === 'combat') {
    const index = Number(el.dataset.index);
    const id = run.potions[index];
    if (!id) return;
    if (POTIONS[id].target === 'enemy') {
      pendingPotion = pendingPotion === index ? null : index;
      selectedCard = null;
      toast(`Choose a target for ${POTIONS[id].name}.`);
      showCombat();
    } else {
      run.potions.splice(index, 1);
      usePotion(combat, id, null);
      sfx.heal();
      afterCombatAction();
    }
  }
  if (action === 'end-turn' && view === 'combat' && !combat.over) {
    selectedCard = null;
    pendingPotion = null;
    sfx.turn();
    endTurn(combat);
    if (combat.over && !combat.won) { sfx.death(); showCombat(); setTimeout(() => showEnd(false), 800); }
    else if (combat.over) afterCombatAction();
    else showCombat();
  }
  if (action === 'pile' && view === 'combat') {
    openOverlay({ kind: el.dataset.id, cards: el.dataset.id === 'draw' ? combat.drawPile : combat.discard });
  }
  if (action === 'reward-card' && view === 'reward') {
    const card = reward.offers.find((c) => c.uid === Number(el.dataset.uid));
    if (card) { run.deck.push(card); toast(`${cardName(card)} joins your deck (${run.deck.length} cards).`); sfx.coin(); }
    showMap();
  }
  if (action === 'reward-skip') showMap();
  if (action === 'buy' && view === 'shop') {
    const index = el.dataset.item !== undefined ? Number(el.dataset.item) : Number(String(el.dataset.uid).replace('item-', ''));
    buyItem(index);
  }
  if (action === 'shop-remove' && view === 'shop') openOverlay({ kind: 'remove', cards: run.deck });
  if (action === 'rest-heal' && view === 'rest') {
    const heal = Math.floor(run.maxHp * 0.3);
    run.hp = Math.min(run.maxHp, run.hp + heal);
    run.stats.rests++;
    sfx.heal();
    toast(`Rested: +${heal} HP.`);
    showMap();
  }
  if (action === 'rest-smith' && view === 'rest') openOverlay({ kind: 'smith', cards: run.deck });
  if (action === 'event-choice' && view === 'event' && !eventResult) {
    resolveEvent(currentEvent.choices[Number(el.dataset.id)]);
  }
  if (action === 'overlay-card' && overlayMode) {
    const card = run.deck.find((c) => c.uid === Number(el.dataset.uid));
    if (!card) return;
    if (overlayMode.kind === 'smith') {
      card.upgraded = true;
      run.stats.rests++;
      sfx.reward();
      toast(`${cardName(card)} smithied at the campfire!`);
      closeOverlay();
      showMap();
    } else if (overlayMode.kind === 'remove') {
      if (run.gold < SHOP_PRICES.remove) { toast('Not enough gold!'); return; }
      run.gold -= SHOP_PRICES.remove;
      run.deck = run.deck.filter((c) => c !== card);
      sfx.coin();
      toast(`Cut ${cardName(card)} from your deck.`);
      closeOverlay();
      showShop();
    }
  }
}

document.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (el) onAction(el.dataset.action, el);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') { closeOverlay(); selectedCard = null; pendingPotion = null; if (view === 'combat') showCombat(); return; }
  if ((event.key === 'd' || event.key === 'D') && run) { openOverlay({ kind: 'deck', cards: run.deck }); return; }
  if (view !== 'combat' || !combat || overlayMode) return;
  if (event.key === 'e' || event.key === 'E' || event.key === ' ') {
    event.preventDefault();
    onAction('end-turn', document.body);
    return;
  }
  const n = Number(event.key);
  if (n >= 1 && n <= combat.hand.length) {
    const card = combat.hand[n - 1];
    if (selectedCard && needsTarget(selectedCard)) return;
    if (needsTarget(card)) {
      const foes = aliveEnemies(combat);
      if (foes.length === 1) tryPlayCard(card, foes[0]);
      else tryPlayCard(card);
    } else tryPlayCard(card);
  }
});

// ------------------------------------------------------------------- boot
paintBackdrop();
fitStage();
window.addEventListener('resize', fitStage);

const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  const staged = stageShot(shot, { newRun, startCombat, makeCard, shopStock, logLine });
  run = staged.run;
  combat = staged.combat || null;
  stock = staged.stock || null;
  if (staged.view === 'combat') showCombat();
  else if (staged.view === 'map') showMap();
  else if (staged.view === 'shop') showShop();
  else showTitle();
} else {
  showTitle();
}
