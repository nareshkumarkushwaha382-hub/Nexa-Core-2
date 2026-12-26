const fs = require('node:fs');
const path = require('node:path');

const manifestPath = path.join(
  __dirname,
  '..',
  'android',
  'app',
  'src',
  'main',
  'AndroidManifest.xml'
);

if (!fs.existsSync(manifestPath)) {
  throw new Error('AndroidManifest.xml was not generated.');
}

let manifest = fs.readFileSync(manifestPath, 'utf8');

if (manifest.includes('android:host="auth-callback"')) {
  console.log('Nexa OAuth deep link already configured.');
  process.exit(0);
}

const activityPattern = /(<activity\b[^>]*android:name="[^"]*MainActivity"[^>]*>)/;

if (!activityPattern.test(manifest)) {
  throw new Error('MainActivity entry not found in AndroidManifest.xml.');
}

const intentFilter = \`
            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="com.nexacore.app" android:host="auth-callback" />
            </intent-filter>\`;

manifest = manifest.replace(activityPattern, \`$1\${intentFilter}\`);
fs.writeFileSync(manifestPath, manifest);
console.log('Nexa OAuth deep link configured.');
