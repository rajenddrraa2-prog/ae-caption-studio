import fs from 'node:fs/promises';
import path from 'node:path';
import {
  transcribe,
  toCaptions,
} from '@remotion/install-whisper-cpp';

const WHISPER_PATH = path.resolve('./whisper.cpp');
const WHISPER_VERSION = '1.5.5';
const MODEL = 'small';
const AUDIO_PATH = path.resolve('./audio_16k.wav');

console.log('Transcribing audio with token-level timestamps...');
const whisperCppOutput = await transcribe({
  inputPath: AUDIO_PATH,
  whisperPath: WHISPER_PATH,
  whisperCppVersion: WHISPER_VERSION,
  model: MODEL,
  tokenLevelTimestamps: true,
  splitOnWord: true,
  printOutput: true,
});

await fs.writeFile(
  './whisper_raw.json',
  JSON.stringify(whisperCppOutput, null, 2),
  'utf8',
);

const { captions } = toCaptions({ whisperCppOutput });
await fs.writeFile(
  './captions.json',
  JSON.stringify(captions, null, 2),
  'utf8',
);

console.log(`Saved ${captions.length} word-level captions to captions.json`);
