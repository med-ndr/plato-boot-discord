const { ChannelType, PermissionFlagsBits, SlashCommandBuilder } = require('discord.js');
const channelService = require('../../services/channelService');
const { errorEmbed, respond, runAction, successEmbed } = require('../../utils/embeds');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('imoffchannel')
    .setDescription('Set the text channel where Plato posts voice control panels')
    .setDMPermission(false)
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addChannelOption((option) => option
      .setName('channel')
      .setDescription('Text channel for control panels')
      .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
      .setRequired(true)),
  async execute(interaction) {
    if (!interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
      return respond(interaction, { embeds: [errorEmbed('Only an administrator can set the interface channel.')] });
    }
    const textChannel = interaction.options.getChannel('channel', true);
    await runAction(interaction, async () => {
      channelService.configureGuild(interaction.guildId, { interface_channel_id: textChannel.id });
      await respond(interaction, {
        embeds: [successEmbed(`Control panels will be posted in ${textChannel}.`)],
      });
    });
  },
};
