const logger = require('../utils/logger');
const channelService = require('../services/channelService');
const voiceTracking = require('../services/voiceTrackingService');

module.exports = {
  name: 'guildMemberRemove',
  async execute(member) {
    try {
      voiceTracking.endSession(member.guild.id, member.id);
      await channelService.releaseMember(member);
    } catch (error) {
      logger.error('guildMemberRemove failed', error);
    }
  },
};
