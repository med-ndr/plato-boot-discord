<div align="center">
  <h1>Plato — One Tap Discord Bot</h1>
  <p><strong>A powerful Discord bot for temporary voice channels, advanced channel management, and voice activity tracking.</strong></p>

  <p>
    <img src="https://img.shields.io/badge/Node.js-22%2B-339933?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js 22+" />
    <img src="https://img.shields.io/badge/Discord.js-v14-5865F2?style=for-the-badge&logo=discord&logoColor=white" alt="Discord.js v14" />
    <img src="https://img.shields.io/badge/Database-SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white" alt="SQLite" />
    <img src="https://img.shields.io/badge/License-MIT-green?style=for-the-badge" alt="License MIT" />
  </p>
</div>

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Commands](#commands)
- [Project Structure](#project-structure)
- [Installation](#installation)
- [Configuration](#configuration)
- [Development](#development)
- [Database](#database)
- [License](#license)

---

## Overview

**Plato** is a feature-rich Discord bot designed to make voice channel management simple and efficient.

With its **One Tap** system, members can create their own temporary voice channels simply by joining a designated voice lobby. Channel owners get access to a collection of management tools allowing them to customize permissions, control access, manage members, and personalize their voice channels.

Plato also includes voice activity tracking, user profiles, and persistent data storage.

---

## Features

### Voice Channel System
- Automatic temporary voice channel creation.
- Join-to-Create voice lobby.
- Automatic channel lifecycle management.
- Channel ownership system.
- Channel claiming and ownership transfer.
- Co-owner management.

### Advanced Channel Controls
- Lock and unlock channels.
- Hide and unhide channels.
- Rename voice channels and set user limits.
- Manage member permissions (permit and reject).
- Whitelist and blacklist management.
- Permanent channel settings.

### Voice Control Panel
- Interactive voice management panel.
- Button-based channel controls.
- Member selection menus.
- Modal-based channel configuration.
- Quick access to channel management actions.

### User Profiles & Statistics
- Voice activity tracking and statistics.
- User data and preferences.
- Persistent user information.

### Database & Architecture
- SQLite data storage with migrations.
- Modular command and event-driven architecture.
- Dedicated services for voice management.
- Structured logging and validation.

---

## Tech Stack

| Technology | Purpose |
| :--- | :--- |
| **Node.js 22+** | Runtime environment |
| **Discord.js v14** | Discord API integration |
| **@discordjs/voice** | Voice functionality |
| **SQLite** | Persistent data storage |
| **dotenv** | Environment configuration |
| **JavaScript** | Application development |

---

## Commands

Plato includes **24 slash commands** organized into three categories.

### Administration
| Command | Description |
| :--- | :--- |
| `/setup` | Configure the voice channel system. |

### User
| Command | Description |
| :--- | :--- |
| `/mydata` | Access your stored user data. |

### Voice Management
| Command | Description |
| :--- | :--- |
| `/cpanel` | Open the Voice Control Panel. |
| `/owner` | Manage channel ownership. |
| `/claim` | Claim channel ownership. |
| `/unclaim` | Release channel ownership. |
| `/coowner` | Manage co-owners. |
| `/transfer` | Transfer channel ownership. |
| `/rename` | Rename your voice channel. |
| `/limit` | Set the channel user limit. |
| `/lock` | Lock the channel. |
| `/unlock` | Unlock the channel. |
| `/hide` | Hide the channel. |
| `/unhide` | Make the channel visible. |
| `/permit` | Allow a member access. |
| `/reject` | Reject a member from the channel. |
| `/whitelist` | Manage the channel whitelist. |
| `/blacklist` | Manage the channel blacklist. |
| `/permall` | Manage channel permissions. |
| `/permanent` | Manage permanent channel settings. |
| `/status` | Manage channel status. |
| `/reset` | Reset channel settings. |
| `/fixlag` | Access channel lag-management functionality. |
| `/imoffchannel` | Access the off-channel functionality. |

> *Command availability and permissions depend on the bot configuration.*

---

## Project Structure

```text
plato/
├── package.json
├── package-lock.json
└── src/
    ├── commands/
    │   ├── admin/
    │   ├── user/
    │   └── voice/
    ├── components/
    │   ├── buttons/
    │   ├── modals/
    │   └── selectMenus/
    ├── config/
    ├── database/
    │   └── models/
    ├── events/
    ├── handlers/
    ├── services/
    ├── utils/
    ├── index.js
    └── voiceChannel.js
```

### Architecture
- **Commands:** Slash command implementations.
- **Components:** Interactive buttons, modals, and select menus.
- **Config:** Application configuration.
- **Database:** Database initialization, migrations, and models.
- **Events:** Discord event listeners.
- **Handlers:** Automatic command and event loading.
- **Services:** Business logic and voice management.
- **Utils:** Logging, permissions, embeds, and validation.

---

## Installation

### Requirements
- [Node.js](https://nodejs.org/) 22 or newer
- npm
- A Discord application and bot
- A Discord server where you have permission to configure the bot

### 1. Clone the repository
```bash
git clone [https://github.com/med-ndr/plato-boot-discord.git](https://github.com/med-ndr/plato-boot-discord.git)
cd plato-boot-discord
```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure environment variables
Create a `.env` file in the project root:

```env
CLIENT_ID=your_discord_application_id
GUILD_ID=your_discord_server_id
DISCORD_TOKEN=your_bot_token
```

> Use the exact token variable name expected by `src/config/config.js` if it differs.  
> **Important:** Never share your bot token or commit your `.env` file.

### 4. Configure Discord Developer Portal
1. Open the [Discord Developer Portal](https://discord.com/developers/applications).
2. Select your application.
3. Configure the required bot intents.
4. Generate an invitation URL with the appropriate permissions.
5. Invite Plato to your Discord server.

### 5. Start the bot
```bash
npm start
```

---

## Configuration

After starting Plato, run the following command in your server:

```text
/setup
```

Configure the designated voice lobby and follow the bot's setup instructions. Once configured, members can join the lobby to create their own temporary voice channels.

---

## Development

```bash
# Start the bot
npm start

# Check the project
npm run check
```

---

## Database

Plato uses **SQLite** to maintain persistent application data. The database architecture includes separate models for:
- Channel information
- Guild settings
- Access lists
- User preferences
- Voice statistics

Database migrations are handled through the dedicated migration system.

---

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.

---

<div align="center">
  <strong>Plato</strong><br />
  <em>One Tap. Full Control.</em><br />
  Built with JavaScript and Discord.js.
</div>
