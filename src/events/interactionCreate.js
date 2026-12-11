const logger = require('../utils/logger');
const { errorEmbed, respond } = require('../utils/embeds');
const panelButtons = require('../components/buttons/panelButtons');
const renameModal = require('../components/modals/renameModal');
const limitModal = require('../components/modals/limitModal');
const memberSelect = require('../components/selectMenus/memberSelect');

module.exports = {
  name: 'interactionCreate',
  async execute(interaction) {
    try {
      if (interaction.isChatInputCommand()) {
        const command = interaction.client.commands.get(interaction.commandName);
        if (!command) {
          await respond(interaction, { embeds: [errorEmbed('That command is not available.')] });
          return;
        }
        await command.execute(interaction);
        return;
      }
      if (interaction.isButton() && interaction.customId.startsWith('plato:btn:')) {
        await panelButtons.handle(interaction);
        return;
      }
      if (interaction.isModalSubmit() && interaction.customId.startsWith('plato:modal:rename:')) {
        await renameModal.handle(interaction);
        return;
      }
      if (interaction.isModalSubmit() && interaction.customId.startsWith('plato:modal:limit:')) {
        await limitModal.handle(interaction);
        return;
      }
      if (interaction.isUserSelectMenu() && interaction.customId.startsWith('plato:sel:')) {
        await memberSelect.handle(interaction);
      }
    } catch (error) {
      logger.error('interactionCreate failed', error);
      try {
        await respond(interaction, { embeds: [errorEmbed('Something went wrong.')] });
      } catch (replyError) {
        logger.error('Failed to report an interaction error', replyError);
      }
    }
  },
};
