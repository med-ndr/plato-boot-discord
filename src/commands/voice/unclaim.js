const { SlashCommandBuilder } = require('discord.js');
const channelService = require('../../services/channelService');
const { resolveControlledChannel } = require('../../utils/permissions');
const { errorEmbed, respond, runAction, successEmbed } = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('unclaim')
    .setDescription('Give up ownership so another member can claim the channel')
    .setDMPermission(false),
  async execute(interaction) {
    const ctx = resolveControlledChannel(interaction, 'ownership');
    if (ctx.error) return respond(interaction, { embeds: [errorEmbed(ctx.error)] });
    await runAction(interaction, async () => {
      await channelService.unclaim(ctx.channel, ctx.record);
      await respond(interaction, {
        embeds: [successEmbed('Ownership removed. Someone in the channel can claim it. If the channel is locked, the next owner may need to permit you.')],
      });
    });
  },
};
