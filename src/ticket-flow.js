const DEFAULT_SUPPORT_EMAIL = 'support@example.com';
const DEFAULT_SUPPORT_HOURS_PT = 'Atendemos em horário comercial.';
const DEFAULT_SUPPORT_HOURS_EN = 'We are available during business hours.';
const TICKET_CHANNEL_PATTERN = /^ticket-(\d{5})$/;

function normalizeLocale(locale) {
  return locale === 'en-US' ? 'en-US' : 'pt-BR';
}

function nextTicketName(channelNames) {
  const numbers = channelNames
    .map((name) => String(name).match(TICKET_CHANNEL_PATTERN))
    .filter(Boolean)
    .map((match) => Number(match[1]));
  return `ticket-${String((numbers.length ? Math.max(...numbers) : 0) + 1).padStart(5, '0')}`;
}

function isTicketChannelName(name) {
  return TICKET_CHANNEL_PATTERN.test(String(name || ''));
}

function getSupportEmail() {
  return process.env.SUPPORT_EMAIL || DEFAULT_SUPPORT_EMAIL;
}

function getSupportNotice(locale = 'pt-BR') {
  const email = getSupportEmail();
  if (normalizeLocale(locale) === 'en-US') {
    const hours = process.env.SUPPORT_HOURS_EN || DEFAULT_SUPPORT_HOURS_EN;
    return `${hours} If you want priority support, please send an e-mail to ${email}.`;
  }
  const hours = process.env.SUPPORT_HOURS_PT || DEFAULT_SUPPORT_HOURS_PT;
  return `${hours} Se você quiser atendimento prioritário, nos envie um e-mail para ${email}.`;
}

module.exports = {
  getSupportNotice,
  getSupportEmail,
  isTicketChannelName,
  nextTicketName,
  normalizeLocale,
  DEFAULT_SUPPORT_EMAIL,
  DEFAULT_SUPPORT_HOURS_PT,
  DEFAULT_SUPPORT_HOURS_EN,
};
