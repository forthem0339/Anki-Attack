#!/usr/bin/env node
/* ══════════════════════════════════════════════════════════════
   ONE-COMMAND ANDROID APK BUILDER (AUTO-DETECT JDK 21)
   Usage:
     node scripts/build-apk.js                → sync + assembleDebug
     node scripts/build-apk.js --skip-sync    → assembleDebug only
     node scripts/build-apk.js --release      → sync + assembleRelease
   ══════════════════════════════════════════════════════════════ */
'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync, spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const ANDROID_DIR = path.join(ROOT, 'android');
const IS_WIN = process.platform === 'win32';
const ARGS = new Set(process.argv.slice(2));
const SKIP_SYNC = ARGS.has('--skip-sync');
const IS_RELEASE = ARGS.has('--release');

function javaExePath(jdkDir) {
  return path.join(jdkDir, 'bin', IS_WIN ? 'java.exe' : 'java');
}

function getJavaMajorVersion(jdkDir) {
  if (!jdkDir) return 0;
  const exe = javaExePath(jdkDir);
  if (!fs.existsSync(exe)) return 0;
  const r = spawnSync(exe, ['-version'], { encoding: 'utf8' });
  const out = (r.stderr || '') + '\n' + (r.stdout || '');
  const m = out.match(/version\s+"(\d+)(?:\.\d+)?/);
  return m ? parseInt(m[1], 10) : 0;
}

function readAndroidStudioRegistryPaths() {
  if (!IS_WIN) return [];
  const keys = [
    'HKLM\\SOFTWARE\\Android Studio',
    'HKCU\\SOFTWARE\\Android Studio',
    'HKLM\\SOFTWARE\\WOW6432Node\\Android Studio'
  ];
  const found = [];
  for (const k of keys) {
    try {
      const out = execFileSync('reg', ['query', k, '/v', 'Path'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
      const m = out.match(/Path\s+REG_\w+\s+(.+)/i);
      if (m && m[1]) {
        const base = m[1].trim();
        found.push(path.join(base, 'jbr'));
        found.push(path.join(base, 'jre'));
      }
    } catch (_) {}
  }
  return found;
}

function detectJdk21() {
  const candidates = [];
  if (process.env.JAVA_HOME) candidates.push(process.env.JAVA_HOME);
  candidates.push(...readAndroidStudioRegistryPaths());
  candidates.push('E:\\app\\jbr');
  if (IS_WIN) {
    candidates.push('C:\\Program Files\\Android\\Android Studio\\jbr');
    if (process.env.LOCALAPPDATA) {
      candidates.push(path.join(process.env.LOCALAPPDATA, 'Programs', 'Android Studio', 'jbr'));
    }
  } else if (process.platform === 'darwin') {
    candidates.push('/Applications/Android Studio.app/Contents/jbr/Contents/Home');
  } else {
    candidates.push('/opt/android-studio/jbr');
    candidates.push('/usr/lib/jvm/java-21-openjdk-amd64');
  }

  const seen = new Set();
  for (const raw of candidates) {
    if (!raw) continue;
    const norm = path.resolve(raw);
    if (seen.has(norm.toLowerCase())) continue;
    seen.add(norm.toLowerCase());
    if (getJavaMajorVersion(norm) === 21) return norm;
  }
  return null;
}

function runCmd(cmd, args, cwd, env, useShell) {
  const r = spawnSync(cmd, args, {
    cwd,
    env: env || process.env,
    stdio: 'inherit',
    shell: !!useShell
  });
  if (r.status !== 0) {
    process.exit(r.status || 1);
  }
}

function sha256File(filePath) {
  const hash = crypto.createHash('sha256');
  hash.update(fs.readFileSync(filePath));
  return hash.digest('hex');
}

function main() {
  const jdk21 = detectJdk21();
  if (!jdk21) {
    console.error('✗ JDK 21 tidak ditemukan. Pastikan Android Studio terinstal atau set JAVA_HOME ke folder JDK 21.');
    process.exit(1);
  }
  console.log(`✓ Menggunakan JDK 21: ${jdk21}`);

  if (!SKIP_SYNC) {
    console.log('→ 1/4 Build www/...');
    runCmd(process.execPath, [path.join(ROOT, 'scripts', 'build-www.js')], ROOT);
    console.log('→ 2/4 Capacitor sync android...');
    const npx = IS_WIN ? 'npx.cmd' : 'npx';
    runCmd(npx, ['cap', 'sync', 'android'], ROOT, process.env, IS_WIN);
    console.log('→ 3/4 Patch android...');
    runCmd(process.execPath, [path.join(ROOT, 'scripts', 'patch-android.js')], ROOT);
  } else {
    console.log('→ Melewati sync (--skip-sync)');
  }

  const task = IS_RELEASE ? 'assembleRelease' : 'assembleDebug';
  const buildEnv = Object.assign({}, process.env, {
    JAVA_HOME: jdk21,
    PATH: path.join(jdk21, 'bin') + path.delimiter + (process.env.PATH || '')
  });

  console.log(`→ 4/4 Gradle ${task}...`);
  if (IS_WIN) {
    runCmd('gradlew.bat', [task], ANDROID_DIR, buildEnv, true);
  } else {
    const gradlew = path.join(ANDROID_DIR, 'gradlew');
    runCmd(gradlew, [task], ANDROID_DIR, buildEnv, false);
  }

  const apkRel = IS_RELEASE
    ? path.join('app', 'build', 'outputs', 'apk', 'release', 'app-release.apk')
    : path.join('app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');
  const apkAlt = IS_RELEASE
    ? path.join('app', 'build', 'outputs', 'apk', 'release', 'app-release-unsigned.apk')
    : null;
  let apkPath = path.join(ANDROID_DIR, apkRel);
  if (!fs.existsSync(apkPath) && apkAlt) {
    const alt = path.join(ANDROID_DIR, apkAlt);
    if (fs.existsSync(alt)) apkPath = alt;
  }
  if (!fs.existsSync(apkPath)) {
    console.error(`✗ APK tidak ditemukan di: ${apkPath}`);
    process.exit(1);
  }

  const stat = fs.statSync(apkPath);
  const mb = (stat.size / (1024 * 1024)).toFixed(2);
  const digest = sha256File(apkPath);
  console.log(`\n✓ APK siap: ${apkPath}`);
  console.log(`  Ukuran  : ${mb} MB (${stat.size} bytes)`);
  console.log(`  SHA-256 : ${digest}`);
}

main();
