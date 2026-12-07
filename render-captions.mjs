import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright-core';
import ffmpegPath from 'ffmpeg-static';

const INPUT_VIDEO = 'E:\\ishowspeed\\1207 (1).mp4';
const OUTPUT_LOCAL = path.resolve('./output/1207_captioned.mp4');
const OUTPUT_FINAL = 'E:\\ishowspeed\\1207 (1) - captioned.mp4';
const CAPTIONS_PATH = path.resolve('./captions-final.json');
const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

const WIDTH = 1080;
const OVERLAY_HEIGHT = 440;
const OVERLAY_Y = 920; // Placed cleanly in lower-third safe zone on 1080x1440
const FPS = 30;
const DURATION_S = 40.7;
const TOTAL_FRAMES = Math.round(DURATION_S * FPS); // 1221 frames

await fs.mkdir(path.dirname(OUTPUT_LOCAL), { recursive: true });
await fs.mkdir(path.resolve('./sample-frames'), { recursive: true });
const tmpDir = path.resolve('./.tmp');
const profileDir = path.resolve('./.edge-profile');
await fs.mkdir(tmpDir, { recursive: true });
await fs.mkdir(profileDir, { recursive: true });
process.env.TEMP = tmpDir;
process.env.TMP = tmpDir;

const captions = JSON.parse(await fs.readFile(CAPTIONS_PATH, 'utf8'));

const fontRegularB64 = (
  await fs.readFile(
    path.resolve('./node_modules/@fontsource/montserrat/files/montserrat-latin-900-normal.woff2'),
  )
).toString('base64');
const fontItalicB64 = (
  await fs.readFile(
    path.resolve('./node_modules/@fontsource/montserrat/files/montserrat-latin-900-italic.woff2'),
  )
).toString('base64');

const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  @font-face {
    font-family: 'MontserratBlack';
    src: url(data:font/woff2;base64,${fontRegularB64}) format('woff2');
    font-weight: 900;
    font-style: normal;
  }
  @font-face {
    font-family: 'MontserratBlack';
    src: url(data:font/woff2;base64,${fontItalicB64}) format('woff2');
    font-weight: 900;
    font-style: italic;
  }
  * {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }
  html, body {
    width: ${WIDTH}px;
    height: ${OVERLAY_HEIGHT}px;
    background: transparent;
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: 'MontserratBlack', 'Impact', sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  #stage {
    width: 960px;
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
  }
  .phrase {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    align-items: center;
    gap: 14px 20px;
    padding: 24px 36px;
    position: relative;
    transform-origin: center center;
    will-change: transform, opacity, filter;
  }
  /* Subtle radial dark scrim so bright highlights pop against any background */
  .phrase::before {
    content: '';
    position: absolute;
    inset: -12px -28px;
    background: radial-gradient(ellipse at center, rgba(4, 6, 12, 0.56) 0%, rgba(4, 6, 12, 0.22) 55%, rgba(4, 6, 12, 0) 78%);
    z-index: -1;
    pointer-events: none;
  }
  .word-wrap {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    transform-origin: center center;
  }
  .word-glow-aura {
    position: absolute;
    inset: -10px -18px;
    border-radius: 18px;
    pointer-events: none;
    z-index: 0;
    opacity: 0;
    filter: blur(18px);
  }
  .word-stroke,
  .word-fill {
    font-size: 74px;
    line-height: 1.06;
    font-weight: 900;
    letter-spacing: -0.02em;
    text-transform: uppercase;
    white-space: pre;
    user-select: none;
  }
  .word-stroke {
    position: absolute;
    inset: 0;
    color: #06080e;
    -webkit-text-stroke: 16px #06080e;
    text-shadow:
      0 7px 0 #05070c,
      0 14px 28px rgba(0, 0, 0, 0.85);
    z-index: 1;
  }
  .word-fill {
    position: relative;
    z-index: 2;
    color: #ffffff;
  }
  .speaker-pill {
    position: absolute;
    top: -18px;
    left: 50%;
    transform: translateX(-50%);
    font-size: 20px;
    letter-spacing: 0.14em;
    padding: 4px 14px;
    border-radius: 999px;
    background: rgba(8, 10, 18, 0.82);
    border: 2px solid rgba(255, 255, 255, 0.22);
    color: #ffffff;
    text-transform: uppercase;
    box-shadow: 0 4px 14px rgba(0,0,0,0.6);
    white-space: nowrap;
  }
</style>
</head>
<body>
  <div id="stage"></div>
  <script>
    const CAPTIONS = ${JSON.stringify(captions)};

    const PALETTES = {
      gold:  { color: '#FFE81A', glow: 'rgba(255, 215, 0, 0.92)',  pill: '#FFE81A' },
      lime:  { color: '#4BFF3B', glow: 'rgba(65, 255, 70, 0.90)',  pill: '#4BFF3B' },
      cyan:  { color: '#26F7FF', glow: 'rgba(25, 235, 255, 0.92)', pill: '#26F7FF' },
      coral: { color: '#FF3D68', glow: 'rgba(255, 55, 105, 0.92)', pill: '#FF3D68' },
    };

    const SPEAKER_LABELS = {
      speed: 'SPEED',
      unc: 'UNC',
      crowd: '',
    };

    // Critically/underdamped spring curve with snappy AE overshoot
    function aeSpring(tSec, stiffness = 360, damping = 16) {
      if (tSec <= 0) return 0;
      const w0 = Math.sqrt(stiffness);
      const zeta = damping / (2 * w0);
      if (zeta < 1) {
        const wd = w0 * Math.sqrt(1 - zeta * zeta);
        const exp = Math.exp(-zeta * w0 * tSec);
        return 1 - exp * (Math.cos(wd * tSec) + (zeta / Math.sqrt(1 - zeta * zeta)) * Math.sin(wd * tSec));
      }
      return 1 - Math.exp(-w0 * tSec) * (1 + w0 * tSec);
    }

    const stage = document.getElementById('stage');

    window.hasCaptionAt = (tMs) => {
      return CAPTIONS.some((p) => tMs >= p.startMs && tMs <= p.endMs + 95);
    };

    window.renderFrame = (tMs) => {
      stage.innerHTML = '';
      // Find active phrase (latest matching if adjacent)
      let phrase = null;
      for (let i = 0; i < CAPTIONS.length; i++) {
        const p = CAPTIONS[i];
        const nextStart = i + 1 < CAPTIONS.length ? CAPTIONS[i + 1].startMs : Infinity;
        const effectiveEnd = Math.min(p.endMs + 95, nextStart - 1);
        if (tMs >= p.startMs && tMs <= effectiveEnd) {
          phrase = p;
        }
      }
      if (!phrase) return false;

      const palette = PALETTES[phrase.accent] || PALETTES.gold;
      const elapsedSec = (tMs - phrase.startMs) / 1000;
      const remainingMs = phrase.endMs - tMs;

      // Entrance spring: 0.62 -> ~1.10 -> 1.00
      const enterS = aeSpring(elapsedSec, 440, 17);
      let phraseScale = 0.62 + 0.38 * enterS;
      let phraseY = (1 - enterS) * 24;
      let phraseBlur = elapsedSec < 0.075 ? (1 - elapsedSec / 0.075) * 1.9 : 0;
      let phraseStretchY = elapsedSec < 0.075 ? 1 + (1 - elapsedSec / 0.075) * 0.09 : 1;
      let phraseOpacity = Math.min(1, elapsedSec / 0.045);

      // Exit snap
      if (remainingMs < 0) {
        const exitT = Math.min(1, -remainingMs / 95);
        phraseScale *= (1 - 0.18 * exitT);
        phraseOpacity *= (1 - exitT);
        phraseBlur += exitT * 1.4;
      }

      const el = document.createElement('div');
      el.className = 'phrase';
      el.style.opacity = phraseOpacity.toFixed(3);
      el.style.transform = \`translateY(\${phraseY.toFixed(2)}px) rotate(\${(phrase.tilt || 0).toFixed(2)}deg) scale(\${phraseScale.toFixed(4)}, \${(phraseScale * phraseStretchY).toFixed(4)})\`;
      if (phraseBlur > 0.08) {
        el.style.filter = \`blur(\${phraseBlur.toFixed(2)}px)\`;
      }

      const label = SPEAKER_LABELS[phrase.speaker];
      if (label && phrase.words.length >= 1 && phrase.startMs >= 4500) {
        const pill = document.createElement('div');
        pill.className = 'speaker-pill';
        pill.textContent = label;
        pill.style.borderColor = palette.pill;
        pill.style.color = palette.pill;
        el.appendChild(pill);
      }

      const isSingleBig = phrase.words.length === 1;
      const fontSize = isSingleBig ? 94 : phrase.words.length >= 4 ? 68 : 76;

      for (const w of phrase.words) {
        const wrap = document.createElement('div');
        wrap.className = 'word-wrap';

        const isActive = tMs >= w.startMs && tMs <= w.endMs;
        const isSpoken = tMs > w.endMs;
        const wordElapsedSec = Math.max(0, (tMs - w.startMs) / 1000);

        let wordScale = 1.0;
        let wordY = 0;
        let glowAlpha = 0;
        let fillColor = '#E6ECF8';
        let textShadow = 'none';

        if (isActive) {
          const ws = aeSpring(wordElapsedSec, 560, 18);
          wordScale = 1.0 + 0.19 * ws;
          wordY = -6 * ws;
          fillColor = palette.color;
          glowAlpha = 0.65 * Math.min(1, wordElapsedSec / 0.05);
          textShadow = \`0 0 18px \${palette.glow}, 0 0 38px \${palette.glow}\`;
        } else if (isSpoken) {
          wordScale = w.highlight ? 1.04 : 1.0;
          fillColor = w.highlight ? palette.color : '#FFFFFF';
          if (w.highlight) {
            glowAlpha = 0.25;
            textShadow = \`0 0 14px \${palette.glow}\`;
          }
        }

        wrap.style.transform = \`translateY(\${wordY.toFixed(2)}px) scale(\${wordScale.toFixed(4)})\`;

        const aura = document.createElement('div');
        aura.className = 'word-glow-aura';
        aura.style.background = palette.glow;
        aura.style.opacity = glowAlpha.toFixed(3);

        const stroke = document.createElement('div');
        stroke.className = 'word-stroke';
        stroke.textContent = w.text;
        stroke.style.fontSize = fontSize + 'px';
        if (w.highlight || isActive) {
          stroke.style.fontStyle = 'italic';
        }

        const fill = document.createElement('div');
        fill.className = 'word-fill';
        fill.textContent = w.text;
        fill.style.fontSize = fontSize + 'px';
        fill.style.color = fillColor;
        fill.style.textShadow = textShadow;
        if (w.highlight || isActive) {
          fill.style.fontStyle = 'italic';
        }

        wrap.appendChild(aura);
        wrap.appendChild(stroke);
        wrap.appendChild(fill);
        el.appendChild(wrap);
      }

      stage.appendChild(el);
      return true;
    };
  </script>
</body>
</html>`;

console.log('Launching headless Edge for After Effects caption frame rendering...');
const context = await chromium.launchPersistentContext(profileDir, {
  executablePath: EDGE_PATH,
  headless: true,
  viewport: { width: WIDTH, height: OVERLAY_HEIGHT },
  deviceScaleFactor: 1,
  args: ['--no-sandbox', '--disable-gpu-sandbox', '--disable-gpu', '--disable-dev-shm-usage'],
});
const page = context.pages()[0] || (await context.newPage());
await page.setContent(html, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);

// Pre-render a completely transparent blank frame for silent gaps
await page.evaluate(() => window.renderFrame(-1000));
const blankPng = await page.screenshot({ type: 'png', omitBackground: true });

// Spawn FFmpeg to composite caption PNG stream over original video in one pass
const ffmpegArgs = [
  '-y',
  '-i', INPUT_VIDEO,
  '-f', 'image2pipe',
  '-vcodec', 'png',
  '-r', String(FPS),
  '-i', '-',
  '-filter_complex', `[0:v][1:v]overlay=0:${OVERLAY_Y}:shortest=1:format=auto[outv]`,
  '-map', '[outv]',
  '-map', '0:a',
  '-c:v', 'libx264',
  '-crf', '15',
  '-preset', 'medium',
  '-pix_fmt', 'yuv420p',
  '-c:a', 'copy',
  '-movflags', '+faststart',
  OUTPUT_LOCAL,
];

console.log('Starting FFmpeg composite pipeline...');
const ffmpeg = spawn(ffmpegPath, ffmpegArgs, { stdio: ['pipe', 'inherit', 'pipe'] });

let ffmpegStderr = '';
ffmpeg.stderr.on('data', (chunk) => {
  ffmpegStderr += chunk.toString();
});

const ffmpegDone = new Promise((resolve, reject) => {
  ffmpeg.on('close', (code) => {
    if (code === 0) resolve();
    else reject(new Error(`FFmpeg exited with code ${code}\n${ffmpegStderr.slice(-1500)}`));
  });
});

const sampleFrames = new Set([185, 390, 540, 960, 1050]); // ~6.1s, 13s, 18s, 32s, 35s

const t0 = Date.now();
for (let frame = 0; frame < TOTAL_FRAMES; frame++) {
  const tMs = Math.round((frame / FPS) * 1000);
  const active = await page.evaluate((ms) => window.renderFrame(ms), tMs);

  let pngBuf;
  if (!active) {
    pngBuf = blankPng;
  } else {
    pngBuf = await page.screenshot({ type: 'png', omitBackground: true });
    if (sampleFrames.has(frame)) {
      await fs.writeFile(path.resolve(`./sample-frames/overlay_${frame}.png`), pngBuf);
    }
  }

  const canContinue = ffmpeg.stdin.write(pngBuf);
  if (!canContinue) {
    await new Promise((r) => ffmpeg.stdin.once('drain', r));
  }

  if (frame % 150 === 0 || frame === TOTAL_FRAMES - 1) {
    const pct = (((frame + 1) / TOTAL_FRAMES) * 100).toFixed(1);
    const sec = ((Date.now() - t0) / 1000).toFixed(1);
    console.log(`Rendered frame ${frame + 1}/${TOTAL_FRAMES} (${pct}%) in ${sec}s`);
  }
}

ffmpeg.stdin.end();
await ffmpegDone;
await context.close();

await fs.copyFile(OUTPUT_LOCAL, OUTPUT_FINAL);
console.log(`Done! Saved high-quality captioned video to ${OUTPUT_FINAL}`);
