/* UpscaleNest — 100% on-device AI image upscaler
 * Model: Real-ESRGAN general-x4v3 (BSD-3-Clause) as ONNX, running in onnxruntime-web (MIT).
 * Images never leave the browser: decode -> tile -> local inference -> canvas -> download.
 */

const ORT_VERSION = '1.31.1';
const ORT_BASE = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ORT_VERSION}/dist/`;
const ORT_URL = ORT_BASE + 'ort.all.min.mjs';

const MODEL = {
  name: 'Real-ESRGAN general-x4v3',
  license: 'BSD-3-Clause',
  nativeScale: 4,
  // Weights identical to xinntao/Real-ESRGAN v0.2.5.0 realesr-general-x4v3.pth, exported to ONNX by
  // vlad-grig/realesr-general-x4v3-onnx (pinned revision 0e95d93e454cf6b5de9bdf5a1c9e7ec340d38231).
  gpu: {
    url: 'assets/models/realesr-general-x4v3-fp16.onnx',
    bytes: 2444980,
    sha256: '19e86172c2f4345a40ac5b3467bcaa6702623d24f3defdf9feceb7a070f28288',
    label: '2.4 MB',
    meta: '2.4',
  },
  cpu: {
    url: 'assets/models/realesr-general-x4v3-fp32.onnx',
    bytes: 4866420,
    sha256: '7b10e80021ec3e0ff35017ae5022791879d93a799b2e201e1010a37510202266',
    label: '4.9 MB',
    meta: '4.9',
  },
};

const TILE = 256;          // core tile size in source pixels
const OVERLAP = 16;        // context margin on each side to hide seams
const MAX_OUT_SIDE = 8192; // canvas limit
const MAX_OUT_PIXELS = 24_000_000; // 24 MP output guard
const MAX_FILE_MB = 50;
const CACHE_NAME = 'upscalenest-models-v1';
const SMOKE_TIMEOUT_MS = 12000;   // a broken/software WebGPU can hang silently — fall back to CPU
const TILE_TIMEOUT_MS = 180000;
const SAMPLE_URL = 'assets/samples/upscale-sample.jpg';
const ACCEPTED = ['image/png', 'image/jpeg', 'image/webp'];

const $ = (id) => document.getElementById(id);
const T = (key, vars) => (window.ULI18N ? window.ULI18N.t(key, vars) : key);
const els = {
  dropzone: $('dropzone'), fileInput: $('fileInput'), btnChoose: $('btnChoose'), btnPaste: $('btnPaste'), btnSample: $('btnSample'),
  panelIdle: $('panelIdle'), panelReady: $('panelReady'), panelProcessing: $('panelProcessing'), panelResult: $('panelResult'), panelError: $('panelError'),
  readyThumb: $('readyThumb'), readyName: $('readyName'), readyInfo: $('readyInfo'), readyAlpha: $('readyAlpha'),
  seg2: $('seg2'), seg4: $('seg4'), outPreview: $('outPreview'), btnGo: $('btnGo'), btnOther: $('btnOther'),
  procTitle: $('procTitle'), procFile: $('procFile'), procThumb: $('procThumb'), btnCancel: $('btnCancel'),
  stepModel: $('stepModel'), stepModelMeta: $('stepModelMeta'), modelFill: $('modelFill'),
  stepEngine: $('stepEngine'), stepEngineMeta: $('stepEngineMeta'),
  stepUp: $('stepUp'), stepUpMeta: $('stepUpMeta'), upFill: $('upFill'),
  resultMeta: $('resultMeta'), resultStats: $('resultStats'), resultHead: $('resultHead'),
  compare: $('compare'), compareInner: $('compareInner'), cmpBefore: $('cmpBefore'), cmpAfter: $('cmpAfter'), cmpAfterWrap: $('cmpAfterWrap'), cmpDivider: $('cmpDivider'),
  cmpHandle: $('cmpHandle'), cmpRange: $('cmpRange'), cmpAfterTag: $('cmpAfterTag'),
  formatSel: $('formatSel'), qualityRange: $('qualityRange'), qualityWrap: $('qualityWrap'), qualityVal: $('qualityVal'),
  btnDownload: $('btnDownload'), btnNew: $('btnNew'), btnDownloadLabel: $('btnDownloadLabel'), btnGoLabel: $('btnGoLabel'),
  errorTitle: $('errorTitle'), errorMsg: $('errorMsg'), btnRetry: $('btnRetry'), btnErrorNew: $('btnErrorNew'),
  engineDot: $('engineDot'), engineText: $('engineText'), toast: $('toast'),
  navToggle: $('navToggle'), siteNav: $('siteNav'),
};

/* ---------- state ---------- */
let ort = null;
let engine = null;          // { session, backend: 'webgpu' | 'wasm', inputName, outputName }
let enginePromise = null;
let forceWasm = false;
let current = null;         // { name, typeLabel, bytes, width, height, hasAlpha, previewUrl, imageData, alphaPlane, rgbPlane }
let scale = 4;
let result = null;          // { canvas, width, height, scale, ms, tiles, backend, objectUrl }
let busy = false;
let runToken = 0;
let panelState = 'idle';
let lastError = null;       // { kind, vars, retryable }
let engineState = 'idle';   // 'idle' | 'loading' | 'ready_gpu' | 'ready_wasm' | 'error'
let engineErrMsg = '';

/* ---------- helpers ---------- */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function fmtBytes(n) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(n < 10240 ? 1 : 0)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}
function fmtSec(ms) { return (ms / 1000).toFixed(1); }
function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
function to8(v) { v = v < 0 ? 0 : v > 1 ? 1 : v; return (v * 255 + 0.5) | 0; }
function toast(msg) {
  if (!els.toast) return;
  els.toast.textContent = msg;
  els.toast.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => els.toast.classList.remove('show'), 2200);
}

function setPanel(name) {
  panelState = name;
  const map = { idle: els.panelIdle, ready: els.panelReady, processing: els.panelProcessing, result: els.panelResult, error: els.panelError };
  Object.entries(map).forEach(([k, el]) => el && el.classList.toggle('active', k === name));
}

function updateEngineLine() {
  if (!els.engineDot) return;
  els.engineDot.className = 'dot';
  let text = '';
  if (engineState === 'idle') { text = T('engine.idle'); }
  else if (engineState === 'loading') { els.engineDot.classList.add('busy'); text = T('engine.loading'); }
  else if (engineState === 'ready_gpu') { els.engineDot.classList.add('ready'); text = T('engine.ready_gpu'); }
  else if (engineState === 'ready_wasm') { els.engineDot.classList.add('ready'); text = T('engine.ready_wasm'); }
  else if (engineState === 'error') { els.engineDot.classList.add('error'); text = T('engine.error', { msg: engineErrMsg }); }
  els.engineText.textContent = text;
}

function withTimeout(promise, ms, label) {
  let t = null;
  const timeout = new Promise((_, reject) => { t = setTimeout(() => reject(new Error(label || 'timeout')), ms); });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(t));
}

/* ---------- ORT bootstrap ---------- */
async function loadOrt() {
  if (ort) return ort;
  const mod = await import(ORT_URL);
  const o = mod.default && mod.default.env ? mod.default : mod;
  if (o.env?.wasm) {
    o.env.wasm.wasmPaths = ORT_BASE;
    o.env.wasm.numThreads = 1; // GitHub Pages cannot send COOP/COEP, so no SharedArrayBuffer workers
    o.env.wasm.proxy = false;
  }
  if (o.env) o.env.logLevel = 'error';
  ort = o;
  return o;
}

function backendPreference() {
  try {
    const q = new URLSearchParams(location.search).get('backend');
    if (q === 'wasm' || q === 'webgpu') return q;
  } catch (e) { /* ignore */ }
  return 'auto';
}

/* Returns the ordered list of engine candidates for this browser:
 * [{ ep: 'webgpu' | 'wasm', file: MODEL.gpu | MODEL.cpu }] */
async function pickCandidates() {
  const wasmList = [{ ep: 'wasm', file: MODEL.cpu }];
  if (forceWasm) return wasmList;
  const pref = backendPreference();
  if (pref === 'wasm') return wasmList;
  if (typeof navigator === 'undefined' || !navigator.gpu) return wasmList;
  try {
    const adapter = await navigator.gpu.requestAdapter();
    if (!adapter) return wasmList;
    if (pref !== 'webgpu') {
      if (adapter.isFallbackAdapter) return wasmList;
      const info = adapter.info || {};
      const desc = `${info.vendor || ''} ${info.architecture || ''} ${info.description || ''} ${info.device || ''}`.toLowerCase();
      if (/swiftshader|llvmpipe|software|basic render/.test(desc)) return wasmList;
    }
    // The WebGPU path runs the fp16 model, which needs the optional WGSL 'shader-f16' feature.
    // Without it the WebGPU shader fails validation, so stay on the WebAssembly/CPU path.
    const hasF16 = !!(adapter.features && adapter.features.has && adapter.features.has('shader-f16'));
    if (!hasF16) return wasmList;
    return [{ ep: 'webgpu', file: MODEL.gpu }, ...wasmList];
  } catch (e) {
    return wasmList;
  }
}

/* ---------- model download (with progress + Cache Storage) ---------- */
async function sha256Hex(buffer) {
  if (!crypto?.subtle) return null;
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function fetchModelBytes(file, onProgress) {
  let cache = null;
  if ('caches' in window) {
    try { cache = await caches.open(CACHE_NAME); } catch (e) { cache = null; }
  }
  if (cache) {
    try {
      const hit = await cache.match(file.url);
      if (hit) {
        const buf = await hit.arrayBuffer();
        if (buf.byteLength === file.bytes) {
          onProgress(file.bytes, file.bytes, true);
          return buf;
        }
        await cache.delete(file.url).catch(() => {});
      }
    } catch (e) { /* cache unavailable — fall through to network */ }
  }

  let res;
  try {
    res = await fetch(file.url, { mode: 'cors', credentials: 'omit' });
  } catch (e) {
    const err = new Error('model-network');
    err.cause = e;
    throw err;
  }
  if (!res.ok) throw new Error(`model-http-${res.status}`);

  const total = Number(res.headers.get('content-length')) || file.bytes;
  if (!res.body || typeof res.body.getReader !== 'function') {
    const buf = await res.arrayBuffer();
    onProgress(buf.byteLength, buf.byteLength, false);
    return buf;
  }

  const reader = res.body.getReader();
  const chunks = [];
  let received = 0;
  let lastTick = 0;
  onProgress(0, total, false);
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.length;
    const now = performance.now();
    if (now - lastTick > 60) {
      lastTick = now;
      onProgress(received, total, false);
    }
  }
  onProgress(received, total, false);

  const bytes = new Uint8Array(received);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  const buffer = bytes.buffer;

  if (cache) {
    try {
      const copy = buffer.slice(0);
      await cache.put(file.url, new Response(copy, { headers: { 'Content-Type': 'application/octet-stream' } }));
    } catch (e) { /* storage quota or private mode — skip caching */ }
  }
  return buffer;
}

/* ---------- engine ---------- */
async function createEngine(hooks) {
  const list = await pickCandidates();
  let lastErr = null;

  for (const { ep: b, file } of list) {
    try {
      if (hooks.modelStart) hooks.modelStart(file);
      const buf = await fetchModelBytes(file, (rec, total, cached) => {
        if (hooks.modelProgress) hooks.modelProgress(rec, total, cached, file);
      });
      if (file.sha256) {
        let hex = null;
        try { hex = await sha256Hex(buf); } catch (e) { hex = null; }
        if (hex && hex !== file.sha256) throw new Error('Model checksum mismatch');
      }
      if (hooks.modelDone) hooks.modelDone(file);

      if (hooks.engineStart) hooks.engineStart(b);
      await sleep(20);

      const mod = await loadOrt();
      const opts = b === 'webgpu'
        ? { executionProviders: ['webgpu'], graphOptimizationLevel: 'all', logSeverityLevel: 3 }
        : { executionProviders: ['wasm'], graphOptimizationLevel: 'all', logSeverityLevel: 3 };
      const session = await mod.InferenceSession.create(buf, opts);

      // Smoke run: verifies the backend really executes (WebGPU pipelines can fail only at run time).
      const Tensor = mod.Tensor || mod.default?.Tensor;
      const sw = 8;
      const smokeInput = new Tensor('float32', new Float32Array(3 * sw * sw), [1, 3, sw, sw]);
      const inName = session.inputNames[0];
      const outName = session.outputNames[0];
      const smokeRes = await withTimeout(session.run({ [inName]: smokeInput }), SMOKE_TIMEOUT_MS, 'engine smoke timeout');
      const smokeOut = smokeRes[outName];
      const okDims = smokeOut && smokeOut.dims && smokeOut.dims[2] === sw * 4 && smokeOut.dims[3] === sw * 4;
      try { smokeInput.dispose?.(); } catch (e) { /* ignore */ }
      try { smokeOut?.dispose?.(); } catch (e) { /* ignore */ }
      if (!okDims) throw new Error('Unexpected model output shape');

      engine = { session, backend: b, file, inputName: inName, outputName: outName };
      return engine;
    } catch (e) {
      lastErr = e;
      if (engine) {
        try { await engine.session.release?.(); } catch (err) { /* ignore */ }
        engine = null;
      }
      if (b === 'webgpu') {
        // Hardware WebGPU failed — quietly fall back to the CPU (WebAssembly) path.
        forceWasm = true;
        continue;
      }
      throw e;
    }
  }
  throw lastErr || new Error('engine');
}

async function ensureEngine(hooks) {
  if (engine) return engine;
  if (!enginePromise) {
    engineState = 'loading'; updateEngineLine();
    enginePromise = createEngine(hooks).then((e) => {
      engineState = e.backend === 'webgpu' ? 'ready_gpu' : 'ready_wasm';
      updateEngineLine();
      return e;
    }).catch((err) => {
      engineState = 'error'; engineErrMsg = (err && err.message) || String(err); updateEngineLine();
      throw err;
    }).finally(() => { enginePromise = null; });
  }
  return enginePromise;
}

/* ---------- tiling ---------- */
function makeTiles(w, h) {
  const tiles = [];
  for (let y = 0; y < h; y += TILE) {
    for (let x = 0; x < w; x += TILE) {
      const x1 = Math.min(w, x + TILE);
      const y1 = Math.min(h, y + TILE);
      tiles.push({
        x0: x, y0: y, x1, y1,
        ex0: Math.max(0, x - OVERLAP), ey0: Math.max(0, y - OVERLAP),
        ex1: Math.min(w, x1 + OVERLAP), ey1: Math.min(h, y1 + OVERLAP),
      });
    }
  }
  return tiles;
}

/* Runs one tile through the model. plane: RGBA bytes (rgb mode) or alpha bytes (alpha mode).
 * Returns { data: Float32Array [3, oh, ow], w: ow, h: oh, tensor } — caller disposes tensor. */
async function inferTile(eng, tile, plane, W, alphaMode) {
  const ew = tile.ex1 - tile.ex0;
  const eh = tile.ey1 - tile.ey0;
  const n = ew * eh;
  const inp = new Float32Array(3 * n);
  for (let yy = 0; yy < eh; yy++) {
    let si = (tile.ey0 + yy) * W + tile.ex0;
    let di = yy * ew;
    if (alphaMode) {
      for (let xx = 0; xx < ew; xx++, si++, di++) {
        const a = plane[si] / 255;
        inp[di] = a; inp[n + di] = a; inp[2 * n + di] = a;
      }
    } else {
      for (let xx = 0; xx < ew; xx++, si++, di++) {
        const q = si * 4;
        inp[di] = plane[q] / 255;
        inp[n + di] = plane[q + 1] / 255;
        inp[2 * n + di] = plane[q + 2] / 255;
      }
    }
  }
  const Tensor = ort.Tensor || ort.default?.Tensor;
  const input = new Tensor('float32', inp, [1, 3, eh, ew]);
  const res = await withTimeout(eng.session.run({ [eng.inputName]: input }), TILE_TIMEOUT_MS, 'inference timeout');
  const out = res[eng.outputName];
  const data = out.data;
  const dims = out.dims;
  try { input.dispose?.(); } catch (e) { /* ignore */ }
  if (!dims || dims[2] !== eh * 4 || dims[3] !== ew * 4) {
    try { out.dispose?.(); } catch (e) { /* ignore */ }
    throw new Error('unexpected output size');
  }
  return { data, w: dims[3], h: dims[2], tensor: out };
}

/* ---------- image input ---------- */
async function decodeBitmap(file) {
  if (typeof createImageBitmap === 'function') {
    try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); }
    catch (e) { /* fall through to <img> decode */ }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await new Promise((resolve, reject) => { img.onload = resolve; img.onerror = () => reject(new Error('decode')); });
    // Normalise to a bitmap-like canvas source
    const c = document.createElement('canvas');
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    c.getContext('2d').drawImage(img, 0, 0);
    return c;
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

function releaseCurrent() {
  if (current?.previewUrl) { try { URL.revokeObjectURL(current.previewUrl); } catch (e) { /* ignore */ } }
  current = null;
}
function releaseResult() {
  if (result?.objectUrl) { try { URL.revokeObjectURL(result.objectUrl); } catch (e) { /* ignore */ } }
  result = null;
}

function scaleFits(s) {
  if (!current) return false;
  return current.width * s <= MAX_OUT_SIDE && current.height * s <= MAX_OUT_SIDE && current.width * current.height * s * s <= MAX_OUT_PIXELS;
}

function typeLabelOf(file) {
  const t = (file.type || '').toLowerCase();
  if (t === 'image/png') return 'PNG';
  if (t === 'image/jpeg' || t === 'image/jpg') return 'JPG';
  if (t === 'image/webp') return 'WEBP';
  const m = /\.([a-z0-9]+)$/i.exec(file.name || '');
  return m ? m[1].toUpperCase() : 'IMG';
}

async function acceptFile(file, opts = {}) {
  if (busy) return;
  const name = opts.name || file.name || 'image';
  const type = (file.type || '').toLowerCase();
  if (!file || (type && !ACCEPTED.includes(type))) {
    lastError = { kind: 'unsupported', retryable: false };
    renderError(); setPanel('error'); return;
  }
  if (file.size > MAX_FILE_MB * 1024 * 1024) {
    lastError = { kind: 'decode', retryable: false };
    renderError(); setPanel('error'); return;
  }

  let bitmap = null;
  try {
    bitmap = await decodeBitmap(file);
    const W = bitmap.width || bitmap.naturalWidth;
    const H = bitmap.height || bitmap.naturalHeight;
    if (!W || !H) throw new Error('empty');

    // Hard guard before allocating pixels
    if (W > MAX_OUT_SIDE || H > MAX_OUT_SIDE || (W * 2) * (H * 2) > MAX_OUT_PIXELS) {
      lastError = { kind: 'too_big', vars: { s: 2, w: W * 2, h: H * 2, max: Math.round(MAX_OUT_PIXELS / 1e6) }, retryable: false };
      if (current) releaseCurrent();
      renderError(); setPanel('error'); return;
    }

    const src = document.createElement('canvas');
    src.width = W; src.height = H;
    const sctx = src.getContext('2d', { willReadFrequently: true });
    sctx.drawImage(bitmap, 0, 0, W, H);
    const imageData = sctx.getImageData(0, 0, W, H);

    // Alpha detection
    const px = imageData.data;
    let hasAlpha = false;
    for (let i = 3; i < px.length; i += 4) { if (px[i] !== 255) { hasAlpha = true; break; } }

    let alphaPlane = null;
    let rgbPlane = px;
    if (hasAlpha) {
      const n = W * H;
      alphaPlane = new Uint8Array(n);
      rgbPlane = new Uint8ClampedArray(n * 4);
      for (let i = 0, q = 0; i < n; i++, q += 4) {
        const a = px[q + 3];
        alphaPlane[i] = a;
        const inv = 255 - a;
        rgbPlane[q] = (px[q] * a + 255 * inv) / 255;
        rgbPlane[q + 1] = (px[q + 1] * a + 255 * inv) / 255;
        rgbPlane[q + 2] = (px[q + 2] * a + 255 * inv) / 255;
        rgbPlane[q + 3] = 255;
      }
    }

    const prevUrl = await new Promise((resolve) => {
      src.toBlob((blob) => resolve(blob ? URL.createObjectURL(blob) : ''), 'image/png');
    });

    if (current) releaseCurrent();
    releaseResult();
    current = {
      name, typeLabel: typeLabelOf(file), bytes: file.size,
      width: W, height: H, hasAlpha, previewUrl: prevUrl,
      imageData, alphaPlane, rgbPlane,
    };
    try { bitmap.close?.(); } catch (e) { /* ignore */ }

    // Default scale: 4x when it fits, otherwise 2x
    scale = scaleFits(4) ? 4 : 2;
    lastError = null;
    renderReady();
    setPanel('ready');
  } catch (e) {
    if (bitmap) { try { bitmap.close?.(); } catch (err) { /* ignore */ } }
    lastError = { kind: 'decode', retryable: false };
    renderError(); setPanel('error');
  }
}

function loadSample() {
  if (busy) return;
  fetch(SAMPLE_URL, { cache: 'force-cache' })
    .then((r) => { if (!r.ok) throw new Error('sample'); return r.blob(); })
    .then((blob) => acceptFile(new File([blob], 'upscale-sample.jpg', { type: 'image/jpeg' }), { name: 'upscale-sample.jpg' }))
    .catch(() => { lastError = { kind: 'decode', retryable: false }; renderError(); setPanel('error'); });
}

/* ---------- ready panel ---------- */
function renderReady() {
  if (!current) return;
  const c = current;
  if (els.readyThumb) { els.readyThumb.src = c.previewUrl; els.readyThumb.alt = c.name; }
  if (els.readyName) els.readyName.textContent = c.name;
  if (els.readyInfo) els.readyInfo.textContent = T('ready.fileinfo', { w: c.width, h: c.height, fmt: c.typeLabel, size: fmtBytes(c.bytes) });
  if (els.readyAlpha) els.readyAlpha.hidden = !c.hasAlpha;
  const fits2 = scaleFits(2), fits4 = scaleFits(4);
  [els.seg2, els.seg4].forEach((b) => b && b.classList.remove('is-off'));
  if (els.seg2) { els.seg2.disabled = !fits2; els.seg2.setAttribute('aria-pressed', String(scale === 2)); }
  if (els.seg4) { els.seg4.disabled = !fits4; els.seg4.setAttribute('aria-pressed', String(scale === 4)); }
  const outW = c.width * scale, outH = c.height * scale;
  if (els.outPreview) els.outPreview.textContent = T('ready.output', { w: outW, h: outH });
  if (els.btnGoLabel) els.btnGoLabel.textContent = T('ready.go', { s: scale });
  if (els.procThumb) { els.procThumb.src = c.previewUrl; els.procThumb.alt = c.name; }
  if (els.procFile) els.procFile.textContent = c.name;
}

function setScale(s) {
  if (!current) return;
  if (s === 4 && !scaleFits(4)) return;
  if (s === 2 && !scaleFits(2)) return;
  scale = s;
  renderReady();
}

/* ---------- processing UI ---------- */
function setStep(name, state, meta) {
  const step = name === 'model' ? els.stepModel : name === 'engine' ? els.stepEngine : els.stepUp;
  if (!step) return;
  step.dataset.state = state || 'pending';
  const icon = step.querySelector('.step-icon');
  if (icon) {
    if (state === 'done') icon.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
    else if (state === 'active') icon.innerHTML = '<svg class="spin" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 3a9 9 0 1 0 9 9"/></svg>';
    else icon.innerHTML = '<span style="width:8px;height:8px;border-radius:50%;background:currentColor;display:block;opacity:.5"></span>';
  }
  const metaEl = name === 'model' ? els.stepModelMeta : name === 'engine' ? els.stepEngineMeta : els.stepUpMeta;
  if (metaEl) metaEl.textContent = meta || '';
}
function resetSteps() {
  setStep('model', 'pending', '');
  setStep('engine', 'pending', '');
  setStep('up', 'pending', '');
  if (els.modelFill) { els.modelFill.classList.remove('indeterminate'); els.modelFill.style.width = '0%'; }
  if (els.upFill) { els.upFill.classList.remove('indeterminate'); els.upFill.style.width = '0%'; }
}

/* ---------- upscale pipeline ---------- */
async function startUpscale() {
  if (!current || busy) return;
  const token = ++runToken;
  busy = true;
  const c = current;
  const W = c.width, H = c.height;
  const targetScale = scale;
  const outW = W * targetScale, outH = H * targetScale;
  const tiles = makeTiles(W, H);
  const passes = c.hasAlpha ? 2 : 1;
  const total = tiles.length * passes;
  let done = 0;
  let timer = null;
  const t0 = performance.now();

  releaseResult();
  showProcessing();
  resetSteps();
  if (els.procFile) els.procFile.textContent = c.name;
  if (els.procThumb) { els.procThumb.src = c.previewUrl; els.procThumb.alt = c.name; }
  if (els.procTitle) els.procTitle.textContent = T('proc.title');

  if (els.btnCancel) els.btnCancel.disabled = false;
  let updateUpMeta = () => {};
  const tick = () => { if (els.stepUpMeta && panelState === 'processing') updateUpMeta(); };
  timer = setInterval(tick, 300);

  try {
    // 1 + 2. Model + engine
    let eng = engine;
    if (!eng) {
      setStep('model', 'active', '');
      if (els.modelFill) els.modelFill.classList.add('indeterminate');
      engineState = 'loading'; updateEngineLine();
      eng = await ensureEngine({
      modelStart: (file) => {
        if (token !== runToken) return;
        setStep('model', 'active', file.label);
        if (els.modelFill) els.modelFill.classList.add('indeterminate');
      },
      modelProgress: (rec, tot, cached, file) => {
        if (token !== runToken) return;
        if (cached) {
          if (els.modelFill) { els.modelFill.classList.remove('indeterminate'); els.modelFill.style.width = '100%'; }
          setStep('model', 'done', T('proc.model_meta', { mb: file.meta }));
          return;
        }
        const pct = Math.max(0, Math.min(100, Math.round((rec / Math.max(1, tot)) * 100)));
        if (els.modelFill) { els.modelFill.classList.remove('indeterminate'); els.modelFill.style.width = pct + '%'; }
        setStep('model', 'active', `${(rec / 1048576).toFixed(1)} / ${(tot / 1048576).toFixed(1)} MB · ${pct}%`);
      },
      modelDone: (file) => {
        if (token !== runToken) return;
        if (els.modelFill) { els.modelFill.classList.remove('indeterminate'); els.modelFill.style.width = '100%'; }
        setStep('model', 'done', T('proc.model_meta', { mb: file.meta }));
      },
      engineStart: (b) => {
        if (token !== runToken) return;
        setStep('engine', 'active', b === 'webgpu' ? 'WebGPU…' : 'WebAssembly…');
      },
      });
    } else if (els.modelFill) {
      els.modelFill.classList.remove('indeterminate'); els.modelFill.style.width = '100%';
    }
    if (token !== runToken) throw new DOMException('Aborted', 'AbortError');
    setStep('model', 'done', T('proc.model_meta', { mb: eng.file.meta }));
    setStep('engine', 'done', eng.backend === 'webgpu' ? T('step.engine_meta_gpu') : T('step.engine_meta_wasm'));

    // 3. Tile inference
    setStep('up', 'active', T('proc.tile', { done: 0, total }));
    const dest = document.createElement('canvas');
    dest.width = outW; dest.height = outH;
    const dctx = dest.getContext('2d');
    if (!dctx) throw new Error('canvas-2d');
    const f = targetScale / 4; // 1 for 4x, 0.5 for 2x

    updateUpMeta = () => {
      if (!els.stepUpMeta) return;
      els.stepUpMeta.textContent = `${T('proc.tile', { done, total })} · ${fmtSec(performance.now() - t0)}s`;
    };

    for (let ti = 0; ti < tiles.length; ti++) {
      const tile = tiles[ti];
      if (token !== runToken) throw new DOMException('Aborted', 'AbortError');

      const rgbOut = await inferTile(eng, tile, c.rgbPlane, W, false);
      let alphaOut = null;
      if (c.hasAlpha) alphaOut = await inferTile(eng, tile, c.alphaPlane, W, true);

      if (token !== runToken) {
        try { rgbOut.tensor.dispose?.(); } catch (e) { /* ignore */ }
        try { alphaOut?.tensor.dispose?.(); } catch (e) { /* ignore */ }
        throw new DOMException('Aborted', 'AbortError');
      }

      const coreW4 = (tile.x1 - tile.x0) * 4;
      const coreH4 = (tile.y1 - tile.y0) * 4;
      const ox = (tile.x0 - tile.ex0) * 4;
      const oy = (tile.y0 - tile.ey0) * 4;
      const tw = rgbOut.w;
      const th = rgbOut.h;
      const rdata = rgbOut.data;
      const planeSize = tw * th;
      const adata = alphaOut ? alphaOut.data : null;

      const img = new ImageData(coreW4, coreH4);
      const d = img.data;
      let di = 0;
      for (let yy = 0; yy < coreH4; yy++) {
        const rowBase = (yy + oy) * tw + ox;
        for (let xx = 0; xx < coreW4; xx++) {
          const si = rowBase + xx;
          let r = clamp01(rdata[si]);
          let g = clamp01(rdata[planeSize + si]);
          let b = clamp01(rdata[2 * planeSize + si]);
          let a = 1;
          if (adata) {
            a = clamp01(adata[si]);
            // r,g,b were inferred composited on white — un-premultiply
            if (a > 0.02) {
              const inv = 1 - a;
              r = clamp01((r - inv) / a);
              g = clamp01((g - inv) / a);
              b = clamp01((b - inv) / a);
            }
          }
          d[di] = to8(r); d[di + 1] = to8(g); d[di + 2] = to8(b); d[di + 3] = to8(a);
          di += 4;
        }
      }

      try { rgbOut.tensor.dispose?.(); } catch (e) { /* ignore */ }
      try { alphaOut?.tensor.dispose?.(); } catch (e) { /* ignore */ }

      if (f === 1) {
        dctx.putImageData(img, tile.x0 * 4, tile.y0 * 4);
      } else {
        const tmp = document.createElement('canvas');
        tmp.width = coreW4; tmp.height = coreH4;
        tmp.getContext('2d').putImageData(img, 0, 0);
        dctx.imageSmoothingEnabled = true;
        dctx.imageSmoothingQuality = 'high';
        dctx.drawImage(tmp, 0, 0, coreW4, coreH4, tile.x0 * targetScale, tile.y0 * targetScale, coreW4 * f, coreH4 * f);
      }

      done += passes;
      if (els.upFill) els.upFill.style.width = Math.round((done / total) * 100) + '%';
      updateUpMeta();
      // Let the UI paint between tiles
      await sleep(0);
    }

    if (token !== runToken) throw new DOMException('Aborted', 'AbortError');
    const ms = performance.now() - t0;
    clearInterval(timer); timer = null;

    // Build preview URL for the result
    const objectUrl = await new Promise((resolve) => dest.toBlob((blob) => resolve(blob ? URL.createObjectURL(blob) : ''), 'image/png'));
    result = {
      canvas: dest, width: outW, height: outH, scale: targetScale,
      sourceW: W, sourceH: H, ms, tiles: tiles.length,
      backend: eng.backend, objectUrl, hasAlpha: c.hasAlpha,
    };
    busy = false;
    setPanel('result');
    renderResult();
    requestAnimationFrame(layoutCompare);
  } catch (err) {
    if (timer) { clearInterval(timer); timer = null; }
    busy = false;
    if (err && (err.name === 'AbortError' || err.message === 'AbortError')) {
      releaseResult();
      if (current) { renderReady(); setPanel('ready'); }
      toast(T('err.cancelled'));
      return;
    }
    lastError = { kind: 'run', retryable: true, detail: err && err.message ? String(err.message) : '' };
    renderError();
    setPanel('error');
    // If the WebGPU run failed mid-way, drop the engine so the retry recreates it on WASM.
    if (engine && engine.backend === 'webgpu') {
      forceWasm = true;
      try { await engine.session.release?.(); } catch (e) { /* ignore */ }
      engine = null;
      engineState = 'idle'; updateEngineLine();
    }
  }
}

function showProcessing() {
  if (els.procTitle) els.procTitle.textContent = T('proc.title');
  if (els.btnCancel) els.btnCancel.disabled = false;
  if (els.upFill) els.upFill.style.width = '0%';
  setPanel('processing');
}

/* ---------- result panel ---------- */
let cmpSplit = 50;
function setSplit(v) {
  cmpSplit = Math.max(0, Math.min(100, v));
  if (els.cmpRange) els.cmpRange.value = String(Math.round(cmpSplit));
  if (els.cmpAfterWrap) els.cmpAfterWrap.style.clipPath = `inset(0 0 0 ${cmpSplit}%)`;
  if (els.cmpDivider) els.cmpDivider.style.left = cmpSplit + '%';
  if (els.cmpHandle) els.cmpHandle.style.left = cmpSplit + '%';
}

function layoutCompare() {
  if (!result || !els.compare || !els.compareInner) return;
  const maxW = Math.min(860, els.compare.parentElement ? els.compare.parentElement.clientWidth : 860);
  const maxH = Math.max(220, Math.round(window.innerHeight * 0.62));
  const ratio = result.width / result.height;
  let w = maxW, h = w / ratio;
  if (h > maxH) { h = maxH; w = h * ratio; }
  w = Math.max(120, Math.round(w)); h = Math.max(80, Math.round(h));
  els.compareInner.style.width = w + 'px';
  els.compareInner.style.height = h + 'px';
}

function renderResult() {
  if (!result) return;
  const r = result;
  layoutCompare();
  const be = r.backend === 'webgpu' ? 'WebGPU' : 'WASM (CPU)';
  if (els.resultMeta) els.resultMeta.textContent = T('result.meta', { sw: r.sourceW, sh: r.sourceH, dw: r.width, dh: r.height, s: r.scale, backend: be, t: fmtSec(r.ms) });
  if (els.cmpBefore) { els.cmpBefore.src = current.previewUrl; els.cmpBefore.alt = T('cmp.before'); }
  if (els.cmpAfter) { els.cmpAfter.src = r.objectUrl; els.cmpAfter.alt = T('cmp.after', { s: r.scale }); }
  if (els.cmpAfterTag) els.cmpAfterTag.textContent = T('cmp.after', { s: r.scale });
  if (els.cmpRange) els.cmpRange.setAttribute('aria-label', T('cmp.aria'));
  if (els.resultStats) {
    els.resultStats.innerHTML = '';
    const add = (label, value) => {
      const s = document.createElement('span');
      const b = document.createElement('b');
      b.textContent = value;
      s.appendChild(document.createTextNode(label + ': '));
      s.appendChild(b);
      els.resultStats.appendChild(s);
    };
    add(T('result.stat.source'), `${r.sourceW}×${r.sourceH}`);
    add(T('result.stat.output'), `${r.width}×${r.height}`);
    add(T('result.stat.engine'), be);
    add(T('result.stat.time'), fmtSec(r.ms) + 's');
    add(T('result.stat.tiles'), String(r.tiles));
  }
  updateDownloadLabel();
  setSplit(50);
}

function updateDownloadLabel() {
  const fmt = els.formatSel ? els.formatSel.value : 'png';
  const label = fmt === 'png' ? 'PNG' : fmt === 'jpeg' ? 'JPG' : 'WEBP';
  if (els.btnDownloadLabel) els.btnDownloadLabel.textContent = T('export.download', { fmt: label });
  if (els.qualityWrap) els.qualityWrap.hidden = fmt === 'png';
  if (els.qualityVal && els.qualityRange) els.qualityVal.textContent = els.qualityRange.value + '%';
}

function baseName() {
  let n = (current && current.name) || 'image';
  return n.replace(/\.[^.]+$/, '').replace(/[^\w\-]+/g, '_').slice(0, 60) || 'image';
}

async function downloadResult() {
  if (!result) return;
  const fmt = els.formatSel ? els.formatSel.value : 'png';
  const q = els.qualityRange ? Math.max(0.5, Math.min(1, Number(els.qualityRange.value) / 100)) : 0.92;
  const mime = fmt === 'png' ? 'image/png' : fmt === 'jpeg' ? 'image/jpeg' : 'image/webp';
  const ext = fmt === 'png' ? 'png' : fmt === 'jpeg' ? 'jpg' : 'webp';

  let source = result.canvas;
  if (fmt === 'jpeg') {
    // flatten transparency on white
    const flat = document.createElement('canvas');
    flat.width = result.width; flat.height = result.height;
    const fx = flat.getContext('2d');
    fx.fillStyle = '#ffffff';
    fx.fillRect(0, 0, result.width, result.height);
    fx.drawImage(result.canvas, 0, 0);
    source = flat;
  }

  const blob = await new Promise((resolve) => source.toBlob(resolve, mime, fmt === 'png' ? undefined : q));
  if (!blob) { toast(T('err.run')); return; }
  const fname = `${baseName()}-${result.scale}x.${ext}`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fname;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  if (els.btnDownload) els.btnDownload.dataset.lastDownload = fname;
  toast(T('toast.saved', { name: fname }));
}

/* ---------- error panel ---------- */
function renderError() {
  if (!lastError) return;
  let msg = '';
  const v = lastError.vars || {};
  switch (lastError.kind) {
    case 'unsupported': msg = T('err.unsupported'); break;
    case 'decode': msg = T('err.decode'); break;
    case 'too_big': msg = T('err.too_big', v); break;
    case 'dim': msg = T('err.dim', v); break;
    case 'engine': msg = T('engine.error', { msg: lastError.detail || '' }); break;
    default: msg = T('err.run'); break;
  }
  if (els.errorTitle) els.errorTitle.textContent = (lastError.kind === 'run' || lastError.kind === 'engine') ? T('err.title') : T('err.placeholder_title');
  if (els.errorMsg) els.errorMsg.textContent = msg;
  if (els.btnRetry) els.btnRetry.hidden = !(lastError.retryable && current);
}

/* ---------- events ---------- */
function bind() {
  if (els.btnChoose) els.btnChoose.addEventListener('click', (e) => { e.stopPropagation(); els.fileInput.click(); });
  if (els.btnPaste) els.btnPaste.addEventListener('click', async (e) => {
    e.stopPropagation();
    try {
      if (navigator.clipboard && navigator.clipboard.read) {
        const items = await navigator.clipboard.read();
        for (const it of items) {
          const type = it.types.find((t) => t.startsWith('image/'));
          if (type) {
            const blob = await it.getType(type);
            const ext = type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'jpg';
            acceptFile(new File([blob], `pasted-image.${ext}`, { type }));
            return;
          }
        }
      }
      toast(T('dz.hint'));
    } catch (err) {
      toast(T('dz.hint'));
    }
  });
  if (els.btnSample) els.btnSample.addEventListener('click', (e) => { e.stopPropagation(); loadSample(); });
  if (els.dropzone) {
    els.dropzone.addEventListener('click', () => els.fileInput.click());
    els.dropzone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); els.fileInput.click(); }
    });
  }
  if (els.fileInput) els.fileInput.addEventListener('change', () => {
    const f = els.fileInput.files && els.fileInput.files[0];
    if (f) acceptFile(f);
    els.fileInput.value = '';
  });

  // Drag & drop (whole window)
  let dragDepth = 0;
  window.addEventListener('dragenter', (e) => {
    if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes('Files')) return;
    e.preventDefault(); dragDepth++; document.body.classList.add('dragging');
    els.dropzone?.classList.add('dragover');
  });
  window.addEventListener('dragover', (e) => {
    if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes('Files')) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  });
  window.addEventListener('dragleave', (e) => {
    if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes('Files')) return;
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) { document.body.classList.remove('dragging'); els.dropzone?.classList.remove('dragover'); }
  });
  window.addEventListener('drop', (e) => {
    if (!e.dataTransfer) return;
    e.preventDefault();
    dragDepth = 0; document.body.classList.remove('dragging'); els.dropzone?.classList.remove('dragover');
    const files = Array.from(e.dataTransfer.files || []);
    if (files.length) acceptFile(files[0]);
  });

  // Paste
  document.addEventListener('paste', (e) => {
    const items = Array.from((e.clipboardData && e.clipboardData.items) || []);
    for (const it of items) {
      if (it.type && it.type.startsWith('image/')) {
        const f = it.getAsFile();
        if (f) {
          e.preventDefault();
          const ext = it.type === 'image/png' ? 'png' : it.type === 'image/webp' ? 'webp' : 'jpg';
          acceptFile(new File([f], `pasted-image.${ext}`, { type: it.type }), { name: `pasted-image.${ext}` });
          return;
        }
      }
    }
  });

  // Scale toggle
  if (els.seg2) els.seg2.addEventListener('click', () => setScale(2));
  if (els.seg4) els.seg4.addEventListener('click', () => setScale(4));
  if (els.btnGo) els.btnGo.addEventListener('click', () => startUpscale());
  if (els.btnOther) els.btnOther.addEventListener('click', () => { releaseCurrent(); setPanel('idle'); });
  if (els.btnCancel) els.btnCancel.addEventListener('click', () => { runToken++; busy = false; });

  // Comparison slider
  if (els.cmpRange) els.cmpRange.addEventListener('input', () => setSplit(Number(els.cmpRange.value)));

  // Export
  if (els.formatSel) els.formatSel.addEventListener('change', updateDownloadLabel);
  if (els.qualityRange) els.qualityRange.addEventListener('input', updateDownloadLabel);
  if (els.btnDownload) els.btnDownload.addEventListener('click', downloadResult);
  if (els.btnNew) els.btnNew.addEventListener('click', () => {
    releaseResult(); releaseCurrent(); setPanel('idle');
  });

  // Error actions
  if (els.btnRetry) els.btnRetry.addEventListener('click', () => { if (current) startUpscale(); });
  if (els.btnErrorNew) els.btnErrorNew.addEventListener('click', () => { releaseResult(); releaseCurrent(); setPanel('idle'); });

  window.addEventListener('resize', () => { if (panelState === 'result') layoutCompare(); });

  // Mobile nav
  if (els.navToggle) els.navToggle.addEventListener('click', () => {
    const open = els.siteNav.classList.toggle('open');
    els.navToggle.setAttribute('aria-expanded', String(open));
  });

  // Language switch → refresh dynamic strings
  document.addEventListener('ul:lang', () => {
    updateEngineLine();
    if (panelState === 'ready') renderReady();
    if (panelState === 'result') renderResult();
    if (panelState === 'error') renderError();
    if (panelState === 'processing' && els.procTitle) els.procTitle.textContent = T('proc.title');
  });
}

function init() {
  bind();
  updateEngineLine();
  setPanel('idle');
  setSplit(50);
  if (els.qualityRange && els.qualityVal) els.qualityVal.textContent = els.qualityRange.value + '%';
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
