// In-memory store of active party listings, keyed by the Discord message ID
// that hosts the party's embed. Not persisted to disk — parties are meant
// to be short-lived (form up, run it, finish it), so a restart clearing
// them is an acceptable trade-off for staying simple.

const parties = new Map();

// Role labels and default slot counts come from src/config/classes.js (the
// one file to edit); they're re-exported from here so existing imports work.
const { ROLES, ROLE_LABELS, FACTORY_DEFAULT_ROLE_CAPS } = require("./roleClasses");

// roleCaps: { tank: 1, healer: 1, ... } — any role with cap 0 is simply
// omitted from party.roles, so it never shows up as a joinable slot.
function createParty({ messageId, channelId, leaderId, activity, time, note, nestType, roleCaps }) {
  const roles = {};
  for (const [roleKey, cap] of Object.entries(roleCaps)) {
    if (cap > 0) {
      roles[roleKey] = { cap, members: [] };
    }
  }

  const party = {
    messageId,
    channelId,
    leaderId,
    activity,
    time: time || null,
    note: note || null,
    nestType: nestType || null,
    roles,
    createdAt: Date.now(),
  };
  parties.set(messageId, party);
  return party;
}

function getParty(messageId) {
  return parties.get(messageId);
}

function getAllParties() {
  return Array.from(parties.values());
}

function deleteParty(messageId) {
  return parties.delete(messageId);
}

// Moves a party's data to a new message ID — used by /party recall, which
// deletes the old (buried) message and posts a fresh one so it's easy to
// find again, without losing the roster.
function rekeyParty(oldMessageId, newMessageId) {
  const party = parties.get(oldMessageId);
  if (!party) return null;
  parties.delete(oldMessageId);
  party.messageId = newMessageId;
  parties.set(newMessageId, party);
  return party;
}

// Updates a party's editable details (title, time, note, nest type). Pass
// only the fields you want changed — omitted (undefined) fields are left
// as-is. An empty string for time/note/nestType clears it back to "not set"
// (the line disappears from the embed), matching how /party create treats a
// blank option. `activity` should never be blank — a party always needs a
// name — so validate that before calling.
// Returns the updated party, or null if it no longer exists.
function updateParty(messageId, { activity, time, note, nestType } = {}) {
  const party = parties.get(messageId);
  if (!party) return null;
  if (activity !== undefined) party.activity = activity;
  if (time !== undefined) party.time = time || null;
  if (note !== undefined) party.note = note || null;
  if (nestType !== undefined) party.nestType = nestType || null;
  return party;
}

// Replaces a party's slot counts. `caps` maps every role key to its new cap
// (0 = the role isn't part of this party). Roles keep their current members,
// and are rebuilt in the order configured in src/config/classes.js so the
// buttons and roster stay in the usual order even when a role is added later.
// Refuses (returns null, changes nothing) if a role would end up with fewer
// slots than it has members — callers are expected to validate first.
function setRoleCaps(messageId, caps) {
  const party = parties.get(messageId);
  if (!party) return null;

  const roles = {};
  for (const role of ROLES) {
    const cap = caps[role.key] ?? 0;
    const members = party.roles[role.key]?.members ?? [];
    if (members.length > cap) return null;
    if (cap > 0) roles[role.key] = { cap, members };
  }
  party.roles = roles;
  return party;
}

// Returns "full" if the role is already at capacity, "joined" if the
// join succeeded. If the user is already in a different role, they're
// moved (removed from the old one first) rather than duplicated.
function joinRole(messageId, userId, roleKey, subclass = null) {
  const party = parties.get(messageId);
  if (!party) return "no-such-party";
  const role = party.roles[roleKey];
  if (!role) return "no-such-role";
  if (role.members.length >= role.cap) return "full";

  removeMember(messageId, userId);
  role.members.push({ userId, subclass });
  return "joined";
}

// Removes a user from whichever role they're currently in (if any).
// Returns true if they were found and removed.
function removeMember(messageId, userId) {
  const party = parties.get(messageId);
  if (!party) return false;
  for (const role of Object.values(party.roles)) {
    const idx = role.members.findIndex((m) => m.userId === userId);
    if (idx !== -1) {
      role.members.splice(idx, 1);
      return true;
    }
  }
  return false;
}

function isFull(party) {
  return Object.values(party.roles).every((role) => role.members.length >= role.cap);
}

function isMember(party, userId) {
  return Object.values(party.roles).some((role) => role.members.some((m) => m.userId === userId));
}

function getAllMemberIds(party) {
  const ids = [];
  for (const role of Object.values(party.roles)) {
    for (const member of role.members) ids.push(member.userId);
  }
  return ids;
}

module.exports = {
  ROLE_LABELS,
  FACTORY_DEFAULT_ROLE_CAPS,
  createParty,
  getParty,
  getAllParties,
  deleteParty,
  rekeyParty,
  updateParty,
  setRoleCaps,
  joinRole,
  removeMember,
  isFull,
  isMember,
  getAllMemberIds,
};
