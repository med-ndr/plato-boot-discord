const { SlashCommandBuilder } = require('discord.js');
const channelService = require('../../services/channelService');
const { resolveControlledChannel } = require('../../utils/permissions');
const { errorEmbed, respond, runAction, successEmbed } = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('owner')
    .setDescription('Set the owner of your temporary voice channel')
    .setDMPermission(false)
    .addUserOption((option) => option
      .setName('user')
      .setDescription('Member who should own the channel')
      .setRequired(true)),
  async execute(interaction) {
    const ctx = resolveControlledChannel(interaction, 'ownership');
    if (ctx.error) return respond(interaction, { embeds: [errorEmbed(ctx.error)] });
    const user = interaction.options.getUser('user', true);
    await runAction(interaction, async () => {
      const member = await channelService.transfer(ctx.channel, ctx.record, user);
      await respond(interaction, { embeds: [successEmbed(`${member} is now the channel owner.`)] });
    });
  },
};
