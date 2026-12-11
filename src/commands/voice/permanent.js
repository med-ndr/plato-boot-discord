const { SlashCommandBuilder } = require('discord.js');
const channelService = require('../../services/channelService');
const { resolveControlledChannel } = require('../../utils/permissions');
const { errorEmbed, respond, runAction, successEmbed } = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('permanent')
    .setDescription('Keep your temporary channel when it becomes empty')
    .setDMPermission(false),
  async execute(interaction) {
    const ctx = resolveControlledChannel(interaction, 'manage');
    if (ctx.error) return respond(interaction, { embeds: [errorEmbed(ctx.error)] });
    const enabled = !ctx.record.permanent;
    await runAction(interaction, async () => {
      await channelService.setPermanent(ctx.channel, ctx.record, enabled);
      await respond(interaction, {
        embeds: [successEmbed(enabled
          ? 'This channel will stay open when everyone leaves.'
          : 'This channel will be deleted when it becomes empty.')],
      });
    });
  },
};
