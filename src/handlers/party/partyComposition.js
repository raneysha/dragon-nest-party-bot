// Reading and checking an edited party composition. This is plain logic with
// no Discord code in it: the Edit button shows the composition as text
// ("Tank: 1" per line), the person changes the numbers, and this turns the
// text back into slot counts. Problems come back as small objects
// ({ code, ... }) that the caller turns into translated messages.

const { ROLES, MAX_PARTY_SLOTS } = require("../roleClasses");

// What each way of writing a role resolves to: its label ("Force User"),
// key ("force_user"), button code ("FU"), or slash-option name ("force_users").
const LOOKUP = new Map();
for (const role of ROLES) {
  for (const token of [role.label, role.key, role.key.replace(/_/g, " "), role.code, role.option]) {
    const lower = token.toLowerCase();
    if (!LOOKUP.has(lower)) LOOKUP.set(lower, role);
  }
}

// Every configured role on its own line, including roles currently at 0, so
// adding a role is just changing its 0. This is what the modal is pre-filled with.
function formatComposition(party) {
  return ROLES.map((role) => `${role.label}: ${party.roles[role.key]?.cap ?? 0}`).join("\n");
}

// Turns "Tank: 2\nHealer: 1" into { caps: { tank: 2, healer: 1 }, errors }.
// Lines can be separated by new lines, commas or semicolons; the separator
// between role and number can be ":", "=" or just a space.
function parseComposition(text) {
  const caps = {};
  const errors = [];

  for (const raw of text.split(/[\n,;]+/)) {
    const line = raw.trim();
    if (!line) continue;

    const match = line.match(/^(.+?)\s*[:=\s]\s*(\d+)$/);
    if (!match) {
      errors.push({ code: "badLine", line });
      continue;
    }

    const role = LOOKUP.get(match[1].trim().toLowerCase());
    if (!role) {
      errors.push({ code: "unknownRole", name: match[1].trim() });
      continue;
    }
    if (role.key in caps) {
      errors.push({ code: "duplicateRole", role: role.label });
      continue;
    }
    caps[role.key] = Number(match[2]);
  }

  return { caps, errors };
}

// Roles that weren't mentioned keep their current slot count.
function fillCaps(party, typed) {
  const caps = {};
  for (const role of ROLES) {
    caps[role.key] = role.key in typed ? typed[role.key] : party.roles[role.key]?.cap ?? 0;
  }
  return caps;
}

// Checks a complete set of slot counts against the party as it is right now.
function validateCaps(party, caps) {
  const errors = [];

  for (const role of ROLES) {
    const members = party.roles[role.key]?.members.length ?? 0;
    if (caps[role.key] < members) errors.push({ code: "belowMembers", role: role.label, members });
  }

  const total = Object.values(caps).reduce((sum, n) => sum + n, 0);
  if (total < 1) errors.push({ code: "noSlots" });
  else if (total > MAX_PARTY_SLOTS) errors.push({ code: "tooManySlots", max: MAX_PARTY_SLOTS, total });

  return errors;
}

function capsEqual(party, caps) {
  return ROLES.every((role) => (party.roles[role.key]?.cap ?? 0) === caps[role.key]);
}

module.exports = { formatComposition, parseComposition, fillCaps, validateCaps, capsEqual };
