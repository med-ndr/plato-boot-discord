const { SlashCommandBuilder } = require('discord.js');
const channelService = require('../../services/channelService');
const { resolveControlledChannel } = require('../../utils/permissions');
const { errorEmbed, respond, runAction, successEmbed } = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('limit')
    .setDescription('Set the user limit for your temporary voice channel')
    .setDMPermission(false)
    .addIntegerOption((option) => option
      .setName('amount')
      .setDescription('User limit from 0 to 99. 0 means unlimited.')
      .setMinValue(0)
      .setMaxValue(99)
      .setRequired(true)),
  async execute(interaction) {
    const ctx = resolveControlledChannel(interaction, 'manage');
    if (ctx.error) return respond(interaction, { embeds: [errorEmbed(ctx.error)] });
    const amount = interaction.options.getInteger('amount', true);
    await runAction(interaction, async () => {
      await channelService.setLimit(ctx.channel, ctx.record, amount, interaction.user.id);
      const text = amount === 0 ? 'User limit removed.' : `User limit set to **${amount}**.`;
      await respond(interaction, { embeds: [successEmbed(text)] });
    });
  },
};
