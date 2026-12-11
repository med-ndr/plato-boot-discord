const fs = require('node:fs');
const path = require('node:path');
const { Collection, REST, Routes } = require('discord.js');
const config = require('../config/config');
const logger = require('../utils/logger');

function walk(directory) {
  const files = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...walk(fullPath));
    else if (entry.name.endsWith('.js')) files.push(fullPath);
  }
  return files;
}

function loadCommands() {
  const commands = new Collection();
  const directory = path.join(__dirname, '../commands');
  for (const file of walk(directory)) {
    const command = require(file);
    if (!command?.data?.name || typeof command.execute !== 'function') {
      throw new Error(`Invalid command module: ${file}`);
    }
    if (commands.has(command.data.name)) {
      throw new Error(`Duplicate command name: ${command.data.name}`);
    }
    commands.set(command.data.name, command);
  }
  logger.info(`Loaded ${commands.size} commands.`);
  return commands;
}

async function registerCommands(client) {
  const body = [...client.commands.values()].map((command) => command.data.toJSON());
  const rest = new REST({ version: '10' }).setToken(config.token);
  if (config.guildId) {
    await rest.put(Routes.applicationGuildCommands(config.clientId, config.guildId), { body });
    await rest.put(Routes.applicationCommands(config.clientId), { body: [] });
    logger.info(`Registered ${body.length} guild commands for ${config.guildId} and cleared global commands.`);
    return;
  }
  await rest.put(Routes.applicationCommands(config.clientId), { body });
  logger.info(`Registered ${body.length} global commands.`);
}

module.exports = {
  loadCommands,
  registerCommands,
};
