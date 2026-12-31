// =============================================================================
//  CLASSES & ROLES — the one file to edit
// =============================================================================
// Everything the bot knows about FFXIV jobs and party roles lives here: the
// list of jobs, each role's name / emoji / button code / default slots, and
// which jobs can join which role. Nothing else needs touching.
//
// After editing:
//   • Restart the bot.
//   • If you ADDED, REMOVED or RENAMED a role, or changed its `option` or
//     `description`, also run `npm run deploy` (those show up in the
//     /party create and /config set-default-party slash commands).
//   • Anything else (jobs, label, emoji, code, defaultSlots, subclasses)
//     only needs the restart.
//
// If something here is invalid, the bot refuses to start and tells you exactly
// what to fix — so a typo can't silently break the party buttons.
// =============================================================================

// -----------------------------------------------------------------------------
// 1) Every combat job in Final Fantasy XIV (Dawntrail 7.x + Blue Mage).
//    • Powers the job dropdown in /character add and /character search.
//    • Each role's `subclasses` below can only use names from this list.
//    • Names must be unique and can't contain commas.
//    • Removing or renaming a job doesn't change characters people already
//      registered — they keep the old name (it just can't be picked/searched).
// -----------------------------------------------------------------------------
const CLASSES = [
  // Tanks
  "Paladin", "Warrior", "Dark Knight", "Gunbreaker",
  // Healers
  "White Mage", "Scholar", "Astrologian", "Sage",
  // Melee DPS
  "Monk", "Dragoon", "Ninja", "Samurai", "Reaper", "Viper",
  // Physical Ranged DPS
  "Bard", "Machinist", "Dancer",
  // Magical Ranged DPS (Casters)
  "Black Mage", "Summoner", "Red Mage", "Pictomancer",
  // Limited Job
  "Blue Mage",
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
//                  /party create tanks:2  (lowercase, no spaces, max 32).
//    description   (optional) Help text for that option. Defaults to
//                  "<label> slots".
//    defaultSlots  Slots per party when nobody specifies. 0 = hidden by default.
//                  Built-in default is a standard 8-player Full Party
//                  (2 Tank / 2 Healer / 2 Melee / 1 Phys Ranged / 1 Caster).
//    subclasses    Jobs that can join this role. They get a dropdown when
//                  someone joins. Use [] for "no dropdown, join instantly",
//                  or "all" for every job in CLASSES above.
//
//    Limits: 1–9 roles (Discord allows 5 button rows per message; 2 are used
//    by the action buttons, leaving 3 rows of 3 role buttons).
// -----------------------------------------------------------------------------
const ROLES = [
  {
    key: "tank",
    label: "Tank",
    emoji: "🛡️",
    code: "T",
    option: "tanks",
    defaultSlots: 2,
    subclasses: ["Paladin", "Warrior", "Dark Knight", "Gunbreaker"],
  },
  {
    key: "healer",
    label: "Healer",
    emoji: "💚",
    code: "H",
    option: "healers",
    defaultSlots: 2,
    subclasses: ["White Mage", "Scholar", "Astrologian", "Sage"],
  },
  {
    key: "melee",
    label: "Melee DPS",
    emoji: "⚔️",
    code: "M",
    option: "melee",
    defaultSlots: 2,
    subclasses: ["Monk", "Dragoon", "Ninja", "Samurai", "Reaper", "Viper"],
  },
  {
    key: "phys_ranged",
    label: "Phys Ranged",
    emoji: "🏹",
    code: "R",
    option: "ranged",
    defaultSlots: 1,
    subclasses: ["Bard", "Machinist", "Dancer"],
  },
  {
    key: "caster",
    label: "Caster",
    emoji: "🔮",
    code: "C",
    option: "casters",
    defaultSlots: 1,
    subclasses: ["Black Mage", "Summoner", "Red Mage", "Pictomancer"],
  },
  {
    key: "flexible",
    label: "Flexible",
    emoji: "🎯",
    code: "FLX",
    option: "flexible",
    defaultSlots: 0,
    subclasses: "all",
  },
  {
    key: "blue_mage",
    label: "Blue Mage",
    emoji: "🔵",
    code: "BLU",
    option: "blue_mages",
    defaultSlots: 0,
    subclasses: ["Blue Mage"],
  },
];

module.exports = { CLASSES, ROLES };
