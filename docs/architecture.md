# Architecture

## Overview

Discord Ticket Bot is a single-process Node.js application built with `discord.js` v14. It handles ticket panel publishing, ticket channel creation, and automatic support notices.

## Flow

```mermaid
sequenceDiagram
    participant Admin
    participant Bot
    participant User
    participant Channel as TicketChannel
    participant Webhook

    Admin->>Bot: /ticketpanel
    Bot->>Channel: Publish panel embed + button
    User->>Bot: Click "Open Ticket"
    Bot->>Channel: Create private ticket channel
    Bot->>Webhook: Optional open notification
    User->>Channel: Send first message
    Bot->>Channel: Reply with support notice
```

## Components

| File | Responsibility |
|------|----------------|
| `src/index.js` | Discord client, slash commands, button/modal handlers, ticket creation, presence rotation |
| `src/ticket-flow.js` | Support notice text generation from environment variables |
| `src/test.js` | Basic unit tests for ticket-flow helpers |

## Ticket lifecycle

1. An admin runs `/ticketpanel` to configure and publish a panel, or `/ticketpanel-en` for an English panel.
2. A user clicks the panel button to open a ticket.
3. The bot creates a private text channel (`ticket-00001`, `ticket-00002`, ...) with permission overwrites for the user and optional support role.
4. On the user's first message, the bot replies once with a support notice (hours + contact email).
5. An admin can run `/ticketadmin` inside the ticket to delete the channel.

## Configuration

All runtime configuration is loaded from environment variables (see `.env.example`). The bot also reads a local `.env` file on startup if present.

## State

The bot keeps lightweight in-memory state:

- `ticketChannels` — channels created in the current session
- `repliedSupportChannels` — channels/DMs that already received the support notice
- `ticketCreationLocks` — prevents duplicate ticket creation per user
- `panelConfig` — current panel embed configuration (title, description, button label, footer)

This state is not persisted across restarts. Ticket channels are identified by name prefix (`ticket-`) after restart.
