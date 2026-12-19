
const {
  ChannelType,
} = require('discord.js');

const {
  joinVoiceChannel,
  getVoiceConnection,
  VoiceConnectionStatus,
  entersState,
} = require('@discordjs/voice');

const GUILD_ID = '1307751868457418874';
const VOICE_CHANNEL_ID = '1581425027255894168';

let reconnectTimer = null;
let isJoining = false;

async function joinConfiguredVoiceChannel(client) {
  if (isJoining) return;
  isJoining = true;

  try {
    const guild =
      client.guilds.cache.get(GUILD_ID) ||
      await client.guilds.fetch(GUILD_ID);

    const channel = await guild.channels.fetch(VOICE_CHANNEL_ID);

    if (!channel || channel.type !== ChannelType.GuildVoice) {
      throw new Error('Voice channel not found.');
    }

    const me = guild.members.me || await guild.members.fetchMe();
    const permissions = channel.permissionsFor(me);

    if (!permissions?.has(['ViewChannel', 'Connect'])) {
      throw new Error('Missing View Channel or Connect permissions.');
    }

    const existing = getVoiceConnection(GUILD_ID);
    if (existing) existing.destroy();

    const connection = joinVoiceChannel({
      channelId: VOICE_CHANNEL_ID,
      guildId: GUILD_ID,
      adapterCreator: guild.voiceAdapterCreator,
      selfDeaf: true,
      selfMute: false,
    });

    connection.on(VoiceConnectionStatus.Disconnected, async () => {
      try {
        await Promise.race([
          entersState(connection, VoiceConnectionStatus.Signalling, 5000),
          entersState(connection, VoiceConnectionStatus.Connecting, 5000),
        ]);
      } catch {
        connection.destroy();
        scheduleReconnect(client);
      }
    });

    connection.on(VoiceConnectionStatus.Destroyed, () => {
      scheduleReconnect(client);
    });

    connection.on('error', (error) => {
      console.error('[Voice] Error:', error);
      scheduleReconnect(client);
    });

    await entersState(connection, VoiceConnectionStatus.Ready, 30000);

    console.log(`[Voice] Connected to ${channel.name}`);

  } catch (error) {
    console.error('[Voice] Could not join:', error);
    scheduleReconnect(client);
  } finally {
    isJoining = false;
  }
}

function scheduleReconnect(client) {
  if (reconnectTimer) return;

  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    joinConfiguredVoiceChannel(client);
  }, 10000);
}

module.exports = { joinConfiguredVoiceChannel };
