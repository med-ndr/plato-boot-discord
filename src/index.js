
const { Client, GatewayIntentBits, RESTEvents } = require('discord.js');
const config = require('./config/config');
const logger = require('./utils/logger');
const { initDatabase, closeDatabase } = require('./database/database');
const { loadCommands } = require('./handlers/commandHandler');
const { loadEvents } = require('./handlers/eventHandler');
const voiceTracking = require('./services/voiceTrackingService');
const { joinConfiguredVoiceChannel } = require('./voiceChannel');

if (!config.token || !config.clientId) {
  logger.error('DISCORD_TOKEN and CLIENT_ID are required. Copy .env.example to .env and add your bot credentials.');
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

initDatabase();
client.commands = loadCommands();
loadEvents(client);

client.rest.on(RESTEvents.RateLimited, (info) => {
  const wait = info.timeToReset ?? info.retryAfter ?? 0;
  logger.warn(`Discord rate limit on ${info.method || 'request'} ${info.route || info.url || ''}. Retrying in ${wait}ms.`);
});

// Automatically join Plato's configured voice channel
client.once('ready', async () => {
  logger.info(`Logged in as ${client.user.tag}`);
  await joinConfiguredVoiceChannel(client);
});

client.rest.on(RESTEvents.RateLimited, (info) => {
  const wait = info.timeToReset ?? info.retryAfter ?? 0;
  logger.warn(`Discord rate limit on ${info.method || 'request'} ${info.route || info.url || ''}. Retrying in ${wait}ms.`);
});

let shuttingDown = false;

async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;

  logger.info(`Received ${signal}. Saving voice activity.`);

  try {
    voiceTracking.flushActive();
  } catch (error) {
    logger.error('Failed to save voice activity', error);
  }

  try {
    client.destroy();
  } catch (error) {
    logger.error('Failed to close the Discord client', error);
  }

  try {
    closeDatabase();
  } catch (error) {
    logger.error('Failed to close the database', error);
  }

  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

process.on('unhandledRejection', (error) => {
  logger.error('Unhandled rejection', error);
});

client.login(config.token).catch((error) => {
  logger.error('Discord login failed. Check DISCORD_TOKEN and enable the Server Members and Message Content intents.', error);
  process.exit(1);
});
