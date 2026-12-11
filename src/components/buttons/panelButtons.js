const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const channelActions = require('./actions');

const BUTTONS = [
  [
    ['lock', 'Lock', ButtonStyle.Secondary],
    ['unlock', 'Unlock', ButtonStyle.Secondary],
    ['hide', 'Hide', ButtonStyle.Secondary],
    ['unhide', 'Unhide', ButtonStyle.Secondary],
    ['rename', 'Rename', ButtonStyle.Primary],
  ],
  [
    ['limit', 'Limit', ButtonStyle.Primary],
    ['permit', 'Permit', ButtonStyle.Success],
    ['reject', 'Reject', ButtonStyle.Danger],
    ['transfer', 'Transfer', ButtonStyle.Primary],
    ['reset', 'Reset', ButtonStyle.Danger],
  ],
];

function buildPanelRows(channelId) {
  return BUTTONS.map((row) => new ActionRowBuilder().addComponents(
    row.map(([action, label, style]) => new ButtonBuilder()
      .setCustomId(`plato:btn:${action}:${channelId}`)
      .setLabel(label)
      .setStyle(style)),
  ));
}

function parseButton(customId) {
  const [scope, type, action, channelId] = String(customId || '').split(':');
  if (scope !== 'plato' || type !== 'btn' || !action || !channelId) return null;
  return { action, channelId };
}

async function handle(interaction) {
  const parsed = parseButton(interaction.customId);
  if (!parsed) return;
  await channelActions.handleButton(interaction, parsed.action, parsed.channelId);
}

module.exports = {
  buildPanelRows,
  parseButton,
  handle,
};
