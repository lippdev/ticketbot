# Discord Ticket Bot

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-green.svg)](package.json)

A configurable Discord ticket bot with bilingual support (PT-BR / EN-US). Create ticket panels, open private support channels, and send automatic support notices — all driven by environment variables.

**[Read in Portuguese (PT-BR)](README.pt-BR.md)**

## Features

- Configurable ticket panel via slash commands
- Bilingual panels and messages (PT-BR and EN-US)
- Private ticket channels with permission overwrites
- One ticket per user at a time
- Optional webhook notification on ticket open
- Optional log channel for ticket events
- Admin controls to delete ticket channels
- Customizable support hours and contact email
- Rotating bot presence messages
- Auto-reconnect on connection failures

## Prerequisites

- [Node.js](https://nodejs.org/) 18 or later
- A [Discord application](https://discord.com/developers/applications) with a bot token
- Bot intents enabled: `Guilds`, `Guild Messages`, `Message Content`

## Quick start

1. Clone the repository:

```bash
git clone https://github.com/lippdev/ticketbot.git
cd ticketbot
```

2. Install dependencies:

```bash
npm install
```

3. Copy the environment file and configure it:

```bash
cp .env.example .env
```

4. Edit `.env` and set at least `DISCORD_TOKEN`.

5. Start the bot:

```bash
npm start
```

## Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DISCORD_TOKEN` | Yes | Bot token from the Discord Developer Portal |
| `DISCORD_GUILD_ID` | No | Guild ID where slash commands are registered |
| `DISCORD_TICKET_CATEGORY_ID` | No | Category for new ticket channels |
| `DISCORD_TICKET_SUPPORT_ROLE_ID` | No | Role that can view and reply in tickets |
| `DISCORD_TICKET_LOG_CHANNEL_ID` | No | Channel for ticket event logs |
| `DISCORD_WEBHOOK_URL` | No | Webhook notified when a ticket opens |
| `SUPPORT_EMAIL` | No | Email shown in support notices (default: `support@example.com`) |
| `SUPPORT_HOURS_PT` | No | Support hours text in Portuguese |
| `SUPPORT_HOURS_EN` | No | Support hours text in English |
| `BOT_PRESENCE_MESSAGES` | No | Rotating status messages, pipe-separated (default: `Online\|Support`) |

## Slash commands

| Command | Description |
|---------|-------------|
| `/ticketpanel` | Open the panel configuration UI and publish a PT-BR panel |
| `/ticketpanel-en` | Publish an EN-US ticket panel |
| `/ticketadmin` | Show admin controls for the current ticket channel |

## Deploy with PM2

```bash
npm install -g pm2
pm2 start ecosystem.config.cjs
pm2 save
```

## Project structure

```
discord-ticket-bot/
├── src/
│   ├── index.js        # Bot entry point
│   ├── ticket-flow.js  # Support notice helpers
│   └── test.js         # Basic tests
├── docs/
│   └── architecture.md # Architecture overview
├── .env.example
├── ecosystem.config.cjs
└── package.json
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
