#!/usr/bin/env node

/**
 * PWA Verification Script
 * Checks if all PWA requirements are met
 */

const fs = require('fs');
const path = require('path');

const publicDir = path.join(__dirname, '..', 'public');
const iconsDir = path.join(publicDir, 'icons');
const manifestPath = path.join(publicDir, 'manifest.json');

console.log('🔍 Verifying PWA Setup...\n');

let hasErrors = false;
let hasWarnings = false;

// Check manifest.json
console.log('📄 Checking manifest.json...');
if (fs.existsSync(manifestPath)) {
  try {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    console.log('  ✅ manifest.json exists');
    
    // Check required fields
    const requiredFields = ['name', 'short_name', 'start_url', 'display', 'icons'];
    requiredFields.forEach(field => {
      if (manifest[field]) {
        console.log(`  ✅ ${field} is set`);
      } else {
        console.log(`  ❌ ${field} is missing`);
        hasErrors = true;
      }
    });
    
    // Check theme colors (Annviya forest green)
    if (String(manifest.theme_color).toLowerCase() === '#1a4334') {
      console.log('  ✅ theme_color matches Annviya green');
    } else {
      console.log(`  ⚠️  theme_color is ${manifest.theme_color} (should be #1a4334)`);
      hasWarnings = true;
    }
    
    if (String(manifest.background_color).toLowerCase() === '#ffffff') {
      console.log('  ✅ background_color matches storefront background');
    } else {
      console.log(`  ⚠️  background_color is ${manifest.background_color} (should be #ffffff)`);
      hasWarnings = true;
    }
  } catch (error) {
    console.log('  ❌ manifest.json is invalid:', error.message);
    hasErrors = true;
  }
} else {
  console.log('  ❌ manifest.json not found');
  hasErrors = true;
}

// Check icons
console.log('\n🖼️  Checking PWA icons...');
const requiredIcons = [
  'icon-72x72.png',
  'icon-96x96.png',
  'icon-128x128.png',
  'icon-144x144.png',
  'icon-152x152.png',
  'icon-192x192.png',
  'icon-384x384.png',
  'icon-512x512.png',
];

if (!fs.existsSync(iconsDir)) {
  console.log('  ❌ icons directory not found');
  hasErrors = true;
} else {
  let missingIcons = [];
  requiredIcons.forEach(icon => {
    const iconPath = path.join(iconsDir, icon);
    if (fs.existsSync(iconPath)) {
      console.log(`  ✅ ${icon} exists`);
    } else {
      console.log(`  ❌ ${icon} missing`);
      missingIcons.push(icon);
      hasErrors = true;
    }
  });
  
  if (missingIcons.length > 0) {
    console.log(`\n  ⚠️  Missing ${missingIcons.length} icon(s). Generate them using:`);
    console.log('     npx pwa-asset-generator <logo.png> public/icons --manifest public/manifest.json');
  }
}

// Check service worker (after build). Dev stashes sw.js so localhost does not serve stale caches.
console.log('\n⚙️  Checking service worker...');
const swPath = path.join(publicDir, 'sw.js');
const stashedSwPath = path.join(publicDir, '.pwa-stash-dev', 'sw.js');
if (fs.existsSync(swPath)) {
  console.log('  ✅ sw.js exists (app has been built)');
} else if (fs.existsSync(stashedSwPath)) {
  console.log('  ✅ sw.js is stashed for local dev (production build already generated it)');
} else {
  console.log('  ⚠️  sw.js not found (run "npm run build" to generate)');
  hasWarnings = true;
}

// Check next.config.js
console.log('\n⚙️  Checking next.config.js...');
const configPath = path.join(__dirname, '..', 'next.config.js');
if (fs.existsSync(configPath)) {
  const configContent = fs.readFileSync(configPath, 'utf8');
  if (configContent.includes('next-pwa')) {
    console.log('  ✅ next-pwa is configured');
  } else {
    console.log('  ❌ next-pwa not found in config');
    hasErrors = true;
  }
  if (configContent.includes('register: isProd')) {
    console.log('  ✅ next-pwa registers the service worker in production');
  } else {
    console.log('  ⚠️  next-pwa production register flag not found');
    hasWarnings = true;
  }
} else {
  console.log('  ❌ next.config.js not found');
  hasErrors = true;
}

// Check _app.tsx and _document.tsx
console.log('\n📱 Checking _app.tsx...');
const appPath = path.join(__dirname, '..', 'pages', '_app.tsx');
const documentPath = path.join(__dirname, '..', 'pages', '_document.tsx');
if (fs.existsSync(appPath)) {
  const appContent = fs.readFileSync(appPath, 'utf8');
  if (appContent.includes('InstallPWA')) {
    console.log('  ✅ InstallPWA component found');
  } else {
    console.log('  ⚠️  InstallPWA component not found');
    hasWarnings = true;
  }

  if (appContent.includes('manifest')) {
    console.log('  ✅ Manifest link found in _app.tsx');
  } else {
    console.log('  ⚠️  Manifest link not found in _app.tsx');
    hasWarnings = true;
  }
} else {
  console.log('  ❌ _app.tsx not found');
  hasErrors = true;
}

console.log('\n📱 Checking _document.tsx...');
if (fs.existsSync(documentPath)) {
  const documentContent = fs.readFileSync(documentPath, 'utf8');
  if (documentContent.includes('manifest.json') || documentContent.includes('store-manifest')) {
    console.log('  ✅ Manifest link found');
  } else {
    console.log('  ⚠️  Manifest link not found');
    hasWarnings = true;
  }
  if (documentContent.includes('#1A4334') || documentContent.includes('#1a4334')) {
    console.log('  ✅ theme-color matches Annviya green');
  } else {
    console.log('  ⚠️  theme-color is not Annviya green');
    hasWarnings = true;
  }
} else {
  console.log('  ❌ _document.tsx not found');
  hasErrors = true;
}

// Summary
console.log('\n' + '='.repeat(50));
if (hasErrors) {
  console.log('❌ PWA setup has ERRORS that need to be fixed');
  process.exit(1);
} else if (hasWarnings) {
  console.log('⚠️  PWA setup has WARNINGS (non-critical)');
  console.log('   Run "npm run build" to generate service worker');
  console.log('   Generate icons to complete setup');
  process.exit(0);
} else {
  console.log('✅ PWA setup looks good!');
  console.log('   Build the app and test in browser to verify');
  process.exit(0);
}

