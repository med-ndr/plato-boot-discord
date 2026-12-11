const { SlashCommandBuilder } = require('discord.js');
const channelService = require('../../services/channelService');
const { resolveControlledChannel } = require('../../utils/permissions');
const { errorEmbed, respond, runAction, successEmbed } = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('reject')
    .setDescription('Block a member from your temporary voice channel')
    .setDMPermission(false)
    .addUserOption((option) => option
      .setName('user')
      .setDescription('Member who should be rejected')
      .setRequired(true)),
  async execute(interaction) {
    const ctx = resolveControlledChannel(interaction, 'manage');
    if (ctx.error) return respond(interaction, { embeds: [errorEmbed(ctx.error)] });
    const user = interaction.options.getUser('user', true);
    await runAction(interaction, async () => {
      const member = await channelService.reject(ctx.channel, ctx.record, user);
      await respond(interaction, { embeds: [successEmbed(`${member} was rejected and disconnected if they were inside.`)] });
    });
  },
};
