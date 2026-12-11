const { ActionRowBuilder, MessageFlags, UserSelectMenuBuilder } = require('discord.js');
const { resolveChannelRecord } = require('../../utils/permissions');
const { errorEmbed, respond, runAction, successEmbed } = require('../../utils/embeds');
const renameModal = require('../modals/renameModal');
const limitModal = require('../modals/limitModal');

const LEVEL = {
  lock: 'manage',
  unlock: 'manage',
  hide: 'manage',
  unhide: 'manage',
  rename: 'manage',
  limit: 'manage',
  permit: 'manage',
  reject: 'manage',
  transfer: 'ownership',
  reset: 'manage',
};

function userPicker(action, channelId, placeholder) {
  return new ActionRowBuilder().addComponents(
    new UserSelectMenuBuilder()
      .setCustomId(`plato:sel:${action}:${channelId}`)
      .setPlaceholder(placeholder)
      .setMinValues(1)
      .setMaxValues(1),
  );
}

async function handleButton(interaction, action, channelId) {
  const level = LEVEL[action];
  if (!level) return;
  const ctx = await resolveChannelRecord(interaction, channelId, level);
  if (ctx.error) {
    await respond(interaction, { embeds: [errorEmbed(ctx.error)] });
    return;
  }

  if (action === 'rename') {
    await interaction.showModal(renameModal.build(channelId, ctx.channel.name));
    return;
  }
  if (action === 'limit') {
    await interaction.showModal(limitModal.build(channelId, ctx.channel.userLimit));
    return;
  }
  if (action === 'permit') {
    await interaction.reply({
      components: [userPicker('permit', channelId, 'Select a member to permit')],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  if (action === 'reject') {
    await interaction.reply({
      components: [userPicker('reject', channelId, 'Select a member to reject')],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  if (action === 'transfer') {
    await interaction.reply({
      components: [userPicker('transfer', channelId, 'Select the new owner')],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const channelService = require('../../services/channelService');
  const messages = {
    lock: 'Channel locked. Only permitted members can join.',
    unlock: 'Channel unlocked.',
    hide: 'Channel hidden from members who are not permitted.',
    unhide: 'Channel is visible again.',
    reset: 'Channel name, limit, lock, hide, status, and whitelist were reset. The blacklist was kept.',
  };

  await runAction(interaction, async () => {
    if (action === 'lock') await channelService.lock(ctx.channel, ctx.record, interaction.user.id);
    if (action === 'unlock') await channelService.unlock(ctx.channel, ctx.record, interaction.user.id);
    if (action === 'hide') await channelService.hide(ctx.channel, ctx.record, interaction.user.id);
    if (action === 'unhide') await channelService.unhide(ctx.channel, ctx.record, interaction.user.id);
    if (action === 'reset') await channelService.reset(ctx.channel, ctx.record, interaction.user.id);
    await respond(interaction, { embeds: [successEmbed(messages[action])] });
  });
}

module.exports = {
  handleButton,
  userPicker,
};
