const {
  ActionRowBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
} = require('discord.js');
const { resolveChannelRecord } = require('../../utils/permissions');
const { errorEmbed, respond, runAction, successEmbed } = require('../../utils/embeds');
const { validateUserLimit } = require('../../utils/validators');

function build(channelId, currentLimit = 0) {
  return new ModalBuilder()
    .setCustomId(`plato:modal:limit:${channelId}`)
    .setTitle('User limit')
    .addComponents(
      new ActionRowBuilder().addComponents(
        new TextInputBuilder()
          .setCustomId('limit')
          .setLabel('Limit from 0 to 99 (0 = unlimited)')
          .setStyle(TextInputStyle.Short)
          .setMinLength(1)
          .setMaxLength(2)
          .setRequired(true)
          .setValue(String(currentLimit || 0)),
      ),
    );
}

async function handle(interaction) {
  const channelId = interaction.customId.split(':')[3];
  const ctx = await resolveChannelRecord(interaction, channelId, 'manage');
  if (ctx.error) {
    await respond(interaction, { embeds: [errorEmbed(ctx.error)] });
    return;
  }
  const channelService = require('../../services/channelService');
  await runAction(interaction, async () => {
    const limit = validateUserLimit(interaction.fields.getTextInputValue('limit'));
    await channelService.setLimit(ctx.channel, ctx.record, limit, interaction.user.id);
    const text = limit === 0 ? 'User limit removed.' : `User limit set to **${limit}**.`;
    await respond(interaction, { embeds: [successEmbed(text)] });
  });
}

module.exports = { build, handle };
