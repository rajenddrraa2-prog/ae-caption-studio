# AE Caption Studio

An After Effects-style kinetic video caption generator with live preview, customizable templates, visual effects, local Whisper auto-transcription, and watermark-free MP4 export.

## Features

- **5 After Effects Templates**: `AE Kinetic Pop`, `Hormozi Gold Slam`, `Cyber Neon Bloom`, `Hype Comic Slam`, and `Clean Studio Pro`
- **Caption Animation Effects**: `Pop Bounce`, `Slide Up Slam`, `Zoom Whip + Blur`, `Glitch Shake Hit`, `Word-by-Word Reveal`, plus `Neon Bloom`, `Glowing Pill Box`, `RGB Chromatic Split`, `Hard Scale Punch`, `Impact Shake`, and `Force Motion Blur`
- **Video & Camera Effects**: `AE Crisp Contrast`, `Vibrant Reels Pop`, `Moody Cinema`, `Retro Warm Glow`, `Beat Zoom Pulse`, `Crisp Sharpen`, and `Cinematic Vignette`
- **Full Customization**: Fonts (`Montserrat Black`, `Anton`, `Bebas Neue`, `Poppins`), colors, stroke width, 3D shadow depth, glow intensity, scrim, vertical position, and speaker badges
- **Auto-Generate Captions (Local Mode)**: `whisper.cpp` word-level transcription with FFmpeg `Speech Boost` audio filtering and automatic power-word highlighting
- **Watermark-Free MP4 Export (Local Mode)**: Frame-accurate headless Chromium + FFmpeg compositor (`CRF 16`, original audio preserved)

## Run Locally (Full Features: Auto-Transcribe + MP4 Export)

### Prerequisites
- **Node.js** 20+
- **Microsoft Edge** (or Chromium) on Windows for headless frame rendering

### Setup & Start
```bash
npm install
node setup-whisper.mjs
npm start
```
Then open **http://127.0.0.1:4173/** in your browser.

## Live Demo on GitHub Pages
When deployed to GitHub Pages from the `/docs` folder (`npm run build:pages`), the studio runs in **Client-Side Preview Mode**: you can load any local video in your browser, test all 5 templates, customize typography/colors/effects, and edit the caption timeline. Running `npm start` locally unlocks Whisper auto-transcription and MP4 export.
