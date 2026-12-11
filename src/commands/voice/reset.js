const { SlashCommandBuilder } = require('discord.js');
const channelService = require('../../services/channelService');
const { resolveControlledChannel } = require('../../utils/permissions');
const { errorEmbed, respond, runAction, successEmbed } = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('reset')
    .setDescription('Reset your channel name, limit, visibility, and whitelist')
    .setDMPermission(false),
  async execute(interaction) {
    const ctx = resolveControlledChannel(interaction, 'manage');
    if (ctx.error) return respond(interaction, { embeds: [errorEmbed(ctx.error)] });
    await runAction(interaction, async () => {
      await channelService.reset(ctx.channel, ctx.record, interaction.user.id);
      await respond(interaction, {
        embeds: [successEmbed('Channel name, limit, lock, hide, status, and whitelist were reset. The blacklist was kept.')],
      });
    });
  },
};
