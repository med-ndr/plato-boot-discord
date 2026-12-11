const { SlashCommandBuilder } = require('discord.js');
const channelService = require('../../services/channelService');
const { resolveControlledChannel } = require('../../utils/permissions');
const { errorEmbed, respond, runAction, successEmbed } = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('cpanel')
    .setDescription('Open the voice control panel. Prefix alias: .v')
    .setDMPermission(false),
  async execute(interaction) {
    const ctx = resolveControlledChannel(interaction, 'manage');
    if (ctx.error) return respond(interaction, { embeds: [errorEmbed(ctx.error)] });
    await runAction(interaction, async () => {
      await channelService.publishPanel(ctx.channel, ctx.record);
      await respond(interaction, { embeds: [successEmbed('Control panel updated. You can also open it with `.v`.')] });
    });
  },
};
