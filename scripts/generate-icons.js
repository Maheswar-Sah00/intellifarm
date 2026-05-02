// Script to generate PWA icons from SVG
// Requires: npm install sharp
// Run: node scripts/generate-icons.js

const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const iconSizes = [72, 96, 128, 144, 152, 192, 384, 512];
const svgPath = path.join(__dirname, '../frontend/public/icons/icon.svg');
const outputDir = path.join(__dirname, '../frontend/public/icons');

// Ensure output directory exists
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

async function generateIcons() {
  try {
    console.log('Generating PWA icons...');
    
    for (const size of iconSizes) {
      const outputPath = path.join(outputDir, `icon-${size}x${size}.png`);
      await sharp(svgPath)
        .resize(size, size)
        .png()
        .toFile(outputPath);
      console.log(`✓ Generated icon-${size}x${size}.png`);
    }
    
    // Generate Apple touch icon (180x180)
    const appleTouchIconPath = path.join(outputDir, 'apple-touch-icon.png');
    await sharp(svgPath)
      .resize(180, 180)
      .png()
      .toFile(appleTouchIconPath);
    console.log('✓ Generated apple-touch-icon.png');
    
    // Generate favicon (32x32)
    const faviconPath = path.join(__dirname, '../frontend/public/favicon.ico');
    await sharp(svgPath)
      .resize(32, 32)
      .png()
      .toFile(faviconPath.replace('.ico', '.png'));
    console.log('✓ Generated favicon.png');
    
    console.log('\nAll icons generated successfully!');
  } catch (error) {
    console.error('Error generating icons:', error);
    console.log('\nNote: If sharp is not installed, run: npm install sharp');
    process.exit(1);
  }
}

generateIcons();

