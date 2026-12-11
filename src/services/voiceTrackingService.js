const config = require('../config/config');
const voiceStats = require('../database/models/voiceStats');
const logger = require('../utils/logger');

function isTrackable(state) {
  return Boolean(state?.guild && state.id && !state.member?.user?.bot);
}

function beginSession(state) {
  const active = voiceStats.getActive(state.guild.id, state.id);
  if (active) {
    voiceStats.touchActive(state.guild.id, state.id, state.channelId);
    return;
  }
  voiceStats.startActive(state.guild.id, state.id, state.channelId, Date.now());
  voiceStats.add(state.guild.id, state.id, 'session_count', 1);
}

function moveSession(state) {
  const active = voiceStats.getActive(state.guild.id, state.id);
  if (!active) {
    beginSession(state);
    return;
  }
  voiceStats.touchActive(state.guild.id, state.id, state.channelId);
}

function endSession(guildId, userId) {
  const active = voiceStats.getActive(guildId, userId);
  if (!active) return;
  const elapsed = Math.max(0, Math.floor((Date.now() - Number(active.joined_at)) / 1000));
  voiceStats.add(guildId, userId, 'total_seconds', elapsed);
  voiceStats.clearActive(guildId, userId);
}

function handle(oldState, newState) {
  const state = newState.channelId ? newState : oldState;
  if (!isTrackable(state)) return;
  const guildId = state.guild.id;
  const userId = state.id;
  if (!oldState.channelId && newState.channelId) {
    beginSession(newState);
    return;
  }
  if (oldState.channelId && !newState.channelId) {
    endSession(guildId, userId);
    return;
  }
  if (oldState.channelId && newState.channelId && oldState.channelId !== newState.channelId) {
    moveSession(newState);
  }
}

function flushActive() {
  const now = Date.now();
  for (const row of voiceStats.listActive()) {
    const elapsed = Math.max(0, Math.floor((now - Number(row.joined_at)) / 1000));
    voiceStats.add(row.guild_id, row.user_id, 'total_seconds', elapsed);
    voiceStats.setJoinedAt(row.guild_id, row.user_id, now);
  }
}

function reconcile(client) {
  const online = new Set();
  for (const guild of client.guilds.cache.values()) {
    for (const state of guild.voiceStates.cache.values()) {
      if (!state.channelId || state.member?.user?.bot) continue;
      online.add(`${guild.id}:${state.id}`);
      if (!voiceStats.getActive(guild.id, state.id)) {
        voiceStats.startActive(guild.id, state.id, state.channelId, Date.now());
      }
    }
  }

  const now = Date.now();
  for (const row of voiceStats.listActive()) {
    const key = `${row.guild_id}:${row.user_id}`;
    if (!online.has(key)) {
      voiceStats.clearActive(row.guild_id, row.user_id);
      continue;
    }
    if (now - Number(row.joined_at) > config.voice.downtimeGraceMs) {
      voiceStats.setJoinedAt(row.guild_id, row.user_id, now);
    }
  }
  logger.info('Voice activity sessions reconciled.');
}

function recordMessage(guildId, userId) {
  voiceStats.add(guildId, userId, 'message_count', 1);
}

function recordChannelCreated(guildId, userId) {
  voiceStats.add(guildId, userId, 'channels_created', 1);
}

module.exports = {
  handle,
  endSession,
  flushActive,
  reconcile,
  recordMessage,
  recordChannelCreated,
};
