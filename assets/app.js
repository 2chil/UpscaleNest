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
const BATCH_LIMIT = 30;

/* ---------- UpscaleNest Pro (Gumroad lifetime license) ---------- */
const GUMROAD_PRODUCT_URL = 'https://2chil.gumroad.com/l/upscalenest-pro';
const GUMROAD_PRODUCT_ID = 'C2Bprmh5yYSJVETXZYFC9g==';
const GUMROAD_VERIFY_URL = 'https://api.gumroad.com/v2/licenses/verify';
const PRO_STORAGE_KEY = 'upscalenest_pro_license';
const PRO_RECHECK_MS = 7 * 24 * 3600 * 1000;

function track(name, params) {
  try {
    if (typeof window.gtag === 'function') window.gtag('event', name, params || {});
  } catch (e) { /* analytics must never break the tool */ }
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* ---------- local ZIP writer (Store/Deflate, no dependencies) ---------- */
let CRC_TABLE = null;
function crcTable() {
  if (CRC_TABLE) return CRC_TABLE;
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    table[n] = c >>> 0;
  }
  CRC_TABLE = table;
  return table;
}
function crc32(bytes) {
  const table = crcTable();
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < bytes.length; i++) crc = (crc >>> 8) ^ table[(crc ^ bytes[i]) & 0xFF];
  return (crc ^ 0xFFFFFFFF) >>> 0;
}
function dosDateTime(d) {
  const time = ((d.getHours() & 31) << 11) | ((d.getMinutes() & 63) << 5) | ((Math.floor(d.getSeconds() / 2)) & 31);
  const date = (((d.getFullYear() - 1980) & 127) << 9) | (((d.getMonth() + 1) & 15) << 5) | (d.getDate() & 31);
  return { time, date };
}
async function deflateRaw(bytes) {
  if (typeof CompressionStream === 'undefined' || typeof Response === 'undefined') return null;
  try {
    const stream = new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  } catch (e) { return null; }
}
async function buildZip(entries) {
  const encoder = new TextEncoder();
  const stamp = dosDateTime(new Date());
  const parts = [];
  const central = [];
  let offset = 0;
  for (let i = 0; i < entries.length; i++) {
    const nameBytes = encoder.encode(entries[i].name);
    const raw = entries[i].data;
    const crc = crc32(raw);
    let method = 0;
    let payload = raw;
    if (raw.length > 512) {
      const deflated = await deflateRaw(raw);
      if (deflated && deflated.length < raw.length) { method = 8; payload = deflated; }
    }
    const local = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, method, true);
    lv.setUint16(10, stamp.time, true);
    lv.setUint16(12, stamp.date, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, payload.length, true);
    lv.setUint32(22, raw.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    local.set(nameBytes, 30);
    parts.push(local, payload);

    const cd = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(cd.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, method, true);
    cv.setUint16(12, stamp.time, true);
    cv.setUint16(14, stamp.date, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, payload.length, true);
    cv.setUint32(24, raw.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    cd.set(nameBytes, 46);
    central.push(cd);
    offset += local.length + payload.length;
  }
  let centralSize = 0;
  for (let j = 0; j < central.length; j++) centralSize += central[j].length;
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);
  const total = offset + centralSize + eocd.length;
  const out = new Uint8Array(total);
  let pos = 0;
  for (let p = 0; p < parts.length; p++) { out.set(parts[p], pos); pos += parts[p].length; }
  for (let q = 0; q < central.length; q++) { out.set(central[q], pos); pos += central[q].length; }
  out.set(eocd, pos);
  return out;
}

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
  // Pro / tabs / batch / modal
  tabSingle: $('tabSingle'), tabBatch: $('tabBatch'), paneSingle: $('paneSingle'), paneBatch: $('paneBatch'),
  batchProPill: $('batchProPill'), batchLocked: $('batchLocked'), batchApp: $('batchApp'),
  batchDrop: $('batchDrop'), batchInput: $('batchInput'), btnBatchChoose: $('btnBatchChoose'), btnBatchClear: $('btnBatchClear'),
  batchSize: $('batchSize'), batchCustom: $('batchCustom'), batchLong: $('batchLong'),
  batchFormat: $('batchFormat'), batchQuality: $('batchQuality'), batchQualityVal: $('batchQualityVal'), batchQualityWrap: $('batchQualityWrap'),
  btnBatchGo: $('btnBatchGo'), btnBatchCancel: $('btnBatchCancel'),
  batchProgress: $('batchProgress'), batchFill: $('batchFill'), batchProgressText: $('batchProgressText'), btnBatchZip: $('btnBatchZip'),
  batchList: $('batchList'),
  proModal: $('proModal'), btnProClose: $('btnProClose'), licenseKeyInput: $('licenseKeyInput'), btnActivate: $('btnActivate'),
  licenseStatus: $('licenseStatus'), modalActivate: $('modalActivate'), modalActive: $('modalActive'), modalActiveKey: $('modalActiveKey'),
  btnDeactivate: $('btnDeactivate'), proState: $('proState'), proStateText: $('proStateText'), proActivateBtn: $('proActivateBtn'),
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
let mode = 'single';       // 'single' | 'batch'
let pro = { active: false, key: '', email: '', activatedAt: 0, checkedAt: 0 };
let revalidatedThisLoad = false;
const batch = { items: [], running: false, abort: false, runId: 0, seq: 0, finished: false, fmt: 'png', sizeMode: '4' };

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

async function analyzeSource(bitmap) {
  const W = bitmap.width || bitmap.naturalWidth;
  const H = bitmap.height || bitmap.naturalHeight;
  if (!W || !H) throw new Error('empty');

  // Hard guard before allocating pixels
  if (W > MAX_OUT_SIDE || H > MAX_OUT_SIDE || (W * 2) * (H * 2) > MAX_OUT_PIXELS) {
    const err = new Error('too_big');
    err.kind = 'too_big';
    err.vars = { s: 2, w: W * 2, h: H * 2, max: Math.round(MAX_OUT_PIXELS / 1e6) };
    throw err;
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
  return { width: W, height: H, hasAlpha, imageData, alphaPlane, rgbPlane, srcCanvas: src };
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
    const info = await analyzeSource(bitmap);

    const prevUrl = await new Promise((resolve) => {
      info.srcCanvas.toBlob((blob) => resolve(blob ? URL.createObjectURL(blob) : ''), 'image/png');
    });

    if (current) releaseCurrent();
    releaseResult();
    current = {
      name, typeLabel: typeLabelOf(file), bytes: file.size,
      width: info.width, height: info.height, hasAlpha: info.hasAlpha, previewUrl: prevUrl,
      imageData: info.imageData, alphaPlane: info.alphaPlane, rgbPlane: info.rgbPlane,
    };
    try { bitmap.close?.(); } catch (e) { /* ignore */ }

    // Default scale: 4x when it fits, otherwise 2x
    scale = scaleFits(4) ? 4 : 2;
    lastError = null;
    renderReady();
    setPanel('ready');
  } catch (e) {
    if (bitmap) { try { bitmap.close?.(); } catch (err) { /* ignore */ } }
    if (e && e.kind === 'too_big') lastError = { kind: 'too_big', vars: e.vars, retryable: false };
    else lastError = { kind: 'decode', retryable: false };
    if (current) releaseCurrent();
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
/* Core tiled Real-ESRGAN pass. Engine must already be loaded in `engine`.
 * src: { width, height, hasAlpha, alphaPlane, rgbPlane }
 * opts: { shouldAbort?: () => boolean, onProgress?: (done, total, ms) => void } */
async function upscalePixels(src, targetScale, opts = {}) {
  const eng = engine;
  if (!eng) throw new Error('engine');
  const W = src.width, H = src.height;
  const outW = W * targetScale, outH = H * targetScale;
  const tiles = makeTiles(W, H);
  const passes = src.hasAlpha ? 2 : 1;
  const total = tiles.length * passes;
  let done = 0;
  const t0 = performance.now();
  const shouldAbort = opts.shouldAbort || (() => false);
  const dest = document.createElement('canvas');
  dest.width = outW; dest.height = outH;
  const dctx = dest.getContext('2d');
  if (!dctx) throw new Error('canvas-2d');
  const f = targetScale / 4; // 1 for 4x, 0.5 for 2x

  for (let ti = 0; ti < tiles.length; ti++) {
    const tile = tiles[ti];
    if (shouldAbort()) throw new DOMException('Aborted', 'AbortError');

    const rgbOut = await inferTile(eng, tile, src.rgbPlane, W, false);
    let alphaOut = null;
    if (src.hasAlpha) alphaOut = await inferTile(eng, tile, src.alphaPlane, W, true);

    if (shouldAbort()) {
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
    if (opts.onProgress) opts.onProgress(done, total, performance.now() - t0);
    // Let the UI paint between tiles
    await sleep(0);
  }

  return { canvas: dest, width: outW, height: outH, tiles: tiles.length, ms: performance.now() - t0, backend: eng.backend };
}

/* High-quality downscale of the 4x/2x result to a target long side (Pro custom size preset). */
function resampleCanvas(canvas, targetLong) {
  const maxSide = Math.max(canvas.width, canvas.height);
  const factor = targetLong / maxSide;
  if (Math.abs(factor - 1) < 1e-6) return { canvas, width: canvas.width, height: canvas.height };
  const w = Math.max(1, Math.round(canvas.width * factor));
  const h = Math.max(1, Math.round(canvas.height * factor));
  const out = document.createElement('canvas');
  out.width = w; out.height = h;
  const ctx = out.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(canvas, 0, 0, w, h);
  return { canvas: out, width: w, height: h };
}

async function encodeCanvas(canvas, fmt, q) {
  const mime = fmt === 'png' ? 'image/png' : fmt === 'jpeg' ? 'image/jpeg' : 'image/webp';
  let source = canvas;
  if (fmt === 'jpeg') {
    // flatten transparency on white
    const flat = document.createElement('canvas');
    flat.width = canvas.width; flat.height = canvas.height;
    const fx = flat.getContext('2d');
    fx.fillStyle = '#ffffff';
    fx.fillRect(0, 0, canvas.width, canvas.height);
    fx.drawImage(canvas, 0, 0);
    source = flat;
  }
  return await new Promise((resolve) => source.toBlob(resolve, mime, fmt === 'png' ? undefined : q));
}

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
  let updateUpMeta = () => {};
  const t0 = performance.now();

  releaseResult();
  showProcessing();
  resetSteps();
  if (els.procFile) els.procFile.textContent = c.name;
  if (els.procThumb) { els.procThumb.src = c.previewUrl; els.procThumb.alt = c.name; }
  if (els.procTitle) els.procTitle.textContent = T('proc.title');

  if (els.btnCancel) els.btnCancel.disabled = false;
  track('upscale_start', { scale: targetScale, mode: 'single' });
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
    updateUpMeta = () => {
      if (!els.stepUpMeta) return;
      els.stepUpMeta.textContent = `${T('proc.tile', { done, total })} · ${fmtSec(performance.now() - t0)}s`;
    };

    const up = await upscalePixels(c, targetScale, {
      shouldAbort: () => token !== runToken,
      onProgress: (d, t, ms) => {
        if (token !== runToken) return;
        done = d;
        if (els.upFill) els.upFill.style.width = Math.round((done / total) * 100) + '%';
        if (els.stepUpMeta) els.stepUpMeta.textContent = `${T('proc.tile', { done, total })} · ${fmtSec(ms)}s`;
      },
    });

    if (token !== runToken) throw new DOMException('Aborted', 'AbortError');
    clearInterval(timer); timer = null;

    // Build preview URL for the result
    const objectUrl = await new Promise((resolve) => up.canvas.toBlob((blob) => resolve(blob ? URL.createObjectURL(blob) : ''), 'image/png'));
    result = {
      canvas: up.canvas, width: outW, height: outH, scale: targetScale,
      sourceW: W, sourceH: H, ms: up.ms, tiles: up.tiles,
      backend: eng.backend, objectUrl, hasAlpha: c.hasAlpha,
    };
    busy = false;
    setPanel('result');
    renderResult();
    requestAnimationFrame(layoutCompare);
    track('upscale_complete', {
      scale: targetScale, backend: eng.backend, source_width: W, source_height: H,
      width: outW, height: outH, seconds: Number((up.ms / 1000).toFixed(1)), tiles: up.tiles,
      mode: 'single', pro: !!pro.active,
    });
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

  const blob = await encodeCanvas(result.canvas, fmt, q);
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
  track('download_image', { format: fmt, width: result.width, height: result.height, scale: result.scale, pro: false });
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

/* ==========================================================
   UpscaleNest Pro: license (Gumroad), tabs, batch upscale + ZIP
   ========================================================== */

/* ---------- Pro license (Gumroad) ---------- */
function maskKey(key) {
  const k = String(key || '');
  if (k.length <= 8) return '••••';
  return `${k.slice(0, 4)}…${k.slice(-4)}`;
}

function readStoredLicense() {
  try {
    const raw = localStorage.getItem(PRO_STORAGE_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    if (d && typeof d.key === 'string' && d.key && d.productId === GUMROAD_PRODUCT_ID) return d;
  } catch (e) { /* corrupt or blocked storage */ }
  return null;
}

function persistLicense() {
  try {
    localStorage.setItem(PRO_STORAGE_KEY, JSON.stringify({
      key: pro.key, productId: GUMROAD_PRODUCT_ID, email: pro.email || '',
      activatedAt: pro.activatedAt, checkedAt: pro.checkedAt,
    }));
  } catch (e) { /* private mode — Pro stays active for this tab only */ }
}

async function verifyLicenseWithGumroad(key) {
  const body = new URLSearchParams();
  body.set('product_id', GUMROAD_PRODUCT_ID);
  body.set('license_key', key);
  body.set('increment_uses_count', 'false');
  const res = await fetch(GUMROAD_VERIFY_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });
  let data = null;
  try { data = await res.json(); } catch (e) { data = null; }
  return { status: res.status, data };
}

function licensePurchaseProblem(p) {
  if (!p) return null;
  if (p.refunded) return 'This license was refunded and is no longer active.';
  if (p.chargebacked) return 'This license was charged back and is no longer active.';
  if (p.disputed) return 'This license is under a payment dispute and is not active.';
  if (p.product_id && p.product_id !== GUMROAD_PRODUCT_ID) return 'This key belongs to a different product.';
  return null;
}

function setLicenseStatus(message, kind) {
  if (!els.licenseStatus) return;
  els.licenseStatus.textContent = message || '';
  els.licenseStatus.className = 'license-status' + (kind ? ' is-' + kind : '');
}

function applyProState() {
  const on = !!pro.active;
  document.body.classList.toggle('pro-active', on);
  if (els.batchLocked) els.batchLocked.hidden = on;
  if (els.batchApp) els.batchApp.hidden = !on;
  if (els.batchProPill) {
    els.batchProPill.textContent = on ? T('batch.unlocked') : 'Pro';
    els.batchProPill.classList.toggle('is-unlocked', on);
  }
  if (els.proState) els.proState.classList.toggle('is-active', on);
  if (els.proStateText) {
    els.proStateText.textContent = on ? T('pro.state_active', { key: maskKey(pro.key) }) : T('pro.state_inactive');
  }
  if (els.proActivateBtn) els.proActivateBtn.textContent = on ? T('pro.manage') : T('pro.activate_btn');
  if (els.modalActivate) els.modalActivate.hidden = on;
  if (els.modalActive) els.modalActive.hidden = !on;
  if (els.modalActiveKey) {
    els.modalActiveKey.textContent = on
      ? `License: ${maskKey(pro.key)}${pro.email ? ' · ' + pro.email : ''}${pro.activatedAt ? ' · activated ' + new Date(pro.activatedAt).toLocaleDateString() : ''}`
      : '';
  }
  updateBatchUI();
  renderBatchList();
}

async function activateLicense(rawKey) {
  const key = String(rawKey || '').trim();
  if (!key) { setLicenseStatus('Paste your Gumroad license key first.', 'error'); return; }
  if (key.length < 8) { setLicenseStatus('That doesn’t look like a Gumroad license key. Paste the full key from your receipt.', 'error'); return; }
  setLicenseStatus('Verifying your license with Gumroad…', 'pending');
  if (els.btnActivate) els.btnActivate.disabled = true;
  try {
    const { data } = await verifyLicenseWithGumroad(key);
    if (data && data.success === true) {
      const p = data.purchase || {};
      const problem = licensePurchaseProblem(p);
      if (problem) {
        setLicenseStatus(problem, 'error');
        track('pro_activate', { result: 'inactive' });
        return;
      }
      const now = Date.now();
      pro = { active: true, key, email: p.email || '', activatedAt: now, checkedAt: now };
      persistLicense();
      applyProState();
      setLicenseStatus('Pro unlocked on this browser. Batch upscaling, custom sizes and ZIP export are ready.', 'success');
      toast(T('batch.unlocked'));
      track('pro_activate', { result: 'success' });
      if (els.licenseKeyInput) els.licenseKeyInput.value = '';
    } else {
      setLicenseStatus('That license key wasn’t recognized for UpscaleNest Pro. Check for typos and paste the key from your Gumroad receipt.', 'error');
      track('pro_activate', { result: 'invalid' });
    }
  } catch (err) {
    setLicenseStatus('Couldn’t reach Gumroad to verify the key. Check your connection and try again.', 'error');
    track('pro_activate', { result: 'error' });
  } finally {
    if (els.btnActivate) els.btnActivate.disabled = false;
  }
}

function deactivatePro(silent) {
  pro = { active: false, key: '', email: '', activatedAt: 0, checkedAt: 0 };
  try { localStorage.removeItem(PRO_STORAGE_KEY); } catch (e) { /* ignore */ }
  applyProState();
  setLicenseStatus('', '');
  if (!silent) {
    toast('Pro deactivated on this browser.');
    track('pro_deactivate', {});
  }
}

async function revalidateLicense() {
  if (!pro.active || revalidatedThisLoad) return;
  revalidatedThisLoad = true;
  try {
    const { data } = await verifyLicenseWithGumroad(pro.key);
    if (data && data.success === true) {
      const problem = licensePurchaseProblem(data.purchase || {});
      if (problem) { deactivatePro(true); toast(problem); return; }
      pro.checkedAt = Date.now();
      persistLicense();
    } else if (data && data.success === false) {
      deactivatePro(true);
      toast('This Pro license is no longer valid. Please check your Gumroad receipt.');
    }
  } catch (e) { /* offline — keep the locally verified license */ }
}

function initPro() {
  const stored = readStoredLicense();
  if (stored) {
    pro = { active: true, key: stored.key, email: stored.email || '', activatedAt: stored.activatedAt || 0, checkedAt: stored.checkedAt || 0 };
  }
  applyProState();
  if (pro.active && Date.now() - (pro.checkedAt || 0) > PRO_RECHECK_MS) revalidateLicense();
}

function openProModal(source) {
  if (!els.proModal) return;
  if (source) track('pro_gate_click', { location: source });
  els.proModal.hidden = false;
  requestAnimationFrame(() => els.proModal.classList.add('open'));
  document.body.classList.add('modal-open');
  setLicenseStatus('', '');
  if (!pro.active && els.licenseKeyInput) setTimeout(() => { try { els.licenseKeyInput.focus(); } catch (e) { /* noop */ } }, 60);
  applyProState();
}

function closeProModal() {
  if (!els.proModal) return;
  els.proModal.classList.remove('open');
  els.proModal.hidden = true;
  document.body.classList.remove('modal-open');
}

/* ---------- Mode tabs (single / batch) ---------- */
function setMode(m) {
  mode = m === 'batch' ? 'batch' : 'single';
  const single = mode === 'single';
  if (els.tabSingle) {
    els.tabSingle.classList.toggle('is-active', single);
    els.tabSingle.setAttribute('aria-selected', String(single));
  }
  if (els.tabBatch) {
    els.tabBatch.classList.toggle('is-active', !single);
    els.tabBatch.setAttribute('aria-selected', String(!single));
  }
  if (els.paneSingle) els.paneSingle.hidden = !single;
  if (els.paneBatch) els.paneBatch.hidden = single;
  if (!single && !pro.active) track('pro_gate_click', { location: 'batch_tab' });
  if (!single) { updateBatchUI(); renderBatchList(); }
}

/* ---------- Batch upscale (Pro) ---------- */
function batchChipLabel(status) {
  const map = { waiting: 'batch.chip_waiting', processing: 'batch.chip_processing', done: 'batch.chip_done', error: 'batch.chip_error', cancelled: 'batch.chip_cancelled' };
  return T(map[status] || 'batch.chip_waiting');
}

function syncBatchCustom() {
  if (!els.batchSize || !els.batchCustom) return;
  els.batchCustom.hidden = els.batchSize.value !== 'custom';
}

function syncBatchQuality() {
  if (!els.batchFormat) return;
  const fmt = els.batchFormat.value;
  if (els.batchQualityWrap) els.batchQualityWrap.hidden = fmt === 'png';
  if (els.batchQualityVal && els.batchQuality) els.batchQualityVal.textContent = els.batchQuality.value + '%';
}

async function addBatchFiles(fileList) {
  const files = Array.from(fileList || []);
  if (!files.length) return;
  if (!pro.active) { openProModal('batch'); return; }
  let skipped = 0, over = 0, added = 0;
  for (const f of files) {
    const type = (f.type || '').toLowerCase();
    if (!ACCEPTED.includes(type) || f.size > MAX_FILE_MB * 1024 * 1024) { skipped++; continue; }
    if (batch.items.length >= BATCH_LIMIT) { over++; continue; }
    const it = {
      id: ++batch.seq, file: f, name: f.name || 'image', typeLabel: typeLabelOf(f), size: f.size,
      width: 0, height: 0, status: 'waiting', thumbUrl: '', outBlob: null, outName: '', outW: 0, outH: 0,
      outLabel: '', outScale: 0, errorKey: '',
    };
    try { it.thumbUrl = URL.createObjectURL(f); } catch (e) { it.thumbUrl = ''; }
    batch.items.push(it);
    added++;
    try {
      const bmp = await decodeBitmap(f);
      it.width = bmp.width || bmp.naturalWidth;
      it.height = bmp.height || bmp.naturalHeight;
      try { bmp.close?.(); } catch (e) { /* ignore */ }
    } catch (e) {
      it.status = 'error'; it.errorKey = 'batch.err_decode';
    }
  }
  batch.finished = false;
  renderBatchList(); updateBatchUI();
  if (added) {
    toast(T('batch.added_toast', { n: added }));
    track('batch_add_files', { count: added, total: batch.items.length, pro: !!pro.active });
  }
  if (over) toast(T('batch.over_toast', { max: BATCH_LIMIT, over }));
  if (skipped) toast(T('batch.skip_toast', { n: skipped }));
}

function renderBatchList() {
  if (!els.batchList) return;
  if (!batch.items.length) { els.batchList.innerHTML = ''; return; }
  els.batchList.innerHTML = batch.items.map((it) => {
    let meta = '';
    if (it.status === 'done') {
      meta = T('batch.meta_done', {
        sw: it.width, sh: it.height, dw: it.outW, dh: it.outH,
        label: it.outLabel || `${it.outScale}x`, size: fmtBytes(it.outBlob ? it.outBlob.size : 0),
      });
    } else if (it.status === 'error') {
      meta = T(it.errorKey || 'batch.err_decode');
    } else if (it.width) {
      meta = T('batch.meta_wait', { w: it.width, h: it.height, fmt: it.typeLabel, size: fmtBytes(it.size) });
    } else {
      meta = `${it.typeLabel} · ${fmtBytes(it.size)}`;
    }
    const chip = batchChipLabel(it.status);
    return '<li class="batch-item" data-status="' + it.status + '" data-id="' + it.id + '">' +
      (it.thumbUrl ? '<img class="batch-thumb" src="' + it.thumbUrl + '" alt="" />' : '<span class="batch-thumb"></span>') +
      '<div class="batch-info"><div class="batch-name">' + escapeHtml(it.name) + '</div><div class="batch-meta">' + escapeHtml(meta) + '</div></div>' +
      '<div class="batch-item-actions"><span class="batch-chip" data-chip="' + it.status + '">' + escapeHtml(chip) + '</span></div>' +
      '</li>';
  }).join('');
}

function updateBatchUI() {
  const n = batch.items.length;
  const doneCount = batch.items.filter((it) => it.status === 'done').length;
  const running = batch.running;
  if (els.btnBatchGo) els.btnBatchGo.disabled = running || n === 0;
  if (els.btnBatchClear) els.btnBatchClear.disabled = running || n === 0;
  if (els.btnBatchCancel) els.btnBatchCancel.hidden = !running;
  if (els.batchProgress) els.batchProgress.hidden = !(running || (batch.finished && doneCount > 0));
  if (els.btnBatchZip) {
    els.btnBatchZip.hidden = running || doneCount === 0;
    els.btnBatchZip.disabled = running || doneCount === 0;
    els.btnBatchZip.textContent = `${T('batch.zip')} (${doneCount})`;
  }
  if (els.batchProgressText && !running && batch.finished && doneCount > 0) {
    els.batchProgressText.textContent = T('batch.zip_note', { fmt: (batch.fmt || 'png').toUpperCase() });
  }
  syncBatchCustom();
  syncBatchQuality();
}

/* Decides the inference scale and optional custom long side for one batch item. */
function batchPlan(it, sizeMode) {
  const W = it.width, H = it.height;
  const longSide = Math.max(W, H);
  const fits4 = W * 4 <= MAX_OUT_SIDE && H * 4 <= MAX_OUT_SIDE && W * H * 16 <= MAX_OUT_PIXELS;
  const fits2 = W * 2 <= MAX_OUT_SIDE && H * 2 <= MAX_OUT_SIDE && W * H * 4 <= MAX_OUT_PIXELS;
  if (!W || !H || !fits2) return { error: 'batch.err_too_big' };
  if (sizeMode === '2') return { scale: 2, outLong: null, outLabel: '2x', outScale: 2 };
  if (sizeMode !== 'custom') {
    if (fits4) return { scale: 4, outLong: null, outLabel: '4x', outScale: 4 };
    return { scale: 2, outLong: null, outLabel: '2x', outScale: 2 };
  }
  const coreScale = fits4 ? 4 : 2;
  const areaFactor = Math.sqrt(MAX_OUT_PIXELS / (W * H));
  const maxFactor = Math.min(coreScale, areaFactor, MAX_OUT_SIDE / longSide);
  const minLong = longSide;
  const maxLong = Math.max(minLong, Math.floor(longSide * maxFactor));
  const req = Math.round(Number(els.batchLong ? els.batchLong.value : 2048) || 2048);
  const target = Math.max(minLong, Math.min(maxLong, req));
  return { scale: coreScale, outLong: target, outLabel: `${target}w`, outScale: target / longSide };
}

function uniqueBatchName(name, used) {
  if (!used.has(name)) { used.add(name); return name; }
  const m = /^(.*?)(\.[^.]+)$/.exec(name);
  let i = 2;
  while (true) {
    const n = m ? `${m[1]}-${i}${m[2]}` : `${name}-${i}`;
    if (!used.has(n)) { used.add(n); return n; }
    i++;
  }
}

function clearBatch() {
  if (batch.running) return;
  batch.runId++;
  for (const it of batch.items) { try { if (it.thumbUrl) URL.revokeObjectURL(it.thumbUrl); } catch (e) { /* ignore */ } }
  batch.items = [];
  batch.finished = false;
  renderBatchList();
  updateBatchUI();
}

function cancelBatch() {
  if (!batch.running) return;
  batch.abort = true;
  if (els.btnBatchCancel) els.btnBatchCancel.disabled = true;
}

async function runBatch() {
  if (!pro.active) { openProModal('batch'); return; }
  if (batch.running) return;
  const queue = batch.items.filter((it) => it.status === 'waiting' || it.status === 'cancelled');
  if (!queue.length) {
    if (!batch.items.length) toast(T('batch.empty_toast'));
    return;
  }
  const sizeMode = els.batchSize ? els.batchSize.value : '4';
  const fmt = els.batchFormat ? els.batchFormat.value : 'png';
  const q = els.batchQuality ? Math.max(0.5, Math.min(1, Number(els.batchQuality.value) / 100)) : 0.92;
  batch.fmt = fmt;
  batch.running = true; batch.abort = false; batch.finished = false;
  const myRun = ++batch.runId;
  const t0 = performance.now();
  let okCount = 0, failCount = 0, cancelled = 0;

  if (els.batchProgress) els.batchProgress.hidden = false;
  if (els.batchFill) els.batchFill.style.width = '0%';
  if (els.btnBatchCancel) els.btnBatchCancel.disabled = false;
  updateBatchUI();
  renderBatchList();
  track('batch_start', { file_count: queue.length, scale: sizeMode, format: fmt, pro: true });

  const setProgressText = (txt) => { if (els.batchProgressText) els.batchProgressText.textContent = txt; };

  try {
    if (!engine) {
      engineState = 'loading'; updateEngineLine();
      await ensureEngine({});
    }
    const usedNames = new Set();
    for (let qi = 0; qi < queue.length; qi++) {
      const it = queue[qi];
      if (myRun !== batch.runId || batch.abort) break;
      it.status = 'processing'; it.errorKey = '';
      renderBatchList();
      setProgressText(T('batch.progress', { i: qi + 1, n: queue.length, name: it.name }));
      let bitmap = null;
      try {
        bitmap = await decodeBitmap(it.file);
        const src = await analyzeSource(bitmap);
        it.width = src.width; it.height = src.height;
        try { bitmap.close?.(); } catch (e) { /* ignore */ }
        bitmap = null;

        const plan = batchPlan(it, sizeMode);
        if (plan.error) { it.status = 'error'; it.errorKey = plan.error; failCount++; renderBatchList(); continue; }

        const up = await upscalePixels(src, plan.scale, {
          shouldAbort: () => batch.abort || myRun !== batch.runId,
          onProgress: (d, t) => setProgressText(T('batch.progress_tile', { i: qi + 1, n: queue.length, done: d, total: t })),
        });
        const final = plan.outLong ? resampleCanvas(up.canvas, plan.outLong) : { canvas: up.canvas, width: up.width, height: up.height };
        const blob = await encodeCanvas(final.canvas, fmt, q);
        if (!blob) throw new Error('encode');

        const ext = fmt === 'png' ? 'png' : fmt === 'jpeg' ? 'jpg' : 'webp';
        const base = (it.name || 'image').replace(/\.[^.]+$/, '').replace(/[^\w\-]+/g, '_').slice(0, 60) || 'image';
        it.outName = uniqueBatchName(`${base}-${plan.outLabel}.${ext}`, usedNames);
        it.outBlob = blob; it.outW = final.width; it.outH = final.height;
        it.outLabel = plan.outLabel; it.outScale = plan.outScale;
        it.status = 'done'; okCount++;
      } catch (err) {
        if (bitmap) { try { bitmap.close?.(); } catch (e) { /* ignore */ } }
        if (err && (err.name === 'AbortError' || err.message === 'AbortError')) {
          it.status = 'cancelled'; cancelled++;
        } else if (err && err.kind === 'too_big') {
          it.status = 'error'; it.errorKey = 'batch.err_too_big'; failCount++;
        } else {
          it.status = 'error'; it.errorKey = 'batch.err_engine'; failCount++;
          console.warn('[UpscaleNest] batch item failed:', err);
        }
      }
      if (myRun === batch.runId && els.batchFill) {
        const finished = batch.items.filter((x) => x.status === 'done' || x.status === 'error' || x.status === 'cancelled').length;
        els.batchFill.style.width = Math.round((finished / Math.max(1, batch.items.length)) * 100) + '%';
      }
      renderBatchList();
      updateBatchUI();
      await sleep(0);
    }
  } catch (err) {
    console.warn('[UpscaleNest] batch failed:', err);
    toast(T('batch.err_engine'));
  }

  if (myRun === batch.runId) {
    const wasAborted = batch.abort;
    batch.running = false;
    batch.finished = !wasAborted;
    batch.abort = false;
    if (els.batchFill && !wasAborted) els.batchFill.style.width = '100%';
    const secs = Number(((performance.now() - t0) / 1000).toFixed(1));
    if (wasAborted) toast(T('batch.cancelled_toast', { done: okCount }));
    else if (failCount === 0 && cancelled === 0) toast(T('batch.done_all_toast', { done: okCount }));
    else toast(T('batch.done_partial_toast', { done: okCount, failed: failCount }));
    track('batch_complete', {
      file_count: queue.length, done: okCount, failed_count: failCount, cancelled_count: cancelled,
      scale: sizeMode, format: fmt, seconds: secs, pro: true,
    });
    updateBatchUI();
    renderBatchList();
  }
}

function triggerDownload(url, filename) {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
}

async function downloadBatchZip() {
  if (!pro.active) { openProModal('batch'); return; }
  const done = batch.items.filter((it) => it.status === 'done' && it.outBlob);
  if (!done.length) { toast(T('batch.no_items_toast')); return; }
  try {
    const entries = [];
    for (const it of done) {
      entries.push({ name: it.outName, data: new Uint8Array(await it.outBlob.arrayBuffer()) });
    }
    const manifest = {
      tool: 'UpscaleNest Pro',
      createdAt: new Date().toISOString(),
      format: batch.fmt,
      files: done.map((it) => ({ name: it.outName, source: it.name, width: it.outW, height: it.outH, size: it.outLabel })),
    };
    entries.push({ name: 'manifest.json', data: new TextEncoder().encode(JSON.stringify(manifest, null, 2)) });
    const zipBytes = await buildZip(entries);
    const zipBlob = new Blob([zipBytes], { type: 'application/zip' });
    const url = URL.createObjectURL(zipBlob);
    const zipName = 'upscalenest-batch.zip';
    triggerDownload(url, zipName);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    track('batch_zip_download', { file_count: done.length, bytes: zipBytes.length, format: batch.fmt, pro: true });
    toast(T('batch.zip_saved', { name: zipName, n: done.length }));
  } catch (err) {
    console.warn('[UpscaleNest] zip failed:', err);
    toast(T('batch.err_engine'));
  }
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
    if (mode === 'batch') els.batchDrop?.classList.add('dragover');
  });
  window.addEventListener('dragover', (e) => {
    if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes('Files')) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  });
  window.addEventListener('dragleave', (e) => {
    if (!e.dataTransfer || !Array.from(e.dataTransfer.types || []).includes('Files')) return;
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) { document.body.classList.remove('dragging'); els.dropzone?.classList.remove('dragover'); els.batchDrop?.classList.remove('dragover'); }
  });
  window.addEventListener('drop', (e) => {
    if (!e.dataTransfer) return;
    e.preventDefault();
    dragDepth = 0; document.body.classList.remove('dragging'); els.dropzone?.classList.remove('dragover'); els.batchDrop?.classList.remove('dragover');
    const files = Array.from(e.dataTransfer.files || []);
    if (!files.length) return;
    if (mode === 'batch') { addBatchFiles(files); return; }
    acceptFile(files[0]);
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

  // Mode tabs (single image / batch)
  if (els.tabSingle) els.tabSingle.addEventListener('click', () => setMode('single'));
  if (els.tabBatch) els.tabBatch.addEventListener('click', () => setMode('batch'));

  // Batch panel
  if (els.btnBatchChoose) els.btnBatchChoose.addEventListener('click', (e) => { e.stopPropagation(); els.batchInput?.click(); });
  if (els.batchDrop) {
    els.batchDrop.addEventListener('click', (e) => { if (e.target !== els.btnBatchChoose) els.batchInput?.click(); });
    els.batchDrop.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); els.batchInput?.click(); }
    });
  }
  if (els.batchInput) els.batchInput.addEventListener('change', () => {
    const files = Array.from(els.batchInput.files || []);
    if (files.length) addBatchFiles(files);
    els.batchInput.value = '';
  });
  if (els.btnBatchClear) els.btnBatchClear.addEventListener('click', clearBatch);
  if (els.batchSize) els.batchSize.addEventListener('change', syncBatchCustom);
  if (els.batchFormat) els.batchFormat.addEventListener('change', syncBatchQuality);
  if (els.batchQuality) els.batchQuality.addEventListener('input', syncBatchQuality);
  if (els.btnBatchGo) els.btnBatchGo.addEventListener('click', runBatch);
  if (els.btnBatchCancel) els.btnBatchCancel.addEventListener('click', cancelBatch);
  if (els.btnBatchZip) els.btnBatchZip.addEventListener('click', downloadBatchZip);

  // Pro license modal and CTAs
  document.querySelectorAll('[data-open-pro]').forEach((btn) => btn.addEventListener('click', (e) => {
    e.preventDefault();
    openProModal(btn.id === 'batchActivate' ? 'batch_locked' : 'section');
  }));
  document.querySelectorAll('[data-pro-buy]').forEach((a) => a.addEventListener('click', () => {
    track('pro_cta_click', { placement: a.dataset.proBuy || 'unknown' });
  }));
  if (els.btnProClose) els.btnProClose.addEventListener('click', closeProModal);
  if (els.proModal) els.proModal.addEventListener('click', (e) => { if (e.target === els.proModal) closeProModal(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && els.proModal && !els.proModal.hidden) closeProModal();
  });
  if (els.btnActivate) els.btnActivate.addEventListener('click', () => activateLicense(els.licenseKeyInput ? els.licenseKeyInput.value : ''));
  if (els.licenseKeyInput) els.licenseKeyInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); activateLicense(els.licenseKeyInput.value); }
  });
  if (els.btnDeactivate) els.btnDeactivate.addEventListener('click', () => deactivatePro(false));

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
    applyProState();
    updateBatchUI();
    renderBatchList();
  });
}

function init() {
  bind();
  updateEngineLine();
  setPanel('idle');
  setSplit(50);
  if (els.qualityRange && els.qualityVal) els.qualityVal.textContent = els.qualityRange.value + '%';
  initPro();
  setMode('single');
  syncBatchCustom();
  syncBatchQuality();
  updateBatchUI();
  renderBatchList();
  window.__ULESCALENEST__ = { get pro() { return pro; }, get mode() { return mode; }, get batchItems() { return batch.items.length; } };
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
