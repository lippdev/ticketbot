# Architecture

TicketBot is a single-process Node.js application built on `discord.js`. Discord remains the system of record: ticket channels, permission overwrites, and messages persist independently of the bot process.

## Runtime flow

```mermaid
sequenceDiagram
    participant Admin
    participant Bot
    participant Member
    participant Ticket as Private ticket channel
    participant Integrations as Webhook / audit log

    Admin->>Bot: /ticketpanel (Administrator)
    Bot->>Member: Panel embed + Open Ticket button
    Member->>Bot: Open Ticket
    Bot->>Bot: Check existing ticket + creation lock
    Bot->>Ticket: Create ticket-00001 with scoped permissions
    Bot->>Integrations: Optional notification and audit event
    Member->>Ticket: Support conversation
    Admin->>Bot: Close canonical ticket channel
    Bot->>Ticket: Delete ticket channel
```

## Boundaries

| Component | Responsibility |
| --- | --- |
| `src/index.js` | Discord gateway, interactions, channel permissions, integrations, reconnect policy |
| `src/ticket-flow.js` | Pure ticket naming, channel validation, locale normalization, support copy |
| `src/test.js` | Behavioral checks for the framework-independent rules |
| `demo/` | Static simulation of the user journey; never contacts Discord |

## Security invariants

1. Panel publication, editing, admin controls, and deletion require Discord Administrator permission.
2. New channels deny `ViewChannel` to `@everyone` and allow the requester plus the configured support role.
3. Destructive actions accept only names matching `ticket-00000`.
4. One member cannot create a second detected ticket; an in-process lock closes concurrent-click races.
5. Webhook payloads disable mention parsing.
6. Tokens, webhook URLs, and operational IDs are environment configuration, never source.

## State and scaling ceiling

The process keeps only coordination state in memory:

- ticket creation locks;
- channels that already received the automatic support notice;
- current editable panel copy;
- gateway reconnect timer.

Discord stores the durable ticket itself. **Ponytail ceiling:** this is correct for one bot process. Before horizontal scaling, move locks and support-reply markers to a shared store and use an atomic ticket allocator; adding that today would create operational complexity without solving a current problem.

## Failure handling

Discord gateway login and shard errors use a single scheduled reconnect with bounded delay. Optional webhooks/logging do not block ticket creation. Interaction errors return ephemeral generic messages so internal details and configuration are not exposed to members.
