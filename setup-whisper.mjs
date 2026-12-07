import path from 'node:path';
import {
  installWhisperCpp,
  downloadWhisperModel,
} from '@remotion/install-whisper-cpp';

const WHISPER_PATH = path.resolve('./whisper.cpp');
const WHISPER_VERSION = '1.5.5';
const MODEL = 'small';

console.log('Installing whisper.cpp...');
await installWhisperCpp({
  to: WHISPER_PATH,
  version: WHISPER_VERSION,
  printOutput: true,
});

console.log(`Downloading whisper model "${MODEL}"...`);
await downloadWhisperModel({
  model: MODEL,
  folder: WHISPER_PATH,
  printOutput: true,
});

console.log('Whisper setup complete.');
