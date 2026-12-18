// Ember Duel — the card pool: four suits, each with its own colour, shape and plan.
// Ember burns fast, Frost stalls and shatters, Thorn grows behind Guards, Storm strikes first.

export const SUITS = {
  ember: { name: "Ember", glyph: "▲", plan: "burn" },
  frost: { name: "Frost", glyph: "◆", plan: "stall" },
  thorn: { name: "Thorn", glyph: "♣", plan: "grow" },
  storm: { name: "Storm", glyph: "★", plan: "strike" },
};

// kind: "creature" | "spell"; target: "none" | "any" | "minion" | "friendly-minion" | "friendly"
// effect runs in rules.js by name; kindled spells gain +1 to their number.
export const CARD_POOL = [
  // ---- Ember: burn ----
  { id: "cinder-imp", name: "Cinder Imp", suit: "ember", kind: "creature", cost: 1, atk: 2, hp: 1,
    art: "👺", keywords: ["swift"], text: "<b>Swift</b> — strikes the turn it lands." },
  { id: "ash-hound", name: "Ash Hound", suit: "ember", kind: "creature", cost: 2, atk: 3, hp: 2,
    art: "🐺", keywords: [], text: "It smells fear through the smoke." },
  { id: "kindling-sprite", name: "Kindling Sprite", suit: "ember", kind: "creature", cost: 2, atk: 1, hp: 3,
    art: "🧚", keywords: [], effect: "draw1", text: "On play: <b>draw a card</b>." },
  { id: "magma-brute", name: "Magma Brute", suit: "ember", kind: "creature", cost: 4, atk: 5, hp: 4,
    art: "🌋", keywords: [], text: "Slow. Certain. Very warm." },
  { id: "phoenix-herald", name: "Phoenix Herald", suit: "ember", kind: "creature", cost: 6, atk: 5, hp: 6,
    art: "🦅", keywords: [], effect: "burn-hero2", text: "On play: <b>deal 2</b> to the enemy hero." },
  { id: "ember-bolt", name: "Ember Bolt", suit: "ember", kind: "spell", cost: 2, target: "any",
    art: "🔥", effect: "damage3", text: "Deal <b>3 damage</b> to any target." },
  { id: "rekindle", name: "Rekindle", suit: "ember", kind: "spell", cost: 1, target: "friendly",
    art: "🕯️", effect: "heal4", text: "Restore <b>4 Health</b> to a friendly target." },
  // ---- Frost: stall ----
  { id: "rime-sprite", name: "Rime Sprite", suit: "frost", kind: "creature", cost: 1, atk: 1, hp: 3,
    art: "❄️", keywords: ["guard"], text: "<b>Guard</b> — enemies must strike it first." },
  { id: "glacier-knight", name: "Glacier Knight", suit: "frost", kind: "creature", cost: 3, atk: 2, hp: 6,
    art: "🛡️", keywords: ["guard"], text: "<b>Guard</b>. A wall that remembers winter." },
  { id: "frost-archer", name: "Frost Archer", suit: "frost", kind: "creature", cost: 3, atk: 3, hp: 3,
    art: "🏹", keywords: [], effect: "freeze-random", text: "On play: <b>freeze</b> a random enemy creature." },
  { id: "winter-wyrm", name: "Winter Wyrm", suit: "frost", kind: "creature", cost: 7, atk: 7, hp: 7,
    art: "🐉", keywords: [], text: "The cold arrives all at once." },
  { id: "deep-freeze", name: "Deep Freeze", suit: "frost", kind: "spell", cost: 2, target: "minion",
    art: "🧊", effect: "freeze-damage2", text: "Deal <b>2 damage</b> to a creature and <b>freeze</b> it." },
  { id: "shatter", name: "Shatter", suit: "frost", kind: "spell", cost: 3, target: "minion",
    art: "💎", effect: "damage4-minion", text: "Deal <b>4 damage</b> to a creature." },
  // ---- Thorn: grow ----
  { id: "bramble-cub", name: "Bramble Cub", suit: "thorn", kind: "creature", cost: 1, atk: 1, hp: 2,
    art: "🦔", keywords: ["guard"], text: "<b>Guard</b>. Small, brave, pointy." },
  { id: "thorn-archer", name: "Thorn Archer", suit: "thorn", kind: "creature", cost: 2, atk: 2, hp: 2,
    art: "🌿", keywords: [], effect: "buff-self-suit", text: "On play: <b>+1/+1</b> for each other Thorn ally." },
  { id: "grove-guardian", name: "Grove Guardian", suit: "thorn", kind: "creature", cost: 4, atk: 3, hp: 7,
    art: "🦌", keywords: ["guard"], text: "<b>Guard</b>. The grove does not move." },
  { id: "elder-treant", name: "Elder Treant", suit: "thorn", kind: "creature", cost: 6, atk: 6, hp: 8,
    art: "🌳", keywords: ["guard"], text: "<b>Guard</b>. Older than the Ashen Court." },
  { id: "wild-growth", name: "Wild Growth", suit: "thorn", kind: "spell", cost: 2, target: "friendly-minion",
    art: "🌱", effect: "buff2", text: "Give a friendly creature <b>+2/+2</b>." },
  { id: "bloom", name: "Bloom", suit: "thorn", kind: "spell", cost: 1, target: "none",
    art: "🌸", effect: "heal-hero5", text: "Restore <b>5 Health</b> to your hero." },
  // ---- Storm: strike ----
  { id: "spark-runner", name: "Spark Runner", suit: "storm", kind: "creature", cost: 2, atk: 3, hp: 1,
    art: "⚡", keywords: ["swift"], text: "<b>Swift</b>. Gone before the thunder." },
  { id: "gale-dancer", name: "Gale Dancer", suit: "storm", kind: "creature", cost: 3, atk: 4, hp: 2,
    art: "💃", keywords: ["swift"], text: "<b>Swift</b>. Every step is a gust." },
  { id: "stormcaller", name: "Stormcaller", suit: "storm", kind: "creature", cost: 4, atk: 3, hp: 4,
    art: "🧙", keywords: [], effect: "ping-enemy-board1", text: "On play: <b>deal 1</b> to every enemy creature." },
  { id: "tempest-titan", name: "Tempest Titan", suit: "storm", kind: "creature", cost: 7, atk: 8, hp: 6,
    art: "🌩️", keywords: [], text: "The sky stands up." },
  { id: "chain-lightning", name: "Chain Lightning", suit: "storm", kind: "spell", cost: 4, target: "none",
    art: "🌪️", effect: "zap-enemy-board2", text: "Deal <b>2 damage</b> to every enemy creature." },
  { id: "second-wind", name: "Second Wind", suit: "storm", kind: "spell", cost: 2, target: "none",
    art: "🍃", effect: "draw2", text: "<b>Draw 2 cards</b>." },
];

const BY_ID = new Map(CARD_POOL.map((card) => [card.id, card]));
export function cardById(id) { return BY_ID.get(id); }

// Two copies of a 12-card recipe: a curve from 1 to 7 with all four suits to kindle.
const PLAYER_RECIPE = [
  "cinder-imp", "rime-sprite", "bramble-cub",
  "ash-hound", "kindling-sprite", "spark-runner", "thorn-archer", "ember-bolt",
  "glacier-knight", "frost-archer", "gale-dancer",
  "magma-brute", "grove-guardian", "stormcaller",
  "phoenix-herald", "elder-treant", "chain-lightning",
  "winter-wyrm", "tempest-titan",
  "rekindle", "bloom", "wild-growth", "deep-freeze", "second-wind",
];
const VEX_RECIPE = [
  "cinder-imp", "bramble-cub", "rime-sprite",
  "ash-hound", "spark-runner", "kindling-sprite", "thorn-archer", "shatter",
  "glacier-knight", "gale-dancer", "frost-archer",
  "magma-brute", "stormcaller", "grove-guardian",
  "elder-treant", "phoenix-herald", "ember-bolt",
  "tempest-titan", "winter-wyrm",
  "deep-freeze", "wild-growth", "bloom", "rekindle", "second-wind",
];

export function buildDeck(side) {
  // One copy of each recipe card: 24 distinct draws, every suit present to kindle.
  return [...(side === "player" ? PLAYER_RECIPE : VEX_RECIPE)];
}

export const DECK_SIZE = PLAYER_RECIPE.length; // 24
