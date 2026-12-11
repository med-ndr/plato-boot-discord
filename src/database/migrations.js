const logger = require('../utils/logger');

const STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS guild_settings (
    guild_id TEXT PRIMARY KEY,
    lobby_channel_id TEXT,
    category_id TEXT,
    interface_channel_id TEXT,
    name_template TEXT NOT NULL DEFAULT '{user}''s Channel',
    default_user_limit INTEGER NOT NULL DEFAULT 0,
    track_messages INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS temp_channels (
    channel_id TEXT PRIMARY KEY,
    guild_id TEXT NOT NULL,
    owner_id TEXT,
    locked INTEGER NOT NULL DEFAULT 0,
    hidden INTEGER NOT NULL DEFAULT 0,
    permanent INTEGER NOT NULL DEFAULT 0,
    status_text TEXT,
    panel_channel_id TEXT,
    panel_message_id TEXT,
    created_at INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_temp_channels_guild ON temp_channels(guild_id)`,
  `CREATE INDEX IF NOT EXISTS idx_temp_channels_owner ON temp_channels(guild_id, owner_id)`,
  `CREATE TABLE IF NOT EXISTS coowners (
    channel_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    added_at INTEGER NOT NULL,
    PRIMARY KEY (channel_id, user_id),
    FOREIGN KEY (channel_id) REFERENCES temp_channels(channel_id) ON DELETE CASCADE ON UPDATE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS whitelist (
    channel_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    added_at INTEGER NOT NULL,
    PRIMARY KEY (channel_id, user_id),
    FOREIGN KEY (channel_id) REFERENCES temp_channels(channel_id) ON DELETE CASCADE ON UPDATE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS blacklist (
    channel_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    added_at INTEGER NOT NULL,
    PRIMARY KEY (channel_id, user_id),
    FOREIGN KEY (channel_id) REFERENCES temp_channels(channel_id) ON DELETE CASCADE ON UPDATE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS voice_stats (
    guild_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    total_seconds INTEGER NOT NULL DEFAULT 0,
    session_count INTEGER NOT NULL DEFAULT 0,
    channels_created INTEGER NOT NULL DEFAULT 0,
    message_count INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (guild_id, user_id)
  )`,
  `CREATE TABLE IF NOT EXISTS active_voice (
    guild_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    channel_id TEXT NOT NULL,
    joined_at INTEGER NOT NULL,
    PRIMARY KEY (guild_id, user_id)
  )`,
  `CREATE TABLE IF NOT EXISTS user_preferences (
    guild_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    name_template TEXT,
    user_limit INTEGER,
    locked INTEGER,
    hidden INTEGER,
    status_text TEXT,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (guild_id, user_id)
  )`,
];

function migrate(db) {
  db.exec('BEGIN');
  try {
    for (const statement of STATEMENTS) {
      db.exec(statement);
    }
    db.exec('COMMIT');
    logger.info('Database schema is ready.');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

module.exports = { migrate };
