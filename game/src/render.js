// Painting: HUD, cards, enemies with intents, the island chart and the
// backdrop. Everything is DOM so cards stay legible at screenshot size.

import { CARDS, RELICS, POTIONS, NODE_META } from './config.js';
import { cardDef } from './state.js';
import { intentText } from './combat.js';

export function paintBackdrop() {
  const host = document.getElementById('islands');
  let stars = '';
  for (let i = 0; i < 90; i++) {
    const x = (i * 137.5) % 1280;
    const y = (i * 61.3) % 330;
    const s = 1 + (i % 3);
    stars += `<span class="star" style="left:${x}px;top:${y}px;width:${s}px;height:${s}px;animation-delay:${(i % 7) * 0.4}s"></span>`;
  }
  let lanterns = '';
  const spots = [[90, 470], [210, 520], [1080, 500], [1180, 452], [640, 545], [420, 560], [880, 558]];
  for (const [x, y] of spots) lanterns += `<span class="lantern-dot" style="left:${x}px;top:${y}px"></span>`;
  host.innerHTML = `
    <svg viewBox="0 0 1280 720" preserveAspectRatio="none" aria-hidden="true">
      <circle cx="640" cy="452" r="66" fill="#ffb35c" opacity="0.9"/>
      <circle cx="640" cy="452" r="96" fill="#ff9a4e" opacity="0.28"/>
      <path d="M0 720 L0 560 Q140 500 300 548 Q430 586 560 560 L560 720 Z" fill="#1d1038" opacity="0.92"/>
      <path d="M1280 720 L1280 545 Q1140 492 990 540 Q850 582 720 556 L720 720 Z" fill="#170c30" opacity="0.95"/>
      <path d="M70 552 l14 -64 12 64 Z M118 556 l10 -44 10 44 Z" fill="#120826"/>
      <path d="M1150 540 l16 -78 14 78 Z M1206 548 l11 -50 11 50 Z" fill="#0e0620"/>
      <rect x="1146" y="452" width="30" height="16" rx="4" fill="#ffca7a"/>
      <path d="M300 640 q60 -26 130 0 q-64 14 -130 0Z" fill="#0d1c30"/>
      <path d="M362 640 l0 -52 l34 40 Z" fill="#f3e2c2" opacity="0.92"/>
    </svg>${stars}${lanterns}`;
}

export function hudHtml(run, extra = '') {
  if (!run) return `<span class="brand">🏮 SENJA KARTU</span><span class="spacer"></span>${extra}`;
  const relics = run.relics.map((id) => `<span title="${RELICS[id].name}: ${RELICS[id].text}">${RELICS[id].icon}</span>`).join(' ');
  return `
    <span class="brand">🏮 SENJA KARTU</span>
    <span class="pill">❤ ${run.hp}/${run.maxHp}</span>
    <span class="pill">🪙 ${run.gold} gold</span>
    <span class="pill">🂠 Deck ${run.deck.length}</span>
    <span class="pill">🗺 Floor ${Math.min(15, run.floor + 1)}/15</span>
    <span class="pill" title="Relics">${relics}</span>
    <span class="spacer"></span>${extra}`;
}

export function cardHtml(card, { cls = '', key = '', action = '', playable = true } = {}) {
  const def = cardDef(card);
  const base = CARDS[card.id];
  return `
  <div class="card ${def.kind} ${cls} ${playable ? '' : 'unplayable'}" ${action ? `data-action="${action}" data-uid="${card.uid}"` : ''} title="${def.name}: ${def.text}">
    <div class="cost">${def.cost}</div>
    ${key ? `<div class="key">${key}</div>` : ''}
    <div class="cname">${def.name}${card.upgraded ? '+' : ''}</div>
    <div class="cart">${def.icon}</div>
    <div class="ckind">${def.kind}${def.exhaust ? ' · exhaust' : ''}</div>
    <div class="ctext">${def.text}</div>
    <div class="rarity">${base.rarity}</div>
  </div>`;
}

export function enemyHtml(enemy, targetable) {
  const pct = Math.max(0, Math.round((enemy.hp / enemy.maxHp) * 100));
  const intent = enemy.intent;
  const calm = intent && intent.kind !== 'attack' && intent.kind !== 'attackDebuff';
  const chips = [];
  if (enemy.block > 0) chips.push(`<span class="status-chip">🛡 ${enemy.block}</span>`);
  if (enemy.strength > 0) chips.push(`<span class="status-chip">💪 +${enemy.strength}</span>`);
  if (enemy.status.vuln > 0) chips.push(`<span class="status-chip">💔 Vuln ${enemy.status.vuln}</span>`);
  if (enemy.status.weak > 0) chips.push(`<span class="status-chip">🌀 Weak ${enemy.status.weak}</span>`);
  if (enemy.status.ember > 0) chips.push(`<span class="status-chip">🔥 Ember ${enemy.status.ember}</span>`);
  return `
  <div class="enemy ${enemy.hp <= 0 ? 'dead' : ''} ${targetable && enemy.hp > 0 ? 'targetable' : ''} ${enemy.flash ? 'flash' : ''}" data-action="enemy" data-uid="${enemy.uid}">
    ${enemy.hp > 0 ? `<div class="intent ${calm ? 'calm' : ''}" title="Enemy intent: what it will do on its turn">${intentText(enemy)}</div>` : '<div class="intent calm">💀 fallen</div>'}
    <div class="enemy-art" style="background:radial-gradient(circle at 50% 30%, hsl(${enemy.def.hue} 65% 52%), hsl(${enemy.def.hue} 70% 22%) 78%)">${enemy.def.icon}</div>
    <div class="enemy-name">${enemy.def.name}</div>
    <div class="hpbar"><div class="fill" style="width:${pct}%"></div><div class="hptext">${Math.max(0, enemy.hp)} / ${enemy.maxHp} HP</div></div>
    <div class="status-row">${chips.join('')}</div>
  </div>`;
}

export function heroHtml(run, combat) {
  const pct = Math.max(0, Math.round((run.hp / run.maxHp) * 100));
  const relics = run.relics.map((id) => `<div class="relic" title="${RELICS[id].name}: ${RELICS[id].text}">${RELICS[id].icon}</div>`).join('');
  const potions = [0, 1, 2].map((i) => {
    const id = run.potions[i];
    return id
      ? `<button class="potion" data-action="potion" data-index="${i}" title="${POTIONS[id].name}: ${POTIONS[id].text}">${POTIONS[id].icon}</button>`
      : '<div class="potion empty">·</div>';
  }).join('');
  return `
  <div class="panel hero-box" id="hero-box">
    <div class="hero-art">🧕</div>
    <div class="hero-name">NARA, LANTERN KEEPER</div>
    <div class="hero-sub">last keeper of the dusk archipelago</div>
    <div class="hpbar"><div class="fill" style="width:${pct}%"></div><div class="hptext">❤ ${run.hp} / ${run.maxHp}</div></div>
    <div class="hero-stats">
      ${combat && combat.block > 0 ? `<span class="status-chip">🛡 Block ${combat.block}</span>` : ''}
      ${combat && combat.strength !== 0 ? `<span class="status-chip">💪 Str ${combat.strength}</span>` : ''}
      <span class="status-chip">🪙 ${run.gold}</span>
    </div>
    <div class="relic-row">${relics}</div>
    <div class="potion-row">${potions}</div>
  </div>`;
}

export function mapHtml(run, reachableIds) {
  const flat = run.map.flat();
  const byId = new Map(flat.map((n) => [n.id, n]));
  let edges = '';
  for (const node of flat) {
    for (const nextId of node.next) {
      const up = byId.get(nextId);
      const walked = run.visited.includes(node.id) && run.visited.includes(up.id);
      const open = run.currentNode?.id === node.id && reachableIds.includes(up.id);
      edges += `<line x1="${node.x}" y1="${node.y + 12}" x2="${up.x}" y2="${up.y + 12}" stroke="${walked ? '#ffd98a' : open ? '#ffca7a' : 'rgba(255,233,196,.34)'}" stroke-width="${walked || open ? 4 : 2.5}" stroke-dasharray="${walked ? '' : '7 7'}" stroke-linecap="round"/>`;
    }
  }
  const nodes = flat.map((node) => {
    const meta = NODE_META[node.type];
    const cls = [
      'map-node',
      node.type === 'boss' ? 'boss' : '',
      run.visited.includes(node.id) ? 'visited' : '',
      run.currentNode?.id === node.id ? 'current' : '',
      reachableIds.includes(node.id) ? 'reachable' : '',
    ].join(' ');
    const label = node.type === 'boss' || reachableIds.includes(node.id) ? `<span class="node-label">${meta.label}</span>` : '';
    return `<div class="${cls}" style="left:${node.x}px;top:${node.y - 6}px" data-action="node" data-id="${node.id}" title="${meta.label} — floor ${node.row + 1}">${meta.icon}${label}</div>`;
  }).join('');
  const upgraded = run.deck.filter((c) => c.upgraded).length;
  return `
  <div class="map-wrap">
    <div class="map-title">🗺 CHART OF THE DUSK ARCHIPELAGO</div>
    <div class="map-sub">Choose your next island — every road ends at the Last Lightkeeper. Seed <b>${run.seed}</b> · ${run.difficulty.name}</div>
    <svg class="map-svg" viewBox="0 0 1280 668" preserveAspectRatio="none">${edges}</svg>
    ${nodes}
    <div class="panel legend">
      ⚔ Battle &nbsp; ☠ Elite (relic!)<br>
      ? Mystery &nbsp; 🪙 Shop<br>
      🔥 Rest / smith &nbsp; 🎁 Treasure
    </div>
    <div class="panel deck-summary">
      🂠 <b>Deck ${run.deck.length} cards</b> (${upgraded} upgraded)<br>
      ${run.relics.map((id) => `${RELICS[id].icon} ${RELICS[id].name}`).join('<br>')}
    </div>
  </div>`;
}

export function fitStage() {
  const stage = document.getElementById('stage');
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  stage.style.transform = `scale(${scale})`;
}
