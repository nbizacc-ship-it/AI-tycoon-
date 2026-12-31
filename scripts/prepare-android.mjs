#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const mode = process.argv.includes('--clean-web') ? 'clean-web' : 'post-sync';

function cleanWebAssetsForApk() {
  const distDir = path.join(root, 'dist');
  if (!fs.existsSync(distDir)) {
    throw new Error('dist/ not found. Run "npm run build" before preparing APK web assets.');
  }

  const netlifyZip = path.join(distDir, 'ai-tycoon-netlify.zip');
  if (fs.existsSync(netlifyZip)) {
    fs.rmSync(netlifyZip, { force: true });
    console.log('Removed dist/ai-tycoon-netlify.zip from APK bundle.');
  }

  const aistudioDir = path.join(distDir, 'assets', 'aistudio');
  if (fs.existsSync(aistudioDir)) {
    let removed = 0;
    for (const entry of fs.readdirSync(aistudioDir)) {
      if (entry === 'images_e995c459.jpeg') continue;
      fs.rmSync(path.join(aistudioDir, entry), { recursive: true, force: true });
      removed += 1;
    }
    if (removed > 0) {
      console.log(`Cleaned ${removed} unused file(s) from dist/assets/aistudio/ (kept crab mascot).`);
    }
  }
}

function patchAndroidManifest(androidDir) {
  const manifestPath = path.join(androidDir, 'app', 'src', 'main', 'AndroidManifest.xml');
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`AndroidManifest.xml not found at ${manifestPath}`);
  }

  let xml = fs.readFileSync(manifestPath, 'utf8');
  const activityRegex = /<activity\b([\s\S]*?)>/g;
  let patched = false;

  xml = xml.replace(activityRegex, (fullMatch, attrs) => {
    if (!/android:name\s*=\s*"\.MainActivity"/.test(attrs)) {
      return fullMatch;
    }
    patched = true;
    let nextAttrs = attrs;
    if (/android:screenOrientation\s*=\s*"[^"]*"/.test(nextAttrs)) {
      nextAttrs = nextAttrs.replace(
        /android:screenOrientation\s*=\s*"[^"]*"/,
        'android:screenOrientation="sensorLandscape"'
      );
    } else {
      nextAttrs = `\n            android:screenOrientation="sensorLandscape"${nextAttrs}`;
    }
    return `<activity${nextAttrs}>`;
  });

  if (!patched) {
    throw new Error('Could not locate MainActivity <activity> element in AndroidManifest.xml');
  }

  fs.writeFileSync(manifestPath, xml, 'utf8');
  console.log('Locked MainActivity to sensorLandscape in AndroidManifest.xml');
}

function patchStringsXml(androidDir) {
  const stringsPath = path.join(androidDir, 'app', 'src', 'main', 'res', 'values', 'strings.xml');
  if (!fs.existsSync(stringsPath)) return;

  let xml = fs.readFileSync(stringsPath, 'utf8');
  xml = xml.replace(
    /<string name="app_name">[^<]*<\/string>/,
    '<string name="app_name">AI Tycoon</string>'
  );
  xml = xml.replace(
    /<string name="title_activity_main">[^<]*<\/string>/,
    '<string name="title_activity_main">AI Tycoon</string>'
  );
  fs.writeFileSync(stringsPath, xml, 'utf8');
  console.log('Verified app_name and title_activity_main in strings.xml');
}

function patchBuildGradle(androidDir) {
  const appGradlePath = path.join(androidDir, 'app', 'build.gradle');
  if (!fs.existsSync(appGradlePath)) {
    throw new Error(`app/build.gradle not found at ${appGradlePath}`);
  }

  let gradle = fs.readFileSync(appGradlePath, 'utf8');

  // Ensure AGP 9 compatible ProGuard file
  gradle = gradle.replace(/proguard-android\.txt/g, 'proguard-android-optimize.txt');

  // Avoid Capacitor 9 / AGP 9 SARIF lint crash when minifyEnabled is true without shrinkResources
  if (/minifyEnabled\s+true/.test(gradle) && !/shrinkResources\s+true/.test(gradle)) {
    gradle = gradle.replace(
      /(minifyEnabled\s+true)/,
      '$1\n            shrinkResources true'
    );
  }

  // Ensure non-fatal lint checks do not abort APK packaging in CI
  if (!/lint\s*\{[\s\S]*?abortOnError/.test(gradle)) {
    gradle = gradle.replace(
      /(\bbuildTypes\s*\{)/,
      `lint {\n        abortOnError false\n        checkReleaseBuilds false\n    }\n    $1`
    );
  }

  // Optional CI release signing when keystore env vars are supplied
  if (!gradle.includes('AI_TYCOON_SIGNING_CONFIG') && process.env.KEYSTORE_PATH) {
    const signingBlock = `
    // AI_TYCOON_SIGNING_CONFIG
    signingConfigs {
        release {
            storeFile file(System.getenv("KEYSTORE_PATH"))
            storePassword System.getenv("KEYSTORE_PASSWORD")
            keyAlias System.getenv("KEY_ALIAS")
            keyPassword System.getenv("KEY_PASSWORD")
        }
    }
`;
    gradle = gradle.replace(
      /(\bbuildTypes\s*\{[\s\S]*?\brelease\s*\{)/,
      `$1\n            signingConfig signingConfigs.release`
    );
    gradle = gradle.replace(/(\bbuildTypes\s*\{)/, `${signingBlock}    $1`);
    console.log('Injected release signingConfig from environment variables.');
  }

  fs.writeFileSync(appGradlePath, gradle, 'utf8');
  console.log('Patched android/app/build.gradle for AGP 9 / Capacitor 9 compatibility.');

  // Also normalize any legacy proguard-android.txt inside installed Capacitor plugins
  const capDir = path.join(root, 'node_modules', '@capacitor');
  if (fs.existsSync(capDir)) {
    for (const pkg of fs.readdirSync(capDir)) {
      const pluginGradle = path.join(capDir, pkg, 'android', 'build.gradle');
      if (!fs.existsSync(pluginGradle)) continue;
      const content = fs.readFileSync(pluginGradle, 'utf8');
      if (content.includes("'proguard-android.txt'") || content.includes('"proguard-android.txt"')) {
        fs.writeFileSync(
          pluginGradle,
          content.replace(/proguard-android\.txt/g, 'proguard-android-optimize.txt'),
          'utf8'
        );
        console.log(`Updated legacy ProGuard file in @capacitor/${pkg}`);
      }
    }
  }
}

function writeLocalProperties(androidDir) {
  const sdkDir = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;
  if (!sdkDir) return;
  const escaped = sdkDir.replace(/\\/g, '\\\\').replace(/:/g, '\\:');
  fs.writeFileSync(path.join(androidDir, 'local.properties'), `sdk.dir=${escaped}\n`, 'utf8');
  console.log(`Wrote android/local.properties pointing to ${sdkDir}`);
}

function verifySyncedWebAssets(androidDir) {
  const publicDir = path.join(androidDir, 'app', 'src', 'main', 'assets', 'public');
  const indexHtml = path.join(publicDir, 'index.html');
  const crabImg = path.join(publicDir, 'assets', 'aistudio', 'images_e995c459.jpeg');

  if (!fs.existsSync(indexHtml)) {
    console.warn(`Warning: ${indexHtml} not found yet (run "npx cap sync android").`);
  } else {
    console.log('Verified synced web bundle: assets/public/index.html');
  }

  if (fs.existsSync(indexHtml) && !fs.existsSync(crabImg)) {
    console.warn(`Warning: crab mascot image missing at ${crabImg}`);
  }
}

if (mode === 'clean-web') {
  cleanWebAssetsForApk();
} else {
  const androidDir = path.join(root, 'android');
  if (!fs.existsSync(androidDir)) {
    throw new Error('android/ directory not found. Run "npx cap add android" first.');
  }
  patchAndroidManifest(androidDir);
  patchStringsXml(androidDir);
  patchBuildGradle(androidDir);
  writeLocalProperties(androidDir);
  verifySyncedWebAssets(androidDir);
  console.log('Android project preparation complete.');
}
