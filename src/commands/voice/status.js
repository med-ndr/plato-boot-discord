const { SlashCommandBuilder } = require('discord.js');
const channelService = require('../../services/channelService');
const { resolveControlledChannel } = require('../../utils/permissions');
const { errorEmbed, respond, runAction, successEmbed } = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('status')
    .setDescription('Set the status shown on your temporary voice channel')
    .setDMPermission(false)
    .addStringOption((option) => option
      .setName('status')
      .setDescription('Status text, or clear to remove it')
      .setMaxLength(500)
      .setRequired(true)),
  async execute(interaction) {
    const ctx = resolveControlledChannel(interaction, 'manage');
    if (ctx.error) return respond(interaction, { embeds: [errorEmbed(ctx.error)] });
    const status = interaction.options.getString('status', true);
    await runAction(interaction, async () => {
      const saved = await channelService.setStatus(ctx.channel, ctx.record, status, interaction.user.id);
      await respond(interaction, {
        embeds: [successEmbed(saved ? `Status set to **${saved}**.` : 'Voice status cleared.')],
      });
    });
  },
};
