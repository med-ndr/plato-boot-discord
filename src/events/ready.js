const { ActivityType } = require('discord.js');
const { registerCommands } = require('../handlers/commandHandler');
const channelService = require('../services/channelService');
const voiceTracking = require('../services/voiceTrackingService');
const logger = require('../utils/logger');

module.exports = {
  name: 'ready',
  once: true,
  async execute(client) {
    logger.info(`Plato is online as ${client.user.tag}`);
    client.user.setActivity('temporary voice channels', { type: ActivityType.Watching });
    try {
      await registerCommands(client);
    } catch (error) {
      logger.error('Slash command registration failed', error);
    }
    try {
      voiceTracking.reconcile(client);
      await channelService.sweep(client);
    } catch (error) {
      logger.error('Startup cleanup failed', error);
    }
    setInterval(() => {
      channelService.sweep(client).catch((error) => logger.error('Channel sweep failed', error));
    }, 2 * 60 * 1000).unref();
  },
};
