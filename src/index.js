const fs = require('fs');
const path = require('path');
const { Client, GatewayIntentBits, Events, Partials, ChannelType, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionsBitField, EmbedBuilder, ModalBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');
const { getSupportNotice, isTicketChannelName, nextTicketName } = require('./ticket-flow');

const envPath = path.join(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq);
    const value = trimmed.slice(eq + 1);
    if (!process.env[key]) process.env[key] = value;
  }
}

const TOKEN = process.env.DISCORD_TOKEN;
const GUILD_ID = process.env.DISCORD_GUILD_ID;
const TICKET_CATEGORY_ID = process.env.DISCORD_TICKET_CATEGORY_ID;
const TICKET_SUPPORT_ROLE_ID = process.env.DISCORD_TICKET_SUPPORT_ROLE_ID;
const TICKET_LOG_CHANNEL_ID = process.env.DISCORD_TICKET_LOG_CHANNEL_ID;
const WEBHOOK_URL = process.env.DISCORD_WEBHOOK_URL;

if (!TOKEN) {
  console.error('Missing DISCORD_TOKEN');
  process.exit(1);
}

const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent], partials: [Partials.Channel] });
const ticketChannels = new Set();
const repliedSupportChannels = new Set();
const ticketCreationLocks = new Set();
const DEFAULT_PRESENCE_MESSAGES = 'Online|Support';
const statusMessages = (process.env.BOT_PRESENCE_MESSAGES || DEFAULT_PRESENCE_MESSAGES)
  .split('|')
  .map((name) => name.trim())
  .filter(Boolean)
  .map((name) => ({ name, type: 0 }));
let statusIndex = 0;
let panelConfig = {
  title: 'Support',
  description: 'Open a ticket to get help.',
  buttonLabel: 'Open Ticket',
  footer: 'Support Team',
};

const panelTemplates = {
  'pt-BR': { title: 'Suporte', description: 'Abra um ticket para receber ajuda.', buttonLabel: 'Abrir Ticket', footer: 'Equipe de Suporte' },
  'en-US': { title: 'Support', description: 'Open a ticket to get help.', buttonLabel: 'Open Ticket', footer: 'Support Team' },
};

async function registerCommands() {
  if (!GUILD_ID) return;
  const guild = await client.guilds.fetch(GUILD_ID).catch(() => null);
  if (!guild) return;
  await guild.commands.set([
    { name: 'ticketpanel', description: 'Open the BR ticket panel.', default_member_permissions: PermissionsBitField.Flags.Administrator.toString() },
    { name: 'ticketpanel-en', description: 'Open the EN-US ticket panel.', default_member_permissions: PermissionsBitField.Flags.Administrator.toString() },
    { name: 'ticketadmin', description: 'Show admin controls for the current ticket.', default_member_permissions: PermissionsBitField.Flags.Administrator.toString() },
  ]);
  console.log('Registered slash commands');
}

async function sendWebhookTicketOpen(user, channel, locale) {
  if (!WEBHOOK_URL) return;
  const text = locale === 'en-US'
    ? `New ticket opened by ${user.tag}. How can we help?`
    : `Novo ticket aberto por ${user.tag}. Como podemos ajudar?`;
  await fetch(WEBHOOK_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      content: text,
      allowed_mentions: { parse: [] },
      embeds: [{ title: locale === 'en-US' ? 'Ticket opened' : 'Ticket aberto', description: `User: ${user.tag}\nChannel: ${channel.name}`, color: 0x2b90ff }],
    }),
  }).catch(() => {});
}

async function logTicket(guild, content) {
  if (!TICKET_LOG_CHANNEL_ID) return;
  const channel = await guild.channels.fetch(TICKET_LOG_CHANNEL_ID).catch(() => null);
  if (channel?.isTextBased()) await channel.send(content).catch(() => {});
}

function panelEmbed() {
  return new EmbedBuilder().setTitle(panelConfig.title).setDescription(panelConfig.description).setFooter({ text: panelConfig.footer });
}

function panelRow(locale) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(locale === 'en-US' ? 'open_ticket_en' : 'open_ticket_br').setLabel(panelConfig.buttonLabel).setStyle(ButtonStyle.Danger)
  );
}

function adminControlRow(locale) {
  const label = locale === 'en-US' ? 'Delete Channel' : 'Deletar Chat';
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('delete_ticket_admin')
      .setLabel(label)
      .setStyle(ButtonStyle.Danger)
  );
}

async function publishPanel(interaction, locale) {
  if (!panelTemplates[locale]) throw new Error(`Unknown locale: ${locale}`);
  await interaction.channel.send({ embeds: [panelEmbed()], components: [panelRow(locale)] });
}

async function openConfigPanel(interaction) {
  const row1 = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('edit_title').setLabel('Title').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId('edit_description').setLabel('Description').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId('edit_button').setLabel('Button Label').setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId('edit_footer').setLabel('Footer').setStyle(ButtonStyle.Secondary),
  );
  const row2 = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId('publish_panel_br').setLabel('Publish BR').setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId('publish_panel_en').setLabel('Publish EN-US').setStyle(ButtonStyle.Success),
  );
  await interaction.reply({ embeds: [panelEmbed()], components: [row1, row2], ephemeral: true });
}

async function openAdminControls(interaction) {
  const canManage = interaction.memberPermissions?.has(PermissionsBitField.Flags.Administrator);
  if (!canManage) {
    await interaction.reply({ content: 'Apenas administradores podem abrir este painel.', ephemeral: true }).catch(() => {});
    return;
  }

  const locale = String(interaction.channel?.topic || '').match(/locale=(pt-BR|en-US)/)?.[1] || 'pt-BR';
  await interaction.reply({
    content: locale === 'en-US'
      ? 'Admin controls for this ticket.'
      : 'Controles de administrador deste ticket.',
    components: [adminControlRow(locale)],
    ephemeral: true,
  }).catch(() => {});
}

function makeModal(id, title, label, value, style = TextInputStyle.Short) {
  const modal = new ModalBuilder().setCustomId(id).setTitle(title);
  const input = new TextInputBuilder().setCustomId('value').setLabel(label).setStyle(style).setRequired(true).setValue(value);
  modal.addComponents(new ActionRowBuilder().addComponents(input));
  return modal;
}

function nextTicketNumber(guild) {
  return nextTicketName(guild.channels.cache.filter((channel) => channel.type === ChannelType.GuildText).map((channel) => channel.name));
}

function findExistingTicket(guild, userId) {
  return guild.channels.cache.find((channel) =>
    channel.type === ChannelType.GuildText &&
    channel.name?.startsWith('ticket-') &&
    channel.permissionOverwrites.cache.has(userId)
  ) || null;
}

async function createTicket(interaction, locale) {
  const guild = interaction.guild;
  const existingTicket = findExistingTicket(guild, interaction.user.id);
  if (existingTicket) {
    await interaction.reply({ content: locale === 'en-US' ? `You already have an open ticket: ${existingTicket}` : `Você já tem um ticket aberto: ${existingTicket}`, ephemeral: true }).catch(() => {});
    return;
  }

  if (ticketCreationLocks.has(interaction.user.id)) {
    await interaction.reply({ content: locale === 'en-US' ? 'Ticket creation already in progress.' : 'Criação do ticket já em andamento.', ephemeral: true }).catch(() => {});
    return;
  }

  ticketCreationLocks.add(interaction.user.id);
  try {
    const ticketName = nextTicketNumber(guild);
    const channel = await guild.channels.create({
    name: ticketName,
    type: ChannelType.GuildText,
    parent: TICKET_CATEGORY_ID || undefined,
    topic: `locale=${locale}`,
    permissionOverwrites: [
      { id: guild.roles.everyone.id, deny: [PermissionsBitField.Flags.ViewChannel] },
      { id: interaction.user.id, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages, PermissionsBitField.Flags.ReadMessageHistory] },
      ...(TICKET_SUPPORT_ROLE_ID ? [{ id: TICKET_SUPPORT_ROLE_ID, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages, PermissionsBitField.Flags.ReadMessageHistory] }] : []),
    ],
  });
  ticketChannels.add(channel.id);
  await channel.send(locale === 'en-US'
    ? `Ticket opened by ${interaction.user}. Please describe your issue and we will help you.`
    : `Ticket aberto por ${interaction.user}. Descreva seu problema e vamos te ajudar.`);
    await sendWebhookTicketOpen(interaction.user, channel, locale);
    await logTicket(guild, `Ticket opened: ${channel} by ${interaction.user.tag}`);
    await interaction.reply({ content: locale === 'en-US' ? `Ticket created: ${channel}` : `Ticket criado: ${channel}`, ephemeral: true });
  } finally {
    ticketCreationLocks.delete(interaction.user.id);
  }
}

client.once(Events.ClientReady, async (c) => {
  console.log(`Logged in as ${c.user.tag}`);
  await registerCommands();
  await c.user.setPresence({ activities: [statusMessages[0]], status: 'online' });
  setInterval(async () => {
    statusIndex = (statusIndex + 1) % statusMessages.length;
    await c.user.setPresence({ activities: [statusMessages[statusIndex]], status: 'online' });
  }, 30000);
});

client.on(Events.InteractionCreate, async (interaction) => {
  try {
    if (interaction.isChatInputCommand() && interaction.commandName === 'ticketpanel') {
      if (!interaction.memberPermissions?.has(PermissionsBitField.Flags.Administrator)) return interaction.reply({ content: 'Administrator permission required.', ephemeral: true });
      await openConfigPanel(interaction);
      return;
    }
    if (interaction.isChatInputCommand() && interaction.commandName === 'ticketpanel-en') {
      if (!interaction.memberPermissions?.has(PermissionsBitField.Flags.Administrator)) return interaction.reply({ content: 'Administrator permission required.', ephemeral: true });
      await publishPanel(interaction, 'en-US');
      return;
    }
    if (interaction.isChatInputCommand() && interaction.commandName === 'ticketadmin') {
      await openAdminControls(interaction);
      return;
    }
    if (interaction.isButton() && interaction.customId === 'publish_panel_br') {
      if (!interaction.memberPermissions?.has(PermissionsBitField.Flags.Administrator)) return interaction.reply({ content: 'Administrator permission required.', ephemeral: true });
      await publishPanel(interaction, 'pt-BR');
      await interaction.reply({ content: 'Painel BR publicado.', ephemeral: true }).catch(() => {});
      return;
    }
    if (interaction.isButton() && interaction.customId === 'publish_panel_en') {
      if (!interaction.memberPermissions?.has(PermissionsBitField.Flags.Administrator)) return interaction.reply({ content: 'Administrator permission required.', ephemeral: true });
      await publishPanel(interaction, 'en-US');
      await interaction.reply({ content: 'EN-US panel published.', ephemeral: true }).catch(() => {});
      return;
    }
    if (interaction.isButton() && interaction.customId === 'open_ticket_br') {
      await createTicket(interaction, 'pt-BR');
      return;
    }
    if (interaction.isButton() && interaction.customId === 'open_ticket_en') {
      await createTicket(interaction, 'en-US');
      return;
    }
    if (interaction.isButton() && interaction.customId === 'delete_ticket_admin') {
      const canDelete = interaction.memberPermissions?.has(PermissionsBitField.Flags.Administrator);
      if (!canDelete) {
        await interaction.reply({ content: 'Apenas administradores podem apagar este chat.', ephemeral: true }).catch(() => {});
        return;
      }
      if (!isTicketChannelName(interaction.channel?.name) || !interaction.channel?.deletable) {
        await interaction.reply({ content: 'Não consegui apagar este chat.', ephemeral: true }).catch(() => {});
        return;
      }
      await interaction.reply({ content: 'Apagando chat...', ephemeral: true }).catch(() => {});
      await interaction.channel.delete('Ticket apagado por administrador').catch(() => {});
      return;
    }
    if (interaction.isButton() && interaction.customId === 'edit_title') {
      if (!interaction.memberPermissions?.has(PermissionsBitField.Flags.Administrator)) return interaction.reply({ content: 'Administrator permission required.', ephemeral: true });
      await interaction.showModal(makeModal('modal_edit_title', 'Edit Title', 'Panel title', panelConfig.title));
      return;
    }
    if (interaction.isButton() && interaction.customId === 'edit_description') {
      if (!interaction.memberPermissions?.has(PermissionsBitField.Flags.Administrator)) return interaction.reply({ content: 'Administrator permission required.', ephemeral: true });
      await interaction.showModal(makeModal('modal_edit_description', 'Edit Description', 'Panel description', panelConfig.description, TextInputStyle.Paragraph));
      return;
    }
    if (interaction.isButton() && interaction.customId === 'edit_button') {
      if (!interaction.memberPermissions?.has(PermissionsBitField.Flags.Administrator)) return interaction.reply({ content: 'Administrator permission required.', ephemeral: true });
      await interaction.showModal(makeModal('modal_edit_button', 'Edit Button', 'Button label', panelConfig.buttonLabel));
      return;
    }
    if (interaction.isButton() && interaction.customId === 'edit_footer') {
      if (!interaction.memberPermissions?.has(PermissionsBitField.Flags.Administrator)) return interaction.reply({ content: 'Administrator permission required.', ephemeral: true });
      await interaction.showModal(makeModal('modal_edit_footer', 'Edit Footer', 'Panel footer', panelConfig.footer));
      return;
    }
    if (interaction.isModalSubmit()) {
      if (!interaction.memberPermissions?.has(PermissionsBitField.Flags.Administrator)) return interaction.reply({ content: 'Administrator permission required.', ephemeral: true });
      const value = interaction.fields.getTextInputValue('value');
      if (interaction.customId === 'modal_edit_title') panelConfig.title = value;
      if (interaction.customId === 'modal_edit_description') panelConfig.description = value;
      if (interaction.customId === 'modal_edit_button') panelConfig.buttonLabel = value;
      if (interaction.customId === 'modal_edit_footer') panelConfig.footer = value;
      await interaction.message.edit({ embeds: [panelEmbed()], components: interaction.message.components }).catch(() => {});
      await interaction.reply({ content: 'Salvo.', ephemeral: true });
      return;
    }
  } catch (error) {
    console.error(error);
    if (interaction.deferred || interaction.replied) {
      await interaction.followUp({ content: 'Erro ao processar a interação.', ephemeral: true }).catch(() => {});
    } else {
      await interaction.reply({ content: 'Erro ao processar a interação.', ephemeral: true }).catch(() => {});
    }
  }
});

client.on(Events.MessageCreate, async (message) => {
  if (message.author.bot) return;
  const isTicketChannel =
    ticketChannels.has(message.channel.id) ||
    message.channel.name?.startsWith('ticket-');
  const isDM = message.channel.type === ChannelType.DM;

  if (!isTicketChannel && !isDM) return;

  const supportKey = isDM ? `dm:${message.author.id}` : `channel:${message.channel.id}`;
  if (repliedSupportChannels.has(supportKey)) return;
  repliedSupportChannels.add(supportKey);

  const topicLocale = String(message.channel.topic || '').match(/locale=(pt-BR|en-US)/)?.[1];
  const locale = topicLocale || (isDM ? 'pt-BR' : 'pt-BR');
  const supportNotice = getSupportNotice(locale);

  await message.reply({
    content: supportNotice,
    allowedMentions: { repliedUser: false },
  }).catch(() => {});
});

let reconnectTimer = null;
let isConnecting = false;

function getReconnectDelay(error) {
  const match = String(error?.message || '').match(/resets at ([^)]+)/);
  if (match) {
    const resetAt = Date.parse(match[1]);
    if (!Number.isNaN(resetAt)) {
      return Math.max(resetAt - Date.now() + 5000, 15000);
    }
  }
  return 30000;
}

function scheduleReconnect(error, source) {
  if (reconnectTimer) return;
  const delay = getReconnectDelay(error);
  console.error(`[${source}] ${error.message}`);
  console.log(`Nova tentativa de conexão em ${Math.ceil(delay / 1000)}s...`);
  reconnectTimer = setTimeout(async () => {
    reconnectTimer = null;
    if (client.isReady()) return;
    await connectWithRetry();
  }, delay);
}

async function connectWithRetry() {
  if (isConnecting) return;
  isConnecting = true;
  try {
    await client.login(TOKEN);
  } catch (error) {
    scheduleReconnect(error, 'login');
  } finally {
    isConnecting = false;
  }
}

client.on('shardError', (error) => {
  scheduleReconnect(error, 'shardError');
});

process.on('unhandledRejection', (error) => {
  const message = String(error?.message || error || '');
  if (message.includes('Not enough sessions remaining') || message.includes('WebSocket')) {
    scheduleReconnect(error, 'unhandledRejection');
    return;
  }
  console.error('Unhandled rejection:', error);
});

connectWithRetry();
