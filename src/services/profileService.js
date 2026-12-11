const guildSettings = require('../database/models/guildSettings');
const voiceStats = require('../database/models/voiceStats');

function getProfile(member) {
  const settings = guildSettings.ensure(member.guild.id);
  const stats = voiceStats.get(member.guild.id, member.id);
  return {
    member,
    stats,
    trackMessages: Boolean(settings.track_messages),
  };
}

module.exports = {
  getProfile,
};
