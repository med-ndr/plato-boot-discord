const { SlashCommandBuilder } = require('discord.js');
const channelService = require('../../services/channelService');
const { resolveControlledChannel } = require('../../utils/permissions');
const { errorEmbed, respond, runAction, successEmbed } = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('blacklist')
    .setDescription('Manage members who are blocked from your channel')
    .setDMPermission(false)
    .addSubcommand((sub) => sub
      .setName('add')
      .setDescription('Block a member from the channel')
      .addUserOption((option) => option.setName('user').setDescription('Member to reject').setRequired(true)))
    .addSubcommand((sub) => sub
      .setName('remove')
      .setDescription('Remove a member from the blacklist')
      .addUserOption((option) => option.setName('user').setDescription('Member to unblock').setRequired(true)))
    .addSubcommand((sub) => sub
      .setName('clear')
      .setDescription('Remove everyone from the blacklist')),
  async execute(interaction) {
    const ctx = resolveControlledChannel(interaction, 'manage');
    if (ctx.error) return respond(interaction, { embeds: [errorEmbed(ctx.error)] });
    const sub = interaction.options.getSubcommand();
    await runAction(interaction, async () => {
      if (sub === 'clear') {
        await channelService.clearList(ctx.channel, ctx.record, 'blacklist');
        await respond(interaction, { embeds: [successEmbed('Blacklist cleared.')] });
        return;
      }
      const user = interaction.options.getUser('user', true);
      if (sub === 'add') {
        const member = await channelService.reject(ctx.channel, ctx.record, user);
        await respond(interaction, { embeds: [successEmbed(`${member} was added to the blacklist.`)] });
        return;
      }
      const member = await channelService.unreject(ctx.channel, ctx.record, user);
      await respond(interaction, { embeds: [successEmbed(`${member} was removed from the blacklist.`)] });
    });
  },
};
