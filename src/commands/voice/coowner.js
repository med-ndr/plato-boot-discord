const { SlashCommandBuilder } = require('discord.js');
const channelService = require('../../services/channelService');
const ownership = require('../../services/ownershipService');
const { resolveControlledChannel } = require('../../utils/permissions');
const { errorEmbed, infoEmbed, respond, runAction, successEmbed } = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('coowner')
    .setDescription('Manage co-owners who can control your temporary channel')
    .setDMPermission(false)
    .addSubcommand((sub) => sub.setName('list').setDescription('List the co-owners'))
    .addSubcommand((sub) => sub
      .setName('add')
      .setDescription('Add a co-owner')
      .addUserOption((option) => option.setName('user').setDescription('Member to add').setRequired(true)))
    .addSubcommand((sub) => sub
      .setName('remove')
      .setDescription('Remove a co-owner')
      .addUserOption((option) => option.setName('user').setDescription('Member to remove').setRequired(true))),
  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const ctx = resolveControlledChannel(interaction, sub === 'list' ? 'manage' : 'ownership');
    if (ctx.error) return respond(interaction, { embeds: [errorEmbed(ctx.error)] });
    if (sub === 'list') {
      const ids = ownership.listCoowners(ctx.record.channel_id);
      const value = ids.length ? ids.map((id) => `<@${id}>`).join('\n') : 'No co-owners yet.';
      return respond(interaction, { embeds: [infoEmbed('Co-owners', value)] });
    }
    const user = interaction.options.getUser('user', true);
    await runAction(interaction, async () => {
      if (sub === 'add') {
        const member = await channelService.addCoowner(ctx.channel, ctx.record, user);
        await respond(interaction, { embeds: [successEmbed(`${member} can now manage this channel.`)] });
        return;
      }
      const member = await channelService.removeCoowner(ctx.channel, ctx.record, user);
      await respond(interaction, { embeds: [successEmbed(`${member} is no longer a co-owner.`)] });
    });
  },
};
