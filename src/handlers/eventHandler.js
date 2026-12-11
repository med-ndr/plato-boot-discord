const fs = require('node:fs');
const path = require('node:path');
const logger = require('../utils/logger');

function loadEvents(client) {
  const directory = path.join(__dirname, '../events');
  const files = fs.readdirSync(directory).filter((file) => file.endsWith('.js'));
  for (const file of files) {
    const event = require(path.join(directory, file));
    if (!event?.name || typeof event.execute !== 'function') {
      throw new Error(`Invalid event module: ${file}`);
    }
    const handler = (...args) => event.execute(...args);
    if (event.once) client.once(event.name, handler);
    else client.on(event.name, handler);
  }
  logger.info(`Loaded ${files.length} events.`);
}

module.exports = { loadEvents };
