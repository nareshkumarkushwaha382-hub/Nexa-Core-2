const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');

const root = path.resolve(__dirname, '..');
const source = path.join(root, 'nexa-logo.png');
const assets = path.join(root, 'assets');

async function main() {
  if (!fs.existsSync(source)) {
    throw new Error('nexa-logo.png was not found.');
  }

  fs.mkdirSync(assets, { recursive: true });

  await sharp(source)
    .resize(1024, 1024, {
      fit: 'contain',
      background: { r: 0, g: 0, b: 0, alpha: 0 }
    })
    .png()
    .toFile(path.join(assets, 'icon-only.png'));

  await sharp(source)
    .resize(660, 660, {
      fit: 'contain',
      background: { r: 0, g: 0, b: 0, alpha: 0 }
    })
    .extend({
      top: 182,
      bottom: 182,
      left: 182,
      right: 182,
      background: { r: 0, g: 0, b: 0, alpha: 0 }
    })
    .png()
    .toFile(path.join(assets, 'icon-foreground.png'));

  await sharp({
    create: {
      width: 1024,
      height: 1024,
      channels: 4,
      background: { r: 10, g: 16, b: 32, alpha: 1 }
    }
  })
    .png()
    .toFile(path.join(assets, 'icon-background.png'));

  console.log('Android icon source images generated from nexa-logo.png.');
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
