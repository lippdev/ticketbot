# Discord Ticket Bot

[![CI](https://github.com/lippdev/ticketbot/actions/workflows/ci.yml/badge.svg)](https://github.com/lippdev/ticketbot/actions/workflows/ci.yml)

**Fluxo de suporte seguro e bilíngue para comunidades Discord.** Transforma um painel público em canais privados com acesso da equipe, prevenção de duplicidade e encerramento auditável.

[**Testar demonstração interativa →**](https://lippdev.github.io/ticketbot/)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-green.svg)](package.json)

Bot de tickets para Discord configurável com suporte bilíngue (PT-BR / EN-US). Crie painéis de ticket, abra canais privados de suporte e envie avisos automáticos — tudo configurado por variáveis de ambiente.

**[Read in English](README.md)**

## Funcionalidades

- Painel de tickets configurável via slash commands
- Painéis e mensagens bilíngues (PT-BR e EN-US)
- Canais de ticket privados com permissões personalizadas
- Um ticket por usuário por vez
- Notificação opcional via webhook ao abrir ticket
- Canal de logs opcional para eventos de ticket
- Controles de administrador para apagar canais de ticket
- Horário de atendimento e e-mail de contato customizáveis
- Mensagens de presença do bot em rotação
- Reconexão automática em falhas de conexão

## Pré-requisitos

- [Node.js](https://nodejs.org/) 18 ou superior
- Uma [aplicação Discord](https://discord.com/developers/applications) com token de bot
- Intents do bot habilitados: `Guilds`, `Guild Messages`, `Message Content`

## Início rápido

1. Clone o repositório:

```bash
git clone https://github.com/lippdev/ticketbot.git
cd ticketbot
```

2. Instale as dependências:

```bash
npm install
```

3. Copie o arquivo de ambiente e configure:

```bash
cp .env.example .env
```

4. Edite o `.env` e defina pelo menos `DISCORD_TOKEN`.

5. Inicie o bot:

```bash
npm start
```

## Variáveis de ambiente

| Variável | Obrigatória | Descrição |
|----------|-------------|-----------|
| `DISCORD_TOKEN` | Sim | Token do bot no Discord Developer Portal |
| `DISCORD_GUILD_ID` | Não | ID do servidor onde os slash commands são registrados |
| `DISCORD_TICKET_CATEGORY_ID` | Não | Categoria para novos canais de ticket |
| `DISCORD_TICKET_SUPPORT_ROLE_ID` | Não | Cargo que pode ver e responder nos tickets |
| `DISCORD_TICKET_LOG_CHANNEL_ID` | Não | Canal para logs de eventos de ticket |
| `DISCORD_WEBHOOK_URL` | Não | Webhook notificado ao abrir um ticket |
| `SUPPORT_EMAIL` | Não | E-mail exibido nos avisos de suporte (padrão: `support@example.com`) |
| `SUPPORT_HOURS_PT` | Não | Texto de horário de atendimento em português |
| `SUPPORT_HOURS_EN` | Não | Texto de horário de atendimento em inglês |
| `BOT_PRESENCE_MESSAGES` | Não | Mensagens de status em rotação, separadas por `\|` (padrão: `Online\|Support`) |

## Slash commands

| Comando | Descrição |
|---------|-----------|
| `/ticketpanel` | Abre a interface de configuração do painel e publica um painel PT-BR |
| `/ticketpanel-en` | Publica um painel de ticket EN-US |
| `/ticketadmin` | Exibe controles de administrador para o canal de ticket atual |

## Deploy com PM2

```bash
npm install -g pm2
pm2 start ecosystem.config.cjs
pm2 save
```

## Estrutura do projeto

```
discord-ticket-bot/
├── src/
│   ├── index.js        # Ponto de entrada do bot
│   ├── ticket-flow.js  # Helpers de aviso de suporte
│   └── test.js         # Testes básicos
├── docs/
│   └── architecture.md # Visão geral da arquitetura
├── .env.example
├── ecosystem.config.cjs
└── package.json
```

## Contribuindo

Veja [CONTRIBUTING.md](CONTRIBUTING.md).

## Licença

[MIT](LICENSE)
