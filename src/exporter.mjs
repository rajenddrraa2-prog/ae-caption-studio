import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright-core';
import ffmpegPath from 'ffmpeg-static';
import { buildEmbeddedFontCss } from './fonts.mjs';
import { probeVideo } from './transcriber.mjs';
import { VIDEO_GRADES, getPulseTimesMs } from '../public/caption-engine.js';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

export function buildVideoFilterChain({ width, height, fps = 30, captions, style }) {
  const filters = [];

  if (style.cameraPulse && captions?.length) {
    const pulses = getPulseTimesMs(captions);
    if (pulses.length) {
      const terms = pulses.map((ms) => {
        const s = (ms / 1000).toFixed(3);
        const e = (ms / 1000 + 0.26).toFixed(3);
        return `between(in_time\\,${s}\\,${e})*sin((in_time-${s})/0.26*PI)`;
      });
      const zoomExpr = `1+0.036*(${terms.join('+')})`;
      filters.push(
        `zoompan=z='${zoomExpr}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=${width}x${height}:fps=${fps}`,
      );
    }
  }

  const grade = VIDEO_GRADES[style.colorGrade];
  if (grade?.ffmpegFilter) {
    filters.push(grade.ffmpegFilter);
  }

  if (style.sharpen) {
    filters.push('unsharp=5:5:0.6:5:5:0.0');
  }

  const vig = Number(style.vignette ?? 0);
  if (vig > 0.02) {
    const angle = (0.35 + vig * 0.72).toFixed(2);
    filters.push(`vignette=angle=${angle}`);
  }

  return filters;
}

export async function exportCaptionedVideo({ videoPath, outputPath, captions, style, jobDir, onProgress }) {
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.mkdir(jobDir, { recursive: true });

  const meta = await probeVideo(videoPath);
  const width = meta.width;
  const height = meta.height;
  const fps = meta.fps || 30;
  const overlayFps = Math.min(fps, 30);
  const totalOverlayFrames = Math.max(1, Math.round(meta.duration * overlayFps));

  const overlayHeight = Math.min(height, Math.max(320, Math.round(height * 0.36)));
  const centerPx = Math.round(((style.positionY ?? 79) / 100) * height);
  const overlayY = Math.max(0, Math.min(height - overlayHeight, centerPx - Math.round(overlayHeight / 2)));

  const fontCss = await buildEmbeddedFontCss();
  const engineSrc = await fs.readFile(path.resolve('./public/caption-engine.js'), 'utf8');
  const engineInline = engineSrc.replace(/export\s+/g, '');

  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  ${fontCss}
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: ${width}px;
    height: ${overlayHeight}px;
    background: transparent;
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  #stage {
    width: ${Math.round(width * 0.9)}px;
    display: flex;
    align-items: center;
    justify-content: center;
    position: relative;
  }
</style>
</head>
<body>
  <div id="stage"></div>
  <script>
    ${engineInline}
    const CAPTIONS = ${JSON.stringify(captions)};
    const STYLE = ${JSON.stringify(style)};
    const stageEl = document.getElementById('stage');
    window.renderAt = (tMs) => renderCaptionToStage({
      stageEl,
      captions: CAPTIONS,
      style: STYLE,
      tMs,
      videoWidth: ${width},
    });
  </script>
</body>
</html>`;

  const tmpDir = path.join(jobDir, 'tmp');
  const profileDir = path.join(jobDir, 'edge-profile');
  await fs.mkdir(tmpDir, { recursive: true });
  await fs.mkdir(profileDir, { recursive: true });

  onProgress?.({ stage: 'launching', pct: 3, message: 'Launching After Effects frame renderer...' });

  const context = await chromium.launchPersistentContext(profileDir, {
    executablePath: EDGE_PATH,
    headless: true,
    viewport: { width, height: overlayHeight },
    deviceScaleFactor: 1,
    args: ['--no-sandbox', '--disable-gpu-sandbox', '--disable-gpu', '--disable-dev-shm-usage'],
  });

  try {
    const page = context.pages()[0] || (await context.newPage());
    await page.setContent(html, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);

    await page.evaluate(() => window.renderAt(-10000));
    const blankPng = await page.screenshot({ type: 'png', omitBackground: true });

    const videoEffects = buildVideoFilterChain({ width, height, fps, captions, style });
    const baseLabel = videoEffects.length ? '[fxv]' : '[0:v]';
    const filterParts = [];
    if (videoEffects.length) {
      filterParts.push(`[0:v]${videoEffects.join(',')}[fxv]`);
    }
    filterParts.push(`${baseLabel}[1:v]overlay=0:${overlayY}:shortest=1:format=auto[outv]`);

    const ffmpegArgs = [
      '-y',
      '-i', videoPath,
      '-f', 'image2pipe',
      '-vcodec', 'png',
      '-r', String(overlayFps),
      '-i', '-',
      '-filter_complex', filterParts.join(';'),
      '-map', '[outv]',
      ...(meta.hasAudio ? ['-map', '0:a', '-c:a', 'copy'] : []),
      '-c:v', 'libx264',
      '-crf', '16',
      '-preset', 'medium',
      '-pix_fmt', 'yuv420p',
      '-movflags', '+faststart',
      outputPath,
    ];

    const ffmpeg = spawn(ffmpegPath, ffmpegArgs, { stdio: ['pipe', 'ignore', 'pipe'] });
    let stderr = '';
    let ffmpegError = null;
    let ffmpegExited = false;
    ffmpeg.stderr.on('data', (d) => (stderr += d.toString()));
    ffmpeg.stdin.on('error', () => {});

    const ffmpegDone = new Promise((resolve, reject) => {
      ffmpeg.on('close', (code) => {
        ffmpegExited = true;
        if (code === 0) resolve();
        else {
          ffmpegError = new Error(`FFmpeg failed (code ${code}): ${stderr.slice(-1000)}`);
          reject(ffmpegError);
        }
      });
    });
    // Prevent unhandled rejection if ffmpeg fails mid-loop
    ffmpegDone.catch(() => {});

    for (let frame = 0; frame < totalOverlayFrames; frame++) {
      if (ffmpegExited) break;
      const tMs = Math.round((frame / overlayFps) * 1000);
      const active = await page.evaluate((ms) => window.renderAt(ms), tMs);
      const pngBuf = active
        ? await page.screenshot({ type: 'png', omitBackground: true })
        : blankPng;

      if (ffmpegExited) break;
      if (!ffmpeg.stdin.write(pngBuf)) {
        await new Promise((r) => {
          const onDrain = () => { cleanup(); r(); };
          const onClose = () => { cleanup(); r(); };
          const cleanup = () => {
            ffmpeg.stdin.off('drain', onDrain);
            ffmpeg.off('close', onClose);
          };
          ffmpeg.stdin.once('drain', onDrain);
          ffmpeg.once('close', onClose);
        });
      }

      if (frame % 25 === 0 || frame === totalOverlayFrames - 1) {
        const pct = Math.min(98, 5 + Math.round(((frame + 1) / totalOverlayFrames) * 93));
        onProgress?.({
          stage: 'rendering',
          pct,
          message: `Rendering captions & AE effects (${frame + 1}/${totalOverlayFrames})...`,
        });
      }
    }

    if (!ffmpegExited) ffmpeg.stdin.end();
    onProgress?.({ stage: 'finalizing', pct: 99, message: 'Finalizing MP4 container...' });
    await ffmpegDone;
    onProgress?.({ stage: 'done', pct: 100, message: 'Export complete!' });
  } finally {
    await context.close();
  }
}
