const { getDb } = require('../database');

const EMPTY = {
  total_seconds: 0,
  session_count: 0,
  channels_created: 0,
  message_count: 0,
};

function get(guildId, userId) {
  const row = getDb().prepare(`
    SELECT total_seconds, session_count, channels_created, message_count
    FROM voice_stats WHERE guild_id = ? AND user_id = ?
  `).get(guildId, userId);
  if (!row) return { ...EMPTY };
  return {
    total_seconds: Number(row.total_seconds) || 0,
    session_count: Number(row.session_count) || 0,
    channels_created: Number(row.channels_created) || 0,
    message_count: Number(row.message_count) || 0,
  };
}

function ensure(guildId, userId) {
  getDb().prepare(`
    INSERT INTO voice_stats (guild_id, user_id) VALUES (?, ?)
    ON CONFLICT(guild_id, user_id) DO NOTHING
  `).run(guildId, userId);
}

function add(guildId, userId, column, amount) {
  const allowed = ['total_seconds', 'session_count', 'channels_created', 'message_count'];
  if (!allowed.includes(column)) throw new Error(`Unknown stat column: ${column}`);
  const delta = Math.max(0, Math.floor(amount));
  if (!delta) return get(guildId, userId);
  ensure(guildId, userId);
  getDb().prepare(`
    UPDATE voice_stats SET ${column} = ${column} + ? WHERE guild_id = ? AND user_id = ?
  `).run(delta, guildId, userId);
  return get(guildId, userId);
}

function getActive(guildId, userId) {
  return getDb().prepare(`
    SELECT guild_id, user_id, channel_id, joined_at FROM active_voice
    WHERE guild_id = ? AND user_id = ?
  `).get(guildId, userId) || null;
}

function listActive() {
  return getDb().prepare('SELECT guild_id, user_id, channel_id, joined_at FROM active_voice').all();
}

function startActive(guildId, userId, channelId, joinedAt = Date.now()) {
  getDb().prepare(`
    INSERT INTO active_voice (guild_id, user_id, channel_id, joined_at)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(guild_id, user_id) DO UPDATE SET channel_id = excluded.channel_id
  `).run(guildId, userId, channelId, joinedAt);
}

function touchActive(guildId, userId, channelId) {
  getDb().prepare(`
    UPDATE active_voice SET channel_id = ? WHERE guild_id = ? AND user_id = ?
  `).run(channelId, guildId, userId);
}

function setJoinedAt(guildId, userId, joinedAt) {
  getDb().prepare(`
    UPDATE active_voice SET joined_at = ? WHERE guild_id = ? AND user_id = ?
  `).run(joinedAt, guildId, userId);
}

function clearActive(guildId, userId) {
  getDb().prepare('DELETE FROM active_voice WHERE guild_id = ? AND user_id = ?').run(guildId, userId);
}

module.exports = {
  EMPTY,
  get,
  add,
  getActive,
  listActive,
  startActive,
  touchActive,
  setJoinedAt,
  clearActive,
};
