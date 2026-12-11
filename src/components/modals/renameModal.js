const {
  ActionRowBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
} = require('discord.js');
const { resolveChannelRecord } = require('../../utils/permissions');
const { errorEmbed, respond, runAction, successEmbed } = require('../../utils/embeds');

function build(channelId, currentName = '') {
  return new ModalBuilder()
    .setCustomId(`plato:modal:rename:${channelId}`)
    .setTitle('Rename channel')
    .addComponents(
      new ActionRowBuilder().addComponents(
        new TextInputBuilder()
          .setCustomId('name')
          .setLabel('Channel name')
          .setStyle(TextInputStyle.Short)
          .setMinLength(1)
          .setMaxLength(100)
          .setRequired(true)
          .setValue(String(currentName || '').slice(0, 100)),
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
  const name = interaction.fields.getTextInputValue('name');
  const channelService = require('../../services/channelService');
  await runAction(interaction, async () => {
    const clean = await channelService.rename(ctx.channel, ctx.record, name, interaction.user.id);
    await respond(interaction, { embeds: [successEmbed(`Channel renamed to **${clean}**.`)] });
  });
}

module.exports = { build, handle };
