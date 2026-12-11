const { SlashCommandBuilder } = require('discord.js');
const channelService = require('../../services/channelService');
const { resolveControlledChannel } = require('../../utils/permissions');
const { errorEmbed, respond, runAction, successEmbed } = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('lock')
    .setDescription('Lock your temporary voice channel')
    .setDMPermission(false),
  async execute(interaction) {
    const ctx = resolveControlledChannel(interaction, 'manage');
    if (ctx.error) return respond(interaction, { embeds: [errorEmbed(ctx.error)] });
    await runAction(interaction, async () => {
      await channelService.lock(ctx.channel, ctx.record, interaction.user.id);
      await respond(interaction, { embeds: [successEmbed('Channel locked. Only permitted members can join.')] });
    });
  },
};
