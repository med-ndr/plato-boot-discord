const { ChannelType, PermissionFlagsBits } = require('discord.js');
const accessLists = require('../database/models/accessLists');
const channels = require('../database/models/channels');

function isAdmin(member) {
  return Boolean(member?.permissions?.has(PermissionFlagsBits.Administrator));
}

function isOwner(member, record) {
  return Boolean(record?.owner_id && member?.id === record.owner_id);
}

function isCoowner(member, record) {
  return Boolean(record && member && accessLists.isCoowner(record.channel_id, member.id));
}

function can(member, record, action) {
  if (!member || !record) return false;
  if (isAdmin(member) || isOwner(member, record)) return true;
  return action === 'manage' && isCoowner(member, record);
}

function currentManagedChannel(interaction) {
  const voice = interaction.member?.voice?.channel;
  if (!voice || voice.type !== ChannelType.GuildVoice) {
    return { error: 'Join your Plato voice channel, then try again.' };
  }
  const record = channels.getById(voice.id);
  if (!record || record.guild_id !== interaction.guildId) {
    return { error: 'This command only works inside a Plato temporary voice channel.' };
  }
  return { channel: voice, record };
}

function resolveControlledChannel(interaction, action) {
  const current = currentManagedChannel(interaction);
  if (current.error) return current;
  const { channel: voice, record } = current;
  if (!can(interaction.member, record, action)) {
    return action === 'ownership'
      ? { error: 'Only the channel owner or an administrator can do that.' }
      : { error: 'Only the owner, a co-owner, or an administrator can do that.' };
  }
  return { channel: voice, record };
}

async function resolveChannelRecord(interaction, channelId, action) {
  const channel = await interaction.guild.channels.fetch(channelId).catch(() => null);
  if (!channel || channel.type !== ChannelType.GuildVoice) {
    return { error: 'That voice channel no longer exists.' };
  }
  const record = channels.getById(channel.id);
  if (!record || record.guild_id !== interaction.guildId) {
    return { error: 'That channel is no longer managed by Plato.' };
  }
  if (!can(interaction.member, record, action)) {
    return action === 'ownership'
      ? { error: 'Only the channel owner or an administrator can do that.' }
      : { error: 'Only the owner, a co-owner, or an administrator can do that.' };
  }
  return { channel, record };
}

module.exports = {
  isAdmin,
  isOwner,
  isCoowner,
  can,
  resolveControlledChannel,
  resolveChannelRecord,
  currentManagedChannel,
};
