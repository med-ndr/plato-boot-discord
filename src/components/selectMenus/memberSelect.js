const { resolveChannelRecord } = require('../../utils/permissions');
const { errorEmbed, respond, runAction, successEmbed } = require('../../utils/embeds');

const LEVEL = {
  permit: 'manage',
  reject: 'manage',
  transfer: 'ownership',
};

async function handle(interaction) {
  const [, , action, channelId] = interaction.customId.split(':');
  const level = LEVEL[action];
  if (!level) return;
  const ctx = await resolveChannelRecord(interaction, channelId, level);
  if (ctx.error) {
    await respond(interaction, { embeds: [errorEmbed(ctx.error)] });
    return;
  }
  const user = await interaction.client.users.fetch(interaction.values[0]).catch(() => null);
  if (!user) {
    await respond(interaction, { embeds: [errorEmbed('That user could not be found.')] });
    return;
  }
  const channelService = require('../../services/channelService');
  await runAction(interaction, async () => {
    if (action === 'permit') {
      const member = await channelService.permit(ctx.channel, ctx.record, user);
      await respond(interaction, { embeds: [successEmbed(`${member} can join this channel.`)] });
      return;
    }
    if (action === 'reject') {
      const member = await channelService.reject(ctx.channel, ctx.record, user);
      await respond(interaction, { embeds: [successEmbed(`${member} was rejected and disconnected if they were inside.`)] });
      return;
    }
    const member = await channelService.transfer(ctx.channel, ctx.record, user);
    await respond(interaction, { embeds: [successEmbed(`Ownership transferred to ${member}.`)] });
  });
}

module.exports = { handle };
