const { getDb } = require('../database');

function map(row) {
  if (!row) return null;
  return {
    ...row,
    locked: Number(row.locked) || 0,
    hidden: Number(row.hidden) || 0,
    permanent: Number(row.permanent) || 0,
  };
}

function getById(channelId) {
  return map(getDb().prepare('SELECT * FROM temp_channels WHERE channel_id = ?').get(channelId));
}

function listByOwner(guildId, ownerId) {
  return getDb().prepare(`
    SELECT * FROM temp_channels WHERE guild_id = ? AND owner_id = ? ORDER BY created_at ASC
  `).all(guildId, ownerId).map(map);
}

function listAll() {
  return getDb().prepare('SELECT * FROM temp_channels').all().map(map);
}

function create(record) {
  getDb().prepare(`
    INSERT INTO temp_channels (
      channel_id, guild_id, owner_id, locked, hidden, permanent, status_text, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    record.channel_id,
    record.guild_id,
    record.owner_id,
    record.locked ? 1 : 0,
    record.hidden ? 1 : 0,
    record.permanent ? 1 : 0,
    record.status_text || null,
    record.created_at || Date.now(),
  );
  return getById(record.channel_id);
}

function setFields(channelId, patch) {
  const allowed = [
    'owner_id',
    'locked',
    'hidden',
    'permanent',
    'status_text',
    'panel_channel_id',
    'panel_message_id',
  ];
  const keys = Object.keys(patch).filter((key) => allowed.includes(key));
  if (!keys.length) return getById(channelId);
  const assignments = keys.map((key) => `${key} = ?`).join(', ');
  getDb().prepare(`UPDATE temp_channels SET ${assignments} WHERE channel_id = ?`)
    .run(...keys.map((key) => patch[key]), channelId);
  return getById(channelId);
}

function remove(channelId) {
  getDb().prepare('DELETE FROM temp_channels WHERE channel_id = ?').run(channelId);
}

function replaceId(oldId, newId) {
  const db = getDb();
  db.exec('BEGIN');
  try {
    db.prepare('UPDATE temp_channels SET channel_id = ? WHERE channel_id = ?').run(newId, oldId);
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  return getById(newId);
}

module.exports = {
  getById,
  listByOwner,
  listAll,
  create,
  setFields,
  remove,
  replaceId,
};
