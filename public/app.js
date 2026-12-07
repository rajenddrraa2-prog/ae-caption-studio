import {
  TEMPLATES,
  FONT_OPTIONS,
  VIDEO_GRADES,
  ENTRANCE_EFFECTS,
  WORD_EFFECTS,
  computeCameraZoom,
  renderCaptionToStage,
} from '/public/caption-engine.js';

const state = {
  videos: [],
  currentVideoId: null,
  captions: [],
  activeTemplateId: 'ae-kinetic-pop',
  style: structuredClone(TEMPLATES['ae-kinetic-pop'].style),
  activeJobId: null,
  staticMode: false,
};

const els = {
  videoSelect: document.getElementById('video-select'),
  fileInput: document.getElementById('file-input'),
  langSelect: document.getElementById('lang-select'),
  maxWordsSelect: document.getElementById('maxwords-select'),
  speechBoost: document.getElementById('ctrl-speechBoost'),
  autoOnUpload: document.getElementById('ctrl-autoOnUpload'),
  btnTranscribe: document.getElementById('btn-transcribe'),
  btnExport: document.getElementById('btn-export'),
  btnResetStyle: document.getElementById('btn-reset-style'),
  btnResetEffects: document.getElementById('btn-reset-effects'),
  btnAddCue: document.getElementById('btn-add-cue'),
  btnPlay: document.getElementById('btn-play'),
  scrubber: document.getElementById('scrubber'),
  timeDisplay: document.getElementById('time-display'),
  video: document.getElementById('video-player'),
  vignetteOverlay: document.getElementById('vignette-overlay'),
  captionOverlay: document.getElementById('caption-overlay'),
  captionStage: document.getElementById('caption-stage'),
  templateList: document.getElementById('template-list'),
  cueList: document.getElementById('cue-list'),
  statusBanner: document.getElementById('status-banner'),
  statusText: document.getElementById('status-text'),
  statusPct: document.getElementById('status-pct'),
  progressFill: document.getElementById('progress-fill'),
  downloadLink: document.getElementById('download-link'),
};

// Tabs
document.querySelectorAll('.tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
    document.querySelectorAll('.tab-body').forEach((b) => b.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(`tab-${tab.dataset.tab}`).classList.add('active');
  });
});

function populateSelect(id, options) {
  const select = document.getElementById(id);
  if (!select) return;
  select.innerHTML = '';
  options.forEach((o) => {
    const opt = document.createElement('option');
    opt.value = o.value ?? o.id;
    opt.textContent = o.label ?? o.name;
    select.appendChild(opt);
  });
}

populateSelect('ctrl-fontFamily', FONT_OPTIONS);
populateSelect('ctrl-entranceEffect', ENTRANCE_EFFECTS);
populateSelect('ctrl-wordEffect', WORD_EFFECTS);
populateSelect('ctrl-colorGrade', Object.values(VIDEO_GRADES));

function renderTemplates() {
  els.templateList.innerHTML = '';
  Object.values(TEMPLATES).forEach((tpl) => {
    const card = document.createElement('button');
    card.className = `template-card ${state.activeTemplateId === tpl.id ? 'active' : ''}`;
    card.innerHTML = `
      <div class="tpl-top">
        <span class="tpl-name">${tpl.name}</span>
        <span class="tpl-badge">${tpl.badge}</span>
      </div>
      <div class="tpl-preview" style="font-family: '${tpl.style.fontFamily}', sans-serif; font-weight: ${tpl.style.fontWeight};">
        <span style="color:${tpl.previewColors[0]}">YES </span>
        <span style="color:${tpl.previewColors[1]}; font-style:${tpl.style.italicActive ? 'italic' : 'normal'}">SIR </span>
        <span style="color:${tpl.previewColors[2]}">GO!</span>
      </div>
      <div class="tpl-desc">${tpl.description}</div>
    `;
    card.addEventListener('click', () => {
      state.activeTemplateId = tpl.id;
      state.style = structuredClone(tpl.style);
      syncControlsFromStyle();
      renderTemplates();
      drawCurrentFrame();
    });
    els.templateList.appendChild(card);
  });
}

const STYLE_KEYS = [
  { id: 'fontFamily', type: 'select' },
  { id: 'fontSize', type: 'range', suffix: 'px' },
  { id: 'letterSpacing', type: 'range', suffix: 'em' },
  { id: 'uppercase', type: 'check' },
  { id: 'italicActive', type: 'check' },
  { id: 'baseColor', type: 'color' },
  { id: 'activeColor', type: 'color' },
  { id: 'highlightColor', type: 'color' },
  { id: 'strokeColor', type: 'color' },
  { id: 'strokeWidth', type: 'range', suffix: 'px' },
  { id: 'shadowDepth', type: 'range', suffix: 'px' },
  { id: 'glowIntensity', type: 'range', decimals: 2 },
  { id: 'scrimOpacity', type: 'range', decimals: 2 },
  { id: 'positionY', type: 'range', suffix: '%' },
  { id: 'bounceStrength', type: 'range', decimals: 2 },
  { id: 'motionBlur', type: 'check' },
  { id: 'kineticTilt', type: 'check' },
  { id: 'showSpeakerPill', type: 'check' },
  { id: 'pillStyle', type: 'select' },
  { id: 'entranceEffect', type: 'select' },
  { id: 'wordEffect', type: 'select' },
  { id: 'impactShake', type: 'check' },
  { id: 'colorGrade', type: 'select' },
  { id: 'vignette', type: 'range', decimals: 2 },
  { id: 'sharpen', type: 'check' },
  { id: 'cameraPulse', type: 'check' },
];

function syncControlsFromStyle() {
  STYLE_KEYS.forEach((k) => {
    const input = document.getElementById(`ctrl-${k.id}`);
    if (!input) return;
    if (k.type === 'check') {
      input.checked = Boolean(state.style[k.id]);
    } else {
      input.value = state.style[k.id];
    }
    const label = document.getElementById(`val-${k.id}`);
    if (label) {
      const val = k.decimals ? Number(state.style[k.id]).toFixed(k.decimals) : state.style[k.id];
      label.textContent = `${val}${k.suffix || ''}`;
    }
  });
  els.captionOverlay.style.top = `${state.style.positionY}%`;
  applyVideoEffects(Math.round((els.video.currentTime || 0) * 1000));
}

STYLE_KEYS.forEach((k) => {
  const input = document.getElementById(`ctrl-${k.id}`);
  if (!input) return;
  input.addEventListener('input', () => {
    if (k.type === 'check') state.style[k.id] = input.checked;
    else if (k.type === 'range') state.style[k.id] = parseFloat(input.value);
    else state.style[k.id] = input.value;
    syncControlsFromStyle();
    drawCurrentFrame();
  });
});

function resetToActiveTemplate() {
  state.style = structuredClone(TEMPLATES[state.activeTemplateId].style);
  syncControlsFromStyle();
  drawCurrentFrame();
}

els.btnResetStyle?.addEventListener('click', resetToActiveTemplate);
els.btnResetEffects?.addEventListener('click', resetToActiveTemplate);

function applyVideoEffects(tMs) {
  const grade = VIDEO_GRADES[state.style.colorGrade] || VIDEO_GRADES.none;
  const sharpenCss = state.style.sharpen ? ' contrast(1.03)' : '';
  els.video.style.filter = grade.cssFilter === 'none'
    ? (state.style.sharpen ? 'contrast(1.03)' : 'none')
    : `${grade.cssFilter}${sharpenCss}`;

  const zoom = computeCameraZoom(state.captions, tMs, state.style.cameraPulse);
  els.video.style.transform = `scale(${zoom.toFixed(4)})`;

  const vig = Number(state.style.vignette ?? 0);
  els.vignetteOverlay.style.background = vig > 0.01
    ? `radial-gradient(ellipse at center, rgba(0,0,0,0) 44%, rgba(0,0,0,${(vig * 0.82).toFixed(2)}) 100%)`
    : 'none';
}

// Live caption & video effects loop
function drawCurrentFrame() {
  const vidWidth = els.video.clientWidth || 420;
  const tMs = Math.round((els.video.currentTime || 0) * 1000);
  applyVideoEffects(tMs);
  renderCaptionToStage({
    stageEl: els.captionStage,
    captions: state.captions,
    style: state.style,
    tMs,
    videoWidth: vidWidth,
  });
  updateActiveCueCard(tMs);
}

let rafId = null;
function tick() {
  drawCurrentFrame();
  updateTimeDisplay();
  if (!els.video.paused && !els.video.ended) {
    rafId = requestAnimationFrame(tick);
  }
}

els.video.addEventListener('play', () => {
  els.btnPlay.textContent = 'Pause';
  cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(tick);
});
els.video.addEventListener('pause', () => {
  els.btnPlay.textContent = 'Play';
  cancelAnimationFrame(rafId);
  drawCurrentFrame();
});
els.video.addEventListener('seeked', () => {
  drawCurrentFrame();
  updateTimeDisplay();
});
els.video.addEventListener('loadedmetadata', () => {
  els.scrubber.max = els.video.duration || 100;
  updateTimeDisplay();
  drawCurrentFrame();
});

els.btnPlay.addEventListener('click', () => {
  if (els.video.paused) els.video.play().catch(() => {});
  else els.video.pause();
});

els.scrubber.addEventListener('input', () => {
  els.video.currentTime = parseFloat(els.scrubber.value);
  drawCurrentFrame();
  updateTimeDisplay();
});

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = (sec % 60).toFixed(1).padStart(4, '0');
  return `${m}:${s}`;
}

function updateTimeDisplay() {
  const cur = els.video.currentTime || 0;
  const dur = els.video.duration || 0;
  els.scrubber.value = cur;
  els.timeDisplay.textContent = `${formatTime(cur)} / ${formatTime(dur)}`;
}

// Cue Editor
function updateActiveCueCard(tMs) {
  const cards = els.cueList.querySelectorAll('.cue-card');
  state.captions.forEach((p, idx) => {
    const isAct = tMs >= p.startMs && tMs <= p.endMs;
    cards[idx]?.classList.toggle('active', isAct);
  });
}

function rebuildWordsFromText(phrase, newText) {
  const tokens = newText.trim().split(/\s+/).filter(Boolean);
  if (!tokens.length) {
    phrase.words = [];
    return;
  }
  const dur = Math.max(150, phrase.endMs - phrase.startMs);
  const perWord = dur / tokens.length;
  const prevHighlights = new Map(phrase.words.map((w) => [w.text.toUpperCase(), w.highlight]));
  phrase.words = tokens.map((tok, i) => ({
    text: tok,
    startMs: Math.round(phrase.startMs + i * perWord),
    endMs: Math.round(phrase.startMs + (i + 1) * perWord),
    highlight: prevHighlights.get(tok.toUpperCase()) ?? i === tokens.length - 1,
  }));
}

function renderCueList() {
  els.cueList.innerHTML = '';
  state.captions.forEach((p, idx) => {
    const card = document.createElement('div');
    card.className = 'cue-card';

    const top = document.createElement('div');
    top.className = 'cue-top';

    const jumpBtn = document.createElement('button');
    jumpBtn.className = 'cue-jump';
    jumpBtn.textContent = `${(p.startMs / 1000).toFixed(1)}s ▶`;
    jumpBtn.addEventListener('click', () => {
      els.video.currentTime = p.startMs / 1000 + 0.04;
      drawCurrentFrame();
    });

    const startInput = document.createElement('input');
    startInput.type = 'number';
    startInput.step = '0.1';
    startInput.className = 'cue-num';
    startInput.value = (p.startMs / 1000).toFixed(2);
    startInput.title = 'Start (s)';
    startInput.addEventListener('change', () => {
      p.startMs = Math.max(0, Math.round(parseFloat(startInput.value || 0) * 1000));
      if (p.endMs <= p.startMs) p.endMs = p.startMs + 400;
      rebuildWordsFromText(p, p.words.map((w) => w.text).join(' '));
      drawCurrentFrame();
    });

    const endInput = document.createElement('input');
    endInput.type = 'number';
    endInput.step = '0.1';
    endInput.className = 'cue-num';
    endInput.value = (p.endMs / 1000).toFixed(2);
    endInput.title = 'End (s)';
    endInput.addEventListener('change', () => {
      p.endMs = Math.max(p.startMs + 150, Math.round(parseFloat(endInput.value || 0) * 1000));
      rebuildWordsFromText(p, p.words.map((w) => w.text).join(' '));
      drawCurrentFrame();
    });

    const speakerInput = document.createElement('input');
    speakerInput.type = 'text';
    speakerInput.className = 'cue-speaker';
    speakerInput.placeholder = 'Speaker';
    speakerInput.value = p.speaker || '';
    speakerInput.addEventListener('input', () => {
      p.speaker = speakerInput.value.trim();
      drawCurrentFrame();
    });

    const delBtn = document.createElement('button');
    delBtn.className = 'cue-del';
    delBtn.textContent = '×';
    delBtn.title = 'Delete cue';
    delBtn.addEventListener('click', () => {
      state.captions.splice(idx, 1);
      renderCueList();
      drawCurrentFrame();
    });

    top.append(jumpBtn, startInput, endInput, speakerInput, delBtn);

    const textInput = document.createElement('input');
    textInput.type = 'text';
    textInput.className = 'cue-text-input';
    textInput.value = p.words.map((w) => w.text).join(' ');
    textInput.addEventListener('input', () => {
      rebuildWordsFromText(p, textInput.value);
      renderWordChips();
      drawCurrentFrame();
    });

    const chips = document.createElement('div');
    chips.className = 'word-chips';

    function renderWordChips() {
      chips.innerHTML = '';
      p.words.forEach((w) => {
        const chip = document.createElement('button');
        chip.className = `word-chip ${w.highlight ? 'highlight' : ''}`;
        chip.textContent = w.text;
        chip.addEventListener('click', () => {
          w.highlight = !w.highlight;
          chip.classList.toggle('highlight', w.highlight);
          drawCurrentFrame();
        });
        chips.appendChild(chip);
      });
    }
    renderWordChips();

    card.append(top, textInput, chips);
    els.cueList.appendChild(card);
  });
}

els.btnAddCue.addEventListener('click', () => {
  const curMs = Math.round((els.video.currentTime || 0) * 1000);
  const newCue = {
    speaker: 'speaker',
    tilt: state.captions.length % 2 === 0 ? -1.6 : 1.6,
    startMs: curMs,
    endMs: curMs + 1200,
    words: [
      { text: 'NEW', startMs: curMs, endMs: curMs + 600, highlight: false },
      { text: 'CAPTION!', startMs: curMs + 600, endMs: curMs + 1200, highlight: true },
    ],
  };
  state.captions.push(newCue);
  state.captions.sort((a, b) => a.startMs - b.startMs);
  renderCueList();
  drawCurrentFrame();
});

function showStatus(text, pct = 0, downloadUrl = null) {
  els.statusBanner.classList.remove('hidden');
  els.statusText.textContent = text;
  els.statusPct.textContent = `${pct}%`;
  els.progressFill.style.width = `${pct}%`;
  if (downloadUrl) {
    els.downloadLink.href = downloadUrl;
    els.downloadLink.classList.remove('hidden');
  } else {
    els.downloadLink.classList.add('hidden');
  }
}

async function pollJob(jobId, onComplete) {
  const timer = setInterval(async () => {
    try {
      const res = await fetch(`/api/jobs/${jobId}`);
      const job = await res.json();
      showStatus(job.message || 'Processing...', job.pct || 0, job.downloadUrl);
      if (job.status === 'done') {
        clearInterval(timer);
        onComplete(job);
      } else if (job.status === 'error') {
        clearInterval(timer);
        showStatus(`Error: ${job.error}`, 0);
        els.btnTranscribe.disabled = false;
        els.btnExport.disabled = false;
      }
    } catch {
      clearInterval(timer);
    }
  }, 800);
}

async function runAutoGenerateCaptions() {
  if (!state.currentVideoId) return;
  els.btnTranscribe.disabled = true;
  showStatus('Auto-generating captions & highlights...', 5);
  const langMode = els.langSelect.value;
  const res = await fetch('/api/transcribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      videoId: state.currentVideoId,
      language: langMode === 'translate' ? 'auto' : langMode,
      translateToEnglish: langMode === 'translate',
      maxWords: Number(els.maxWordsSelect.value || 3),
      speechBoost: Boolean(els.speechBoost.checked),
    }),
  });
  const { jobId } = await res.json();
  pollJob(jobId, (job) => {
    els.btnTranscribe.disabled = false;
    state.captions = job.captions || [];
    renderCueList();
    drawCurrentFrame();
  });
}

// Upload video (+ optional auto-transcribe!)
els.fileInput.addEventListener('change', async () => {
  const file = els.fileInput.files?.[0];
  if (!file) return;
  if (state.staticMode) {
    const objectUrl = URL.createObjectURL(file);
    els.video.src = objectUrl;
    state.currentVideoId = 'local-browser';
    showStatus(`Loaded ${file.name} in browser preview mode. Edit cues or run "npm start" locally for Whisper & MP4 export.`, 100);
    return;
  }
  showStatus(`Uploading ${file.name}...`, 25);
  const res = await fetch('/api/upload', {
    method: 'POST',
    headers: { 'X-Filename': encodeURIComponent(file.name) },
    body: file,
  });
  const vid = await res.json();
  state.videos.unshift(vid);
  populateVideoSelect(vid.id);
  loadVideo(vid.id, []);
  if (els.autoOnUpload.checked) {
    await runAutoGenerateCaptions();
  } else {
    showStatus(`Uploaded ${vid.name} (${vid.width}×${vid.height}). Click ⚡ Auto-Generate Captions!`, 100);
  }
});

els.btnTranscribe.addEventListener('click', runAutoGenerateCaptions);

els.btnExport.addEventListener('click', async () => {
  if (state.staticMode) {
    showStatus('MP4 Export requires running "npm start" locally (FFmpeg + Whisper).', 0);
    return;
  }
  if (!state.currentVideoId) return;
  els.btnExport.disabled = true;
  showStatus('Preparing After Effects MP4 export...', 2);
  const res = await fetch('/api/export', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      videoId: state.currentVideoId,
      captions: state.captions,
      style: state.style,
    }),
  });
  const { jobId } = await res.json();
  pollJob(jobId, () => {
    els.btnExport.disabled = false;
  });
});

let defaultSampleCaptions = [];

function populateVideoSelect(selectedId) {
  els.videoSelect.innerHTML = '';
  state.videos.forEach((v) => {
    const opt = document.createElement('option');
    opt.value = v.id;
    opt.textContent = `${v.name} (${v.width}×${v.height})`;
    els.videoSelect.appendChild(opt);
  });
  if (selectedId) els.videoSelect.value = selectedId;
}

function loadVideo(videoId, initialCaptions) {
  state.currentVideoId = videoId;
  els.video.src = `/api/video/${encodeURIComponent(videoId)}`;
  state.captions = structuredClone(initialCaptions || []);
  renderCueList();
  drawCurrentFrame();
}

els.videoSelect.addEventListener('change', () => {
  const id = els.videoSelect.value;
  loadVideo(id, id === 'sample-1207' ? defaultSampleCaptions : []);
});

async function init() {
  renderTemplates();
  syncControlsFromStyle();
  try {
    const res = await fetch('/api/videos');
    if (!res.ok) throw new Error('Static host');
    const data = await res.json();
    state.videos = data.videos || [];
    defaultSampleCaptions = data.sampleCaptions || [];
    if (state.videos.length) {
      const first = state.videos[0];
      populateVideoSelect(first.id);
      loadVideo(first.id, first.hasDefaultCaptions ? defaultSampleCaptions : []);
    }
  } catch {
    state.staticMode = true;
    els.videoSelect.classList.add('hidden');
    els.btnTranscribe.disabled = true;
    els.btnTranscribe.title = 'Run locally (npm start) for Whisper transcription';
    els.btnExport.disabled = true;
    els.btnExport.title = 'Run locally (npm start) for FFmpeg MP4 export';
    try {
      const capRes = await fetch('./captions-final.json');
      if (capRes.ok) state.captions = await capRes.json();
    } catch {
      state.captions = [];
    }
    renderCueList();
    showStatus('Static Preview Mode: Upload any video to test templates, effects & styles live. Run "npm start" locally for Whisper & MP4 export.', 100);
  }
}

init();
