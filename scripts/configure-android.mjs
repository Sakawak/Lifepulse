import fs from 'node:fs';
import path from 'node:path';

const runNum = Number(process.env.RUN_NUM || '1');
const versionCode = 200 + runNum;
const versionName = `2.0.${runNum}`;
const hasPermanentKeystore = process.env.HAS_PERMANENT_KEYSTORE === 'true';
const ksAlias = process.env.KEYSTORE_ALIAS || 'androiddebugkey';
const ksPath = path.join(process.env.HOME || '', '.android', 'debug.keystore');

// 1. Create monochrome notification vector drawable
const drawableDir = path.join('android', 'app', 'src', 'main', 'res', 'drawable');
fs.mkdirSync(drawableDir, { recursive: true });
fs.writeFileSync(
  path.join(drawableDir, 'ic_stat_lifepulse.xml'),
  `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp"
    android:height="24dp"
    android:viewportWidth="24"
    android:viewportHeight="24">
    <path
        android:fillColor="#FFFFFFFF"
        android:pathData="M3,12h3.5l2.2,-6.2l3.6,12.4l2.4,-6.2H21v2h-4.9l-3.8,9.2l-3.7,-12.6L6.9,14H3V12z"/>
</vector>
`
);

// 2. Patch android/app/build.gradle with incrementing versionCode, versionName, and explicit permanent signing
const gradlePath = path.join('android', 'app', 'build.gradle');
let gradle = fs.readFileSync(gradlePath, 'utf8');
gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${versionCode}`);
gradle = gradle.replace(/versionName\s+"[^"]*"/, `versionName "${versionName}"`);

if (hasPermanentKeystore) {
  const escapedKsPath = ksPath.replace(/\\/g, '/');
  const signingBlock = `    signingConfigs {
        debug {
            storeFile file("${escapedKsPath}")
            storePassword "android"
            keyAlias "${ksAlias}"
            keyPassword "android"
        }
    }
`;
  if (!gradle.includes('signingConfigs')) {
    gradle = gradle.replace(/buildTypes\s*\{/, `${signingBlock}    buildTypes {`);
  }
  if (!gradle.includes('signingConfig signingConfigs.debug')) {
    gradle = gradle.replace(
      /buildTypes\s*\{/,
      `buildTypes {\n        debug {\n            signingConfig signingConfigs.debug\n        }`
    );
  }
}
fs.writeFileSync(gradlePath, gradle);

// 3. Patch AndroidManifest.xml permissions & cleartext flag
const manifestPath = path.join('android', 'app', 'src', 'main', 'AndroidManifest.xml');
let manifest = fs.readFileSync(manifestPath, 'utf8');
if (!manifest.includes('usesCleartextTraffic')) {
  manifest = manifest.replace('<application', '<application android:usesCleartextTraffic="true"');
}
const permissions = [
  'android.permission.POST_NOTIFICATIONS',
  'android.permission.SCHEDULE_EXACT_ALARM',
  'android.permission.ACCESS_COARSE_LOCATION',
  'android.permission.ACCESS_FINE_LOCATION'
];
for (const perm of permissions) {
  if (!manifest.includes(perm)) {
    manifest = manifest.replace(
      '<application',
      `<uses-permission android:name="${perm}"/>\n    <application`
    );
  }
}
fs.writeFileSync(manifestPath, manifest);

console.log(`Configured Android: v${versionName} (versionCode ${versionCode}), permanentKeystore=${hasPermanentKeystore}`);
