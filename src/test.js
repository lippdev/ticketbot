const test = require('node:test');
const assert = require('node:assert/strict');
const {
  getSupportNotice,
  isTicketChannelName,
  nextTicketName,
  normalizeLocale,
  DEFAULT_SUPPORT_EMAIL,
} = require('./ticket-flow');

test('allocates the next ticket without reusing gaps or malformed names', () => {
  assert.equal(nextTicketName(['general', 'ticket-00002', 'ticket-00009', 'ticket-admin']), 'ticket-00010');
  assert.equal(nextTicketName([]), 'ticket-00001');
});

test('administrative actions only recognize canonical ticket channels', () => {
  assert.equal(isTicketChannelName('ticket-00042'), true);
  assert.equal(isTicketChannelName('ticket-admin'), false);
  assert.equal(isTicketChannelName('general'), false);
});

test('support notice is bilingual and unknown locales fail safely to PT-BR', () => {
  delete process.env.SUPPORT_EMAIL;
  assert.match(getSupportNotice('en-US'), /If you want priority support/);
  assert.match(getSupportNotice('unknown'), /Se você quiser atendimento prioritário/);
  assert.match(getSupportNotice('pt-BR'), new RegExp(DEFAULT_SUPPORT_EMAIL));
  assert.equal(normalizeLocale('en-US'), 'en-US');
  assert.equal(normalizeLocale('es-ES'), 'pt-BR');
});
