const logger = require('../utils/logger');
const channelService = require('../services/channelService');
const voiceTracking = require('../services/voiceTrackingService');

module.exports = {
  name: 'voiceStateUpdate',
  async execute(oldState, newState) {
    try {
      voiceTracking.handle(oldState, newState);
      await channelService.handleVoiceState(oldState, newState);
    } catch (error) {
      logger.error('voiceStateUpdate failed', error);
    }
  },
};
