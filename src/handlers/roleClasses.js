// Reads the class/role definitions from src/config/classes.js (the ONE file
// to edit), validates them, and exposes everything the rest of the bot needs.
// No class or role data should be defined anywhere else.

const { CLASSES, ROLES: RAW_ROLES } = require("../config/classes");

// 3 rows of 3 role buttons + 2 rows of action buttons = Discord's 5-row cap.
const MAX_ROLES = 9;

// Roster lines are split across multiple Discord embed fields when they
// exceed 1024 characters, allowing up to 24 slots (FFXIV Alliance Raids).
// Select menus still hold up to 25 options, so Kick/Finish/Loot flows stay
// within Discord's limits. Used by /party create, /config set-default-party,
// and the Edit button.
const MAX_PARTY_SLOTS = 24;

// Option names already used by /party create, so a role can't clash with them.
const RESERVED_OPTION_NAMES = new Set(["activity", "time", "note"]);

function fail(message) {
  throw new Error(`Invalid src/config/classes.js — ${message}`);
}

function isNonEmptyString(v) {
  return typeof v === "string" && v.trim().length > 0;
}

function validateAndNormalize() {
  // ---- CLASSES ----
  if (!Array.isArray(CLASSES) || CLASSES.length === 0) fail("CLASSES must be a non-empty list of class names.");
  const classSeen = new Set();
  for (const name of CLASSES) {
    if (!isNonEmptyString(name)) fail(`CLASSES contains an empty or non-text entry (${JSON.stringify(name)}).`);
    if (name.length > 100) fail(`class "${name}" is longer than 100 characters.`);
    if (name !== name.trim()) fail(`class "${name}" has leading/trailing spaces.`);
    if (name.includes(",")) {
      fail(`class "${name}" contains a comma — if that's two classes, split it into separate entries.`);
    }
    const lower = name.toLowerCase();
    if (classSeen.has(lower)) fail(`class "${name}" is listed twice in CLASSES.`);
    classSeen.add(lower);
  }
  const classSet = new Set(CLASSES);

  // ---- ROLES ----
  if (!Array.isArray(RAW_ROLES) || RAW_ROLES.length === 0) fail("ROLES must be a non-empty list.");
  if (RAW_ROLES.length > MAX_ROLES) {
    fail(`ROLES has ${RAW_ROLES.length} roles but the maximum is ${MAX_ROLES} (Discord's button-row limit).`);
  }

  const keys = new Set();
  const codes = new Set();
  const options = new Set();
  const roles = [];

  // Array.from turns an accidental empty slot (a stray ",,") into undefined so it
  // gets reported below instead of being silently skipped by forEach.
  Array.from(RAW_ROLES).forEach((raw, i) => {
    const where = `role #${i + 1}${raw && raw.key ? ` ("${raw.key}")` : ""}`;
    if (!raw || typeof raw !== "object") fail(`${where} must be an object.`);

    if (!/^[a-z][a-z0-9_]*$/.test(raw.key || "")) {
      fail(`${where}: key must be lowercase letters/numbers/underscore, starting with a letter.`);
    }
    if (keys.has(raw.key)) fail(`${where}: key "${raw.key}" is used by another role.`);
    keys.add(raw.key);

    if (!isNonEmptyString(raw.label)) fail(`${where}: label is required.`);
    if (!isNonEmptyString(raw.emoji)) fail(`${where}: emoji is required.`);

    if (!isNonEmptyString(raw.code) || raw.code.length > 6) fail(`${where}: code must be 1–6 characters.`);
    if (codes.has(raw.code.toLowerCase())) fail(`${where}: code "${raw.code}" is used by another role.`);
    codes.add(raw.code.toLowerCase());

    if (!/^[a-z0-9_-]{1,32}$/.test(raw.option || "")) {
      fail(`${where}: option must be 1–32 lowercase letters/numbers/dashes/underscores (no spaces).`);
    }
    if (RESERVED_OPTION_NAMES.has(raw.option)) {
      fail(`${where}: option "${raw.option}" is reserved by /party create — pick another name.`);
    }
    if (options.has(raw.option)) fail(`${where}: option "${raw.option}" is used by another role.`);
    options.add(raw.option);

    const description = raw.description === undefined ? `${raw.label} slots` : raw.description;
    // /party create appends " (defaults to server config)" (28 chars) to this.
    if (!isNonEmptyString(description) || description.length > 70) {
      fail(`${where}: description must be 1–70 characters.`);
    }

    if (!Number.isInteger(raw.defaultSlots) || raw.defaultSlots < 0) {
      fail(`${where}: defaultSlots must be a whole number, 0 or higher.`);
    }

    let subclasses;
    if (raw.subclasses === "all") {
      subclasses = [...CLASSES];
    } else if (Array.isArray(raw.subclasses)) {
      const seen = new Set();
      for (const name of raw.subclasses) {
        if (!classSet.has(name)) {
          const hint = typeof name === "string" && name.includes(",")
            ? " (looks like two names joined by a comma — list them separately)"
            : " (it must match a name in CLASSES exactly)";
          fail(`${where}: subclass "${name}" is not in CLASSES${hint}.`);
        }
        if (seen.has(name)) fail(`${where}: subclass "${name}" is listed twice.`);
        seen.add(name);
      }
      subclasses = [...raw.subclasses];
    } else {
      fail(`${where}: subclasses must be a list of class names, [] for none, or "all".`);
    }

    roles.push(
      Object.freeze({
        key: raw.key,
        label: raw.label,
        emoji: raw.emoji,
        code: raw.code,
        option: raw.option,
        description,
        defaultSlots: raw.defaultSlots,
        subclasses: Object.freeze(subclasses),
      })
    );
  });

  const totalDefaultSlots = roles.reduce((sum, r) => sum + r.defaultSlots, 0);
  if (totalDefaultSlots > MAX_PARTY_SLOTS) {
    fail(`the defaultSlots add up to ${totalDefaultSlots}, but a party can have at most ${MAX_PARTY_SLOTS} slots.`);
  }

  if (!roles.some((r) => r.defaultSlots > 0)) {
    fail("at least one role needs defaultSlots above 0, or new parties would have no slots.");
  }

  return Object.freeze(roles);
}

const ROLES = validateAndNormalize();
const ROLE_BY_KEY = new Map(ROLES.map((r) => [r.key, r]));
const ALL_CLASSES = Object.freeze([...CLASSES]);

// "🛡️ Paladin" — emoji + label, used in listings and prompts.
const ROLE_LABELS = Object.freeze(Object.fromEntries(ROLES.map((r) => [r.key, `${r.emoji} ${r.label}`])));

// Slots per role when a server hasn't set its own default.
const FACTORY_DEFAULT_ROLE_CAPS = Object.freeze(Object.fromEntries(ROLES.map((r) => [r.key, r.defaultSlots])));

function getSubclasses(roleKey) {
  return ROLE_BY_KEY.get(roleKey)?.subclasses ?? [];
}

function hasSubclasses(roleKey) {
  return getSubclasses(roleKey).length > 0;
}

function getRoleCode(roleKey) {
  return ROLE_BY_KEY.get(roleKey)?.code ?? roleKey.slice(0, 3).toUpperCase();
}

function getRoleEmoji(roleKey) {
  return ROLE_BY_KEY.get(roleKey)?.emoji ?? "🔹";
}

// Every class in the game — the master list for character registration/search.
function getAllClassNames() {
  return ALL_CLASSES;
}

// Turns a saved per-server composition (or null) into a complete one for the
// roles that exist right now: unknown/removed roles are dropped, and roles
// added since it was saved fall back to their defaultSlots.
function normalizeRoleCaps(saved) {
  const caps = {};
  for (const role of ROLES) {
    const value = saved?.[role.key];
    caps[role.key] = Number.isInteger(value) && value >= 0 ? value : role.defaultSlots;
  }
  return caps;
}

module.exports = {
  MAX_PARTY_SLOTS,
  ROLES,
  ROLE_LABELS,
  FACTORY_DEFAULT_ROLE_CAPS,
  getSubclasses,
  hasSubclasses,
  getRoleCode,
  getRoleEmoji,
  getAllClassNames,
  normalizeRoleCaps,
};
