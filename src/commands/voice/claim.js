const { SlashCommandBuilder } = require('discord.js');
const channelService = require('../../services/channelService');
const { currentManagedChannel } = require('../../utils/permissions');
const { errorEmbed, respond, runAction, successEmbed } = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('claim')
    .setDescription('Claim a temporary channel whose owner has left')
    .setDMPermission(false),
  async execute(interaction) {
    const ctx = currentManagedChannel(interaction);
    if (ctx.error) return respond(interaction, { embeds: [errorEmbed(ctx.error)] });
    await runAction(interaction, async () => {
      await channelService.claim(ctx.channel, ctx.record, interaction.member);
      await respond(interaction, { embeds: [successEmbed('You now own this channel.')] });
    });
  },
};
