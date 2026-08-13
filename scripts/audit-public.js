const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const skip = new Set(['.git', 'node_modules']);
const blocked = [
  /\b(?:mfa\.)?[\w-]{24,}\.[\w-]{6,}\.[\w-]{20,}\b/,
  /https:\/\/(?:canary\.)?discord(?:app)?\.com\/api\/webhooks\/\d+\/[\w-]+/i,
  /BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY/,
  /\b(?:DISCORD_TOKEN|DISCORD_WEBHOOK_URL)\s*=\s*(?!your_bot_token_here\b)[^\s#]{12,}/,
];
let count = 0;
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (skip.has(entry.name)) continue;
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(file);
    else {
      count += 1;
      const relative = path.relative(root, file);
      if (relative === 'scripts/audit-public.js' || relative === 'package-lock.json') continue;
      const content = fs.readFileSync(file, 'utf8');
      if (blocked.some(pattern => pattern.test(content))) throw new Error(`Blocked public content: ${relative}`);
    }
  }
}
walk(root);
console.log(`Public audit OK (${count} files)`);
