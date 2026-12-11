const accessLists = require('../database/models/accessLists');
const channels = require('../database/models/channels');

function getChannel(channelId) {
  return channels.getById(channelId);
}

function getOwned(guildId, userId) {
  return channels.listByOwner(guildId, userId);
}

function createChannel(record) {
  return channels.create(record);
}

function deleteChannel(channelId) {
  accessLists.clear('coowner', channelId);
  accessLists.clear('whitelist', channelId);
  accessLists.clear('blacklist', channelId);
  channels.remove(channelId);
}

function updateChannel(channelId, patch) {
  return channels.setFields(channelId, patch);
}

function setOwner(channelId, ownerId) {
  return channels.setFields(channelId, { owner_id: ownerId });
}

function setPanel(channelId, panelChannelId, panelMessageId) {
  return channels.setFields(channelId, {
    panel_channel_id: panelChannelId,
    panel_message_id: panelMessageId,
  });
}

function replaceChannelId(oldId, newId) {
  return channels.replaceId(oldId, newId);
}

function listChannels() {
  return channels.listAll();
}

function addCoowner(channelId, userId) {
  accessLists.add('coowner', channelId, userId);
}

function removeCoowner(channelId, userId) {
  return accessLists.remove('coowner', channelId, userId);
}

function clearCoowners(channelId) {
  accessLists.clear('coowner', channelId);
}

function removeMemberAccess(guildId, userId) {
  accessLists.removeUserFromGuild('coowner', guildId, userId);
  accessLists.removeUserFromGuild('whitelist', guildId, userId);
  accessLists.removeUserFromGuild('blacklist', guildId, userId);
}

module.exports = {
  getChannel,
  getOwned,
  createChannel,
  deleteChannel,
  updateChannel,
  setOwner,
  setPanel,
  replaceChannelId,
  listChannels,
  addCoowner,
  removeCoowner,
  clearCoowners,
  listCoowners: accessLists.listCoowners,
  isCoowner: accessLists.isCoowner,
  addWhitelist: (channelId, userId) => accessLists.add('whitelist', channelId, userId),
  removeWhitelist: (channelId, userId) => accessLists.remove('whitelist', channelId, userId),
  clearWhitelist: (channelId) => accessLists.clear('whitelist', channelId),
  listWhitelist: accessLists.listWhitelist,
  isWhitelisted: (channelId, userId) => accessLists.has('whitelist', channelId, userId),
  addBlacklist: (channelId, userId) => accessLists.add('blacklist', channelId, userId),
  removeBlacklist: (channelId, userId) => accessLists.remove('blacklist', channelId, userId),
  clearBlacklist: (channelId) => accessLists.clear('blacklist', channelId),
  listBlacklist: accessLists.listBlacklist,
  isBlacklisted: (channelId, userId) => accessLists.has('blacklist', channelId, userId),
  removeMemberAccess,
};
