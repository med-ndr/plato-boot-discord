const { ChannelType, PermissionFlagsBits, SlashCommandBuilder } = require('discord.js');
const channelService = require('../../services/channelService');
const { errorEmbed, infoEmbed, respond, runAction, successEmbed } = require('../../utils/embeds');
const { validateNameTemplate } = require('../../utils/validators');

function requireAdmin(interaction) {
  if (interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) return null;
  return 'Only an administrator can configure Plato.';
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setup')
    .setDescription('Configure the Plato join-to-create lobby')
    .setDMPermission(false)
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand((sub) => sub
      .setName('lobby')
      .setDescription('Choose the voice channel members join to create their own channel')
      .addChannelOption((option) => option
        .setName('channel')
        .setDescription('Lobby voice channel')
        .addChannelTypes(ChannelType.GuildVoice)
        .setRequired(true)))
    .addSubcommand((sub) => sub
      .setName('createlobby')
      .setDescription('Create a join-to-create lobby and save it')
      .addStringOption((option) => option
        .setName('name')
        .setDescription('Lobby name')
        .setMaxLength(100))
      .addChannelOption((option) => option
        .setName('category')
        .setDescription('Category for the lobby and new channels')
        .addChannelTypes(ChannelType.GuildCategory)))
    .addSubcommand((sub) => sub
      .setName('category')
      .setDescription('Choose the category where temporary channels are created')
      .addChannelOption((option) => option
        .setName('category')
        .setDescription('Category channel')
        .addChannelTypes(ChannelType.GuildCategory)
        .setRequired(true)))
    .addSubcommand((sub) => sub
      .setName('template')
      .setDescription('Set the default channel name template')
      .addStringOption((option) => option
        .setName('template')
        .setDescription('Use {user}, {username}, or {nickname}')
        .setMinLength(1)
        .setMaxLength(100)
        .setRequired(true)))
    .addSubcommand((sub) => sub
      .setName('messages')
      .setDescription('Count messages for /mydata')
      .addBooleanOption((option) => option
        .setName('enabled')
        .setDescription('Track message counts in this server')
        .setRequired(true)))
    .addSubcommand((sub) => sub
      .setName('view')
      .setDescription('Show the current Plato settings')),
  async execute(interaction) {
    const denied = requireAdmin(interaction);
    if (denied) return respond(interaction, { embeds: [errorEmbed(denied)] });
    const sub = interaction.options.getSubcommand();

    if (sub === 'view') {
      const settings = channelService.getSettings(interaction.guildId);
      const lines = [
        `Lobby: ${settings.lobby_channel_id ? `<#${settings.lobby_channel_id}>` : 'Not set'}`,
        `Category: ${settings.category_id ? `<#${settings.category_id}>` : 'Same as the lobby'}`,
        `Interface: ${settings.interface_channel_id ? `<#${settings.interface_channel_id}>` : 'Inside each voice channel'}`,
        `Name template: ${settings.name_template}`,
        `Message statistics: ${settings.track_messages ? 'On' : 'Off'}`,
      ];
      return respond(interaction, { embeds: [infoEmbed('Plato settings', lines.join('\n'))] });
    }

    await runAction(interaction, async () => {
      if (sub === 'lobby') {
        const lobby = interaction.options.getChannel('channel', true);
        channelService.configureGuild(interaction.guildId, {
          lobby_channel_id: lobby.id,
          category_id: channelService.getSettings(interaction.guildId).category_id || lobby.parentId || null,
        });
        await respond(interaction, { embeds: [successEmbed(`${lobby} is the join-to-create lobby.`)] });
        return;
      }
      if (sub === 'createlobby') {
        const name = interaction.options.getString('name');
        const category = interaction.options.getChannel('category');
        const created = await channelService.createLobby(interaction.guild, {
          name,
          categoryId: category?.id || null,
        });
        await respond(interaction, { embeds: [successEmbed(`Created ${created.channel} and saved it as the lobby.`)] });
        return;
      }
      if (sub === 'category') {
        const category = interaction.options.getChannel('category', true);
        channelService.configureGuild(interaction.guildId, { category_id: category.id });
        await respond(interaction, { embeds: [successEmbed(`Temporary channels will be created in ${category}.`)] });
        return;
      }
      if (sub === 'template') {
        const template = validateNameTemplate(interaction.options.getString('template', true));
        channelService.configureGuild(interaction.guildId, { name_template: template });
        await respond(interaction, { embeds: [successEmbed(`Name template set to **${template}**.`)] });
        return;
      }
      const enabled = interaction.options.getBoolean('enabled', true);
      channelService.configureGuild(interaction.guildId, { track_messages: enabled ? 1 : 0 });
      await respond(interaction, {
        embeds: [successEmbed(enabled
          ? 'Message statistics are on. Counts start from now.'
          : 'Message statistics are off.')],
      });
    });
  },
};
