const { SlashCommandBuilder } = require('discord.js');
const channelService = require('../../services/channelService');
const { resolveControlledChannel } = require('../../utils/permissions');
const { errorEmbed, infoEmbed, respond, runAction, successEmbed } = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('whitelist')
    .setDescription('Manage members who can always join your channel')
    .setDMPermission(false)
    .addSubcommand((sub) => sub
      .setName('add')
      .setDescription('Allow a member to join')
      .addUserOption((option) => option.setName('user').setDescription('Member to permit').setRequired(true)))
    .addSubcommand((sub) => sub
      .setName('remove')
      .setDescription('Remove a member from the whitelist')
      .addUserOption((option) => option.setName('user').setDescription('Member to remove').setRequired(true)))
    .addSubcommand((sub) => sub
      .setName('clear')
      .setDescription('Remove everyone from the whitelist')),
  async execute(interaction) {
    const ctx = resolveControlledChannel(interaction, 'manage');
    if (ctx.error) return respond(interaction, { embeds: [errorEmbed(ctx.error)] });
    const sub = interaction.options.getSubcommand();
    await runAction(interaction, async () => {
      if (sub === 'clear') {
        await channelService.clearList(ctx.channel, ctx.record, 'whitelist');
        await respond(interaction, { embeds: [successEmbed('Whitelist cleared.')] });
        return;
      }
      const user = interaction.options.getUser('user', true);
      if (sub === 'add') {
        const member = await channelService.permit(ctx.channel, ctx.record, user);
        await respond(interaction, { embeds: [successEmbed(`${member} was added to the whitelist.`)] });
        return;
      }
      const member = await channelService.unpermit(ctx.channel, ctx.record, user);
      await respond(interaction, { embeds: [successEmbed(`${member} was removed from the whitelist.`)] });
    });
  },
};
