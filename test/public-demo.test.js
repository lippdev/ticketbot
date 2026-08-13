const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const html = fs.readFileSync('demo/index.html', 'utf8');
const app = fs.readFileSync('demo/app.js', 'utf8');

test('public demo exposes the complete simulated ticket lifecycle', () => {
  assert.match(html, /Simulated data · No Discord token required/);
  assert.match(html, /Open Ticket/);
  assert.match(app, /ticket-00001/);
  assert.match(app, /Close ticket as admin/);
  assert.match(app, /Transcript preserved/);
});
