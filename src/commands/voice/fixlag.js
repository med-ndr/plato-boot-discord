const { SlashCommandBuilder } = require('discord.js');
const channelService = require('../../services/channelService');
const { resolveControlledChannel } = require('../../utils/permissions');
const { errorEmbed, respond, runAction, successEmbed } = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('fixlag')
    .setDescription('Recreate your voice channel and move everyone to clear a stuck connection')
    .setDMPermission(false),
  async execute(interaction) {
    const ctx = resolveControlledChannel(interaction, 'manage');
    if (ctx.error) return respond(interaction, { embeds: [errorEmbed(ctx.error)] });
    await runAction(interaction, async () => {
      const replacement = await channelService.fixlag(ctx.channel, ctx.record);
      await respond(interaction, { embeds: [successEmbed(`Moved everyone to the fresh channel ${replacement}.`)] });
    });
  },
};
