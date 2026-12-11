const { SlashCommandBuilder } = require('discord.js');
const channelService = require('../../services/channelService');
const { resolveControlledChannel } = require('../../utils/permissions');
const { errorEmbed, respond, runAction, successEmbed } = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('rename')
    .setDescription('Rename your temporary voice channel')
    .setDMPermission(false)
    .addStringOption((option) => option
      .setName('name')
      .setDescription('New channel name')
      .setMinLength(1)
      .setMaxLength(100)
      .setRequired(true)),
  async execute(interaction) {
    const ctx = resolveControlledChannel(interaction, 'manage');
    if (ctx.error) return respond(interaction, { embeds: [errorEmbed(ctx.error)] });
    const name = interaction.options.getString('name', true);
    await runAction(interaction, async () => {
      const clean = await channelService.rename(ctx.channel, ctx.record, name, interaction.user.id);
      await respond(interaction, { embeds: [successEmbed(`Channel renamed to **${clean}**.`)] });
    });
  },
};
