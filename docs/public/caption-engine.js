export const VIDEO_GRADES = {
  none: {
    id: 'none',
    name: 'Original (No Grade)',
    cssFilter: 'none',
    ffmpegFilter: null,
  },
  'ae-crisp': {
    id: 'ae-crisp',
    name: 'AE Crisp Contrast',
    cssFilter: 'contrast(1.12) saturate(1.16) brightness(1.02)',
    ffmpegFilter: 'eq=contrast=1.12:saturation=1.16:brightness=0.02',
  },
  'vibrant-pop': {
    id: 'vibrant-pop',
    name: 'Vibrant Reels Pop',
    cssFilter: 'contrast(1.16) saturate(1.36) brightness(1.04)',
    ffmpegFilter: 'eq=contrast=1.16:saturation=1.36:brightness=0.03',
  },
  'moody-cinema': {
    id: 'moody-cinema',
    name: 'Moody Cinema',
    cssFilter: 'contrast(1.18) saturate(0.92) brightness(0.95) sepia(0.08)',
    ffmpegFilter: 'eq=contrast=1.18:saturation=0.92:brightness=-0.03,colorbalance=rs=0.04:gs=0.01:bs=-0.04',
  },
  'retro-glow': {
    id: 'retro-glow',
    name: 'Retro Warm Glow',
    cssFilter: 'contrast(1.08) saturate(1.25) sepia(0.14) brightness(1.03)',
    ffmpegFilter: 'eq=contrast=1.08:saturation=1.25:brightness=0.02,colorbalance=rs=0.06:gs=0.02:bs=-0.06',
  },
};

export const ENTRANCE_EFFECTS = [
  { value: 'pop-bounce', label: 'Pop Bounce (Spring Overshoot)' },
  { value: 'slide-slam', label: 'Slide Up Slam' },
  { value: 'zoom-whip', label: 'Zoom Whip + Blur' },
  { value: 'glitch-hit', label: 'Glitch Shake Hit' },
  { value: 'typewriter', label: 'Word-by-Word Reveal' },
];

export const WORD_EFFECTS = [
  { value: 'neon-lift', label: 'Neon Bloom + Lift' },
  { value: 'glow-pill', label: 'Glowing Pill Box' },
  { value: 'rgb-pulse', label: 'RGB Chromatic Split' },
  { value: 'scale-punch', label: 'Hard Scale Punch' },
];

export const DEFAULT_EFFECTS = {
  entranceEffect: 'pop-bounce',
  wordEffect: 'neon-lift',
  impactShake: true,
  colorGrade: 'ae-crisp',
  vignette: 0.35,
  sharpen: true,
  cameraPulse: true,
};

export const TEMPLATES = {
  'ae-kinetic-pop': {
    id: 'ae-kinetic-pop',
    name: 'AE Kinetic Pop',
    badge: 'Signature',
    description: 'Montserrat Black, spring overshoot, motion blur & neon glow',
    previewColors: ['#FFFFFF', '#FFE81A', '#4BFF3B'],
    style: {
      fontFamily: 'Montserrat',
      fontWeight: 900,
      fontSize: 76,
      letterSpacing: -0.02,
      uppercase: true,
      italicActive: true,
      baseColor: '#FFFFFF',
      futureColor: '#E2E8F5',
      activeColor: '#FFE81A',
      highlightColor: '#4BFF3B',
      strokeColor: '#06080E',
      strokeWidth: 16,
      shadowDepth: 7,
      glowIntensity: 0.9,
      scrimOpacity: 0.54,
      positionY: 79,
      bounceStrength: 1.0,
      motionBlur: true,
      kineticTilt: true,
      showSpeakerPill: true,
      pillStyle: 'outline',
      ...DEFAULT_EFFECTS,
    },
  },
  'hormozi-gold': {
    id: 'hormozi-gold',
    name: 'Hormozi Gold Slam',
    badge: 'Viral',
    description: 'Ultra-heavy stroke, rapid bounce & electric yellow/lime punch',
    previewColors: ['#FFFFFF', '#FFE81A', '#00FF66'],
    style: {
      fontFamily: 'Montserrat',
      fontWeight: 900,
      fontSize: 82,
      letterSpacing: -0.03,
      uppercase: true,
      italicActive: false,
      baseColor: '#FFFFFF',
      futureColor: '#FFFFFF',
      activeColor: '#FFE81A',
      highlightColor: '#00FF66',
      strokeColor: '#000000',
      strokeWidth: 20,
      shadowDepth: 10,
      glowIntensity: 0.55,
      scrimOpacity: 0.35,
      positionY: 76,
      bounceStrength: 1.35,
      motionBlur: true,
      kineticTilt: true,
      showSpeakerPill: false,
      pillStyle: 'solid',
      ...DEFAULT_EFFECTS,
      entranceEffect: 'slide-slam',
      wordEffect: 'scale-punch',
      colorGrade: 'vibrant-pop',
    },
  },
  'cyber-neon': {
    id: 'cyber-neon',
    name: 'Cyber Neon Bloom',
    badge: 'Glow',
    description: 'Deep optical cyan & magenta outer glow with RGB chromatic pulse',
    previewColors: ['#F4F8FF', '#26F7FF', '#FF3D9A'],
    style: {
      fontFamily: 'Poppins',
      fontWeight: 900,
      fontSize: 74,
      letterSpacing: -0.01,
      uppercase: true,
      italicActive: true,
      baseColor: '#F4F8FF',
      futureColor: '#B8C6E3',
      activeColor: '#26F7FF',
      highlightColor: '#FF3D9A',
      strokeColor: '#070B18',
      strokeWidth: 13,
      shadowDepth: 6,
      glowIntensity: 1.35,
      scrimOpacity: 0.62,
      positionY: 78,
      bounceStrength: 0.85,
      motionBlur: true,
      kineticTilt: false,
      showSpeakerPill: true,
      pillStyle: 'outline',
      ...DEFAULT_EFFECTS,
      entranceEffect: 'zoom-whip',
      wordEffect: 'rgb-pulse',
      colorGrade: 'moody-cinema',
      vignette: 0.5,
    },
  },
  'comic-hype': {
    id: 'comic-hype',
    name: 'Hype Comic Slam',
    badge: 'Energy',
    description: 'Condensed Anton display, glitch hit & glowing pill highlights',
    previewColors: ['#FFFFFF', '#FF3D68', '#FFD000'],
    style: {
      fontFamily: 'Anton',
      fontWeight: 400,
      fontSize: 88,
      letterSpacing: 0.02,
      uppercase: true,
      italicActive: true,
      baseColor: '#FFFFFF',
      futureColor: '#E5E7EB',
      activeColor: '#FF3D68',
      highlightColor: '#FFD000',
      strokeColor: '#08080D',
      strokeWidth: 18,
      shadowDepth: 11,
      glowIntensity: 0.85,
      scrimOpacity: 0.48,
      positionY: 77,
      bounceStrength: 1.4,
      motionBlur: true,
      kineticTilt: true,
      showSpeakerPill: true,
      pillStyle: 'solid',
      ...DEFAULT_EFFECTS,
      entranceEffect: 'glitch-hit',
      wordEffect: 'glow-pill',
      colorGrade: 'vibrant-pop',
    },
  },
  'studio-clean': {
    id: 'studio-clean',
    name: 'Clean Studio Pro',
    badge: 'Minimal',
    description: 'Crisp editorial sans-serif with word-by-word reveal & pill focus',
    previewColors: ['#FFFFFF', '#FFB830', '#38BDF8'],
    style: {
      fontFamily: 'Poppins',
      fontWeight: 800,
      fontSize: 64,
      letterSpacing: -0.01,
      uppercase: false,
      italicActive: false,
      baseColor: '#FFFFFF',
      futureColor: '#CBD5E1',
      activeColor: '#FFB830',
      highlightColor: '#38BDF8',
      strokeColor: '#090D16',
      strokeWidth: 10,
      shadowDepth: 4,
      glowIntensity: 0.35,
      scrimOpacity: 0.45,
      positionY: 82,
      bounceStrength: 0.55,
      motionBlur: false,
      kineticTilt: false,
      showSpeakerPill: false,
      pillStyle: 'outline',
      ...DEFAULT_EFFECTS,
      entranceEffect: 'typewriter',
      wordEffect: 'glow-pill',
      impactShake: false,
      colorGrade: 'ae-crisp',
      vignette: 0.2,
      cameraPulse: false,
    },
  },
};

export const FONT_OPTIONS = [
  { value: 'Montserrat', label: 'Montserrat Black (AE Classic)' },
  { value: 'Anton', label: 'Anton (Tall Condensed)' },
  { value: 'Bebas Neue', label: 'Bebas Neue (All-Caps Impact)' },
  { value: 'Poppins', label: 'Poppins ExtraBold (Modern)' },
];

export function hexToRgba(hex, alpha) {
  const clean = (hex || '#FFE81A').replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean.padEnd(6, '0').slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16) || 255;
  const g = parseInt(full.slice(2, 4), 16) || 232;
  const b = parseInt(full.slice(4, 6), 16) || 26;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function aeSpring(tSec, stiffness = 440, damping = 17) {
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

export function findActivePhrase(captions, tMs) {
  let phrase = null;
  for (let i = 0; i < captions.length; i++) {
    const p = captions[i];
    const nextStart = i + 1 < captions.length ? captions[i + 1].startMs : Infinity;
    const effectiveEnd = Math.min(p.endMs + 95, nextStart - 1);
    if (tMs >= p.startMs && tMs <= effectiveEnd) {
      phrase = p;
    }
  }
  return phrase;
}

export function getPulseTimesMs(captions) {
  const times = [];
  for (let i = 0; i < captions.length; i++) {
    const p = captions[i];
    const prev = captions[i - 1];
    const isStrong = !prev || p.startMs - prev.endMs > 220 || p.words?.some((w) => w.highlight || /[!]$/.test(w.text));
    if (isStrong) times.push(p.startMs);
    if (times.length >= 24) break;
  }
  return times;
}

export function computeCameraZoom(captions, tMs, enabled) {
  if (!enabled || !captions?.length) return 1;
  const pulses = getPulseTimesMs(captions);
  let zoom = 1;
  for (const s of pulses) {
    const dt = tMs - s;
    if (dt >= 0 && dt <= 260) {
      const env = Math.sin((dt / 260) * Math.PI);
      zoom = Math.max(zoom, 1 + 0.036 * env);
    }
  }
  return zoom;
}

export function renderCaptionToStage({ stageEl, captions, style, tMs, videoWidth = 1080 }) {
  stageEl.innerHTML = '';
  const phrase = findActivePhrase(captions, tMs);
  if (!phrase || !phrase.words?.length) return false;

  const scaleFactor = videoWidth / 1080;
  const bounce = style.bounceStrength ?? 1.0;
  const entrance = style.entranceEffect || 'pop-bounce';
  const wordEffect = style.wordEffect || 'neon-lift';
  const elapsedSec = (tMs - phrase.startMs) / 1000;
  const remainingMs = phrase.endMs - tMs;

  let phraseScaleX = 1;
  let phraseScaleY = 1;
  let phraseX = 0;
  let phraseY = 0;
  let phraseBlur = 0;
  let phraseOpacity = Math.min(1, elapsedSec / 0.045);

  if (entrance === 'pop-bounce') {
    const s = bounce > 0 ? aeSpring(elapsedSec, 440, 17) : Math.min(1, elapsedSec / 0.12);
    const sc = bounce > 0 ? (1 - 0.38 * Math.min(1.2, bounce)) + (0.38 * Math.min(1.2, bounce)) * s : 0.94 + 0.06 * s;
    phraseScaleX = sc;
    phraseScaleY = sc * (style.motionBlur && elapsedSec < 0.075 ? 1 + (1 - elapsedSec / 0.075) * 0.09 : 1);
    phraseY = (1 - s) * (22 * scaleFactor);
    if (style.motionBlur && elapsedSec < 0.075) phraseBlur = (1 - elapsedSec / 0.075) * 1.9 * scaleFactor;
  } else if (entrance === 'slide-slam') {
    const s = aeSpring(elapsedSec, 520, 15);
    phraseY = (1 - s) * (76 * scaleFactor);
    phraseScaleX = 0.9 + 0.1 * s;
    phraseScaleY = 0.9 + 0.1 * s;
    if (style.motionBlur && elapsedSec < 0.09) {
      phraseBlur = (1 - elapsedSec / 0.09) * 2.4 * scaleFactor;
      phraseScaleY *= 1 + (1 - elapsedSec / 0.09) * 0.16;
    }
  } else if (entrance === 'zoom-whip') {
    const s = aeSpring(elapsedSec, 390, 18);
    const sc = 1.55 - 0.55 * s;
    phraseScaleX = sc;
    phraseScaleY = sc;
    if (style.motionBlur && elapsedSec < 0.1) phraseBlur = (1 - elapsedSec / 0.1) * 2.8 * scaleFactor;
  } else if (entrance === 'glitch-hit') {
    const s = aeSpring(elapsedSec, 560, 16);
    phraseScaleX = 0.78 + 0.22 * s;
    phraseScaleY = 0.78 + 0.22 * s;
    if (elapsedSec < 0.12) {
      const f = Math.round(elapsedSec * 60);
      phraseX = (f % 2 === 0 ? 1 : -1) * (1 - elapsedSec / 0.12) * 12 * scaleFactor;
      phraseY = (f % 3 === 0 ? -1 : 1) * (1 - elapsedSec / 0.12) * 5 * scaleFactor;
    }
  } else if (entrance === 'typewriter') {
    const s = Math.min(1, elapsedSec / 0.12);
    phraseY = (1 - s) * 12 * scaleFactor;
    phraseScaleX = 0.96 + 0.04 * s;
    phraseScaleY = phraseScaleX;
  }

  // Optional impact shake on exclamation / highlight hit
  if (style.impactShake) {
    const activeW = phrase.words.find((w) => tMs >= w.startMs && tMs <= w.endMs);
    if (activeW && (activeW.highlight || /[!]$/.test(activeW.text))) {
      const wElapsed = (tMs - activeW.startMs) / 1000;
      if (wElapsed < 0.11) {
        const decay = 1 - wElapsed / 0.11;
        const step = Math.round(wElapsed * 55);
        phraseX += Math.sin(step * 2.7) * 5 * decay * scaleFactor;
        phraseY += Math.cos(step * 3.1) * 4 * decay * scaleFactor;
      }
    }
  }

  if (remainingMs < 0) {
    const exitT = Math.min(1, -remainingMs / 95);
    phraseScaleX *= 1 - 0.16 * exitT;
    phraseScaleY *= 1 - 0.16 * exitT;
    phraseOpacity *= 1 - exitT;
    if (style.motionBlur) phraseBlur += exitT * 1.3 * scaleFactor;
  }

  const tiltDeg = style.kineticTilt ? (phrase.tilt ?? 0) : 0;

  const el = document.createElement('div');
  el.style.cssText = `
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    align-items: center;
    gap: ${14 * scaleFactor}px ${20 * scaleFactor}px;
    padding: ${22 * scaleFactor}px ${32 * scaleFactor}px;
    position: relative;
    transform-origin: center center;
    opacity: ${phraseOpacity.toFixed(3)};
    transform: translate(${phraseX.toFixed(2)}px, ${phraseY.toFixed(2)}px) rotate(${tiltDeg.toFixed(2)}deg) scale(${phraseScaleX.toFixed(4)}, ${phraseScaleY.toFixed(4)});
    ${phraseBlur > 0.08 ? `filter: blur(${phraseBlur.toFixed(2)}px);` : ''}
  `;

  if ((style.scrimOpacity ?? 0) > 0.01) {
    const scrim = document.createElement('div');
    scrim.style.cssText = `
      position: absolute;
      inset: ${-12 * scaleFactor}px ${-28 * scaleFactor}px;
      background: radial-gradient(ellipse at center, rgba(4,6,12,${style.scrimOpacity}) 0%, rgba(4,6,12,${(style.scrimOpacity * 0.4).toFixed(2)}) 55%, rgba(4,6,12,0) 78%);
      z-index: -1;
      pointer-events: none;
    `;
    el.appendChild(scrim);
  }

  const accentHex = phrase.accentColor || style.activeColor;

  if (style.showSpeakerPill && phrase.speaker && phrase.speaker !== 'crowd') {
    const pill = document.createElement('div');
    const isSolid = style.pillStyle === 'solid';
    pill.textContent = phrase.speaker.toUpperCase();
    pill.style.cssText = `
      position: absolute;
      top: ${-18 * scaleFactor}px;
      left: 50%;
      transform: translateX(-50%);
      font-family: '${style.fontFamily}', 'Impact', sans-serif;
      font-weight: 900;
      font-size: ${19 * scaleFactor}px;
      letter-spacing: 0.14em;
      padding: ${4 * scaleFactor}px ${14 * scaleFactor}px;
      border-radius: 999px;
      background: ${isSolid ? accentHex : 'rgba(8, 10, 18, 0.85)'};
      border: ${2 * scaleFactor}px solid ${accentHex};
      color: ${isSolid ? '#06080E' : accentHex};
      box-shadow: 0 ${4 * scaleFactor}px ${14 * scaleFactor}px rgba(0,0,0,0.6);
      white-space: nowrap;
      line-height: 1.1;
    `;
    el.appendChild(pill);
  }

  const baseFontPx = style.fontSize * (phrase.words.length === 1 ? 1.18 : phrase.words.length >= 4 ? 0.9 : 1.0) * scaleFactor;
  const strokePx = style.strokeWidth * scaleFactor;
  const shadowPx = style.shadowDepth * scaleFactor;
  const glow = style.glowIntensity ?? 0.9;

  for (const w of phrase.words) {
    if (entrance === 'typewriter' && tMs < w.startMs) continue;

    const wrap = document.createElement('div');
    wrap.style.cssText = `
      position: relative;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      transform-origin: center center;
    `;

    const isActive = tMs >= w.startMs && tMs <= w.endMs;
    const isSpoken = tMs > w.endMs;
    const wordElapsedSec = Math.max(0, (tMs - w.startMs) / 1000);
    const wordAccent = w.highlight ? (style.highlightColor || accentHex) : accentHex;
    const glowColor = hexToRgba(wordAccent, Math.min(0.95, 0.72 * glow));

    let wordScale = 1.0;
    let wordY = 0;
    let glowAlpha = 0;
    let fillColor = style.futureColor || style.baseColor;
    let textShadow = 'none';

    if (isActive) {
      const ws = bounce > 0 ? aeSpring(wordElapsedSec, 560, 18) : 1;
      const punchBoost = wordEffect === 'scale-punch' ? 0.28 : 0.18;
      wordScale = 1.0 + punchBoost * bounce * ws;
      wordY = (wordEffect === 'neon-lift' || wordEffect === 'glow-pill' ? -6 : -2) * scaleFactor * Math.min(1.2, bounce) * ws;
      fillColor = wordEffect === 'glow-pill' ? '#080A12' : wordAccent;
      glowAlpha = Math.min(0.85, 0.58 * glow) * Math.min(1, wordElapsedSec / 0.05);

      if (wordEffect === 'rgb-pulse') {
        const split = 4.5 * scaleFactor * Math.min(1, (0.14 - Math.min(0.12, wordElapsedSec)) / 0.12 + 0.35);
        textShadow = `${-split}px 0 0 rgba(0, 245, 255, 0.9), ${split}px 0 0 rgba(255, 45, 115, 0.9), 0 0 ${22 * glow * scaleFactor}px ${glowColor}`;
      } else if (wordEffect !== 'glow-pill' && glow > 0.05) {
        textShadow = `0 0 ${18 * glow * scaleFactor}px ${glowColor}, 0 0 ${38 * glow * scaleFactor}px ${glowColor}`;
      }
    } else if (isSpoken) {
      wordScale = w.highlight ? 1.04 : 1.0;
      fillColor = w.highlight ? wordAccent : style.baseColor;
      if (w.highlight && glow > 0.05) {
        glowAlpha = Math.min(0.45, 0.25 * glow);
        textShadow = `0 0 ${14 * glow * scaleFactor}px ${glowColor}`;
      }
    }

    wrap.style.transform = `translateY(${wordY.toFixed(2)}px) scale(${wordScale.toFixed(4)})`;

    if (isActive && wordEffect === 'glow-pill') {
      const pillBg = document.createElement('div');
      pillBg.style.cssText = `
        position: absolute;
        inset: ${-4 * scaleFactor}px ${-14 * scaleFactor}px;
        border-radius: ${14 * scaleFactor}px;
        background: ${wordAccent};
        box-shadow: 0 0 ${24 * glow * scaleFactor}px ${glowColor}, 0 ${6 * scaleFactor}px ${14 * scaleFactor}px rgba(0,0,0,0.6);
        z-index: 0;
        pointer-events: none;
      `;
      wrap.appendChild(pillBg);
    } else if (glowAlpha > 0.02) {
      const aura = document.createElement('div');
      aura.style.cssText = `
        position: absolute;
        inset: ${-10 * scaleFactor}px ${-18 * scaleFactor}px;
        border-radius: ${18 * scaleFactor}px;
        background: ${glowColor};
        opacity: ${glowAlpha.toFixed(3)};
        filter: blur(${18 * scaleFactor}px);
        pointer-events: none;
        z-index: 0;
      `;
      wrap.appendChild(aura);
    }

    const displayText = style.uppercase ? w.text.toUpperCase() : w.text;
    const fontStyle = style.italicActive && (w.highlight || isActive) ? 'italic' : 'normal';
    const commonTypo = `
      font-family: '${style.fontFamily}', 'Impact', sans-serif;
      font-weight: ${style.fontWeight};
      font-size: ${baseFontPx.toFixed(2)}px;
      line-height: 1.06;
      letter-spacing: ${style.letterSpacing}em;
      font-style: ${fontStyle};
      white-space: pre;
      user-select: none;
    `;

    if (!(isActive && wordEffect === 'glow-pill')) {
      const stroke = document.createElement('div');
      stroke.textContent = displayText;
      stroke.style.cssText = `
        ${commonTypo}
        position: absolute;
        inset: 0;
        color: ${style.strokeColor};
        -webkit-text-stroke: ${strokePx.toFixed(2)}px ${style.strokeColor};
        text-shadow: 0 ${shadowPx.toFixed(2)}px 0 ${style.strokeColor}, 0 ${(shadowPx * 2.1).toFixed(2)}px ${(26 * scaleFactor).toFixed(2)}px rgba(0,0,0,0.85);
        z-index: 1;
      `;
      wrap.appendChild(stroke);
    }

    const fill = document.createElement('div');
    fill.textContent = displayText;
    fill.style.cssText = `
      ${commonTypo}
      position: relative;
      z-index: 2;
      color: ${fillColor};
      text-shadow: ${textShadow};
    `;

    wrap.appendChild(fill);
    el.appendChild(wrap);
  }

  stageEl.appendChild(el);
  return true;
}
