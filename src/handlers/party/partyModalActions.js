const { MessageFlags } = require("discord.js");
const { getParty, isMember, getAllMemberIds, updateParty, setRoleCaps } = require("../partyManager");
const { ROLES } = require("../roleClasses");
const { parseComposition, fillCaps, validateCaps, capsEqual } = require("./partyComposition");
const { isLeaderOrAdmin } = require("../shared/permissions");
const { refreshPartyMessage } = require("./partyMessages");
const { t } = require("../../i18n");

// customId format: party:pingmodal:<messageId>
async function handlePingModalSubmit(interaction, parts) {
  const [, , messageId] = parts;
  const party = getParty(messageId);
  if (!party) {
    return interaction.reply({
      content: t(interaction.guildId, "common.partyGone"),
      flags: MessageFlags.Ephemeral,
    });
  }

  // Double-check membership at submit time too — someone could leave the
  // party in the time between opening the modal and submitting it.
  if (!isMember(party, interaction.user.id) && !isLeaderOrAdmin(interaction, party)) {
    return interaction.reply({
      content: t(interaction.guildId, "party.ping.needToJoin"),
      flags: MessageFlags.Ephemeral,
    });
  }

  const message = interaction.fields.getTextInputValue("message");
  const memberIds = getAllMemberIds(party);
  const mentions = memberIds.map((id) => `<@${id}>`).join(" ");

  return interaction.reply({
    content: t(interaction.guildId, "party.ping.broadcast", {
      username: interaction.user.username,
      activity: party.activity,
      message,
      mentions,
    }),
  });
}

// Turns the structured problems from partyComposition.js into translated lines.
function describeCompositionError(guildId, error) {
  return "• " + t(guildId, `party.edit.error.${error.code}`, {
    line: error.line,
    name: error.name,
    role: error.role,
    members: error.members,
    max: error.max,
    total: error.total,
    roles: ROLES.map((r) => r.label).join(", "),
  });
}

// customId format: party:editmodal:<messageId>
async function handleEditModalSubmit(interaction, parts) {
  const [, , messageId] = parts;
  const party = getParty(messageId);
  if (!party) {
    return interaction.reply({
      content: t(interaction.guildId, "common.partyGone"),
      flags: MessageFlags.Ephemeral,
    });
  }

  // Re-check permission at submit time too — someone could lose
  // leader/admin status (or the party could change leader) between
  // opening the modal and submitting it.
  if (!isLeaderOrAdmin(interaction, party)) {
    return interaction.reply({
      content: t(interaction.guildId, "party.edit.denied"),
      flags: MessageFlags.Ephemeral,
    });
  }

  const guildId = interaction.guildId;
  const field = (name) => interaction.fields.getTextInputValue(name).trim();

  // --- details: title, time, note, nest type ---
  // A blank title would leave the party nameless, so it's treated as "keep
  // the current one". Blank time/note/nest type clear that line.
  const next = {
    activity: field("activity") || party.activity,
    time: field("time") || null,
    note: field("note") || null,
    nestType: field("nestType") || null,
  };
  const changed = [];
  if (next.activity !== party.activity) changed.push("activity");
  if (next.time !== party.time) changed.push("time");
  if (next.note !== party.note) changed.push("note");
  if (next.nestType !== party.nestType) changed.push("nestType");
  updateParty(messageId, next);

  // --- slots ---
  // Only applied if everything about it is valid. If not, the details above
  // are still saved, and the reply explains what to fix.
  const compositionText = field("composition");
  let compositionErrors = [];
  if (compositionText) {
    const { caps: typed, errors: parseErrors } = parseComposition(compositionText);
    compositionErrors = parseErrors;
    if (compositionErrors.length === 0) {
      const caps = fillCaps(party, typed);
      compositionErrors = validateCaps(party, caps);
      if (compositionErrors.length === 0 && !capsEqual(party, caps)) {
        setRoleCaps(messageId, caps);
        changed.push("slots");
      }
    }
  }

  if (changed.length > 0) {
    await refreshPartyMessage(interaction.client, party, guildId);
  }

  const lines = [];
  if (changed.length > 0) {
    const names = changed.map((name) => t(guildId, `party.edit.field.${name}`)).join(", ");
    lines.push(t(guildId, "party.edit.confirm", { changes: names }));
  } else if (compositionErrors.length === 0) {
    lines.push(t(guildId, "party.edit.noChanges"));
  }
  if (compositionErrors.length > 0) {
    lines.push(
      t(guildId, "party.edit.slotsRejected", {
        errors: compositionErrors.map((error) => describeCompositionError(guildId, error)).join("\n"),
      })
    );
    // Modals close on submit, so hand the text back to copy rather than
    // making the person retype it.
    lines.push(t(guildId, "party.edit.retry", { text: compositionText.slice(0, 600) }));
  }

  return interaction.reply({
    content: lines.join("\n\n"),
    flags: MessageFlags.Ephemeral,
  });
}

module.exports = { handlePingModalSubmit, handleEditModalSubmit };
