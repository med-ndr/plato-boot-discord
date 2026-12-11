const { SlashCommandBuilder } = require('discord.js');
const profileService = require('../../services/profileService');
const { profileEmbed, respond, runAction } = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('mydata')
    .setDescription('Show your Plato profile and voice activity')
    .setDMPermission(false),
  async execute(interaction) {
    await runAction(interaction, async () => {
      const profile = profileService.getProfile(interaction.member);
      await respond(interaction, {
        embeds: [profileEmbed(profile.member, profile.stats, profile.trackMessages)],
      });
    });
  },
};
