import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { FONT_FILES, buildServedFontCss } from './src/fonts.mjs';
import { probeVideo, transcribeVideo } from './src/transcriber.mjs';
import { exportCaptionedVideo } from './src/exporter.mjs';

const PORT = 4173;
const UPLOAD_DIR = path.resolve('./uploads');
const EXPORT_DIR = path.resolve('./exports');
const JOBS_DIR = path.resolve('./jobs');
const SAMPLE_DIR = 'E:\\ishowspeed';

await fsp.mkdir(UPLOAD_DIR, { recursive: true });
await fsp.mkdir(EXPORT_DIR, { recursive: true });
await fsp.mkdir(JOBS_DIR, { recursive: true });

process.on('unhandledRejection', (err) => {
  console.error('Unhandled rejection:', err);
});
process.on('uncaughtException', (err) => {
  console.error('Uncaught exception:', err);
});

const videos = new Map();
const jobs = new Map();

// Register default sample video if present
async function initSamples() {
  const sampleVideo = path.join(SAMPLE_DIR, '1207 (1).mp4');
  try {
    await fsp.access(sampleVideo);
    const meta = await probeVideo(sampleVideo);
    videos.set('sample-1207', {
      id: 'sample-1207',
      name: '1207 (1).mp4 (IShowSpeed & Unc)',
      path: sampleVideo,
      ...meta,
    });
  } catch {
    // Sample folder optional
  }

  try {
    const entries = await fsp.readdir(SAMPLE_DIR);
    for (const file of entries) {
      if (!file.toLowerCase().endsWith('.mp4')) continue;
      if (file === '1207 (1).mp4' || file.includes('captioned')) continue;
      const fullPath = path.join(SAMPLE_DIR, file);
      const id = 'local-' + crypto.createHash('md5').update(file).digest('hex').slice(0, 8);
      try {
        const meta = await probeVideo(fullPath);
        videos.set(id, { id, name: file, path: fullPath, ...meta });
      } catch {
        // skip unreadable
      }
    }
  } catch {
    // ignore if E:\ishowspeed doesn't exist
  }
}

await initSamples();

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.mp4': 'video/mp4',
  '.png': 'image/png',
};

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk.toString();
      if (body.length > 5 * 1024 * 1024) reject(new Error('Body too large'));
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

function streamVideoFile(req, res, filePath) {
  const stat = fs.statSync(filePath);
  const total = stat.size;
  const range = req.headers.range;
  if (range) {
    const parts = range.replace(/bytes=/, '').split('-');
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : total - 1;
    const chunkSize = end - start + 1;
    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${total}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': chunkSize,
      'Content-Type': 'video/mp4',
    });
    fs.createReadStream(filePath, { start, end }).pipe(res);
  } else {
    res.writeHead(200, {
      'Content-Length': total,
      'Content-Type': 'video/mp4',
      'Accept-Ranges': 'bytes',
    });
    fs.createReadStream(filePath).pipe(res);
  }
}

const server = http.createServer(async (req, res) => {
  try {
    const urlObj = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
    const pathname = urlObj.pathname;

    // Serve UI
    if (req.method === 'GET' && pathname === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      fs.createReadStream(path.resolve('./public/index.html')).pipe(res);
      return;
    }

    if (req.method === 'GET' && pathname === '/fonts.css') {
      res.writeHead(200, { 'Content-Type': 'text/css; charset=utf-8' });
      res.end(buildServedFontCss());
      return;
    }

    if (req.method === 'GET' && pathname.startsWith('/fonts/')) {
      const key = pathname.slice('/fonts/'.length).replace(/\.woff2$/, '');
      const fontPath = FONT_FILES[key];
      if (!fontPath) {
        res.writeHead(404);
        res.end('Font not found');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'font/woff2', 'Cache-Control': 'public, max-age=86400' });
      fs.createReadStream(fontPath).pipe(res);
      return;
    }

    if (req.method === 'GET' && pathname.startsWith('/public/')) {
      const safeRel = path.normalize(pathname.slice('/public/'.length)).replace(/^(\.\.(\/|\\|$))+/, '');
      const target = path.join(path.resolve('./public'), safeRel);
      if (!fs.existsSync(target) || fs.statSync(target).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(target);
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      fs.createReadStream(target).pipe(res);
      return;
    }

    // List available videos + sample captions
    if (req.method === 'GET' && pathname === '/api/videos') {
      let sampleCaptions = [];
      try {
        sampleCaptions = JSON.parse(await fsp.readFile(path.resolve('./captions-final.json'), 'utf8'));
      } catch {
        sampleCaptions = [];
      }
      sendJson(res, 200, {
        videos: Array.from(videos.values()).map((v) => ({
          id: v.id,
          name: v.name,
          width: v.width,
          height: v.height,
          fps: v.fps,
          duration: v.duration,
          hasDefaultCaptions: v.id === 'sample-1207' && sampleCaptions.length > 0,
        })),
        sampleCaptions,
      });
      return;
    }

    // Stream video by ID
    if (req.method === 'GET' && pathname.startsWith('/api/video/')) {
      const id = decodeURIComponent(pathname.slice('/api/video/'.length));
      const vid = videos.get(id);
      if (!vid || !fs.existsSync(vid.path)) {
        sendJson(res, 404, { error: 'Video not found' });
        return;
      }
      streamVideoFile(req, res, vid.path);
      return;
    }

    // Upload video stream
    if (req.method === 'POST' && pathname === '/api/upload') {
      const rawName = decodeURIComponent(req.headers['x-filename'] || 'upload.mp4');
      const safeName = path.basename(rawName).replace(/[^\w.\- ()]/g, '_') || 'upload.mp4';
      const id = 'vid-' + crypto.randomUUID().slice(0, 8);
      const destPath = path.join(UPLOAD_DIR, `${id}_${safeName}`);

      await new Promise((resolve, reject) => {
        const ws = fs.createWriteStream(destPath);
        req.pipe(ws);
        ws.on('finish', resolve);
        ws.on('error', reject);
        req.on('error', reject);
      });

      const meta = await probeVideo(destPath);
      const record = { id, name: safeName, path: destPath, ...meta };
      videos.set(id, record);
      sendJson(res, 200, {
        id: record.id,
        name: record.name,
        width: record.width,
        height: record.height,
        fps: record.fps,
        duration: record.duration,
      });
      return;
    }

    // Start Whisper transcription job
    if (req.method === 'POST' && pathname === '/api/transcribe') {
      const { videoId, language = 'auto', translateToEnglish = false, maxWords = 3, speechBoost = false } = await readJsonBody(req);
      const vid = videos.get(videoId);
      if (!vid) return sendJson(res, 404, { error: 'Video not found' });

      const engStream = vid.audioStreams?.find((a) => /^(en|eng)$/i.test(a.language));
      const audioIndex = engStream ? engStream.audioIndex : 0;

      const jobId = 'tr-' + crypto.randomUUID().slice(0, 8);
      const job = { id: jobId, type: 'transcribe', status: 'running', pct: 5, message: 'Starting auto-caption generation...', captions: null, detectedLanguage: null, error: null };
      jobs.set(jobId, job);

      transcribeVideo({
        videoPath: vid.path,
        workDir: path.join(JOBS_DIR, jobId),
        language,
        translateToEnglish: Boolean(translateToEnglish),
        maxWords: Number(maxWords) || 3,
        speechBoost: Boolean(speechBoost),
        audioIndex,
        onProgress: (p) => {
          job.pct = p.pct;
          job.message = p.message;
        },
      })
        .then((result) => {
          job.status = 'done';
          job.pct = 100;
          job.captions = result.captions;
          job.detectedLanguage = result.detectedLanguage;
          job.message = `Generated ${result.captions.length} captions (audio language: ${result.detectedLanguage}).`;
        })
        .catch((err) => {
          job.status = 'error';
          job.error = err.message;
          job.message = err.message;
        });

      sendJson(res, 200, { jobId });
      return;
    }

    // Start MP4 export job
    if (req.method === 'POST' && pathname === '/api/export') {
      const { videoId, captions, style } = await readJsonBody(req);
      const vid = videos.get(videoId);
      if (!vid) return sendJson(res, 404, { error: 'Video not found' });
      if (!Array.isArray(captions) || !captions.length) {
        return sendJson(res, 400, { error: 'Add at least one caption cue before exporting.' });
      }

      const jobId = 'exp-' + crypto.randomUUID().slice(0, 8);
      const outputPath = path.join(EXPORT_DIR, `${jobId}.mp4`);
      const job = {
        id: jobId,
        type: 'export',
        status: 'running',
        pct: 1,
        message: 'Queued export...',
        outputPath,
        downloadName: `${path.parse(vid.name).name} - captioned.mp4`,
        error: null,
      };
      jobs.set(jobId, job);

      exportCaptionedVideo({
        videoPath: vid.path,
        outputPath,
        captions,
        style,
        jobDir: path.join(JOBS_DIR, jobId),
        onProgress: (p) => {
          job.pct = p.pct;
          job.message = p.message;
        },
      })
        .then(() => {
          job.status = 'done';
          job.pct = 100;
          job.message = 'Export complete!';
        })
        .catch((err) => {
          job.status = 'error';
          job.error = err.message;
          job.message = err.message;
        });

      sendJson(res, 200, { jobId });
      return;
    }

    // Poll job status
    if (req.method === 'GET' && pathname.startsWith('/api/jobs/')) {
      const jobId = pathname.slice('/api/jobs/'.length);
      const job = jobs.get(jobId);
      if (!job) return sendJson(res, 404, { error: 'Job not found' });
      sendJson(res, 200, {
        id: job.id,
        type: job.type,
        status: job.status,
        pct: job.pct,
        message: job.message,
        captions: job.captions,
        error: job.error,
        downloadUrl: job.status === 'done' && job.type === 'export' ? `/api/export/${job.id}/download` : null,
      });
      return;
    }

    // Download exported MP4
    if (req.method === 'GET' && pathname.startsWith('/api/export/') && pathname.endsWith('/download')) {
      const jobId = pathname.slice('/api/export/'.length, -'/download'.length);
      const job = jobs.get(jobId);
      if (!job || job.status !== 'done' || !fs.existsSync(job.outputPath)) {
        sendJson(res, 404, { error: 'Export not ready' });
        return;
      }
      const stat = fs.statSync(job.outputPath);
      res.writeHead(200, {
        'Content-Type': 'video/mp4',
        'Content-Length': stat.size,
        'Content-Disposition': `attachment; filename="${job.downloadName.replace(/"/g, '')}"`,
      });
      fs.createReadStream(job.outputPath).pipe(res);
      return;
    }

    res.writeHead(404);
    res.end('Not found');
  } catch (err) {
    console.error(err);
    if (!res.headersSent) sendJson(res, 500, { error: err.message });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`AE Caption Studio running at http://127.0.0.1:${PORT}`);
});
