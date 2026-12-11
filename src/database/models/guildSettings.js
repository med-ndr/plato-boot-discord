const { getDb } = require('../database');

const EMPTY = {
  lobby_channel_id: null,
  category_id: null,
  interface_channel_id: null,
  name_template: "{user}'s Channel",
  default_user_limit: 0,
  track_messages: 0,
};

function map(row) {
  if (!row) return null;
  return {
    ...row,
    default_user_limit: Number(row.default_user_limit) || 0,
    track_messages: Number(row.track_messages) || 0,
  };
}

function get(guildId) {
  return map(getDb().prepare('SELECT * FROM guild_settings WHERE guild_id = ?').get(guildId));
}

function ensure(guildId) {
  const existing = get(guildId);
  if (existing) return existing;
  const now = Date.now();
  getDb().prepare(`
    INSERT INTO guild_settings (
      guild_id, name_template, default_user_limit, track_messages, created_at, updated_at
    ) VALUES (?, ?, 0, 0, ?, ?)
  `).run(guildId, EMPTY.name_template, now, now);
  return get(guildId);
}

function update(guildId, patch) {
  ensure(guildId);
  const allowed = [
    'lobby_channel_id',
    'category_id',
    'interface_channel_id',
    'name_template',
    'default_user_limit',
    'track_messages',
  ];
  const keys = Object.keys(patch).filter((key) => allowed.includes(key));
  if (!keys.length) return get(guildId);
  const assignments = keys.map((key) => `${key} = ?`).join(', ');
  getDb().prepare(`
    UPDATE guild_settings SET ${assignments}, updated_at = ? WHERE guild_id = ?
  `).run(...keys.map((key) => patch[key]), Date.now(), guildId);
  return get(guildId);
}

module.exports = {
  get,
  ensure,
  update,
};
