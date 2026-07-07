function createTicket(userId) {
  return { id: `ticket-${Date.now()}`, userId, status: 'open' };
}

function generateReply(question) {
  return `AI reply stub: ${question}`;
}

const DEFAULT_SUPPORT_EMAIL = 'support@example.com';
const DEFAULT_SUPPORT_HOURS_PT = 'Atendemos em horário comercial.';
const DEFAULT_SUPPORT_HOURS_EN = 'We are available during business hours.';

function getSupportEmail() {
  return process.env.SUPPORT_EMAIL || DEFAULT_SUPPORT_EMAIL;
}

function getSupportNotice(locale = 'pt-BR') {
  const email = getSupportEmail();

  if (locale === 'en-US') {
    const hours = process.env.SUPPORT_HOURS_EN || DEFAULT_SUPPORT_HOURS_EN;
    return [
      hours,
      `If you want priority support, please send an e-mail to ${email}.`,
    ].join(' ');
  }

  const hours = process.env.SUPPORT_HOURS_PT || DEFAULT_SUPPORT_HOURS_PT;
  return `${hours} Se você quiser atendimento prioritário, nos envie um e-mail para ${email}.`;
}

module.exports = {
  createTicket,
  generateReply,
  getSupportNotice,
  getSupportEmail,
  DEFAULT_SUPPORT_EMAIL,
  DEFAULT_SUPPORT_HOURS_PT,
  DEFAULT_SUPPORT_HOURS_EN,
};
