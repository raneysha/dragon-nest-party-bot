// =============================================================================
//  CLASSES & ROLES — the one file to edit
// =============================================================================
// Everything the bot knows about classes and party roles lives here: the list
// of classes, each role's name / emoji / button code / default slots, and
// which classes can join which role. Nothing else needs touching.
//
// After editing:
//   • Restart the bot.
//   • If you ADDED, REMOVED or RENAMED a role, or changed its `option` or
//     `description`, also run `npm run deploy` (those show up in the
//     /party create and /config set-default-party slash commands).
//   • Anything else (classes, label, emoji, code, defaultSlots, subclasses)
//     only needs the restart.
//
// If something here is invalid, the bot refuses to start and tells you exactly
// what to fix — so a typo can't silently break the party buttons.
// =============================================================================

// -----------------------------------------------------------------------------
// 1) Every class in the game.
//    • Powers the class dropdown in /character add and /character search.
//    • Each role's `subclasses` below can only use names from this list.
//    • Names must be unique and can't contain commas.
//    • Removing or renaming a class doesn't change characters people already
//      registered — they keep the old name (it just can't be picked/searched).
// -----------------------------------------------------------------------------
const CLASSES = [
  "Moonlord", "Gladiator", "Destroyer", "Barbarian", "Dark Avenger",
  "Guardian", "Crusader", "Saint", "Inquisitor",
  "Elestra", "Saleana", "Majesty", "Smasher",
  "Wind Walker", "Tempest",
  "Artillery", "Sniper", "Adept", "Physician", "Shooting Star",
  "Gear Master", "Spirit Dancer", "Blade Dancer", "Dark Summoner",
  "Soul Eater", "Raven", "Ripper", "Abyss Walker", "Light Fury", "Silver Hunter",
];

// -----------------------------------------------------------------------------
// 2) Party roles, in the order they appear on the party buttons.
//
//    key           Internal id. Lowercase letters/numbers/underscore.
//                  DON'T rename it once servers use the bot — their saved
//                  default party setup refers to it.
//    label         Name shown in the party listing and prompts.
//    emoji         Shown on the join button and next to the label.
//    code          Short code on the join button and roster lines (1–6 chars).
//    option        Slash-command option name for slot counts, e.g.
//                  /party create paladins:2  (lowercase, no spaces, max 32).
//    description   (optional) Help text for that option. Defaults to
//                  "<label> slots".
//    defaultSlots  Slots per party when nobody specifies. 0 = hidden by default.
//    subclasses    Classes that can join this role. They get a dropdown when
//                  someone joins. Use [] for "no dropdown, join instantly",
//                  or "all" for every class in CLASSES above.
//
//    Limits: 1–9 roles (Discord allows 5 button rows per message; 2 are used
//    by the action buttons, leaving 3 rows of 3 role buttons).
// -----------------------------------------------------------------------------
const ROLES = [
  {
    key: "tank",
    label: "Tank",
    emoji: "🛡️",
    code: "Tank",
    option: "tanks",
    defaultSlots: 1,
    subclasses: ["Guardian", "Destroyer"],
  },
  {
    key: "healer",
    label: "Healer",
    emoji: "💉",
    code: "Healer",
    option: "healers",
    defaultSlots: 1,
    subclasses: ["Saint", "Physician", "Inquisitor", "Light Fury"],
  },
  {
    key: "swordmaster",
    label: "Swordmaster",
    emoji: "⚔️",
    code: "SM",
    option: "swordmasters",
    defaultSlots: 1,
    subclasses: ["Moonlord", "Gladiator", "Dark Avenger"],
  },
  {
    key: "mercenary",
    label: "Mercenary",
    emoji: "🔨",
    code: "MC",
    option: "mercenaries",
    defaultSlots: 0,
    subclasses: ["Destroyer", "Barbarian"],
  },
  {
    key: "force_user",
    label: "Force User",
    emoji: "⏱️",
    code: "FU",
    option: "force_users",
    defaultSlots: 1,
    subclasses: ["Majesty", "Smasher"],
  },
  {
    key: "spirit_boost",
    label: "Spirit Boost",
    emoji: "👞",
    code: "SB",
    option: "spirit_boosts",
    defaultSlots: 1,
    subclasses: ["Tempest", "Wind Walker", "Saleana"],
  },
  {
    key: "ice",
    label: "Ice",
    emoji: "❄️",
    code: "ICE",
    option: "ices",
    defaultSlots: 1,
    subclasses: ["Elestra", "Adept"],
  },
  {
    key: "flexible",
    label: "Flexible",
    emoji: "🎯",
    code: "FLX",
    option: "flexible",
    defaultSlots: 2,
    subclasses: "all",
  },
];

module.exports = { CLASSES, ROLES };
