const { getDb } = require('../database');

function get(guildId, userId) {
  return getDb().prepare(`
    SELECT guild_id, user_id, name_template, user_limit, locked, hidden, status_text, updated_at
    FROM user_preferences WHERE guild_id = ? AND user_id = ?
  `).get(guildId, userId) || null;
}

function upsert(guildId, userId, patch) {
  const current = get(guildId, userId) || {
    name_template: null,
    user_limit: null,
    locked: null,
    hidden: null,
    status_text: null,
  };
  const next = {
    name_template: current.name_template,
    user_limit: current.user_limit,
    locked: current.locked,
    hidden: current.hidden,
    status_text: current.status_text,
    ...patch,
  };
  getDb().prepare(`
    INSERT INTO user_preferences (
      guild_id, user_id, name_template, user_limit, locked, hidden, status_text, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(guild_id, user_id) DO UPDATE SET
      name_template = excluded.name_template,
      user_limit = excluded.user_limit,
      locked = excluded.locked,
      hidden = excluded.hidden,
      status_text = excluded.status_text,
      updated_at = excluded.updated_at
  `).run(
    guildId,
    userId,
    next.name_template,
    next.user_limit,
    next.locked,
    next.hidden,
    next.status_text,
    Date.now(),
  );
  return get(guildId, userId);
}

module.exports = {
  get,
  upsert,
};
