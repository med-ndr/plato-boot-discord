const { EmbedBuilder, MessageFlags } = require('discord.js');
const config = require('../config/config');
const { formatDuration, UserError } = require('./validators');
const logger = require('./logger');

function baseEmbed(color) {
  return new EmbedBuilder().setColor(color).setTimestamp().setFooter({ text: 'Plato · One Tap' });
}

function successEmbed(description) {
  return baseEmbed(config.colors.success).setTitle('Done').setDescription(description);
}

function errorEmbed(description) {
  return baseEmbed(config.colors.danger).setTitle('Unable to do that').setDescription(description);
}

function infoEmbed(title, description) {
  return baseEmbed(config.colors.primary).setTitle(title).setDescription(description);
}

function panelEmbed({ channel, record, coowners, whitelistCount, blacklistCount }) {
  const owner = record.owner_id ? `<@${record.owner_id}>` : 'Unclaimed';
  const coownerText = coowners.length ? coowners.map((id) => `<@${id}>`).join(', ') : 'None';
  return baseEmbed(config.colors.primary)
    .setTitle('Voice Control Panel')
    .setDescription(`Manage ${channel} from the buttons below.`)
    .addFields(
      { name: 'Owner', value: owner, inline: true },
      { name: 'Limit', value: channel.userLimit ? String(channel.userLimit) : 'Unlimited', inline: true },
      { name: 'Status', value: record.status_text || 'None', inline: true },
      { name: 'Locked', value: record.locked ? 'Yes' : 'No', inline: true },
      { name: 'Hidden', value: record.hidden ? 'Yes' : 'No', inline: true },
      { name: 'Permanent', value: record.permanent ? 'Yes' : 'No', inline: true },
      { name: 'Co-owners', value: coownerText, inline: false },
      { name: 'Access', value: `Whitelist ${whitelistCount} · Blacklist ${blacklistCount}`, inline: false },
    );
}

function profileEmbed(member, stats, trackMessages) {
  const user = member.user;
  const created = Math.floor(user.createdTimestamp / 1000);
  const joined = member.joinedTimestamp ? Math.floor(member.joinedTimestamp / 1000) : null;
  const embed = baseEmbed(config.colors.primary)
    .setAuthor({ name: user.tag, iconURL: user.displayAvatarURL() })
    .setThumbnail(user.displayAvatarURL({ size: 256 }))
    .setTitle('Profile')
    .addFields(
      { name: 'Username', value: user.username, inline: true },
      { name: 'User ID', value: user.id, inline: true },
      { name: 'Account created', value: `<t:${created}:D> (<t:${created}:R>)`, inline: false },
      {
        name: 'Joined server',
        value: joined ? `<t:${joined}:D> (<t:${joined}:R>)` : 'Unavailable',
        inline: false,
      },
      { name: 'Voice activity', value: formatDuration(stats.total_seconds), inline: true },
      { name: 'Voice sessions', value: String(stats.session_count), inline: true },
      { name: 'Channels created', value: String(stats.channels_created), inline: true },
    );
  if (trackMessages) {
    embed.addFields({ name: 'Messages', value: String(stats.message_count), inline: true });
  }
  return embed;
}

function explainDiscordError(error) {
  if (!error || typeof error !== 'object') return null;
  if (error.code === 50013 || error.code === 50001) {
    return 'I am missing permissions. Grant Plato View Channel, Connect, Manage Channels, and Move Members in the lobby category.';
  }
  if (error.code === 10003) return 'That channel no longer exists.';
  if (error.code === 50035) return 'Discord rejected that update. Check the name, limit, or status.';
  if (error.status === 429 || error.code === 429) {
    return 'Discord is rate limiting Plato. Wait a moment, then try again.';
  }
  return null;
}

async function respond(interaction, payload) {
  const body = {
    content: payload.content ?? null,
    embeds: payload.embeds ?? [],
    components: payload.components ?? [],
  };
  if (interaction.deferred) {
    return interaction.editReply(body);
  }
  if (interaction.replied) {
    return interaction.followUp({ ...body, flags: MessageFlags.Ephemeral });
  }
  return interaction.reply({ ...body, flags: MessageFlags.Ephemeral });
}

async function acknowledge(interaction) {
  if (!interaction.deferred && !interaction.replied) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  }
}

async function runAction(interaction, fn, { ack = true } = {}) {
  try {
    if (ack) await acknowledge(interaction);
    await fn();
  } catch (error) {
    const message = error instanceof UserError
      ? error.message
      : explainDiscordError(error) || 'Something went wrong while updating the channel.';
    if (!(error instanceof UserError)) {
      logger.error('Action failed', error);
    }
    try {
      await respond(interaction, { embeds: [errorEmbed(message)] });
    } catch (replyError) {
      logger.error('Failed to send an error reply', replyError);
    }
  }
}

module.exports = {
  successEmbed,
  errorEmbed,
  infoEmbed,
  panelEmbed,
  profileEmbed,
  explainDiscordError,
  respond,
  acknowledge,
  runAction,
};
