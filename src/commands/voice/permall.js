const { SlashCommandBuilder } = require('discord.js');
const channelService = require('../../services/channelService');
const { resolveControlledChannel } = require('../../utils/permissions');
const { errorEmbed, respond, runAction, successEmbed } = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('permall')
    .setDescription('Permit every member currently in your temporary voice channel')
    .setDMPermission(false),
  async execute(interaction) {
    const ctx = resolveControlledChannel(interaction, 'manage');
    if (ctx.error) return respond(interaction, { embeds: [errorEmbed(ctx.error)] });
    await runAction(interaction, async () => {
      const count = await channelService.permitAll(ctx.channel, ctx.record);
      await respond(interaction, { embeds: [successEmbed(`Permitted **${count}** member${count === 1 ? '' : 's'} in this channel.`)] });
    });
  },
};
