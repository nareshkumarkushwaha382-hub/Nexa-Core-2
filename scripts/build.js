const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'www');

fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });

// Copy every app page so Capacitor can open internal navigation routes.
for (const file of [
  'index.html',
  'chat.html',
  'settings.html',
  'profile.html',
  'bio.html',
  'nexa-logo.png',
  'nexa-app-icon.svg'
]) {
  fs.copyFileSync(path.join(root, file), path.join(output, file));
}

fs.cpSync(path.join(root, 'src'), path.join(output, 'src'), {
  recursive: true
});

console.log('Nexa web assets copied to www/');
