# UpscaleNest — free local AI image upscaler

**Live:** https://upscalenest.runlocaltools.com/

UpscaleNest upscales PNG, JPG and WebP images by **2× or 4×** with the Real-ESRGAN
`general-x4v3` super-resolution model — **100 % inside the browser**. No upload, no sign-up,
no watermark, no daily limit. Images are never sent to a server; the only downloads are the
page, the ONNX Runtime library (jsDelivr) and the 2.4 MB (WebGPU) or 4.9 MB (CPU) model file.

## Features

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
- **Pro ($9 one-time, lifetime license — Gumroad):** batch upscale of up to 30 images with
  one ZIP download (`upscalenest-batch.zip` + `manifest.json`), custom output size (2×, 4×
  or any long side up to 8192 px), batch format conversion (PNG / JPG / WebP + quality),
  and a Gumroad license-key activation modal (verified with Gumroad's license API, stored in
  `localStorage['upscalenest_pro_license']`, re-checked weekly, Deactivate button).
  The free single-image upscaler stays free and unlimited.
- **Analytics:** Google Analytics 4 (`G-K6XWZ07ZSF`) with Consent Mode v2 (denied by
  default) and a cookie banner (`assets/consent.js`). Events: `upscale_start`,
  `upscale_complete`, `download_image`, `batch_add_files`, `batch_start`, `batch_complete`,
  `batch_zip_download`, `pro_cta_click`, `pro_gate_click`, `pro_activate`, `pro_deactivate`.
  Images, pixels, filenames, license keys and emails are never sent to Analytics.
- **Pages:** `index.html`, `faq.html`, `about.html`, `privacy.html`, `404.html`, 4 long-tail
  guides (`upscale-image-free.html`, `increase-image-resolution-local.html`,
  `ai-photo-enhancer-no-upload.html`, `upscale-anime-illustration.html`, `letsenhance-alternative.html`),
  `robots.txt`, `sitemap.xml` (9 URLs), `THIRD_PARTY_LICENSES.md`.

## Limits (intentional and honest)

- Output limit: 24 megapixels and 8192 px per side (e.g. 6000 × 4000).
- AI upscaling invents plausible detail — not for evidence, records, or small text.
- Without WebGPU the model runs single-threaded on the CPU and is much slower.

## Structure

```
site/
  index.html              landing page + tool (single + Pro batch tabs, Pro section, guides)
  faq.html about.html privacy.html 404.html
  upscale-image-free.html increase-image-resolution-local.html
  ai-photo-enhancer-no-upload.html upscale-anime-illustration.html letsenhance-alternative.html
  robots.txt sitemap.xml THIRD_PARTY_LICENSES.md README.md  .nojekyll  CNAME
  assets/
    app.js                tool logic (ORT bootstrap, tiling, inference, compare, export), Pro license, batch + ZIP
    i18n.js               5-language dictionary (UI, FAQ, Pro/batch/modal, guides)
    consent.js            cookie consent banner (Consent Mode v2)
    site.js               sub-page nav toggle
    style.css
    favicon.svg og-image.png
    models/               realesr-general-x4v3-fp16.onnx, -fp32.onnx, LICENSE-real-esrgan.txt
    samples/upscale-sample.jpg
  tests/
    e2e.py                local Playwright end-to-end test (real 2×/4× upscale + downloads, Pro/batch/ZIP, GA consent)
    test_live.py          same flow against the live subdomain
    common.py             helpers incl. GA/Gumroad stubs
    fixtures/             procedurally generated test images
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
# live E2E against https://upscalenest.runlocaltools.com/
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
