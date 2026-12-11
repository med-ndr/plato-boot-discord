const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const root = path.join(__dirname, '../..');

module.exports = {
  token: (process.env.DISCORD_TOKEN || '').trim(),
  clientId: (process.env.CLIENT_ID || '').trim(),
  guildId: (process.env.GUILD_ID || '').trim(),
  databasePath: path.resolve(root, process.env.DATABASE_PATH || './data/plato.sqlite'),
  colors: {
    primary: 0x5865f2,
    success: 0x57f287,
    danger: 0xed4245,
    warning: 0xfee75c,
  },
  limits: {
    name: 100,
    status: 500,
    userLimit: 99,
    coowners: 10,
  },
  voice: {
    downtimeGraceMs: 15 * 60 * 1000,
    defaultTemplate: "{user}'s Channel",
  },
};
