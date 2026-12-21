# UpscaleNest — free local AI image upscaler

**Live:** https://runlocaltools.com/UpscaleNest/

UpscaleNest upscales PNG, JPG and WebP images by **2× or 4×** with the Real-ESRGAN
`general-x4v3` super-resolution model — **100 % inside the browser**. No upload, no sign-up,
no watermark, no daily limit. Images are never sent to a server; the only downloads are the
page, the ONNX Runtime library (jsDelivr) and the 2.4 MB (WebGPU) or 4.9 MB (CPU) model file.

## Features (MVP)

- **Input:** drag & drop, clipboard paste (Ctrl/⌘+V), file picker, and a built-in
  "Try a sample image" button. PNG, JPG and WebP up to 50 MB.
- **Upscale:** 2× and 4× (native 4× model; 2× is the 4× result downsampled by half),
  processed in 256 px tiles with a 16 px overlap — memory-safe for large photos.
- **Backends:** WebGPU first (fp16 weights, 2.4 MB), automatic WebAssembly/CPU fallback
  (fp32 weights, 4.9 MB).
- **Transparency:** alpha channel is upscaled through the same model for PNG/WebP images.
- **Compare:** before/after slider with a keyboard-accessible range control.
- **Export:** PNG, JPG (white-flattened) or WebP with a quality slider; output is exactly
  2× or 4× the source dimensions, re-encoded so EXIF/GPS metadata is removed.
- **Languages:** English, 한국어, 日本語, Español, Deutsch — chosen by `?lang=ko` (etc.),
  then `localStorage`, then `navigator.language`; switchable in the header.
- **Pages:** `index.html`, `faq.html`, `about.html`, `privacy.html`, `404.html`,
  `robots.txt`, `sitemap.xml`, `THIRD_PARTY_LICENSES.md`.
- **Pro ($9 one-time):** shown as "Coming soon · Planned" (batch + ZIP, Real-ESRGAN x4plus
  and 8×, large-input multi-tile, before/after batch export, offline PWA pack). Not on sale.

## Limits (intentional and honest)

- Output limit: 24 megapixels and 8192 px per side (e.g. 6000 × 4000).
- AI upscaling invents plausible detail — not for evidence, records, or small text.
- Without WebGPU the model runs single-threaded on the CPU and is much slower.

## Structure

```
site/
  index.html              landing page + tool
  faq.html about.html privacy.html 404.html
  robots.txt sitemap.xml THIRD_PARTY_LICENSES.md README.md  .nojekyll
  assets/
    app.js                tool logic (ORT bootstrap, tiling, inference, compare, export)
    i18n.js               5-language dictionary (UI, FAQ, dynamic strings)
    site.js               sub-page nav toggle
    style.css
    favicon.svg og-image.png
    models/               realesr-general-x4v3-fp16.onnx, -fp32.onnx, LICENSE-real-esrgan.txt
    samples/upscale-sample.jpg
  tests/
    e2e.py                local Playwright end-to-end test (real 2×/4× upscale + downloads)
    test_live.py          same flow against the GitHub Pages deployment
    fixtures/             procedurally generated test images
tools/make_assets.py      generates sample, OG image, favicon inputs and fixtures
```

## Run locally

```bash
cd site
python3 -m http.server 8000
# open http://127.0.0.1:8000/
```

Debug backend selection: `?backend=wasm` forces the CPU path, `?backend=webgpu` forces a
WebGPU attempt even on software adapters. Language: `?lang=ko|ja|es|de|en`.

## Tests

```bash
cd site
# local E2E (headless Chromium; real model inference + downloads)
LD_LIBRARY_PATH=/workspace/.tmp/sysroot/usr/lib/x86_64-linux-gnu python3 tests/e2e.py
# live E2E against https://runlocaltools.com/UpscaleNest/
LD_LIBRARY_PATH=/workspace/.tmp/sysroot/usr/lib/x86_64-linux-gnu python3 tests/test_live.py
```

## Model and licences

- Real-ESRGAN general-x4v3 by Xintao Wang — **BSD-3-Clause** (commercial use allowed).
- ONNX conversion by Codeep — `vlad-grig/realesr-general-x4v3-onnx`, revision
  `0e95d93e454cf6b5de9bdf5a1c9e7ec340d38231`, weights identical to the official release.
- ONNX Runtime Web 1.31.1 (MIT), loaded from jsDelivr.

See [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md) for checksums and full licence texts.

## Deployment

GitHub Pages, `main` branch, repository root (`site/` is the repository root).
