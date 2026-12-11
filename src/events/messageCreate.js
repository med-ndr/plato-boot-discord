const { ChannelType } = require('discord.js');
const guildSettings = require('../database/models/guildSettings');
const channelService = require('../services/channelService');
const voiceTracking = require('../services/voiceTrackingService');
const { can } = require('../utils/permissions');
const channels = require('../database/models/channels');
const logger = require('../utils/logger');

module.exports = {
  name: 'messageCreate',
  async execute(message) {
    try {
      if (!message.guild || message.author.bot) return;
      const settings = guildSettings.get(message.guild.id);
      if (settings?.track_messages) {
        voiceTracking.recordMessage(message.guild.id, message.author.id);
      }
      if (message.content.trim() !== '.v') return;

      const voice = message.member?.voice?.channel;
      if (!voice || voice.type !== ChannelType.GuildVoice) {
        await message.reply('Join your Plato voice channel, then use `.v`.');
        return;
      }
      const record = channels.getById(voice.id);
      if (!record || record.guild_id !== message.guild.id) {
        await message.reply('`.v` only works inside a Plato temporary voice channel.');
        return;
      }
      if (!can(message.member, record, 'manage')) {
        await message.reply('Only the owner, a co-owner, or an administrator can open the control panel.');
        return;
      }
      await channelService.publishPanel(voice, record);
      await message.react('✅').catch(async () => {
        await message.reply('Control panel updated.');
      });
    } catch (error) {
      logger.error('messageCreate failed', error);
    }
  },
};
