const {
  createTicket,
  generateReply,
  getSupportNotice,
  getSupportEmail,
  DEFAULT_SUPPORT_EMAIL,
  DEFAULT_SUPPORT_HOURS_PT,
  DEFAULT_SUPPORT_HOURS_EN,
} = require('./ticket-flow');

const ticket = createTicket('demo-user');
if (!ticket.id || ticket.userId !== 'demo-user' || ticket.status !== 'open') {
  throw new Error('ticket flow failed');
}

const reply = generateReply('oi');
if (!reply.includes('oi')) {
  throw new Error('reply flow failed');
}

delete process.env.SUPPORT_EMAIL;
delete process.env.SUPPORT_HOURS_PT;
delete process.env.SUPPORT_HOURS_EN;

const supportNoticePt = getSupportNotice('pt-BR');
if (!supportNoticePt.includes(DEFAULT_SUPPORT_HOURS_PT) || !supportNoticePt.includes(DEFAULT_SUPPORT_EMAIL)) {
  throw new Error('support notice pt failed');
}

const supportNoticeEn = getSupportNotice('en-US');
if (!supportNoticeEn.includes(DEFAULT_SUPPORT_HOURS_EN) || !supportNoticeEn.includes(DEFAULT_SUPPORT_EMAIL)) {
  throw new Error('support notice en failed');
}

process.env.SUPPORT_EMAIL = 'custom@example.com';
process.env.SUPPORT_HOURS_PT = 'Horário customizado PT.';
process.env.SUPPORT_HOURS_EN = 'Custom EN hours.';

if (getSupportEmail() !== 'custom@example.com') {
  throw new Error('support email env failed');
}

const customNoticePt = getSupportNotice('pt-BR');
if (!customNoticePt.includes('Horário customizado PT.') || !customNoticePt.includes('custom@example.com')) {
  throw new Error('custom support notice pt failed');
}

console.log('tests ok');
