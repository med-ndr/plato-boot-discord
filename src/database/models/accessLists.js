const { getDb } = require('../database');

const TABLES = {
  coowner: 'coowners',
  whitelist: 'whitelist',
  blacklist: 'blacklist',
};

function table(kind) {
  const name = TABLES[kind];
  if (!name) throw new Error(`Unknown access list: ${kind}`);
  return name;
}

function list(kind, channelId) {
  return getDb().prepare(`
    SELECT user_id FROM ${table(kind)} WHERE channel_id = ? ORDER BY added_at ASC
  `).all(channelId).map((row) => row.user_id);
}

function has(kind, channelId, userId) {
  return Boolean(getDb().prepare(`
    SELECT 1 AS found FROM ${table(kind)} WHERE channel_id = ? AND user_id = ?
  `).get(channelId, userId));
}

function add(kind, channelId, userId) {
  getDb().prepare(`
    INSERT INTO ${table(kind)} (channel_id, user_id, added_at)
    VALUES (?, ?, ?)
    ON CONFLICT(channel_id, user_id) DO NOTHING
  `).run(channelId, userId, Date.now());
}

function remove(kind, channelId, userId) {
  const result = getDb().prepare(`
    DELETE FROM ${table(kind)} WHERE channel_id = ? AND user_id = ?
  `).run(channelId, userId);
  return result.changes > 0;
}

function clear(kind, channelId) {
  getDb().prepare(`DELETE FROM ${table(kind)} WHERE channel_id = ?`).run(channelId);
}

function removeUserFromGuild(kind, guildId, userId) {
  getDb().prepare(`
    DELETE FROM ${table(kind)}
    WHERE user_id = ? AND channel_id IN (
      SELECT channel_id FROM temp_channels WHERE guild_id = ?
    )
  `).run(userId, guildId);
}

function isCoowner(channelId, userId) {
  return has('coowner', channelId, userId);
}

module.exports = {
  list,
  has,
  add,
  remove,
  clear,
  removeUserFromGuild,
  isCoowner,
  listCoowners: (channelId) => list('coowner', channelId),
  listWhitelist: (channelId) => list('whitelist', channelId),
  listBlacklist: (channelId) => list('blacklist', channelId),
};
