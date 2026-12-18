// Ember Duel — Vex, the Ashen Duelist: a readable opponent.
// Her intent is announced before she acts, so every blow can be countered.
import { DIFFICULTIES, boardDamage, guardsOf } from "./state.js";
import { attack, attackTargets, playCard, spellTargets } from "./rules.js";

export function vexIntent(state) {
  const threat = boardDamage(state, "enemy");
  const guards = guardsOf(state, "player");
  const bigSpell = state.enemy.hand.some((c) => c.kind === "spell" && c.cost <= state.enemy.maxEnergy + 1);
  if (state.phase === "over") return state.winner === "player" ? "Vex bows to the flame." : "Vex keeps the Ashen Court.";
  if (threat >= state.player.hp && threat > 0) return `⚠ Vex can deal ${threat} — lethal is on the board!`;
  if (guards.length > 0 && threat > 0) return `Vex must break your Guard (${guards[0].name}) before reaching you.`;
  if (threat >= 6) return `Vex's board threatens ${threat} damage next turn.`;
  if (bigSpell && state.player.board.length >= 3) return "Vex is holding a spell — your wide board is a target.";
  if (state.enemy.hand.length >= 5) return "Vex holds a full hand and is saving energy for a kindled chain.";
  if (state.enemy.hp <= 10) return "Vex is wounded and hunting for burn to finish you.";
  return "Vex is watching your hand, waiting for a suit to kindle.";
}

function scorePlay(state, card) {
  let score = card.cost * 2;
  if (state.chainSuit === card.suit) score += 3; // kindle
  if (card.kind === "creature") score += card.atk + card.hp * 0.6;
  if (card.keywords.includes("guard") && state.enemy.hp <= 14) score += 3;
  if (card.keywords.includes("swift")) score += 1.5;
  if (card.effect === "zap-enemy-board2") score += state.player.board.length * 2.2;
  if (card.effect === "damage3" || card.effect === "damage4-minion") {
    const best = Math.max(0, ...state.player.board.map((m) => m.atk));
    score += best >= 4 ? 4 : -2; // hold removal for a real threat
    if (state.player.hp <= 3) score += 8; // burn for lethal
  }
  if (card.effect === "heal-hero5" || card.effect === "heal4") score += state.enemy.hp <= 12 ? 4 : -3;
  if (card.effect === "draw2" || card.effect === "draw1") score += 2;
  return score;
}

function chooseSpellTarget(state, card) {
  const targets = spellTargets(state, "enemy", card);
  if (targets.length === 0) return null;
  const minionOf = (t) => state[t.side].board.find((m) => m.uid === t.uid);
  if (card.effect === "heal4") return { kind: "hero", side: "enemy" };
  if (card.effect === "buff2") {
    const mine = targets.filter((t) => t.side === "enemy");
    return mine.sort((a, b) => (minionOf(b)?.atk ?? 0) - (minionOf(a)?.atk ?? 0))[0] ?? null;
  }
  if (card.effect === "damage3" && state.player.hp <= 3) return { kind: "hero", side: "player" };
  // Removal: kill the biggest attacker we can actually finish.
  const damage = card.effect === "damage4-minion" ? 4 : card.effect === "freeze-damage2" ? 2 : 3;
  const yours = targets.filter((t) => t.side === "player" && t.kind === "minion");
  const killable = yours.filter((t) => (minionOf(t)?.hp ?? 99) <= damage);
  const pool = killable.length ? killable : yours;
  return pool.sort((a, b) => (minionOf(b)?.atk ?? 0) - (minionOf(a)?.atk ?? 0))[0]
    ?? targets[0];
}

function chooseAttackTarget(state, attacker) {
  const targets = attackTargets(state, "enemy");
  const minionOf = (t) => state[t.side].board.find((m) => m.uid === t.uid);
  const hero = targets.find((t) => t.kind === "hero");
  if (hero && boardDamage(state, "enemy") >= state.player.hp) return hero; // lethal
  // Favourable trade: kill it and live, or trade up in attack.
  let best = null; let bestScore = 0;
  for (const t of targets.filter((x) => x.kind === "minion")) {
    const m = minionOf(t);
    if (!m) continue;
    let score = 0;
    if (m.hp <= attacker.atk && m.atk < attacker.hp) score = 10 + m.atk;      // clean kill
    else if (m.hp <= attacker.atk && m.atk > attacker.atk) score = 6 + m.atk; // trade up
    else if (m.keywords.includes("guard")) score = 4;                          // must break guard
    if (score > bestScore) { bestScore = score; best = t; }
  }
  if (best) return best;
  return hero ?? targets[0] ?? null;
}

// Generator: each yield is one visible Vex action (events for the renderer).
export function* vexTurn(state) {
  const smarts = DIFFICULTIES[state.difficulty].vexSmarts;
  // Play cards until nothing sensible is affordable.
  for (let guard = 0; guard < 10; guard++) {
    const playable = state.enemy.hand
      .map((card, index) => ({ card, index, score: scorePlay(state, card) }))
      .filter(({ card }) => card.cost <= state.enemy.energy)
      .filter(({ card }) => card.kind !== "creature" || state.enemy.board.length < 5)
      .sort((a, b) => b.score - a.score);
    if (playable.length === 0) break;
    const pick = state.rng() < smarts ? playable[0]
      : playable[Math.floor(state.rng() * playable.length)];
    if (pick.score < -1 && state.rng() < smarts) break; // hold bad spells
    const target = pick.card.kind === "spell" && pick.card.target !== "none"
      ? chooseSpellTarget(state, pick.card) : null;
    if (pick.card.kind === "spell" && pick.card.target !== "none" && !target) break;
    const result = playCard(state, "enemy", pick.index, target);
    if (!result.ok) break;
    yield result.events;
    if (state.winner) return;
  }
  // Attack with everything ready.
  for (const minion of [...state.enemy.board]) {
    if (!minion.ready || minion.frozen || state.winner) continue;
    const target = chooseAttackTarget(state, minion);
    if (!target) continue;
    const result = attack(state, "enemy", minion.uid, target);
    if (result.ok) yield result.events;
  }
}
