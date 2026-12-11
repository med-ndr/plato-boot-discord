const config = require('../config/config');

class UserError extends Error {
  constructor(message) {
    super(message);
    this.name = 'UserError';
  }
}

function cleanText(value) {
  return String(value || '')
    .replace(/[\u0000-\u001F]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatChannelName(template, member) {
  const display = member.displayName || member.user.username;
  const name = cleanText(
    String(template || config.voice.defaultTemplate)
      .replaceAll('{user}', display)
      .replaceAll('{username}', member.user.username)
      .replaceAll('{nickname}', display),
  ).slice(0, config.limits.name);
  return name || 'voice';
}

function validateChannelName(input) {
  const name = cleanText(input).slice(0, config.limits.name);
  if (!name) {
    throw new UserError('Enter a channel name.');
  }
  return name;
}

function validateNameTemplate(input) {
  const template = cleanText(input).slice(0, config.limits.name);
  if (!template) {
    throw new UserError('Enter a name template. Placeholders: {user}, {username}, {nickname}.');
  }
  return template;
}

function validateUserLimit(input) {
  const limit = Number(input);
  if (!Number.isInteger(limit) || limit < 0 || limit > config.limits.userLimit) {
    throw new UserError(`User limit must be a whole number from 0 to ${config.limits.userLimit}. 0 means unlimited.`);
  }
  return limit;
}

function validateStatus(input) {
  const status = cleanText(input);
  if (!status || /^(clear|none|off)$/i.test(status)) {
    return null;
  }
  if (status.length > config.limits.status) {
    throw new UserError(`Status must be ${config.limits.status} characters or fewer.`);
  }
  return status;
}

function formatDuration(totalSeconds) {
  const seconds = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const decimalHours = (seconds / 3600).toFixed(seconds >= 3600 ? 1 : 2);
  if (seconds < 60) {
    return `${seconds}s (0.00 hours)`;
  }
  return `${decimalHours} hours (${hours}h ${minutes}m)`;
}

module.exports = {
  UserError,
  cleanText,
  formatChannelName,
  validateChannelName,
  validateNameTemplate,
  validateUserLimit,
  validateStatus,
  formatDuration,
};
