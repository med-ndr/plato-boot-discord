const { ChannelType, PermissionFlagsBits } = require('discord.js');
const config = require('../config/config');
const guildSettings = require('../database/models/guildSettings');
const preferences = require('../database/models/preferences');
const ownership = require('./ownershipService');
const voiceTracking = require('./voiceTrackingService');
const logger = require('../utils/logger');
const {
  UserError,
  formatChannelName,
  validateChannelName,
  validateStatus,
  validateUserLimit,
} = require('../utils/validators');
const { panelEmbed } = require('../utils/embeds');

const pending = new Set();
const suppressDelete = new Set();
const tails = new Map();

function enqueue(guildId, task) {
  const previous = tails.get(guildId) || Promise.resolve();
  const run = previous.then(task, task);
  const tracked = run.finally(() => {
    if (tails.get(guildId) === tracked) tails.delete(guildId);
  });
  tails.set(guildId, tracked);
  return run;
}

function humans(channel) {
  return channel.members.filter((member) => !member.user.bot);
}

function flags(...bits) {
  return bits.filter((bit) => typeof bit === 'bigint');
}

function buildOverwrites(guild, record) {
  const everyoneAllow = flags(
    PermissionFlagsBits.Speak,
    PermissionFlagsBits.Stream,
    PermissionFlagsBits.UseVAD,
  );
  const everyoneDeny = [];
  if (record.hidden) everyoneDeny.push(PermissionFlagsBits.ViewChannel);
  else everyoneAllow.push(PermissionFlagsBits.ViewChannel);
  if (record.locked) everyoneDeny.push(PermissionFlagsBits.Connect);
  else everyoneAllow.push(PermissionFlagsBits.Connect);

  const manager = flags(
    PermissionFlagsBits.ViewChannel,
    PermissionFlagsBits.Connect,
    PermissionFlagsBits.Speak,
    PermissionFlagsBits.Stream,
    PermissionFlagsBits.UseVAD,
    PermissionFlagsBits.PrioritySpeaker,
    PermissionFlagsBits.ManageChannels,
    PermissionFlagsBits.MoveMembers,
    PermissionFlagsBits.MuteMembers,
    PermissionFlagsBits.DeafenMembers,
    PermissionFlagsBits.SetVoiceChannelStatus,
  );
  const trusted = flags(
    PermissionFlagsBits.ViewChannel,
    PermissionFlagsBits.Connect,
    PermissionFlagsBits.Speak,
    PermissionFlagsBits.Stream,
    PermissionFlagsBits.ManageChannels,
    PermissionFlagsBits.MoveMembers,
    PermissionFlagsBits.MuteMembers,
    PermissionFlagsBits.SetVoiceChannelStatus,
  );
  const permitted = flags(
    PermissionFlagsBits.ViewChannel,
    PermissionFlagsBits.Connect,
    PermissionFlagsBits.Speak,
    PermissionFlagsBits.Stream,
  );
  const denied = flags(
    PermissionFlagsBits.ViewChannel,
    PermissionFlagsBits.Connect,
    PermissionFlagsBits.Speak,
  );

  const overwrites = [
    { id: guild.roles.everyone.id, allow: everyoneAllow, deny: everyoneDeny },
    {
      id: guild.client.user.id,
      allow: flags(
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.Connect,
        PermissionFlagsBits.Speak,
        PermissionFlagsBits.ManageChannels,
        PermissionFlagsBits.MoveMembers,
        PermissionFlagsBits.MuteMembers,
      ),
    },
  ];

  const seen = new Set([guild.roles.everyone.id, guild.client.user.id]);
  const push = (userId, allow, deny = []) => {
    if (!userId || seen.has(userId)) return;
    seen.add(userId);
    overwrites.push({ id: userId, allow, deny });
  };

  push(record.owner_id, manager);
  if (record.channel_id && record.channel_id !== 'pending') {
    for (const userId of ownership.listCoowners(record.channel_id)) push(userId, trusted);
    for (const userId of ownership.listWhitelist(record.channel_id)) push(userId, permitted);
    for (const userId of ownership.listBlacklist(record.channel_id)) push(userId, [], denied);
  }
  return overwrites;
}

async function syncOverwrites(channel, record) {
  await channel.permissionOverwrites.set(buildOverwrites(channel.guild, record), 'Plato access sync');
  return record;
}

function remember(record, actorId, patch) {
  if (!record?.owner_id || record.owner_id !== actorId) return;
  preferences.upsert(record.guild_id, actorId, patch);
}

async function asMember(guild, userOrMember) {
  if (userOrMember?.user && userOrMember.guild) {
    if (userOrMember.user.bot) throw new UserError('Choose a member. Bots cannot receive channel access.');
    return userOrMember;
  }
  if (!userOrMember || userOrMember.bot) {
    throw new UserError('Choose a member. Bots cannot receive channel access.');
  }
  const member = await guild.members.fetch(userOrMember.id).catch(() => null);
  if (!member) throw new UserError('That user is not in this server.');
  return member;
}

async function applyStatus(channel, status) {
  if (typeof channel.setStatus !== 'function') {
    throw new UserError('Voice channel status is unavailable.');
  }
  try {
    await channel.setStatus(status);
  } catch (error) {
    if (error?.code === 50013) {
      throw new UserError('I need permission to set the voice channel status.');
    }
    logger.warn(`Voice status update failed: ${error.message}`);
    throw new UserError('Could not set the voice status. The server may not allow channel statuses.');
  }
}

async function publishPanel(channel, record) {
  if (!channel || !record) return;
  const { buildPanelRows } = require('../components/buttons/panelButtons');
  const settings = guildSettings.ensure(channel.guild.id);
  let target = channel;
  if (settings.interface_channel_id) {
    const interfaceChannel = await channel.guild.channels.fetch(settings.interface_channel_id).catch(() => null);
    if (interfaceChannel?.isTextBased()) target = interfaceChannel;
  }
  if (!target.isTextBased()) return;

  const embed = panelEmbed({
    channel,
    record,
    coowners: ownership.listCoowners(record.channel_id),
    whitelistCount: ownership.listWhitelist(record.channel_id).length,
    blacklistCount: ownership.listBlacklist(record.channel_id).length,
  });
  const components = buildPanelRows(record.channel_id);

  if (record.panel_message_id && record.panel_channel_id) {
    const previous = await channel.guild.channels.fetch(record.panel_channel_id).catch(() => null);
    if (previous?.isTextBased()) {
      const message = await previous.messages.fetch(record.panel_message_id).catch(() => null);
      if (message && previous.id === target.id) {
        await message.edit({ embeds: [embed], components });
        return;
      }
      if (message) await message.delete().catch(() => null);
    }
  }

  const sent = await target.send({ embeds: [embed], components });
  ownership.setPanel(record.channel_id, target.id, sent.id);
}

async function safePanel(channel, record) {
  try {
    await publishPanel(channel, record);
  } catch (error) {
    logger.warn(`Control panel update failed for ${channel?.id}: ${error.message}`);
  }
}

async function createVoiceChannel(guild, { name, parent, userLimit, overwrites }) {
  const options = {
    name,
    type: ChannelType.GuildVoice,
    permissionOverwrites: overwrites,
    reason: 'Plato join to create',
  };
  if (parent) options.parent = parent;
  if (userLimit > 0) options.userLimit = Math.min(userLimit, config.limits.userLimit);
  const bitrate = Math.min(64000, guild.maximumBitrate || 64000);
  if (bitrate >= 8000) options.bitrate = bitrate;
  try {
    return await guild.channels.create(options);
  } catch (error) {
    if (!options.parent) throw error;
    logger.warn(`Retrying channel creation without a category: ${error.message}`);
    delete options.parent;
    return guild.channels.create(options);
  }
}

async function findLiveOwned(guild, userId) {
  const rows = ownership.getOwned(guild.id, userId);
  for (const row of rows) {
    const channel = await guild.channels.fetch(row.channel_id).catch(() => null);
    if (channel) return channel;
    ownership.deleteChannel(row.channel_id);
  }
  return null;
}

async function notify(member, text) {
  try {
    const settings = guildSettings.get(member.guild.id);
    if (settings?.interface_channel_id) {
      const textChannel = await member.guild.channels.fetch(settings.interface_channel_id).catch(() => null);
      if (textChannel?.isTextBased()) {
        await textChannel.send({ content: `${member} ${text}` });
        return;
      }
    }
    await member.send({ content: text }).catch(() => null);
  } catch (error) {
    logger.warn(`Could not notify ${member.id}: ${error.message}`);
  }
}

async function deleteManaged(channel, record, reason) {
  if (record?.panel_message_id && record.panel_channel_id && record.panel_channel_id !== channel.id) {
    const textChannel = await channel.guild.channels.fetch(record.panel_channel_id).catch(() => null);
    if (textChannel?.isTextBased()) {
      const message = await textChannel.messages.fetch(record.panel_message_id).catch(() => null);
      if (message) await message.delete().catch(() => null);
    }
  }
  suppressDelete.add(channel.id);
  try {
    await channel.delete(reason || 'Plato empty temporary channel').catch((error) => {
      if (error.code !== 10003) logger.warn(`Could not delete ${channel.id}: ${error.message}`);
    });
  } finally {
    ownership.deleteChannel(channel.id);
    suppressDelete.delete(channel.id);
  }
}

async function createChannelFor(member, settings) {
  const prefs = preferences.get(member.guild.id, member.id);
  const template = prefs?.name_template || settings.name_template || config.voice.defaultTemplate;
  const userLimit = prefs?.user_limit == null ? Number(settings.default_user_limit) || 0 : Number(prefs.user_limit);
  const locked = prefs?.locked ? 1 : 0;
  const hidden = prefs?.hidden ? 1 : 0;
  const statusText = prefs?.status_text || null;
  const parent = settings.category_id || member.voice?.channel?.parentId || null;
  const seed = {
    channel_id: 'pending',
    guild_id: member.guild.id,
    owner_id: member.id,
    locked,
    hidden,
    permanent: 0,
    status_text: statusText,
  };

  const channel = await createVoiceChannel(member.guild, {
    name: formatChannelName(template, member),
    parent,
    userLimit,
    overwrites: buildOverwrites(member.guild, seed),
  });

  const record = ownership.createChannel({
    channel_id: channel.id,
    guild_id: member.guild.id,
    owner_id: member.id,
    locked,
    hidden,
    permanent: 0,
    status_text: statusText,
  });

  if (member.voice?.channelId !== settings.lobby_channel_id) {
    await deleteManaged(channel, record, 'Creator left the lobby');
    return;
  }

  try {
    await member.voice.setChannel(channel, 'Plato temporary channel');
  } catch (error) {
    await deleteManaged(channel, record, 'Could not move the member');
    throw error;
  }

  if (statusText) {
    await applyStatus(channel, statusText).catch((error) => logger.warn(error.message));
  }
  voiceTracking.recordChannelCreated(member.guild.id, member.id);
  await safePanel(channel, ownership.getChannel(channel.id));
  logger.info(`Created channel ${channel.id} for ${member.user.tag} in ${member.guild.id}`);
}

async function createFromLobby(state) {
  const guild = state.guild;
  const member = state.member || await guild.members.fetch(state.id).catch(() => null);
  if (!member || member.user.bot) return;
  const settings = guildSettings.ensure(guild.id);
  if (!settings.lobby_channel_id || member.voice?.channelId !== settings.lobby_channel_id) return;

  const key = `${guild.id}:${member.id}`;
  if (pending.has(key)) return;
  pending.add(key);
  try {
    const existing = await findLiveOwned(guild, member.id);
    if (existing) {
      if (member.voice?.channelId !== existing.id) {
        await member.voice.setChannel(existing, 'Plato existing channel');
      }
      return;
    }
    await createChannelFor(member, settings);
  } catch (error) {
    logger.error(`Join-to-create failed for ${member.id} in ${guild.id}`, error);
    await notify(member, 'I could not create your voice channel. Check that I can manage channels and move members in the lobby category.');
  } finally {
    pending.delete(key);
  }
}

async function onJoined(state) {
  const member = state.member || await state.guild.members.fetch(state.id).catch(() => null);
  if (!member || member.user.bot) return;
  const record = ownership.getChannel(state.channelId);
  if (record && ownership.isBlacklisted(record.channel_id, member.id)) {
    await member.voice.disconnect('Plato blacklist').catch(() => null);
    return;
  }
  const settings = guildSettings.get(state.guild.id);
  if (!settings?.lobby_channel_id || state.channelId !== settings.lobby_channel_id) return;
  await enqueue(state.guild.id, () => createFromLobby(state));
}

async function onLeft(state) {
  if (!state.channelId || suppressDelete.has(state.channelId)) return;
  const record = ownership.getChannel(state.channelId);
  if (!record || record.permanent) return;
  const channel = state.channel || await state.guild.channels.fetch(state.channelId).catch(() => null);
  if (!channel) {
    ownership.deleteChannel(state.channelId);
    return;
  }
  if (humans(channel).size === 0) {
    await deleteManaged(channel, record, 'Plato empty temporary channel');
  }
}

async function handleVoiceState(oldState, newState) {
  if (oldState.channelId && oldState.channelId !== newState.channelId) {
    await onLeft(oldState);
  }
  if (newState.channelId && oldState.channelId !== newState.channelId) {
    await onJoined(newState);
  }
}

async function refresh(channel, record, actorId, patch, prefPatch) {
  const updated = Object.keys(patch).length ? ownership.updateChannel(channel.id, patch) : record;
  if (prefPatch) remember(updated, actorId, prefPatch);
  await syncOverwrites(channel, updated);
  await safePanel(channel, updated);
  return updated;
}

async function lock(channel, record, actorId) {
  return refresh(channel, record, actorId, { locked: 1 }, { locked: 1 });
}

async function unlock(channel, record, actorId) {
  return refresh(channel, record, actorId, { locked: 0 }, { locked: 0 });
}

async function hide(channel, record, actorId) {
  return refresh(channel, record, actorId, { hidden: 1 }, { hidden: 1 });
}

async function unhide(channel, record, actorId) {
  return refresh(channel, record, actorId, { hidden: 0 }, { hidden: 0 });
}

async function rename(channel, record, name, actorId) {
  const clean = validateChannelName(name);
  await channel.setName(clean, 'Plato rename');
  remember(record, actorId, { name_template: clean });
  await safePanel(channel, record);
  return clean;
}

async function setLimit(channel, record, limit, actorId) {
  const clean = validateUserLimit(limit);
  await channel.setUserLimit(clean, 'Plato user limit');
  remember(record, actorId, { user_limit: clean });
  await safePanel(channel, record);
  return clean;
}

async function setStatus(channel, record, input, actorId) {
  const status = validateStatus(input);
  await applyStatus(channel, status);
  const updated = ownership.updateChannel(channel.id, { status_text: status });
  remember(updated, actorId, { status_text: status });
  await safePanel(channel, updated);
  return status;
}

async function reset(channel, record, actorId) {
  const settings = guildSettings.ensure(channel.guild.id);
  const owner = record.owner_id
    ? await channel.guild.members.fetch(record.owner_id).catch(() => null)
    : null;
  ownership.clearWhitelist(channel.id);
  const updated = ownership.updateChannel(channel.id, { locked: 0, hidden: 0, status_text: null });
  if (owner) await channel.setName(formatChannelName(settings.name_template, owner), 'Plato reset');
  await channel.setUserLimit(0, 'Plato reset');
  await syncOverwrites(channel, updated);
  if (typeof channel.setStatus === 'function') await channel.setStatus(null).catch(() => null);
  if (owner && actorId === owner.id) {
    preferences.upsert(channel.guild.id, owner.id, {
      name_template: null,
      user_limit: null,
      locked: 0,
      hidden: 0,
      status_text: null,
    });
  }
  await safePanel(channel, ownership.getChannel(channel.id));
  return updated;
}

async function permit(channel, record, user) {
  const member = await asMember(channel.guild, user);
  if (member.id === record.owner_id) throw new UserError('The owner already has full access.');
  ownership.removeBlacklist(channel.id, member.id);
  ownership.addWhitelist(channel.id, member.id);
  const updated = ownership.getChannel(channel.id);
  await syncOverwrites(channel, updated);
  await safePanel(channel, updated);
  return member;
}

async function unpermit(channel, record, user) {
  const member = await asMember(channel.guild, user);
  if (!ownership.removeWhitelist(channel.id, member.id)) {
    throw new UserError('That member is not on the whitelist.');
  }
  const updated = ownership.getChannel(channel.id);
  await syncOverwrites(channel, updated);
  await safePanel(channel, updated);
  return member;
}

async function reject(channel, record, user) {
  const member = await asMember(channel.guild, user);
  if (member.id === record.owner_id) throw new UserError('You cannot reject the channel owner.');
  if (member.id === channel.client.user.id) throw new UserError('You cannot reject Plato.');
  ownership.removeWhitelist(channel.id, member.id);
  ownership.removeCoowner(channel.id, member.id);
  ownership.addBlacklist(channel.id, member.id);
  const updated = ownership.getChannel(channel.id);
  await syncOverwrites(channel, updated);
  if (member.voice?.channelId === channel.id) {
    await member.voice.disconnect('Rejected from the Plato channel').catch(() => null);
  }
  await safePanel(channel, updated);
  return member;
}

async function unreject(channel, record, user) {
  const member = await asMember(channel.guild, user);
  if (!ownership.removeBlacklist(channel.id, member.id)) {
    throw new UserError('That member is not on the blacklist.');
  }
  const updated = ownership.getChannel(channel.id);
  await syncOverwrites(channel, updated);
  await safePanel(channel, updated);
  return member;
}

async function clearList(channel, record, kind) {
  if (kind === 'whitelist') ownership.clearWhitelist(channel.id);
  else if (kind === 'blacklist') ownership.clearBlacklist(channel.id);
  else throw new UserError('Unknown access list.');
  const updated = ownership.getChannel(channel.id);
  await syncOverwrites(channel, updated);
  await safePanel(channel, updated);
  return updated;
}

async function permitAll(channel, record) {
  const members = [...humans(channel).values()].filter((member) => member.id !== record.owner_id);
  if (!members.length) throw new UserError('There is nobody else in the channel to permit.');
  for (const member of members) {
    ownership.removeBlacklist(channel.id, member.id);
    ownership.addWhitelist(channel.id, member.id);
  }
  const updated = ownership.getChannel(channel.id);
  await syncOverwrites(channel, updated);
  await safePanel(channel, updated);
  return members.length;
}

async function transfer(channel, record, user) {
  const member = await asMember(channel.guild, user);
  if (member.id === record.owner_id) throw new UserError('That member already owns this channel.');
  ownership.removeCoowner(channel.id, member.id);
  ownership.removeBlacklist(channel.id, member.id);
  const updated = ownership.setOwner(channel.id, member.id);
  await syncOverwrites(channel, updated);
  await safePanel(channel, updated);
  return member;
}

async function claim(channel, record, member) {
  if (member.user.bot) throw new UserError('Bots cannot claim a channel.');
  if (member.voice?.channelId !== channel.id) {
    throw new UserError('Join the channel before claiming it.');
  }
  if (record.owner_id === member.id) throw new UserError('You already own this channel.');
  if (record.owner_id && channel.members.has(record.owner_id)) {
    throw new UserError('The owner is still in this channel.');
  }
  ownership.removeCoowner(channel.id, member.id);
  ownership.removeBlacklist(channel.id, member.id);
  const updated = ownership.setOwner(channel.id, member.id);
  await syncOverwrites(channel, updated);
  await safePanel(channel, updated);
  return updated;
}

async function unclaim(channel, record) {
  if (!record.owner_id) throw new UserError('This channel already has no owner.');
  const updated = ownership.setOwner(channel.id, null);
  await syncOverwrites(channel, updated);
  await safePanel(channel, updated);
  return updated;
}

async function addCoowner(channel, record, user) {
  const member = await asMember(channel.guild, user);
  if (member.id === record.owner_id) throw new UserError('The owner does not need to be a co-owner.');
  const current = ownership.listCoowners(channel.id);
  if (current.length >= config.limits.coowners && !current.includes(member.id)) {
    throw new UserError(`A channel can have up to ${config.limits.coowners} co-owners.`);
  }
  ownership.removeBlacklist(channel.id, member.id);
  ownership.addCoowner(channel.id, member.id);
  const updated = ownership.getChannel(channel.id);
  await syncOverwrites(channel, updated);
  await safePanel(channel, updated);
  return member;
}

async function removeCoowner(channel, record, user) {
  const member = await asMember(channel.guild, user);
  if (!ownership.removeCoowner(channel.id, member.id)) {
    throw new UserError('That member is not a co-owner.');
  }
  const updated = ownership.getChannel(channel.id);
  await syncOverwrites(channel, updated);
  await safePanel(channel, updated);
  return member;
}

async function setPermanent(channel, record, enabled) {
  const updated = ownership.updateChannel(channel.id, { permanent: enabled ? 1 : 0 });
  await safePanel(channel, updated);
  return updated;
}

async function fixlag(channel, record) {
  return enqueue(channel.guild.id, async () => {
    const options = {
      name: channel.name,
      type: ChannelType.GuildVoice,
      permissionOverwrites: [...channel.permissionOverwrites.cache.values()].map((overwrite) => ({
        id: overwrite.id,
        allow: overwrite.allow,
        deny: overwrite.deny,
        type: overwrite.type,
      })),
      reason: 'Plato fixlag',
    };
    if (channel.parentId) options.parent = channel.parentId;
    if (channel.userLimit) options.userLimit = channel.userLimit;
    if (channel.bitrate) options.bitrate = channel.bitrate;
    if (channel.rtcRegion) options.rtcRegion = channel.rtcRegion;
    if (channel.videoQualityMode) options.videoQualityMode = channel.videoQualityMode;

    const replacement = await channel.guild.channels.create(options);
    const members = [...channel.members.values()];
    suppressDelete.add(channel.id);
    try {
      ownership.replaceChannelId(channel.id, replacement.id);
      for (const member of members) {
        if (member.voice?.channelId === channel.id) {
          await member.voice.setChannel(replacement, 'Plato fixlag');
        }
      }
      await channel.delete('Plato fixlag').catch((error) => {
        logger.warn(`Could not delete the old channel after fixlag: ${error.message}`);
      });
    } catch (error) {
      if (ownership.getChannel(replacement.id)) {
        ownership.replaceChannelId(replacement.id, channel.id);
      }
      await replacement.delete('Plato fixlag rollback').catch(() => null);
      throw error;
    } finally {
      suppressDelete.delete(channel.id);
    }

    const updated = ownership.getChannel(replacement.id);
    if (updated?.status_text) {
      await applyStatus(replacement, updated.status_text).catch((error) => logger.warn(error.message));
    }
    await safePanel(replacement, updated);
    return replacement;
  });
}

async function releaseMember(member) {
  const affected = new Set();
  for (const record of ownership.listChannels()) {
    if (record.guild_id !== member.guild.id) continue;
    if (
      record.owner_id === member.id
      || ownership.isCoowner(record.channel_id, member.id)
      || ownership.isWhitelisted(record.channel_id, member.id)
      || ownership.isBlacklisted(record.channel_id, member.id)
    ) {
      affected.add(record.channel_id);
    }
  }
  for (const channelId of affected) {
    const record = ownership.getChannel(channelId);
    if (record?.owner_id === member.id) ownership.setOwner(channelId, null);
  }
  ownership.removeMemberAccess(member.guild.id, member.id);
  for (const channelId of affected) {
    const channel = await member.guild.channels.fetch(channelId).catch(() => null);
    const record = ownership.getChannel(channelId);
    if (!channel || !record) continue;
    await syncOverwrites(channel, record).catch((error) => logger.warn(error.message));
    await safePanel(channel, record);
  }
}

function onChannelDeleted(channel) {
  const record = ownership.getChannel(channel.id);
  if (!record) return;
  if (record.panel_message_id && record.panel_channel_id && record.panel_channel_id !== channel.id) {
    const textChannel = channel.guild?.channels.cache.get(record.panel_channel_id);
    textChannel?.messages?.fetch(record.panel_message_id).then((message) => message.delete()).catch(() => null);
  }
  ownership.deleteChannel(channel.id);
}

async function sweep(client) {
  for (const record of ownership.listChannels()) {
    const guild = client.guilds.cache.get(record.guild_id) || await client.guilds.fetch(record.guild_id).catch(() => null);
    if (!guild) continue;
    const channel = await guild.channels.fetch(record.channel_id).catch(() => null);
    if (!channel) {
      ownership.deleteChannel(record.channel_id);
      continue;
    }
    if (!record.permanent && humans(channel).size === 0 && !suppressDelete.has(channel.id)) {
      await deleteManaged(channel, record, 'Plato empty temporary channel');
    }
  }
}

function getSettings(guildId) {
  return guildSettings.ensure(guildId);
}

function configureGuild(guildId, patch) {
  return guildSettings.update(guildId, patch);
}

async function createLobby(guild, { name, categoryId }) {
  const options = {
    name: name || 'Join to Create',
    type: ChannelType.GuildVoice,
    reason: 'Plato lobby',
  };
  if (categoryId) options.parent = categoryId;
  let channel;
  try {
    channel = await guild.channels.create(options);
  } catch (error) {
    if (!options.parent) throw error;
    delete options.parent;
    channel = await guild.channels.create(options);
  }
  const patch = { lobby_channel_id: channel.id };
  if (categoryId || channel.parentId) patch.category_id = categoryId || channel.parentId;
  return { channel, settings: guildSettings.update(guild.id, patch) };
}

module.exports = {
  handleVoiceState,
  publishPanel,
  lock,
  unlock,
  hide,
  unhide,
  rename,
  setLimit,
  setStatus,
  reset,
  permit,
  unpermit,
  reject,
  unreject,
  clearList,
  permitAll,
  transfer,
  claim,
  unclaim,
  addCoowner,
  removeCoowner,
  setPermanent,
  fixlag,
  releaseMember,
  onChannelDeleted,
  sweep,
  getSettings,
  configureGuild,
  createLobby,
  buildOverwrites,
};
