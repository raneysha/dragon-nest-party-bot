const { ROLES } = require("../roleClasses");

// Adds one "slots" integer option per configured role (paladins, healers, …)
// to a slash-command (sub)command, so the options always match
// src/config/classes.js. `describe(role)` customizes the help text.
function addRoleSlotOptions(builder, describe = (role) => role.description) {
  for (const role of ROLES) {
    builder.addIntegerOption((opt) =>
      opt.setName(role.option).setDescription(describe(role)).setMinValue(0)
    );
  }
  return builder;
}

module.exports = { addRoleSlotOptions };
