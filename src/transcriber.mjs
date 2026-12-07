import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import ffmpegPath from 'ffmpeg-static';
import ffprobeStatic from 'ffprobe-static';
import { transcribe, toCaptions } from '@remotion/install-whisper-cpp';

const WHISPER_PATH = path.resolve('./whisper.cpp');
const WHISPER_VERSION = '1.5.5';
const MODEL = 'small';

const POWER_WORDS = new Set([
  'YES', 'NO', 'LOVE', 'MISS', 'SIR', 'BRO', 'GO', 'INSANE', 'CRAZY', 'WAIT',
  'WHAT', 'LOOK', 'STOP', 'OMG', 'WOW', 'GOD', 'FIRE', 'BEST', 'REAL', 'NEVER',
  'ALWAYS', 'HUGE', 'FAST', 'MONEY', 'WIN', 'YOUTUBE', 'SPEED', 'UNC', 'GOOSE',
]);

export function probeVideo(videoPath) {
  return new Promise((resolve, reject) => {
    const proc = spawn(ffprobeStatic.path, [
      '-v', 'quiet',
      '-print_format', 'json',
      '-show_format',
      '-show_streams',
      videoPath,
    ]);
    let out = '';
    let err = '';
    proc.stdout.on('data', (d) => (out += d.toString()));
    proc.stderr.on('data', (d) => (err += d.toString()));
    proc.on('close', (code) => {
      if (code !== 0) return reject(new Error(`ffprobe failed: ${err}`));
      try {
        const info = JSON.parse(out);
        const vStream = info.streams.find((s) => s.codec_type === 'video');
        const audioStreams = info.streams
          .filter((s) => s.codec_type === 'audio')
          .map((s, idx) => ({
            audioIndex: idx,
            streamIndex: s.index,
            language: s.tags?.language || 'und',
            title: s.tags?.title || s.tags?.handler_name || `Track ${idx + 1}`,
          }));
        const [num, den] = (vStream?.r_frame_rate || '30/1').split('/').map(Number);
        const fps = den ? Math.round((num / den) * 100) / 100 : 30;
        resolve({
          width: vStream?.width || 1080,
          height: vStream?.height || 1920,
          fps: Math.max(15, Math.min(60, Math.round(fps))),
          duration: parseFloat(info.format?.duration || vStream?.duration || '0'),
          hasAudio: audioStreams.length > 0,
          audioStreams,
        });
      } catch (e) {
        reject(e);
      }
    });
  });
}

function extractAudioWav(videoPath, wavPath, speechBoost = false, audioIndex = 0) {
  const args = [
    '-y',
    '-i', videoPath,
    '-map', `0:a:${audioIndex}`,
    '-vn',
    ...(speechBoost ? ['-af', 'highpass=f=85,lowpass=f=7500,loudnorm=I=-16:TP=-1.5:LRA=11'] : []),
    '-acodec', 'pcm_s16le',
    '-ar', '16000',
    '-ac', '1',
    wavPath,
  ];
  return new Promise((resolve, reject) => {
    const proc = spawn(ffmpegPath, args);
    let err = '';
    proc.stderr.on('data', (d) => (err += d.toString()));
    proc.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`Audio extraction failed: ${err.slice(-600)}`));
    });
  });
}

export function groupTokensIntoPhrases(rawCaptions, maxWords = 3) {
  const cleaned = [];
  for (const item of rawCaptions) {
    const raw = item.text || '';
    const txt = raw.trim();
    if (!txt || /^[\[(].*[\])]$/.test(txt) || txt === '-') continue;

    const startMs = Math.max(0, Math.min(item.startMs, item.endMs));
    const endMs = Math.max(startMs + 120, item.endMs);

    // Attach contractions ('t, 's, 'm, 're, 've, 'll, 'd, n't) and punctuation directly to previous word
    const isAttachment = /^([.,!?;:]+|'(?:t|s|m|re|ve|ll|d)|n't)$/i.test(txt);
    if (isAttachment && cleaned.length > 0) {
      const prev = cleaned[cleaned.length - 1];
      prev.text += txt;
      prev.endMs = Math.max(prev.endMs, endMs);
      continue;
    }

    // If Whisper token started without leading space (continuation sub-token), attach to previous word
    if (cleaned.length > 0 && raw.length > 0 && !/^\s/.test(raw) && !/^[A-Z0-9"'(]/.test(txt)) {
      const prev = cleaned[cleaned.length - 1];
      prev.text += txt;
      prev.endMs = Math.max(prev.endMs, endMs);
      continue;
    }

    cleaned.push({ text: txt, startMs, endMs });
  }

  const phrases = [];
  let current = [];
  const tilts = [-1.9, 1.8, -1.4, 1.6];

  const flush = () => {
    if (!current.length) return;
    const idx = phrases.length;
    let hiIdx = current.length - 1;
    let maxScore = -1;
    current.forEach((w, i) => {
      const bare = w.text.replace(/[^a-z0-9]/gi, '').toUpperCase();
      let score = bare.length;
      if (POWER_WORDS.has(bare)) score += 10;
      if (/[!?]$/.test(w.text)) score += 6;
      if (score >= maxScore) {
        maxScore = score;
        hiIdx = i;
      }
    });

    phrases.push({
      speaker: 'speaker',
      tilt: tilts[idx % tilts.length],
      startMs: current[0].startMs,
      endMs: current[current.length - 1].endMs,
      words: current.map((w, i) => {
        const bare = w.text.replace(/[^a-z0-9]/gi, '').toUpperCase();
        return {
          text: w.text,
          startMs: w.startMs,
          endMs: w.endMs,
          highlight: i === hiIdx || POWER_WORDS.has(bare) || /[!]$/.test(w.text),
        };
      }),
    });
    current = [];
  };

  for (let i = 0; i < cleaned.length; i++) {
    const w = cleaned[i];
    const prev = current[current.length - 1];
    const gap = prev ? w.startMs - prev.endMs : 0;
    const endsSentence = prev && /[.!?]$/.test(prev.text);
    if (current.length >= maxWords || gap > 420 || endsSentence) {
      flush();
    }
    current.push(w);
  }
  flush();

  return phrases;
}

export async function transcribeVideo({
  videoPath,
  workDir,
  language = 'en',
  translateToEnglish = false,
  maxWords = 3,
  speechBoost = false,
  audioIndex = 0,
  onProgress,
}) {
  await fs.mkdir(workDir, { recursive: true });
  const wavPath = path.join(workDir, 'audio_16k.wav');
  onProgress?.({ stage: 'extracting', pct: 10, message: speechBoost ? 'Cleaning speech audio...' : 'Extracting audio...' });
  await extractAudioWav(videoPath, wavPath, speechBoost, audioIndex);

  onProgress?.({ stage: 'transcribing', pct: 25, message: 'Auto-generating word-level captions...' });
  const whisperCppOutput = await transcribe({
    inputPath: wavPath,
    whisperPath: WHISPER_PATH,
    whisperCppVersion: WHISPER_VERSION,
    model: MODEL,
    tokenLevelTimestamps: true,
    language: language === 'auto' ? null : language,
    translateToEnglish: Boolean(translateToEnglish),
    onProgress: (p) => {
      onProgress?.({ stage: 'transcribing', pct: 25 + Math.round(p * 70), message: `Auto-generating captions (${Math.round(p * 100)}%)...` });
    },
  });

  const detectedLang = whisperCppOutput?.result?.language || language;
  const { captions } = toCaptions({ whisperCppOutput });
  const phrases = groupTokensIntoPhrases(captions, maxWords);
  onProgress?.({
    stage: 'done',
    pct: 100,
    message: `Auto-generated ${phrases.length} captions (detected audio language: ${detectedLang}).`,
  });
  return { captions: phrases, detectedLanguage: detectedLang };
}
