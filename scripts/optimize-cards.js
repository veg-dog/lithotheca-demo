#!/usr/bin/env node
/* ==========================================================================
   geo-cards Nano Banana 2.1 Asset Optimization Pipeline
   Converts 1376x768 Flow JPGs into:
     - assets/cards/hand/<id>.webp   (768x432, q=82 — main collector card)
     - assets/cards/thumb/<id>.webp  (320x180, q=76 — 10-pull / Dex / Lab grids)
     - assets/cards/micro/<id>.webp  (768x432, q=82 — ore microscopy lens)
   Usage:
     node geo-cards/scripts/optimize-cards.mjs [--src <dir>] [--clean-jpg]
   ========================================================================== */

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const HAND_DIR = path.join(ROOT, 'assets', 'cards', 'hand');
const THUMB_DIR = path.join(ROOT, 'assets', 'cards', 'thumb');
const MICRO_DIR = path.join(ROOT, 'assets', 'cards', 'micro');
const PACKS_DIR = path.join(ROOT, 'assets', 'packs');
const PACK_IDS = ['basic', 'china', 'golden', 'soul', 'craton', 'subduction', 'collision', 'rift', 'basin', 'ocean'];

function parseArgs(argv) {
  let srcDir = null;
  let cleanJpg = false;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--src' && argv[i + 1]) {
      srcDir = path.resolve(argv[++i]);
    } else if (argv[i] === '--clean-jpg') {
      cleanJpg = true;
    }
  }
  return { srcDir, cleanJpg };
}

function loadSpecimenIds() {
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'specimens.js'), 'utf8'), sandbox, { filename: 'specimens.js' });
  return sandbox.window.GEO_SPECIMENS.SPECIMENS.map(s => s.id);
}

function encodeWebp(inputPath, outputPath, width, height, quality) {
  execFileSync('ffmpeg', [
    '-hide_banner',
    '-loglevel', 'error',
    '-y',
    '-i', inputPath,
    '-vf', `scale=${width}:${height}:flags=lanczos`,
    '-c:v', 'libwebp',
    '-quality', String(quality),
    '-compression_level', '6',
    outputPath
  ], { stdio: 'pipe' });
}

function findFirstExisting(candidates) {
  for (const p of candidates) {
    if (p && fs.existsSync(p) && fs.statSync(p).isFile() && fs.statSync(p).size > 8192) {
      return p;
    }
  }
  return null;
}

function main() {
  const { srcDir, cleanJpg } = parseArgs(process.argv.slice(2));
  const specIds = loadSpecimenIds();

  fs.mkdirSync(HAND_DIR, { recursive: true });
  fs.mkdirSync(THUMB_DIR, { recursive: true });
  fs.mkdirSync(MICRO_DIR, { recursive: true });
  fs.mkdirSync(PACKS_DIR, { recursive: true });

  let rawBytes = 0;
  let handBytes = 0;
  let thumbBytes = 0;
  let microBytes = 0;
  let packBytes = 0;
  const convertedHand = [];
  const convertedMicro = [];
  const convertedPacks = [];
  const missingHand = [];

  for (const id of specIds) {
    const handSrc = findFirstExisting([
      srcDir ? path.join(srcDir, `geo_${id}.jpg`) : null,
      srcDir ? path.join(srcDir, `geo_${id}.png`) : null,
      path.join(HAND_DIR, `${id}.jpg`),
      path.join(HAND_DIR, `${id}.png`)
    ]);

    if (handSrc) {
      rawBytes += fs.statSync(handSrc).size;
      const handOut = path.join(HAND_DIR, `${id}.webp`);
      const thumbOut = path.join(THUMB_DIR, `${id}.webp`);
      encodeWebp(handSrc, handOut, 768, 432, 82);
      encodeWebp(handSrc, thumbOut, 320, 180, 76);
      handBytes += fs.statSync(handOut).size;
      thumbBytes += fs.statSync(thumbOut).size;
      convertedHand.push(id);
    } else if (fs.existsSync(path.join(HAND_DIR, `${id}.webp`))) {
      handBytes += fs.statSync(path.join(HAND_DIR, `${id}.webp`)).size;
      if (fs.existsSync(path.join(THUMB_DIR, `${id}.webp`))) {
        thumbBytes += fs.statSync(path.join(THUMB_DIR, `${id}.webp`)).size;
      }
      convertedHand.push(id);
    } else {
      missingHand.push(id);
    }

    const microSrc = findFirstExisting([
      srcDir ? path.join(srcDir, `geo_${id}_micro.jpg`) : null,
      srcDir ? path.join(srcDir, `geo_${id}_micro.png`) : null,
      path.join(MICRO_DIR, `${id}.jpg`),
      path.join(MICRO_DIR, `${id}.png`)
    ]);

    if (microSrc) {
      rawBytes += fs.statSync(microSrc).size;
      const microOut = path.join(MICRO_DIR, `${id}.webp`);
      encodeWebp(microSrc, microOut, 768, 432, 82);
      microBytes += fs.statSync(microOut).size;
      convertedMicro.push(id);
    } else if (fs.existsSync(path.join(MICRO_DIR, `${id}.webp`))) {
      microBytes += fs.statSync(path.join(MICRO_DIR, `${id}.webp`)).size;
      convertedMicro.push(id);
    }
  }

  for (const pid of PACK_IDS) {
    const packSrc = findFirstExisting([
      srcDir ? path.join(srcDir, `pack_${pid}.jpg`) : null,
      srcDir ? path.join(srcDir, `pack_${pid}.png`) : null,
      path.join(PACKS_DIR, `${pid}.jpg`),
      path.join(PACKS_DIR, `${pid}.png`)
    ]);
    if (packSrc) {
      rawBytes += fs.statSync(packSrc).size;
      const packOut = path.join(PACKS_DIR, `${pid}.webp`);
      encodeWebp(packSrc, packOut, 450, 600, 82);
      packBytes += fs.statSync(packOut).size;
      convertedPacks.push(pid);
    } else if (fs.existsSync(path.join(PACKS_DIR, `${pid}.webp`))) {
      packBytes += fs.statSync(path.join(PACKS_DIR, `${pid}.webp`)).size;
      convertedPacks.push(pid);
    }
  }

  let removedJpgs = 0;
  if (cleanJpg) {
    for (const dir of [HAND_DIR, MICRO_DIR, PACKS_DIR]) {
      for (const f of fs.readdirSync(dir)) {
        if (/\.(jpe?g|png)$/i.test(f)) {
          const base = f.replace(/\.(jpe?g|png)$/i, '');
          const webpPath = path.join(dir, `${base}.webp`);
          if (fs.existsSync(webpPath) && fs.statSync(webpPath).size > 2048) {
            fs.unlinkSync(path.join(dir, f));
            removedJpgs++;
          }
        }
      }
    }
  }

  const totalWebp = handBytes + thumbBytes + microBytes + packBytes;
  const mb = b => (b / (1024 * 1024)).toFixed(2) + ' MB';
  const pct = rawBytes > 0 ? ((1 - totalWebp / rawBytes) * 100).toFixed(1) + '%' : 'n/a';

  console.log('=== geo-cards Asset Optimization Complete ===');
  console.log(`Hand WebP (768x432):  ${convertedHand.length}/${specIds.length} files (${mb(handBytes)})`);
  console.log(`Thumb WebP (320x180): ${convertedHand.length}/${specIds.length} files (${mb(thumbBytes)})`);
  console.log(`Micro WebP (768x432): ${convertedMicro.length} files (${mb(microBytes)})`);
  console.log(`Packs WebP (450x600): ${convertedPacks.length}/${PACK_IDS.length} files (${mb(packBytes)})`);
  console.log(`Raw source bytes:     ${mb(rawBytes)}`);
  console.log(`Total WebP footprint: ${mb(totalWebp)} (saved ${pct})`);
  if (removedJpgs > 0) console.log(`Cleaned legacy JPGs:  ${removedJpgs} files`);
  if (missingHand.length > 0) console.log(`Missing hand cards (${missingHand.length}): ${missingHand.join(', ')}`);
}

main();
