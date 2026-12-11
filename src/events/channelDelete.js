const logger = require('../utils/logger');
const channelService = require('../services/channelService');

module.exports = {
  name: 'channelDelete',
  execute(channel) {
    try {
      channelService.onChannelDeleted(channel);
    } catch (error) {
      logger.error('channelDelete failed', error);
    }
  },
};
