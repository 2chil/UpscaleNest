/* UpscaleNest — 5-language UI dictionary (en, ko, ja, es, de).
 * Language is chosen by ?lang=xx, then localStorage 'upscalenest_lang', then navigator.language.
 * Elements are translated through data-i18n (text), data-i18n-html (HTML), data-i18n-attr
 * ("attr:key;attr2:key2") and data-i18n-title / data-i18n-meta on <html> (document title).
 */
(function () {
  'use strict';

  const LANGS = [
    { code: 'en', label: 'English' },
    { code: 'ko', label: '한국어' },
    { code: 'ja', label: '日本語' },
    { code: 'es', label: 'Español' },
    { code: 'de', label: 'Deutsch' },
  ];

  const STR = {
    /* ============================== English ============================== */
    en: {
      'title.index': 'UpscaleNest — Free AI Image Upscaler, 100% in Your Browser (No Upload)',
      'title.faq': 'FAQ — UpscaleNest Free Local AI Image Upscaler',
      'title.about': 'About — UpscaleNest',
      'title.privacy': 'Privacy Policy — UpscaleNest',
      'title.404': 'Page not found — UpscaleNest',

      'nav.menu': 'Open menu',
      'nav.tool': 'Upscaler', 'nav.how': 'How it works', 'nav.why': 'Why local', 'nav.faq': 'FAQ', 'nav.pro': 'Pro', 'nav.about': 'About',
      'nav.lang': 'Language',

      'footer.desc': 'Free AI image upscaler that runs 100% in your browser. No upload, no sign-up, no watermark — unlimited 2× and 4× with Real-ESRGAN.',
      'footer.tool': 'Tool', 'footer.learn': 'Learn', 'footer.legal': 'Legal',
      'footer.home': 'Upscaler', 'footer.how': 'How it works', 'footer.faq': 'FAQ', 'footer.about': 'About',
      'footer.privacy': 'Privacy policy', 'footer.licenses': 'Third-party licenses',
      'footer.copy': '© 2026 UpscaleNest. Free and local.', 'footer.note': 'Your images never leave your device.',

      'hero.eyebrow': '100% on-device AI · No upload',
      'hero.h1_1': 'Upscale blurry images', 'hero.h1_grad': '2× or 4×', 'hero.h1_2': 'right in your browser',
      'hero.lead': 'Make old photos, low-res product shots and small logos sharp again. UpscaleNest runs the Real-ESRGAN AI model on your own device — free, unlimited, with no sign-up and no watermark. Your image is never uploaded.',
      'chip.unlimited': 'Unlimited & free', 'chip.nosignup': 'No sign-up', 'chip.nowatermark': 'No watermark', 'chip.noupload': 'No upload',

      'tool.head': 'Free local upscaler', 'tool.badge': 'Free',
      'dz.title': 'Drop an image here', 'dz.sub': 'or paste with Ctrl+V / ⌘+V',
      'dz.choose': 'Choose image', 'dz.paste': 'Paste', 'dz.sample': 'Try a sample image',
      'dz.hint': 'PNG, JPG or WebP · up to 24 MP output · processed on your device',
      'dz.aria': 'Choose an image, drag and drop it here, or paste it with Ctrl+V',

      'ready.fileinfo': '{w} × {h} px · {fmt} · {size}',
      'ready.alpha_tag': 'Transparency preserved',
      'scale.label': 'Upscale factor', 'scale.2x': '2×', 'scale.2x_sub': 'fast', 'scale.4x': '4×', 'scale.4x_sub': 'max detail',
      'ready.output_label': 'Output size', 'ready.output': '{w} × {h} px',
      'ready.go': 'Upscale {s}×', 'ready.other': 'Choose another image',

      'proc.title': 'Upscaling on your device…', 'proc.cancel': 'Cancel',
      'step.model': 'Load AI model', 'step.engine': 'Start local AI engine', 'step.up': 'Upscale in tiles',
      'step.engine_meta_gpu': 'WebGPU', 'step.engine_meta_wasm': 'WebAssembly (CPU)',
      'proc.tile': 'Tile {done} / {total}', 'proc.elapsed': '{s}s',
      'proc.model_meta': '{mb} MB · cached after first run',
      'proc.note': 'Keep this tab open. Every pixel stays on your device — nothing is uploaded.',

      'result.title': 'Upscaled result', 'result.badge': 'Done',
      'result.meta': '{sw} × {sh} → {dw} × {dh} px · {s}× · {backend} · {t}s',
      'result.stat.source': 'Original', 'result.stat.output': 'Output', 'result.stat.engine': 'Engine',
      'result.stat.time': 'Time', 'result.stat.tiles': 'Tiles',
      'cmp.before': 'Original', 'cmp.after': 'Upscaled {s}×',
      'cmp.aria': 'Comparison slider: drag left or right to reveal the upscaled result',
      'export.format': 'Format', 'export.quality': 'Quality', 'export.download': 'Download {fmt}', 'export.new': 'New image',
      'export.fineprint': 'Files are re-encoded in your browser, so EXIF and GPS metadata are removed. JPG fills transparent areas with white.',

      'err.title': "Couldn't upscale that image",
      'err.unsupported': "That file isn't a supported image. Choose a PNG, JPG or WebP file.",
      'err.decode': "That image couldn't be opened. It may be damaged or use an unsupported format.",
      'err.too_big': 'This image is too large: {w} × {h} px at {s}× exceeds the {max}-megapixel output limit. Start with a smaller image.',
      'err.dim': 'At {s}× the longest side would be {side} px, above the {max} px canvas limit. Use 2× instead.',
      'err.placeholder_title': 'Couldn’t load that image',
      'err.run': 'The upscale engine stopped unexpectedly. Try again — if the GPU failed, the engine switches to the CPU path automatically.',
      'err.retry': 'Try again', 'err.new': 'Choose another image', 'err.cancelled': 'Upscale cancelled.',

      'engine.idle': 'AI engine idle — loads on first upscale (2.4 MB on WebGPU / 4.9 MB on CPU, cached after)',
      'engine.loading': 'Loading the local AI engine…',
      'engine.ready_gpu': 'AI engine ready — WebGPU acceleration (Real-ESRGAN x4v3 · BSD-3-Clause)',
      'engine.ready_wasm': 'AI engine ready — WebAssembly on CPU (Real-ESRGAN x4v3 · BSD-3-Clause)',
      'engine.error': 'The AI engine couldn’t start: {msg}',
      'tool.note': '100% on-device · No upload · Unlimited · No watermark',
      'toast.saved': 'Saved {name}',

      'how.kicker': 'How it works', 'how.h2': 'From blurry to crisp in three steps',
      'how.p': 'No account, no queue, no upload. The whole upscale happens inside this tab.',
      'how.1.t': 'Add an image', 'how.1.p': 'Drag and drop, paste from the clipboard with Ctrl+V, choose a file, or try the built-in sample. PNG, JPG and WebP are supported.',
      'how.2.t': 'Local AI upscales it', 'how.2.p': 'The Real-ESRGAN general-x4v3 model reconstructs edges and fine detail, 4× at a time. Larger images are processed in overlapping 256 px tiles so memory stays small.',
      'how.3.t': 'Compare and download', 'how.3.p': 'Slide between the original and the result, then export as PNG, JPG or WebP at exactly 2× or 4× the original resolution.',

      'why.kicker': 'Why UpscaleNest', 'why.h2': 'The free upscaler that doesn’t hold your photos hostage',
      'why.p': 'Many “free” upscalers cap you at one image a day, require an account, add a watermark or paywall 4× — and upload your photo to their servers. UpscaleNest does none of that.',
      'why.1.t': 'Your photos stay on your device', 'why.1.p': 'Decoding, AI inference and export all run in your browser. No image pixel is ever sent to a server — check the network tab.',
      'why.2.t': 'No limits, no account, no watermark', 'why.2.p': 'Unlimited 2× and 4× upscales, free. No credits, no daily cap, no sign-up, and no watermark on results.',
      'why.3.t': 'Real detail, not just a stretch', 'why.3.p': 'A neural super-resolution model rebuilds texture, edges and compression artifacts — far sharper than simply enlarging pixels.',
      'why.4.t': 'Before/after slider', 'why.4.p': 'Drag across the image to compare the original and the upscaled result side by side before you download.',
      'why.5.t': 'PNG, JPG and WebP export', 'why.5.p': 'Export at exactly 2× or 4× the original width and height. Files are re-encoded, so EXIF and GPS metadata is stripped.',
      'why.6.t': 'Commercial use allowed', 'why.6.p': 'The Real-ESRGAN model is BSD-3-Clause and onnxruntime-web is MIT — results are yours to use commercially. Make sure you have the rights to the source image.',
      'why.note': 'Honest limits: AI upscaling guesses missing detail — it is not a forensic restoration tool. Faces, text and documents can look over-smooth or altered; keep originals for records. Without WebGPU, large photos are slow (CPU only).',
      'stat.1.num': '2.4 MB', 'stat.1.label': 'AI model on WebGPU',
      'stat.2.num': '100%', 'stat.2.label': 'Computed on your device',
      'stat.3.num': '0', 'stat.3.label': 'Images uploaded',
      'stat.4.num': '2× / 4×', 'stat.4.label': 'Free and unlimited',

      'cmp.kicker': 'Compare', 'cmp.h2': 'How UpscaleNest compares with typical free online upscalers',
      'cmp.p': 'Many free services limit you hard and process your photo on their servers. Here is the usual pattern as of 2026.',
      'cmp.feature': 'Feature', 'cmp.typical': 'Typical free online upscaler', 'cmp.ours': 'UpscaleNest',
      'cmp.r1': 'Free allowance', 'cmp.r1.a': 'Often 1 image per day, 3 credits or 20 per month', 'cmp.r1.b': 'Unlimited',
      'cmp.r2': 'Sign-up required', 'cmp.r2.a': 'Often, for 4× or full resolution', 'cmp.r2.b': 'Never',
      'cmp.r3': 'Watermark', 'cmp.r3.a': 'Common on free results', 'cmp.r3.b': 'None',
      'cmp.r4': '4× upscale', 'cmp.r4.a': 'Often paid', 'cmp.r4.b': 'Free',
      'cmp.r5': 'Where processing happens', 'cmp.r5.a': 'On their servers — your photo is uploaded', 'cmp.r5.b': 'On your device — never uploaded',
      'cmp.r6': 'File size cap', 'cmp.r6.a': 'Often 5–10 MB', 'cmp.r6.b': 'By your device memory only (up to 24 MP output)',
      'cmp.note': 'Compared with common patterns seen on popular free upscaling services (2026). Features change — check each provider.',

      'faq.kicker': 'FAQ', 'faq.h2': 'Frequently asked questions', 'faq.p': 'Short answers. More detail on the FAQ page.', 'faq.more': 'Read the full FAQ',
      'faq.q1': 'Is UpscaleNest really free?',
      'faq.a1': '<p>Yes. Upscaling at 2× and 4× is free and unlimited, with no sign-up and no watermark. The AI model runs on your own device, so there is no server cost per image.</p>',
      'faq.q2': 'Are my images uploaded to a server?',
      'faq.a2': '<p>No. Your image is decoded, upscaled and exported entirely inside your browser. The only downloads are the page itself, the ONNX Runtime library (from jsDelivr) and the AI model file from this site — after that they are cached by your browser.</p>',
      'faq.q3': 'How do I upscale an image?',
      'faq.a3': '<p>Drop a PNG, JPG or WebP onto the box (or paste it with Ctrl+V), pick 2× or 4× and press <strong>Upscale</strong>. Compare the result with the slider, then download it as PNG, JPG or WebP.</p>',
      'faq.q4': 'What is the difference between 2× and 4×?',
      'faq.a4': '<p>The model is natively 4×. 2× runs the same 4× model and then halves the result, which is quicker and smoother; 4× keeps the full neural detail for the sharpest output.</p>',
      'faq.q5': 'What output size and formats do I get?',
      'faq.a5': '<p>Exactly 2× or 4× the original width and height — nothing is downscaled. You can export PNG, JPG or WebP, and the output limit is 24 megapixels (for example 6000 × 4000).</p>',
      'faq.q6': 'Which AI model does it use, and what licence?',
      'faq.a6': '<p>Real-ESRGAN general-x4v3 by Xintao Wang (BSD-3-Clause), converted to ONNX and run with onnxruntime-web (MIT). Both allow commercial use. The weights are identical to the official Real-ESRGAN release.</p>',
      'faq.q7': 'Does it work offline?',
      'faq.a7': '<p>After the first run, the model and runtime are stored in your browser cache, so returning visits start fast. A full offline PWA mode is planned for Pro.</p>',
      'faq.q8': 'Will it work on my phone?',
      'faq.a8': '<p>Yes, in a modern mobile browser — but phones have less memory and usually no WebGPU yet, so small images (up to about 1 megapixel) work best. Desktop Chrome or Edge with WebGPU is fastest.</p>',
      'faq.q9': 'Can I use the results commercially?',
      'faq.a9': '<p>Yes. The model licence (BSD-3-Clause) permits commercial use and the result is yours. Make sure you have the rights to the original photo.</p>',
      'faq.q10': 'Why is it slow on some computers?',
      'faq.a10': '<p>Without WebGPU the model runs on the CPU through WebAssembly on a single thread (GitHub Pages cannot enable cross-origin isolation), which takes several times longer. A fast GPU with WebGPU processes a 512 × 512 image in under a second.</p>',
      'faq.q11': 'Does it keep transparency in PNG files?',
      'faq.a11': '<p>Yes. For images with transparency the model also upscales the alpha channel, and the PNG export keeps it. JPG and WebP-without-alpha exports fill transparent areas with white (WebP keeps alpha).</p>',
      'faq.q12': 'Is it good for faces, text or scanned documents?',
      'faq.a12': '<p>It is tuned for photos, artwork and product images. AI upscaling invents plausible detail, so faces can be over-smoothed and small text can be distorted. Do not use it as evidence or for records — keep the original and use dedicated tools for documents.</p>',

      'pro.kicker': 'Pro', 'pro.soon': 'Coming soon · Planned', 'pro.h2': 'UpscaleNest Pro — $9 one-time',
      'pro.p': 'For power users who work with many images. Paid features are planned for a later release — the free upscaler stays free and unlimited.',
      'pro.price_sub': 'one-time · planned, not on sale yet',
      'pro.f1': 'Batch upscaling with ZIP download — up to 30 images in one queue',
      'pro.f2': 'Highest-quality Real-ESRGAN x4plus model and 8× output',
      'pro.f3': 'Large-input multi-tile engine and before/after batch export',
      'pro.f4': 'Offline PWA pack and priority access to new models',
      'pro.cta': 'Planned — not yet available',
      'pro.note': 'No payment is taken today. The free tool will stay free: unlimited 2×/4×, no watermark.',

      'cta.h2': 'Ready to sharpen a blurry image?', 'cta.p': 'Try it with your own photo — nothing leaves this browser.', 'cta.btn': 'Upscale an image now',

      'page.faq.h1': 'Frequently asked questions', 'page.faq.lead': 'Everything about UpscaleNest, the AI model, privacy and limits.',
      'page.about.h1': 'About UpscaleNest', 'page.about.lead': 'A free, private, on-device AI image upscaler.',
      'page.privacy.h1': 'Privacy policy', 'page.privacy.lead': 'Short version: your images never leave your device. Here is the detail.',
      'page.lang_note': 'This page is available in English, 한국어, 日本語, Español and Deutsch — use the language menu in the header. The article text below is written in English.',
      'nf.h1': 'Page not found', 'nf.p': 'That link doesn’t exist. Head back to the upscaler.', 'nf.btn': 'Open the upscaler',
    },

    /* ============================== 한국어 ============================== */
    ko: {
      'title.index': 'UpscaleNest — 무료 AI 이미지 업스케일러, 브라우저에서 100% 로컬 (업로드 없음)',
      'title.faq': '자주 묻는 질문 — UpscaleNest 무료 로컬 AI 이미지 업스케일러',
      'title.about': '소개 — UpscaleNest',
      'title.privacy': '개인정보 처리방침 — UpscaleNest',
      'title.404': '페이지를 찾을 수 없음 — UpscaleNest',

      'nav.menu': '메뉴 열기',
      'nav.tool': '업스케일러', 'nav.how': '사용 방법', 'nav.why': '로컬인 이유', 'nav.faq': 'FAQ', 'nav.pro': 'Pro', 'nav.about': '소개',
      'nav.lang': '언어',

      'footer.desc': '브라우저에서 100% 실행되는 무료 AI 이미지 업스케일러. 업로드 없음, 가입 없음, 워터마크 없음 — Real-ESRGAN으로 2배·4배 업스케일 무제한.',
      'footer.tool': '도구', 'footer.learn': '정보', 'footer.legal': '법적 고지',
      'footer.home': '업스케일러', 'footer.how': '사용 방법', 'footer.faq': 'FAQ', 'footer.about': '소개',
      'footer.privacy': '개인정보 처리방침', 'footer.licenses': '제3자 라이선스',
      'footer.copy': '© 2026 UpscaleNest. 무료, 그리고 로컬.', 'footer.note': '이미지는 기기를 떠나지 않습니다.',

      'hero.eyebrow': '100% 기기 내 AI · 업로드 없음',
      'hero.h1_1': '흐릿한 이미지를', 'hero.h1_grad': '2배·4배로', 'hero.h1_2': '브라우저에서 바로 선명하게',
      'hero.lead': '오래된 사진, 저해상도 상품컷, 작은 로고를 다시 선명하게. UpscaleNest는 Real-ESRGAN AI 모델을 여러분의 기기에서 직접 실행합니다. 무료·무제한, 가입 없음, 워터마크 없음. 이미지는 절대 업로드되지 않습니다.',
      'chip.unlimited': '무제한·무료', 'chip.nosignup': '가입 불필요', 'chip.nowatermark': '워터마크 없음', 'chip.noupload': '업로드 없음',

      'tool.head': '무료 로컬 업스케일러', 'tool.badge': '무료',
      'dz.title': '여기에 이미지를 놓으세요', 'dz.sub': '또는 Ctrl+V / ⌘+V 로 붙여넣기',
      'dz.choose': '이미지 선택', 'dz.paste': '붙여넣기', 'dz.sample': '샘플 이미지로 해 보기',
      'dz.hint': 'PNG, JPG, WebP · 최대 2400만 화소 출력 · 기기에서 처리',
      'dz.aria': '이미지 선택, 여기로 끌어다 놓기, 또는 Ctrl+V로 붙여넣기',

      'ready.fileinfo': '{w} × {h} px · {fmt} · {size}',
      'ready.alpha_tag': '투명도 유지',
      'scale.label': '업스케일 배율', 'scale.2x': '2배', 'scale.2x_sub': '빠름', 'scale.4x': '4배', 'scale.4x_sub': '최대 디테일',
      'ready.output_label': '출력 크기', 'ready.output': '{w} × {h} px',
      'ready.go': '{s}배로 업스케일', 'ready.other': '다른 이미지 선택',

      'proc.title': '기기에서 업스케일 중…', 'proc.cancel': '취소',
      'step.model': 'AI 모델 불러오기', 'step.engine': '로컬 AI 엔진 시작', 'step.up': '타일 단위로 업스케일',
      'step.engine_meta_gpu': 'WebGPU', 'step.engine_meta_wasm': 'WebAssembly (CPU)',
      'proc.tile': '타일 {done} / {total}', 'proc.elapsed': '{s}초',
      'proc.model_meta': '{mb} MB · 첫 실행 후 캐시됨',
      'proc.note': '이 탭을 열어 두세요. 모든 픽셀이 기기 안에서 처리됩니다 — 아무것도 업로드되지 않습니다.',

      'result.title': '업스케일 결과', 'result.badge': '완료',
      'result.meta': '{sw} × {sh} → {dw} × {dh} px · {s}배 · {backend} · {t}초',
      'result.stat.source': '원본', 'result.stat.output': '출력', 'result.stat.engine': '엔진',
      'result.stat.time': '시간', 'result.stat.tiles': '타일',
      'cmp.before': '원본', 'cmp.after': '업스케일 {s}배',
      'cmp.aria': '비교 슬라이더: 좌우로 드래그해 업스케일 결과 보기',
      'export.format': '형식', 'export.quality': '품질', 'export.download': '{fmt} 다운로드', 'export.new': '새 이미지',
      'export.fineprint': '파일은 브라우저에서 다시 인코딩되므로 EXIF·GPS 메타데이터가 제거됩니다. JPG는 투명 영역을 흰색으로 채웁니다.',

      'err.title': '이미지를 업스케일하지 못했습니다',
      'err.unsupported': '지원하지 않는 파일입니다. PNG, JPG 또는 WebP 파일을 선택하세요.',
      'err.decode': '이미지를 열 수 없습니다. 손상되었거나 지원하지 않는 형식일 수 있습니다.',
      'err.too_big': '이미지가 너무 큽니다: {s}배 기준 {w} × {h} px이(가) 출력 한도 {max} 메가픽셀을 넘습니다. 더 작은 이미지로 시도하세요.',
      'err.dim': '{s}배이면 긴 변이 {side} px이 되어 캔버스 한도 {max} px를 넘습니다. 2배를 사용하세요.',
      'err.placeholder_title': '이미지를 불러오지 못했습니다',
      'err.run': '업스케일 엔진이 예기치 않게 멈췄습니다. 다시 시도하세요 — GPU가 실패하면 자동으로 CPU 경로로 전환됩니다.',
      'err.retry': '다시 시도', 'err.new': '다른 이미지 선택', 'err.cancelled': '업스케일을 취소했습니다.',

      'engine.idle': 'AI 엔진 대기 중 — 첫 업스케일 때 불러옵니다 (WebGPU 2.4 MB / CPU 4.9 MB, 이후 캐시)',
      'engine.loading': '로컬 AI 엔진을 불러오는 중…',
      'engine.ready_gpu': 'AI 엔진 준비 완료 — WebGPU 가속 (Real-ESRGAN x4v3 · BSD-3-Clause)',
      'engine.ready_wasm': 'AI 엔진 준비 완료 — CPU의 WebAssembly (Real-ESRGAN x4v3 · BSD-3-Clause)',
      'engine.error': 'AI 엔진을 시작하지 못했습니다: {msg}',
      'tool.note': '100% 기기 내 처리 · 업로드 없음 · 무제한 · 워터마크 없음',
      'toast.saved': '{name} 저장됨',

      'how.kicker': '사용 방법', 'how.h2': '세 단계로 흐릿함에서 선명함으로',
      'how.p': '계정도, 대기열도, 업로드도 없습니다. 업스케일 전 과정이 이 탭 안에서 끝납니다.',
      'how.1.t': '이미지 추가', 'how.1.p': '끌어다 놓기, Ctrl+V로 붙여넣기, 파일 선택, 또는 내장 샘플을 사용하세요. PNG, JPG, WebP를 지원합니다.',
      'how.2.t': '로컬 AI로 업스케일', 'how.2.p': 'Real-ESRGAN general-x4v3 모델이 윤곽과 미세 디테일을 한 번에 4배로 복원합니다. 큰 이미지는 겹치는 256 px 타일로 나눠 처리해 메모리를 아낍니다.',
      'how.3.t': '비교하고 다운로드', 'how.3.p': '원본과 결과를 슬라이더로 비교한 뒤 원본 해상도 기준 정확히 2배 또는 4배로 PNG, JPG, WebP로 내보내세요.',

      'why.kicker': 'UpscaleNest를 쓰는 이유', 'why.h2': '사진을 볼모로 잡지 않는 무료 업스케일러',
      'why.p': '많은 "무료" 업스케일러는 하루 1장, 가입 필수, 워터마크, 4배 유료화로 막고 사진을 서버에 올리게 합니다. UpscaleNest는 그 어느 것도 하지 않습니다.',
      'why.1.t': '사진은 기기에 그대로', 'why.1.p': '디코딩, AI 추론, 내보내기 모두 브라우저에서 실행됩니다. 이미지 픽셀은 서버로 전송되지 않습니다 — 네트워크 탭에서 확인해 보세요.',
      'why.2.t': '한도·계정·워터마크 없음', 'why.2.p': '2배·4배 업스케일 무제한·무료. 크레딧, 일일 한도, 가입, 결과물 워터마크가 없습니다.',
      'why.3.t': '단순 확대가 아닌 진짜 디테일', 'why.3.p': '신경망 초해상도 모델이 질감, 윤곽, 압축 아티팩트를 복원합니다. 픽셀을 단순히 늘린 것보다 훨씬 선명합니다.',
      'why.4.t': '전후 비교 슬라이더', 'why.4.p': '이미지를 좌우로 드래그해 다운로드 전에 원본과 결과를 나란히 비교하세요.',
      'why.5.t': 'PNG·JPG·WebP 내보내기', 'why.5.p': '원본 너비와 높이의 정확히 2배 또는 4배로 내보냅니다. 다시 인코딩하므로 EXIF·GPS 메타데이터가 제거됩니다.',
      'why.6.t': '상업적 이용 가능', 'why.6.p': 'Real-ESRGAN 모델은 BSD-3-Clause, onnxruntime-web은 MIT — 결과물을 상업적으로 사용할 수 있습니다. 원본 이미지의 권리는 확인하세요.',
      'why.note': '솔직한 한계: AI 업스케일은 없는 디테일을 추측해 채웁니다 — 증거·복원용 도구가 아닙니다. 얼굴, 글자, 문서는 과도하게 매끄럽거나 변형돼 보일 수 있으니 원본은 보관하세요. WebGPU가 없으면 큰 사진은 느립니다(CPU만 사용).',
      'stat.1.num': '2.4 MB', 'stat.1.label': 'WebGPU용 AI 모델 크기',
      'stat.2.num': '100%', 'stat.2.label': '기기에서 계산',
      'stat.3.num': '0', 'stat.3.label': '업로드된 이미지',
      'stat.4.num': '2배 / 4배', 'stat.4.label': '무료·무제한',

      'cmp.kicker': '비교', 'cmp.h2': 'UpscaleNest와 일반 무료 온라인 업스케일러 비교',
      'cmp.p': '많은 무료 서비스는 한도가 빡빡하고 사진을 자기 서버에서 처리합니다. 2026년 기준 일반적인 모습은 다음과 같습니다.',
      'cmp.feature': '항목', 'cmp.typical': '일반적인 무료 온라인 업스케일러', 'cmp.ours': 'UpscaleNest',
      'cmp.r1': '무료 사용량', 'cmp.r1.a': '보통 하루 1장, 3크레딧, 월 20장', 'cmp.r1.b': '무제한',
      'cmp.r2': '가입 필요', 'cmp.r2.a': '4배나 전체 해상도에 필요', 'cmp.r2.b': '없음',
      'cmp.r3': '워터마크', 'cmp.r3.a': '무료 결과물에 흔함', 'cmp.r3.b': '없음',
      'cmp.r4': '4배 업스케일', 'cmp.r4.a': '보통 유료', 'cmp.r4.b': '무료',
      'cmp.r5': '처리 위치', 'cmp.r5.a': '그들의 서버 — 사진 업로드됨', 'cmp.r5.b': '내 기기 — 업로드 없음',
      'cmp.r6': '파일 크기 제한', 'cmp.r6.a': '보통 5~10 MB', 'cmp.r6.b': '기기 메모리 한도 내(최대 2400만 화소)',
      'cmp.note': '인기 무료 업스케일링 서비스에서 흔히 보이는 패턴과 비교했습니다(2026). 정책은 바뀔 수 있으니 각 서비스를 확인하세요.',

      'faq.kicker': 'FAQ', 'faq.h2': '자주 묻는 질문', 'faq.p': '짧은 답변입니다. 자세한 내용은 FAQ 페이지에 있습니다.', 'faq.more': 'FAQ 전체 보기',
      'faq.q1': 'UpscaleNest는 정말 무료인가요?',
      'faq.a1': '<p>네. 2배·4배 업스케일은 가입도 워터마크도 없이 무료·무제한입니다. AI 모델이 기기에서 실행되므로 이미지당 서버 비용이 들지 않습니다.</p>',
      'faq.q2': '이미지가 서버로 업로드되나요?',
      'faq.a2': '<p>아니요. 이미지는 브라우저 안에서만 디코딩·업스케일·내보내기 됩니다. 내려받는 것은 페이지 자체, ONNX Runtime 라이브러리(jsDelivr), 이 사이트의 AI 모델 파일뿐이며 이후에는 브라우저에 캐시됩니다.</p>',
      'faq.q3': '어떻게 업스케일하나요?',
      'faq.a3': '<p>PNG, JPG, WebP를 상자에 끌어다 놓거나(또는 Ctrl+V로 붙여넣기) 2배·4배를 고르고 <strong>업스케일</strong>을 누르세요. 슬라이더로 비교한 뒤 PNG, JPG, WebP로 다운로드하면 됩니다.</p>',
      'faq.q4': '2배와 4배의 차이는 무엇인가요?',
      'faq.a4': '<p>모델은 원래 4배입니다. 2배는 같은 4배 모델을 돌린 뒤 결과를 절반으로 줄여 더 빠르고 부드럽습니다. 4배는 신경망 디테일을 그대로 유지해 가장 선명합니다.</p>',
      'faq.q5': '출력 크기와 형식은 어떻게 되나요?',
      'faq.a5': '<p>원본 너비와 높이의 정확히 2배 또는 4배이며 축소되지 않습니다. PNG, JPG, WebP로 내보낼 수 있고 출력 한도는 2400만 화소(예: 6000 × 4000)입니다.</p>',
      'faq.q6': '어떤 AI 모델을 쓰고 라이선스는 무엇인가요?',
      'faq.a6': '<p>Xintao Wang의 Real-ESRGAN general-x4v3(BSD-3-Clause)를 ONNX로 변환해 onnxruntime-web(MIT)으로 실행합니다. 둘 다 상업적 이용을 허용하며 가중치는 공식 Real-ESRGAN 배포본과 동일합니다.</p>',
      'faq.q7': '오프라인에서도 동작하나요?',
      'faq.a7': '<p>첫 실행 후 모델과 런타임이 브라우저 캐시에 저장되어 재방문 시 빠르게 시작됩니다. 완전한 오프라인 PWA 모드는 Pro에 계획되어 있습니다.</p>',
      'faq.q8': '휴대폰에서도 되나요?',
      'faq.a8': '<p>최신 모바일 브라우저에서 됩니다. 다만 휴대폰은 메모리가 적고 대부분 아직 WebGPU가 없어 작은 이미지(약 100만 화소 이하)가 적합합니다. WebGPU를 지원하는 데스크톱 Chrome·Edge가 가장 빠릅니다.</p>',
      'faq.q9': '결과물을 상업적으로 써도 되나요?',
      'faq.a9': '<p>네. 모델 라이선스(BSD-3-Clause)가 상업 이용을 허용하며 결과물은 사용자의 것입니다. 원본 사진의 권리는 직접 확인하세요.</p>',
      'faq.q10': '어떤 컴퓨터에서는 왜 느린가요?',
      'faq.a10': '<p>WebGPU가 없으면 모델이 WebAssembly 단일 스레드로 CPU에서 돌기 때문에(깃허브 페이지는 교차 출처 격리를 켤 수 없음) 몇 배 더 오래 걸립니다. WebGPU를 지원하는 빠른 GPU에서는 512 × 512 이미지를 1초 안에 처리합니다.</p>',
      'faq.q11': 'PNG 투명도도 유지되나요?',
      'faq.a11': '<p>네. 투명한 이미지는 알파 채널도 모델로 업스케일하며 PNG로 내보내면 유지됩니다. JPG는 투명 영역을 흰색으로 채우고 WebP는 알파를 유지합니다.</p>',
      'faq.q12': '얼굴·글자·스캔 문서에도 잘 맞나요?',
      'faq.a12': '<p>사진, 그림, 상품 이미지에 맞춰져 있습니다. AI 업스케일은 그럴듯한 디테일을 만들어 내므로 얼굴이 과하게 매끄러워지거나 작은 글자가 왜곡될 수 있습니다. 증거나 기록용으로 쓰지 말고 원본을 보관하며 문서에는 별도 도구를 쓰세요.</p>',

      'pro.kicker': 'Pro', 'pro.soon': '출시 예정 · 계획', 'pro.h2': 'UpscaleNest Pro — $9 일회성',
      'pro.p': '이미지를 많이 다루는 파워 유저를 위한 버전입니다. 유료 기능은 이후 버전에 예정되어 있으며, 무료 업스케일러는 계속 무료·무제한입니다.',
      'pro.price_sub': '일회성 · 계획 중, 아직 판매 전',
      'pro.f1': '배치 업스케일 + ZIP 다운로드 — 한 번에 최대 30장',
      'pro.f2': '최고 품질 Real-ESRGAN x4plus 모델과 8배 출력',
      'pro.f3': '대형 입력 멀티타일 엔진, 전후 비교 일괄 저장',
      'pro.f4': '오프라인 PWA 팩과 새 모델 우선 제공',
      'pro.cta': '예정 — 아직 이용 불가',
      'pro.note': '현재 결제는 받지 않습니다. 무료 도구는 계속 무료입니다: 2배·4배 무제한, 워터마크 없음.',

      'cta.h2': '흐릿한 이미지를 선명하게 만들어 볼까요?', 'cta.p': '내 사진으로 바로 해 보세요 — 아무것도 브라우저를 떠나지 않습니다.', 'cta.btn': '지금 업스케일하기',

      'page.faq.h1': '자주 묻는 질문', 'page.faq.lead': 'UpscaleNest, AI 모델, 개인정보, 한도에 관한 모든 것.',
      'page.about.h1': 'UpscaleNest 소개', 'page.about.lead': '무료·프라이빗·기기 내 실행 AI 이미지 업스케일러.',
      'page.privacy.h1': '개인정보 처리방침', 'page.privacy.lead': '짧게: 이미지는 기기를 떠나지 않습니다. 자세한 내용은 아래와 같습니다.',
      'page.lang_note': '이 페이지는 English, 한국어, 日本語, Español, Deutsch로 제공되며 헤더의 언어 메뉴로 바꿀 수 있습니다. 본문은 영어로 작성되어 있습니다.',
      'nf.h1': '페이지를 찾을 수 없습니다', 'nf.p': '링크가 존재하지 않습니다. 업스케일러로 돌아가세요.', 'nf.btn': '업스케일러 열기',
    },

    /* ============================== 日本語 ============================== */
    ja: {
      'title.index': 'UpscaleNest — 無料AI画像アップスケーラー、ブラウザ内で100%ローカル（アップロードなし）',
      'title.faq': 'よくある質問 — UpscaleNest 無料ローカルAI画像アップスケーラー',
      'title.about': '概要 — UpscaleNest',
      'title.privacy': 'プライバシーポリシー — UpscaleNest',
      'title.404': 'ページが見つかりません — UpscaleNest',

      'nav.menu': 'メニューを開く',
      'nav.tool': 'アップスケーラー', 'nav.how': '使い方', 'nav.why': 'ローカルな理由', 'nav.faq': 'FAQ', 'nav.pro': 'Pro', 'nav.about': '概要',
      'nav.lang': '言語',

      'footer.desc': 'ブラウザ内で100%動く無料のAI画像アップスケーラー。アップロードなし・登録なし・透かしなし — Real-ESRGANで2倍・4倍を無制限に。',
      'footer.tool': 'ツール', 'footer.learn': '情報', 'footer.legal': '法的情報',
      'footer.home': 'アップスケーラー', 'footer.how': '使い方', 'footer.faq': 'FAQ', 'footer.about': '概要',
      'footer.privacy': 'プライバシーポリシー', 'footer.licenses': 'サードパーティライセンス',
      'footer.copy': '© 2026 UpscaleNest. 無料、そしてローカル。', 'footer.note': '画像がデバイスの外に出ることはありません。',

      'hero.eyebrow': '100% オンデバイスAI · アップロードなし',
      'hero.h1_1': 'ぼやけた画像を', 'hero.h1_grad': '2倍・4倍に', 'hero.h1_2': 'ブラウザでそのまま鮮明に',
      'hero.lead': '古い写真や低解像度の商品画像、小さなロゴをもう一度くっきりと。UpscaleNestはReal-ESRGAN AIモデルをあなたのデバイス上で実行します。無料・無制限、登録不要、透かしなし。画像はアップロードされません。',
      'chip.unlimited': '無制限・無料', 'chip.nosignup': '登録不要', 'chip.nowatermark': '透かしなし', 'chip.noupload': 'アップロードなし',

      'tool.head': '無料ローカルアップスケーラー', 'tool.badge': '無料',
      'dz.title': 'ここに画像をドロップ', 'dz.sub': 'または Ctrl+V / ⌘+V で貼り付け',
      'dz.choose': '画像を選択', 'dz.paste': '貼り付け', 'dz.sample': 'サンプル画像で試す',
      'dz.hint': 'PNG・JPG・WebP · 最大2400万画素出力 · デバイス上で処理',
      'dz.aria': '画像を選択、ここにドラッグ＆ドロップ、または Ctrl+V で貼り付け',

      'ready.fileinfo': '{w} × {h} px · {fmt} · {size}',
      'ready.alpha_tag': '透過を保持',
      'scale.label': '拡大倍率', 'scale.2x': '2倍', 'scale.2x_sub': '速い', 'scale.4x': '4倍', 'scale.4x_sub': '最大ディテール',
      'ready.output_label': '出力サイズ', 'ready.output': '{w} × {h} px',
      'ready.go': '{s}倍にアップスケール', 'ready.other': '別の画像を選ぶ',

      'proc.title': 'デバイス上でアップスケール中…', 'proc.cancel': 'キャンセル',
      'step.model': 'AIモデルを読み込む', 'step.engine': 'ローカルAIエンジンを起動', 'step.up': 'タイル単位でアップスケール',
      'step.engine_meta_gpu': 'WebGPU', 'step.engine_meta_wasm': 'WebAssembly (CPU)',
      'proc.tile': 'タイル {done} / {total}', 'proc.elapsed': '{s}秒',
      'proc.model_meta': '{mb} MB · 初回後にキャッシュ',
      'proc.note': 'このタブを開いたままにしてください。すべてのピクセルはデバイス内で処理され、アップロードされません。',

      'result.title': 'アップスケール結果', 'result.badge': '完了',
      'result.meta': '{sw} × {sh} → {dw} × {dh} px · {s}倍 · {backend} · {t}秒',
      'result.stat.source': '元画像', 'result.stat.output': '出力', 'result.stat.engine': 'エンジン',
      'result.stat.time': '時間', 'result.stat.tiles': 'タイル',
      'cmp.before': '元画像', 'cmp.after': 'アップスケール {s}倍',
      'cmp.aria': '比較スライダー：左右にドラッグしてアップスケール結果を表示',
      'export.format': '形式', 'export.quality': '品質', 'export.download': '{fmt} をダウンロード', 'export.new': '新しい画像',
      'export.fineprint': 'ファイルはブラウザ内で再エンコードされるため、EXIFやGPSのメタデータは削除されます。JPGでは透過部分が白で埋められます。',

      'err.title': 'この画像をアップスケールできませんでした',
      'err.unsupported': '対応していないファイルです。PNG、JPG、WebPを選んでください。',
      'err.decode': '画像を開けませんでした。破損しているか、未対応の形式の可能性があります。',
      'err.too_big': '画像が大きすぎます：{s}倍で {w} × {h} px は出力上限 {max} メガピクセルを超えています。小さい画像でお試しください。',
      'err.dim': '{s}倍だと長辺が {side} px となり、キャンバス上限 {max} px を超えます。2倍をお使いください。',
      'err.placeholder_title': '画像を読み込めませんでした',
      'err.run': 'アップスケールエンジンが予期せず停止しました。もう一度お試しください — GPUで失敗した場合は自動的にCPU経路に切り替わります。',
      'err.retry': '再試行', 'err.new': '別の画像を選ぶ', 'err.cancelled': 'アップスケールをキャンセルしました。',

      'engine.idle': 'AIエンジン待機中 — 初回アップスケール時に読み込みます（WebGPU 2.4 MB / CPU 4.9 MB、以降キャッシュ）',
      'engine.loading': 'ローカルAIエンジンを読み込み中…',
      'engine.ready_gpu': 'AIエンジン準備完了 — WebGPUアクセラレーション（Real-ESRGAN x4v3 · BSD-3-Clause）',
      'engine.ready_wasm': 'AIエンジン準備完了 — CPU上のWebAssembly（Real-ESRGAN x4v3 · BSD-3-Clause）',
      'engine.error': 'AIエンジンを起動できませんでした: {msg}',
      'tool.note': '100% オンデバイス · アップロードなし · 無制限 · 透かしなし',
      'toast.saved': '{name} を保存しました',

      'how.kicker': '使い方', 'how.h2': '3ステップでぼやけから鮮明へ',
      'how.p': 'アカウントも待ち行列もアップロードも不要。処理はすべてこのタブの中で完了します。',
      'how.1.t': '画像を追加', 'how.1.p': 'ドラッグ＆ドロップ、Ctrl+Vでの貼り付け、ファイル選択、または内蔵サンプルをお使いください。PNG・JPG・WebPに対応。',
      'how.2.t': 'ローカルAIで拡大', 'how.2.p': 'Real-ESRGAN general-x4v3モデルが輪郭と細部を一気に4倍へ復元。大きな画像は重なりのある256 pxタイルで処理し、メモリを抑えます。',
      'how.3.t': '比較してダウンロード', 'how.3.p': '元画像と結果をスライダーで見比べ、元の解像度のちょうど2倍または4倍でPNG・JPG・WebPとして書き出します。',

      'why.kicker': 'UpscaleNestの理由', 'why.h2': '写真を人質にしない無料アップスケーラー',
      'why.p': '多くの「無料」アップスケーラーは1日1枚、登録必須、透かし、4倍は有料という制限を設け、写真をサーバーにアップロードさせます。UpscaleNestはそのどれも行いません。',
      'why.1.t': '写真はデバイスの中に', 'why.1.p': 'デコード、AI推論、書き出しはすべてブラウザ内で実行。画像のピクセルがサーバーへ送られることはありません — ネットワークタブで確認できます。',
      'why.2.t': '制限なし・登録なし・透かしなし', 'why.2.p': '2倍・4倍のアップスケールが無制限・無料。クレジットも1日の上限も登録も、結果の透かしもありません。',
      'why.3.t': '単なる拡大ではない本物のディテール', 'why.3.p': 'ニューラル超解像モデルが質感、輪郭、圧縮ノイズを再構成します。ピクセルを引き伸ばすだけよりはるかに鮮明です。',
      'why.4.t': 'ビフォー／アフタースライダー', 'why.4.p': '画像の上を左右にドラッグして、ダウンロード前に元画像と結果を並べて比較できます。',
      'why.5.t': 'PNG・JPG・WebPで書き出し', 'why.5.p': '元の幅と高さのちょうど2倍または4倍で書き出し。再エンコードされるのでEXIF・GPSメタデータは除去されます。',
      'why.6.t': '商用利用OK', 'why.6.p': 'Real-ESRGANモデルはBSD-3-Clause、onnxruntime-webはMIT — 結果は商用利用できます。元画像の権利は確認してください。',
      'why.note': '正直な限界：AIアップスケールは失われたディテールを推測して補います — 証拠・復元用ツールではありません。顔や文字、書類は滑らかすぎたり変形したりすることがあります。原本は保管してください。WebGPUがないと大きな写真は遅くなります（CPUのみ）。',
      'stat.1.num': '2.4 MB', 'stat.1.label': 'WebGPU用AIモデルサイズ',
      'stat.2.num': '100%', 'stat.2.label': 'デバイス上で計算',
      'stat.3.num': '0', 'stat.3.label': 'アップロードした画像',
      'stat.4.num': '2倍 / 4倍', 'stat.4.label': '無料・無制限',

      'cmp.kicker': '比較', 'cmp.h2': 'UpscaleNestと一般的な無料オンラインアップスケーラーの比較',
      'cmp.p': '無料サービスは厳しい制限を設け、写真を自社サーバーで処理するものが多くあります。2026年時点の一般的な傾向は次のとおりです。',
      'cmp.feature': '項目', 'cmp.typical': '一般的な無料オンラインアップスケーラー', 'cmp.ours': 'UpscaleNest',
      'cmp.r1': '無料枠', 'cmp.r1.a': '1日1枚、3クレジット、月20枚など', 'cmp.r1.b': '無制限',
      'cmp.r2': '登録', 'cmp.r2.a': '4倍やフル解像度で必要なことが多い', 'cmp.r2.b': '不要',
      'cmp.r3': '透かし', 'cmp.r3.a': '無料結果によくある', 'cmp.r3.b': 'なし',
      'cmp.r4': '4倍アップスケール', 'cmp.r4.a': '有料が多い', 'cmp.r4.b': '無料',
      'cmp.r5': '処理の場所', 'cmp.r5.a': '先方サーバー — 写真がアップロードされる', 'cmp.r5.b': '自分のデバイス — アップロードなし',
      'cmp.r6': 'ファイルサイズ上限', 'cmp.r6.a': '5〜10 MBが多い', 'cmp.r6.b': 'デバイスのメモリ次第（最大2400万画素）',
      'cmp.note': '人気の無料アップスケーリングサービスでよく見られる傾向との比較です（2026年）。内容は変わるため各社でご確認ください。',

      'faq.kicker': 'FAQ', 'faq.h2': 'よくある質問', 'faq.p': '短い回答です。詳しくはFAQページへ。', 'faq.more': 'FAQをすべて見る',
      'faq.q1': 'UpscaleNestは本当に無料ですか？',
      'faq.a1': '<p>はい。2倍・4倍のアップスケールは登録も透かしもなく無料・無制限です。AIモデルがデバイス上で動くため、1枚あたりのサーバー費用はかかりません。</p>',
      'faq.q2': '画像はサーバーにアップロードされますか？',
      'faq.a2': '<p>いいえ。画像はブラウザ内だけでデコード、アップスケール、書き出しされます。ダウンロードするのはページ本体、ONNX Runtimeライブラリ（jsDelivr）、このサイトのAIモデルファイルのみで、その後はブラウザにキャッシュされます。</p>',
      'faq.q3': 'どうやってアップスケールしますか？',
      'faq.a3': '<p>PNG・JPG・WebPをボックスにドロップ（またはCtrl+Vで貼り付け）し、2倍か4倍を選んで<strong>アップスケール</strong>を押します。スライダーで比較してPNG・JPG・WebPでダウンロードできます。</p>',
      'faq.q4': '2倍と4倍の違いは？',
      'faq.a4': '<p>モデルは本来4倍です。2倍は同じ4倍モデルを実行して結果を半分に縮小するので速く滑らか。4倍はニューラルのディテールをそのまま保ち最も鮮明です。</p>',
      'faq.q5': '出力サイズと形式は？',
      'faq.a5': '<p>元の幅と高さのちょうど2倍または4倍で、縮小はしません。PNG・JPG・WebPで書き出せ、出力上限は2400万画素（例：6000 × 4000）です。</p>',
      'faq.q6': '使っているAIモデルとライセンスは？',
      'faq.a6': '<p>Xintao Wang氏のReal-ESRGAN general-x4v3（BSD-3-Clause）をONNXに変換し、onnxruntime-web（MIT）で実行しています。いずれも商用利用可能で、重みは公式Real-ESRGANリリースと同一です。</p>',
      'faq.q7': 'オフラインでも動きますか？',
      'faq.a7': '<p>初回実行後、モデルとランタイムはブラウザのキャッシュに保存されるため再訪時はすぐに始まります。完全なオフラインPWAモードはProで予定しています。</p>',
      'faq.q8': 'スマートフォンでも使えますか？',
      'faq.a8': '<p>最新のモバイルブラウザで使えます。ただしスマホはメモリが少なく、まだWebGPUがないことが多いため、小さな画像（約100万画素まで）がおすすめです。WebGPU対応のデスクトップChrome/Edgeが最速です。</p>',
      'faq.q9': '結果を商用に使えますか？',
      'faq.a9': '<p>はい。モデルのライセンス（BSD-3-Clause）は商用利用を認めており、結果はあなたのものです。元写真の権利は確認してください。</p>',
      'faq.q10': '環境によって遅いのはなぜ？',
      'faq.a10': '<p>WebGPUがないと、WebAssemblyのシングルスレッドでCPU実行になるため（GitHub Pagesではクロスオリジン分離を有効にできない）、数倍時間がかかります。WebGPU対応の高速GPUなら512 × 512を1秒未満で処理します。</p>',
      'faq.q11': 'PNGの透過は保持されますか？',
      'faq.a11': '<p>はい。透過画像ではアルファチャンネルもモデルでアップスケールし、PNG書き出しで保持されます。JPGは透過部分を白で埋め、WebPはアルファを保持します。</p>',
      'faq.q12': '顔・文字・スキャン書類に向いていますか？',
      'faq.a12': '<p>写真、イラスト、商品画像向けに調整されています。AIはもっともらしいディテールを作り出すため、顔が滑らかになりすぎたり小さな文字が歪んだりします。証拠や記録には使わず、原本を保管して書類には専用ツールをお使いください。</p>',

      'pro.kicker': 'Pro', 'pro.soon': '近日公開 · 計画中', 'pro.h2': 'UpscaleNest Pro — $9 買い切り',
      'pro.p': '多くの画像を扱うパワーユーザー向け。有料機能は将来のリリースで予定しており、無料アップスケーラーは無料・無制限のままです。',
      'pro.price_sub': '買い切り · 計画中、未販売',
      'pro.f1': 'バッチ処理＋ZIPダウンロード — 一度に最大30枚',
      'pro.f2': '最高品質のReal-ESRGAN x4plusモデルと8倍出力',
      'pro.f3': '大入力マルチタイルエンジンとビフォー／アフター一括保存',
      'pro.f4': 'オフラインPWAパックと新モデルの優先提供',
      'pro.cta': '予定 — まだ利用できません',
      'pro.note': '現在お支払いは発生しません。無料ツールはこれからも無料です：2倍・4倍無制限、透かしなし。',

      'cta.h2': 'ぼやけた画像を鮮明にしてみませんか？', 'cta.p': 'ご自身の写真ですぐお試しください — ブラウザの外には何も出ません。', 'cta.btn': '今すぐアップスケール',

      'page.faq.h1': 'よくある質問', 'page.faq.lead': 'UpscaleNest、AIモデル、プライバシー、制限について。',
      'page.about.h1': 'UpscaleNestについて', 'page.about.lead': '無料でプライベートなオンデバイスAI画像アップスケーラー。',
      'page.privacy.h1': 'プライバシーポリシー', 'page.privacy.lead': '結論：画像はデバイスの外に出ません。詳細は以下です。',
      'page.lang_note': 'このページは English, 한국어, 日本語, Español, Deutsch で利用でき、ヘッダーの言語メニューで切り替えられます。本文は英語です。',
      'nf.h1': 'ページが見つかりません', 'nf.p': 'そのリンクは存在しません。アップスケーラーにお戻りください。', 'nf.btn': 'アップスケーラーを開く',
    },

    /* ============================== Español ============================== */
    es: {
      'title.index': 'UpscaleNest — Escalador de imágenes con IA gratis, 100 % en tu navegador (sin subidas)',
      'title.faq': 'Preguntas frecuentes — UpscaleNest, escalador de imágenes con IA local gratis',
      'title.about': 'Acerca de — UpscaleNest',
      'title.privacy': 'Política de privacidad — UpscaleNest',
      'title.404': 'Página no encontrada — UpscaleNest',

      'nav.menu': 'Abrir menú',
      'nav.tool': 'Escalador', 'nav.how': 'Cómo funciona', 'nav.why': 'Por qué local', 'nav.faq': 'FAQ', 'nav.pro': 'Pro', 'nav.about': 'Acerca de',
      'nav.lang': 'Idioma',

      'footer.desc': 'Escalador de imágenes con IA gratis que funciona 100 % en tu navegador. Sin subidas, sin registro, sin marca de agua — 2× y 4× ilimitados con Real-ESRGAN.',
      'footer.tool': 'Herramienta', 'footer.learn': 'Información', 'footer.legal': 'Legal',
      'footer.home': 'Escalador', 'footer.how': 'Cómo funciona', 'footer.faq': 'FAQ', 'footer.about': 'Acerca de',
      'footer.privacy': 'Política de privacidad', 'footer.licenses': 'Licencias de terceros',
      'footer.copy': '© 2026 UpscaleNest. Gratis y local.', 'footer.note': 'Tus imágenes nunca salen de tu dispositivo.',

      'hero.eyebrow': 'IA 100 % en tu dispositivo · Sin subidas',
      'hero.h1_1': 'Amplía imágenes borrosas', 'hero.h1_grad': '2× o 4×', 'hero.h1_2': 'directamente en tu navegador',
      'hero.lead': 'Vuelve a hacer nítidas fotos antiguas, imágenes de producto de baja resolución y logos pequeños. UpscaleNest ejecuta el modelo de IA Real-ESRGAN en tu propio dispositivo: gratis, ilimitado, sin registro y sin marca de agua. Tu imagen nunca se sube.',
      'chip.unlimited': 'Ilimitado y gratis', 'chip.nosignup': 'Sin registro', 'chip.nowatermark': 'Sin marca de agua', 'chip.noupload': 'Sin subidas',

      'tool.head': 'Escalador local gratis', 'tool.badge': 'Gratis',
      'dz.title': 'Arrastra una imagen aquí', 'dz.sub': 'o pégala con Ctrl+V / ⌘+V',
      'dz.choose': 'Elegir imagen', 'dz.paste': 'Pegar', 'dz.sample': 'Probar con una imagen de ejemplo',
      'dz.hint': 'PNG, JPG o WebP · hasta 24 MP de salida · se procesa en tu dispositivo',
      'dz.aria': 'Elige una imagen, arrástrala aquí o pégala con Ctrl+V',

      'ready.fileinfo': '{w} × {h} px · {fmt} · {size}',
      'ready.alpha_tag': 'Transparencia conservada',
      'scale.label': 'Factor de ampliación', 'scale.2x': '2×', 'scale.2x_sub': 'rápido', 'scale.4x': '4×', 'scale.4x_sub': 'máximo detalle',
      'ready.output_label': 'Tamaño de salida', 'ready.output': '{w} × {h} px',
      'ready.go': 'Ampliar {s}×', 'ready.other': 'Elegir otra imagen',

      'proc.title': 'Ampliando en tu dispositivo…', 'proc.cancel': 'Cancelar',
      'step.model': 'Cargar modelo de IA', 'step.engine': 'Iniciar motor de IA local', 'step.up': 'Ampliar por mosaicos',
      'step.engine_meta_gpu': 'WebGPU', 'step.engine_meta_wasm': 'WebAssembly (CPU)',
      'proc.tile': 'Mosaico {done} / {total}', 'proc.elapsed': '{s} s',
      'proc.model_meta': '{mb} MB · se guarda en caché tras la primera vez',
      'proc.note': 'Mantén esta pestaña abierta. Cada píxel se queda en tu dispositivo: no se sube nada.',

      'result.title': 'Resultado ampliado', 'result.badge': 'Listo',
      'result.meta': '{sw} × {sh} → {dw} × {dh} px · {s}× · {backend} · {t} s',
      'result.stat.source': 'Original', 'result.stat.output': 'Salida', 'result.stat.engine': 'Motor',
      'result.stat.time': 'Tiempo', 'result.stat.tiles': 'Mosaicos',
      'cmp.before': 'Original', 'cmp.after': 'Ampliado {s}×',
      'cmp.aria': 'Control de comparación: arrastra a izquierda o derecha para ver el resultado',
      'export.format': 'Formato', 'export.quality': 'Calidad', 'export.download': 'Descargar {fmt}', 'export.new': 'Nueva imagen',
      'export.fineprint': 'Los archivos se recodifican en tu navegador, así que se eliminan los metadatos EXIF y GPS. JPG rellena las zonas transparentes con blanco.',

      'err.title': 'No se pudo ampliar esa imagen',
      'err.unsupported': 'Ese archivo no es una imagen compatible. Elige un archivo PNG, JPG o WebP.',
      'err.decode': 'No se pudo abrir la imagen. Puede estar dañada o usar un formato no compatible.',
      'err.too_big': 'La imagen es demasiado grande: {w} × {h} px a {s}× supera el límite de salida de {max} megapíxeles. Empieza con una imagen más pequeña.',
      'err.dim': 'Con {s}× el lado más largo sería de {side} px, por encima del límite de lienzo de {max} px. Usa 2×.',
      'err.placeholder_title': 'No se pudo cargar la imagen',
      'err.run': 'El motor de ampliación se detuvo inesperadamente. Inténtalo de nuevo: si falla la GPU, se cambia automáticamente a la ruta de CPU.',
      'err.retry': 'Reintentar', 'err.new': 'Elegir otra imagen', 'err.cancelled': 'Ampliación cancelada.',

      'engine.idle': 'Motor de IA en espera — se carga en la primera ampliación (2,4 MB con WebGPU / 4,9 MB con CPU; luego queda en caché)',
      'engine.loading': 'Cargando el motor de IA local…',
      'engine.ready_gpu': 'Motor de IA listo — aceleración WebGPU (Real-ESRGAN x4v3 · BSD-3-Clause)',
      'engine.ready_wasm': 'Motor de IA listo — WebAssembly en CPU (Real-ESRGAN x4v3 · BSD-3-Clause)',
      'engine.error': 'No se pudo iniciar el motor de IA: {msg}',
      'tool.note': '100 % en tu dispositivo · Sin subidas · Ilimitado · Sin marca de agua',
      'toast.saved': 'Guardado {name}',

      'how.kicker': 'Cómo funciona', 'how.h2': 'De borroso a nítido en tres pasos',
      'how.p': 'Sin cuenta, sin colas, sin subidas. Todo el proceso ocurre dentro de esta pestaña.',
      'how.1.t': 'Añade una imagen', 'how.1.p': 'Arrastra y suelta, pega desde el portapapeles con Ctrl+V, elige un archivo o prueba el ejemplo incluido. Se admiten PNG, JPG y WebP.',
      'how.2.t': 'La IA local la amplía', 'how.2.p': 'El modelo Real-ESRGAN general-x4v3 reconstruye bordes y detalles finos, 4× cada vez. Las imágenes grandes se procesan en mosaicos superpuestos de 256 px para mantener la memoria baja.',
      'how.3.t': 'Compara y descarga', 'how.3.p': 'Desliza entre el original y el resultado y exporta en PNG, JPG o WebP a exactamente 2× o 4× la resolución original.',

      'why.kicker': 'Por qué UpscaleNest', 'why.h2': 'El escalador gratis que no secuestra tus fotos',
      'why.p': 'Muchos escaladores «gratis» te limitan a una imagen al día, exigen una cuenta, añaden marca de agua o ponen el 4× tras un pago, y suben tu foto a sus servidores. UpscaleNest no hace nada de eso.',
      'why.1.t': 'Tus fotos se quedan en tu dispositivo', 'why.1.p': 'La decodificación, la inferencia de IA y la exportación se ejecutan en tu navegador. Ningún píxel se envía a un servidor: míralo en la pestaña de red.',
      'why.2.t': 'Sin límites, sin cuenta, sin marca de agua', 'why.2.p': 'Ampliaciones 2× y 4× ilimitadas y gratis. Sin créditos, sin cupo diario, sin registro y sin marca de agua en los resultados.',
      'why.3.t': 'Detalle real, no solo estirar píxeles', 'why.3.p': 'Un modelo de superresolución neuronal reconstruye texturas, bordes y artefactos de compresión: mucho más nítido que ampliar píxeles sin más.',
      'why.4.t': 'Deslizador antes/después', 'why.4.p': 'Arrastra sobre la imagen para comparar el original y el resultado lado a lado antes de descargar.',
      'why.5.t': 'Exportación PNG, JPG y WebP', 'why.5.p': 'Exporta a exactamente 2× o 4× el ancho y alto originales. Los archivos se recodifican, así que se eliminan los metadatos EXIF y GPS.',
      'why.6.t': 'Uso comercial permitido', 'why.6.p': 'El modelo Real-ESRGAN es BSD-3-Clause y onnxruntime-web es MIT: los resultados son tuyos para uso comercial. Asegúrate de tener los derechos de la imagen original.',
      'why.note': 'Límites con honestidad: la IA inventa el detalle que falta; no es una herramienta de restauración forense. Rostros, texto y documentos pueden quedar demasiado suaves o alterados; conserva los originales. Sin WebGPU, las fotos grandes son lentas (solo CPU).',
      'stat.1.num': '2,4 MB', 'stat.1.label': 'Modelo de IA en WebGPU',
      'stat.2.num': '100 %', 'stat.2.label': 'Calculado en tu dispositivo',
      'stat.3.num': '0', 'stat.3.label': 'Imágenes subidas',
      'stat.4.num': '2× / 4×', 'stat.4.label': 'Gratis e ilimitado',

      'cmp.kicker': 'Comparativa', 'cmp.h2': 'Cómo se compara UpscaleNest con los escaladores gratis típicos',
      'cmp.p': 'Muchos servicios gratuitos aplican límites estrictos y procesan tu foto en sus servidores. Este es el patrón habitual a finales de 2026.',
      'cmp.feature': 'Característica', 'cmp.typical': 'Escalador online gratis típico', 'cmp.ours': 'UpscaleNest',
      'cmp.r1': 'Cuota gratuita', 'cmp.r1.a': 'A menudo 1 imagen al día, 3 créditos o 20 al mes', 'cmp.r1.b': 'Ilimitado',
      'cmp.r2': 'Registro obligatorio', 'cmp.r2.a': 'Frecuente para 4× o resolución completa', 'cmp.r2.b': 'Nunca',
      'cmp.r3': 'Marca de agua', 'cmp.r3.a': 'Habitual en resultados gratis', 'cmp.r3.b': 'Ninguna',
      'cmp.r4': 'Ampliación 4×', 'cmp.r4.a': 'A menudo de pago', 'cmp.r4.b': 'Gratis',
      'cmp.r5': 'Dónde se procesa', 'cmp.r5.a': 'En sus servidores — tu foto se sube', 'cmp.r5.b': 'En tu dispositivo — nunca se sube',
      'cmp.r6': 'Límite de tamaño', 'cmp.r6.a': 'A menudo 5–10 MB', 'cmp.r6.b': 'Solo por la memoria de tu dispositivo (hasta 24 MP de salida)',
      'cmp.note': 'Comparación con patrones habituales de servicios populares de escalado gratuito (2026). Las condiciones cambian: consulta cada proveedor.',

      'faq.kicker': 'FAQ', 'faq.h2': 'Preguntas frecuentes', 'faq.p': 'Respuestas breves. Más detalle en la página de FAQ.', 'faq.more': 'Leer todas las preguntas',
      'faq.q1': '¿UpscaleNest es realmente gratis?',
      'faq.a1': '<p>Sí. La ampliación 2× y 4× es gratis e ilimitada, sin registro ni marca de agua. El modelo de IA se ejecuta en tu dispositivo, así que no hay costo de servidor por imagen.</p>',
      'faq.q2': '¿Se suben mis imágenes a un servidor?',
      'faq.a2': '<p>No. La imagen se decodifica, se amplía y se exporta por completo dentro de tu navegador. Lo único que se descarga es la página, la librería ONNX Runtime (desde jsDelivr) y el archivo del modelo de este sitio; después quedan en la caché del navegador.</p>',
      'faq.q3': '¿Cómo amplío una imagen?',
      'faq.a3': '<p>Arrastra un PNG, JPG o WebP al recuadro (o pégalo con Ctrl+V), elige 2× o 4× y pulsa <strong>Ampliar</strong>. Compara con el deslizador y descarga en PNG, JPG o WebP.</p>',
      'faq.q4': '¿Cuál es la diferencia entre 2× y 4×?',
      'faq.a4': '<p>El modelo es nativamente 4×. El 2× ejecuta el mismo modelo 4× y luego reduce el resultado a la mitad, por lo que es más rápido y suave; el 4× conserva todo el detalle neuronal para un resultado más nítido.</p>',
      'faq.q5': '¿Qué tamaño y formatos obtengo?',
      'faq.a5': '<p>Exactamente 2× o 4× el ancho y alto originales, sin reducir nada. Puedes exportar PNG, JPG o WebP, con un límite de salida de 24 megapíxeles (por ejemplo, 6000 × 4000).</p>',
      'faq.q6': '¿Qué modelo de IA usa y con qué licencia?',
      'faq.a6': '<p>Real-ESRGAN general-x4v3 de Xintao Wang (BSD-3-Clause), convertido a ONNX y ejecutado con onnxruntime-web (MIT). Ambos permiten uso comercial. Los pesos son idénticos a la versión oficial de Real-ESRGAN.</p>',
      'faq.q7': '¿Funciona sin conexión?',
      'faq.a7': '<p>Tras la primera ejecución, el modelo y el runtime se guardan en la caché del navegador, así que las visitas siguientes son rápidas. Un modo PWA totalmente offline está previsto para Pro.</p>',
      'faq.q8': '¿Funciona en mi móvil?',
      'faq.a8': '<p>Sí, en un navegador móvil moderno, pero los móviles tienen menos memoria y aún suelen carecer de WebGPU, así que funcionan mejor las imágenes pequeñas (hasta ~1 megapíxel). Chrome o Edge de escritorio con WebGPU son los más rápidos.</p>',
      'faq.q9': '¿Puedo usar los resultados comercialmente?',
      'faq.a9': '<p>Sí. La licencia del modelo (BSD-3-Clause) permite el uso comercial y el resultado es tuyo. Asegúrate de tener los derechos de la foto original.</p>',
      'faq.q10': '¿Por qué es lento en algunos equipos?',
      'faq.a10': '<p>Sin WebGPU, el modelo se ejecuta en la CPU con WebAssembly en un solo hilo (GitHub Pages no permite aislar el origen), lo que tarda varias veces más. Con una GPU rápida y WebGPU, una imagen de 512 × 512 se procesa en menos de un segundo.</p>',
      'faq.q11': '¿Conserva la transparencia en PNG?',
      'faq.a11': '<p>Sí. En imágenes con transparencia el modelo también amplía el canal alfa y la exportación PNG lo conserva. JPG rellena las zonas transparentes con blanco (WebP conserva el alfa).</p>',
      'faq.q12': '¿Sirve para rostros, texto o documentos escaneados?',
      'faq.a12': '<p>Está ajustado para fotos, ilustraciones e imágenes de producto. La IA inventa detalle plausible, así que los rostros pueden quedar demasiado suaves y el texto pequeño deformarse. No lo uses como prueba ni para archivo: conserva el original y usa herramientas dedicadas para documentos.</p>',

      'pro.kicker': 'Pro', 'pro.soon': 'Próximamente · Planificado', 'pro.h2': 'UpscaleNest Pro — $9 pago único',
      'pro.p': 'Para usuarios intensivos que trabajan con muchas imágenes. Las funciones de pago están planificadas para una versión futura; el escalador gratuito seguirá siendo gratis e ilimitado.',
      'pro.price_sub': 'pago único · planificado, aún no a la venta',
      'pro.f1': 'Ampliación por lotes con descarga ZIP — hasta 30 imágenes en una cola',
      'pro.f2': 'Modelo Real-ESRGAN x4plus de máxima calidad y salida 8×',
      'pro.f3': 'Motor multit mosaico para entradas grandes y exportación antes/después por lotes',
      'pro.f4': 'Paquete PWA sin conexión y acceso prioritario a nuevos modelos',
      'pro.cta': 'Planificado — aún no disponible',
      'pro.note': 'Hoy no se cobra nada. La herramienta gratuita seguirá gratis: 2×/4× ilimitado, sin marca de agua.',

      'cta.h2': '¿Listo para dar nitidez a una imagen borrosa?', 'cta.p': 'Pruébalo con tu propia foto: nada sale de este navegador.', 'cta.btn': 'Ampliar una imagen ahora',

      'page.faq.h1': 'Preguntas frecuentes', 'page.faq.lead': 'Todo sobre UpscaleNest, el modelo de IA, la privacidad y los límites.',
      'page.about.h1': 'Acerca de UpscaleNest', 'page.about.lead': 'Un escalador de imágenes con IA gratis, privado y local.',
      'page.privacy.h1': 'Política de privacidad', 'page.privacy.lead': 'En resumen: tus imágenes nunca salen de tu dispositivo. Aquí está el detalle.',
      'page.lang_note': 'Esta página está disponible en English, 한국어, 日本語, Español y Deutsch mediante el menú de idioma de la cabecera. El texto del artículo está en inglés.',
      'nf.h1': 'Página no encontrada', 'nf.p': 'Ese enlace no existe. Vuelve al escalador.', 'nf.btn': 'Abrir el escalador',
    },

    /* ============================== Deutsch ============================== */
    de: {
      'title.index': 'UpscaleNest — Kostenloser KI-Bild-Upscaler, 100 % im Browser (kein Upload)',
      'title.faq': 'FAQ — UpscaleNest, kostenloser lokaler KI-Bild-Upscaler',
      'title.about': 'Über — UpscaleNest',
      'title.privacy': 'Datenschutzerklärung — UpscaleNest',
      'title.404': 'Seite nicht gefunden — UpscaleNest',

      'nav.menu': 'Menü öffnen',
      'nav.tool': 'Upscaler', 'nav.how': 'So funktioniert’s', 'nav.why': 'Warum lokal', 'nav.faq': 'FAQ', 'nav.pro': 'Pro', 'nav.about': 'Über',
      'nav.lang': 'Sprache',

      'footer.desc': 'Kostenloser KI-Bild-Upscaler, der zu 100 % im Browser läuft. Kein Upload, keine Anmeldung, kein Wasserzeichen — 2× und 4× unbegrenzt mit Real-ESRGAN.',
      'footer.tool': 'Werkzeug', 'footer.learn': 'Info', 'footer.legal': 'Rechtliches',
      'footer.home': 'Upscaler', 'footer.how': 'So funktioniert’s', 'footer.faq': 'FAQ', 'footer.about': 'Über',
      'footer.privacy': 'Datenschutzerklärung', 'footer.licenses': 'Lizenzen Dritter',
      'footer.copy': '© 2026 UpscaleNest. Kostenlos und lokal.', 'footer.note': 'Deine Bilder verlassen dein Gerät nie.',

      'hero.eyebrow': 'KI zu 100 % auf dem Gerät · Kein Upload',
      'hero.h1_1': 'Unscharfe Bilder hochskalieren', 'hero.h1_grad': '2× oder 4×', 'hero.h1_2': 'direkt im Browser',
      'hero.lead': 'Mach alte Fotos, niedrig aufgelöste Produktbilder und kleine Logos wieder scharf. UpscaleNest führt das Real-ESRGAN-KI-Modell auf deinem eigenen Gerät aus — kostenlos, unbegrenzt, ohne Anmeldung und ohne Wasserzeichen. Dein Bild wird nie hochgeladen.',
      'chip.unlimited': 'Unbegrenzt & kostenlos', 'chip.nosignup': 'Keine Anmeldung', 'chip.nowatermark': 'Kein Wasserzeichen', 'chip.noupload': 'Kein Upload',

      'tool.head': 'Kostenloser lokaler Upscaler', 'tool.badge': 'Gratis',
      'dz.title': 'Bild hier ablegen', 'dz.sub': 'oder mit Strg+V / ⌘+V einfügen',
      'dz.choose': 'Bild wählen', 'dz.paste': 'Einfügen', 'dz.sample': 'Beispielbild ausprobieren',
      'dz.hint': 'PNG, JPG oder WebP · bis zu 24 MP Ausgabe · Verarbeitung auf deinem Gerät',
      'dz.aria': 'Bild wählen, hierher ziehen oder mit Strg+V einfügen',

      'ready.fileinfo': '{w} × {h} px · {fmt} · {size}',
      'ready.alpha_tag': 'Transparenz bleibt erhalten',
      'scale.label': 'Vergrößerungsfaktor', 'scale.2x': '2×', 'scale.2x_sub': 'schnell', 'scale.4x': '4×', 'scale.4x_sub': 'max. Detail',
      'ready.output_label': 'Ausgabegröße', 'ready.output': '{w} × {h} px',
      'ready.go': '{s}× hochskalieren', 'ready.other': 'Anderes Bild wählen',

      'proc.title': 'Wird auf deinem Gerät hochskaliert…', 'proc.cancel': 'Abbrechen',
      'step.model': 'KI-Modell laden', 'step.engine': 'Lokale KI-Engine starten', 'step.up': 'Kachelweise hochskalieren',
      'step.engine_meta_gpu': 'WebGPU', 'step.engine_meta_wasm': 'WebAssembly (CPU)',
      'proc.tile': 'Kachel {done} / {total}', 'proc.elapsed': '{s} s',
      'proc.model_meta': '{mb} MB · nach dem ersten Mal im Cache',
      'proc.note': 'Lass diesen Tab geöffnet. Jedes Pixel bleibt auf deinem Gerät — nichts wird hochgeladen.',

      'result.title': 'Hochskaliertes Ergebnis', 'result.badge': 'Fertig',
      'result.meta': '{sw} × {sh} → {dw} × {dh} px · {s}× · {backend} · {t} s',
      'result.stat.source': 'Original', 'result.stat.output': 'Ausgabe', 'result.stat.engine': 'Engine',
      'result.stat.time': 'Zeit', 'result.stat.tiles': 'Kacheln',
      'cmp.before': 'Original', 'cmp.after': 'Hochskaliert {s}×',
      'cmp.aria': 'Vergleichsregler: nach links oder rechts ziehen, um das Ergebnis zu sehen',
      'export.format': 'Format', 'export.quality': 'Qualität', 'export.download': '{fmt} herunterladen', 'export.new': 'Neues Bild',
      'export.fineprint': 'Dateien werden im Browser neu kodiert, daher werden EXIF- und GPS-Metadaten entfernt. JPG füllt transparente Bereiche mit Weiß.',

      'err.title': 'Dieses Bild konnte nicht hochskaliert werden',
      'err.unsupported': 'Diese Datei ist kein unterstütztes Bild. Wähle eine PNG-, JPG- oder WebP-Datei.',
      'err.decode': 'Das Bild konnte nicht geöffnet werden. Es ist möglicherweise beschädigt oder hat ein nicht unterstütztes Format.',
      'err.too_big': 'Dieses Bild ist zu groß: {w} × {h} px bei {s}× überschreitet das Ausgabelimit von {max} Megapixeln. Beginne mit einem kleineren Bild.',
      'err.dim': 'Bei {s}× wäre die längste Seite {side} px und überschreitet das Canvas-Limit von {max} px. Verwende 2×.',
      'err.placeholder_title': 'Bild konnte nicht geladen werden',
      'err.run': 'Die Upscale-Engine hat unerwartet gestoppt. Versuche es erneut — bei einem GPU-Fehler wird automatisch auf die CPU umgeschaltet.',
      'err.retry': 'Erneut versuchen', 'err.new': 'Anderes Bild wählen', 'err.cancelled': 'Hochskalierung abgebrochen.',

      'engine.idle': 'KI-Engine im Bereitschaftsmodus — lädt beim ersten Hochskalieren (2,4 MB mit WebGPU / 4,9 MB mit CPU, danach im Cache)',
      'engine.loading': 'Lokale KI-Engine wird geladen…',
      'engine.ready_gpu': 'KI-Engine bereit — WebGPU-Beschleunigung (Real-ESRGAN x4v3 · BSD-3-Clause)',
      'engine.ready_wasm': 'KI-Engine bereit — WebAssembly auf der CPU (Real-ESRGAN x4v3 · BSD-3-Clause)',
      'engine.error': 'Die KI-Engine konnte nicht starten: {msg}',
      'tool.note': '100 % auf dem Gerät · Kein Upload · Unbegrenzt · Kein Wasserzeichen',
      'toast.saved': '{name} gespeichert',

      'how.kicker': 'So funktioniert’s', 'how.h2': 'In drei Schritten von unscharf zu knackig',
      'how.p': 'Kein Konto, keine Warteschlange, kein Upload. Der ganze Vorgang läuft in diesem Tab.',
      'how.1.t': 'Bild hinzufügen', 'how.1.p': 'Ziehe ein Bild hinein, füge es mit Strg+V aus der Zwischenablage ein, wähle eine Datei oder nutze das eingebaute Beispiel. PNG, JPG und WebP werden unterstützt.',
      'how.2.t': 'Lokale KI skaliert hoch', 'how.2.p': 'Das Modell Real-ESRGAN general-x4v3 rekonstruiert Kanten und feine Details, jeweils um 4×. Größere Bilder werden in überlappenden 256-px-Kacheln verarbeitet, damit der Speicherbedarf klein bleibt.',
      'how.3.t': 'Vergleichen und herunterladen', 'how.3.p': 'Schiebe zwischen Original und Ergebnis hin und her und exportiere dann als PNG, JPG oder WebP mit genau 2× oder 4× der Originalauflösung.',

      'why.kicker': 'Warum UpscaleNest', 'why.h2': 'Der kostenlose Upscaler, der deine Fotos nicht in Geiselhaft nimmt',
      'why.p': 'Viele „kostenlose“ Upscaler begrenzen dich auf ein Bild pro Tag, verlangen ein Konto, setzen Wasserzeichen oder machen 4× kostenpflichtig — und laden dein Foto auf ihre Server. UpscaleNest macht nichts davon.',
      'why.1.t': 'Deine Fotos bleiben auf deinem Gerät', 'why.1.p': 'Dekodieren, KI-Berechnung und Export laufen komplett im Browser. Kein Bildpixel wird je an einen Server gesendet — prüfe es im Netzwerk-Tab.',
      'why.2.t': 'Keine Limits, kein Konto, kein Wasserzeichen', 'why.2.p': 'Unbegrenzt 2× und 4× hochskalieren, kostenlos. Keine Credits, kein Tageslimit, keine Anmeldung und kein Wasserzeichen auf den Ergebnissen.',
      'why.3.t': 'Echte Details, nicht nur gestreckt', 'why.3.p': 'Ein neuronales Super-Resolution-Modell rekonstruiert Texturen, Kanten und Kompressionsartefakte — deutlich schärfer als simples Vergrößern von Pixeln.',
      'why.4.t': 'Vorher/Nachher-Regler', 'why.4.p': 'Ziehe über das Bild, um Original und Ergebnis vor dem Herunterladen Seite an Seite zu vergleichen.',
      'why.5.t': 'Export als PNG, JPG und WebP', 'why.5.p': 'Export mit genau 2× oder 4× der ursprünglichen Breite und Höhe. Dateien werden neu kodiert, daher werden EXIF- und GPS-Metadaten entfernt.',
      'why.6.t': 'Kommerzielle Nutzung erlaubt', 'why.6.p': 'Das Real-ESRGAN-Modell steht unter BSD-3-Clause, onnxruntime-web unter MIT — die Ergebnisse darfst du kommerziell nutzen. Stelle sicher, dass du die Rechte am Originalbild hast.',
      'why.note': 'Ehrliche Grenzen: KI-Upscaling errät fehlende Details — es ist kein forensisches Restaurierungswerkzeug. Gesichter, Text und Dokumente können überschärft oder verändert wirken; bewahre Originale auf. Ohne WebGPU sind große Fotos langsam (nur CPU).',
      'stat.1.num': '2,4 MB', 'stat.1.label': 'KI-Modell bei WebGPU',
      'stat.2.num': '100 %', 'stat.2.label': 'Auf deinem Gerät berechnet',
      'stat.3.num': '0', 'stat.3.label': 'Hochgeladene Bilder',
      'stat.4.num': '2× / 4×', 'stat.4.label': 'Kostenlos und unbegrenzt',

      'cmp.kicker': 'Vergleich', 'cmp.h2': 'UpscaleNest im Vergleich zu typischen kostenlosen Online-Upscalern',
      'cmp.p': 'Viele Gratis-Dienste setzen harte Limits und verarbeiten dein Foto auf ihren Servern. So sieht das übliche Muster Ende 2026 aus.',
      'cmp.feature': 'Merkmal', 'cmp.typical': 'Typischer kostenloser Online-Upscaler', 'cmp.ours': 'UpscaleNest',
      'cmp.r1': 'Gratis-Kontingent', 'cmp.r1.a': 'Oft 1 Bild pro Tag, 3 Credits oder 20 pro Monat', 'cmp.r1.b': 'Unbegrenzt',
      'cmp.r2': 'Anmeldung nötig', 'cmp.r2.a': 'Häufig für 4× oder volle Auflösung', 'cmp.r2.b': 'Nie',
      'cmp.r3': 'Wasserzeichen', 'cmp.r3.a': 'Bei Gratis-Ergebnissen üblich', 'cmp.r3.b': 'Keins',
      'cmp.r4': '4×-Vergrößerung', 'cmp.r4.a': 'Oft kostenpflichtig', 'cmp.r4.b': 'Kostenlos',
      'cmp.r5': 'Wo verarbeitet wird', 'cmp.r5.a': 'Auf deren Servern — dein Foto wird hochgeladen', 'cmp.r5.b': 'Auf deinem Gerät — nie hochgeladen',
      'cmp.r6': 'Dateigrößenlimit', 'cmp.r6.a': 'Oft 5–10 MB', 'cmp.r6.b': 'Nur durch den Gerätespeicher (bis 24 MP Ausgabe)',
      'cmp.note': 'Vergleich mit gängigen Mustern beliebter kostenloser Upscaling-Dienste (2026). Bedingungen ändern sich — prüfe jeden Anbieter.',

      'faq.kicker': 'FAQ', 'faq.h2': 'Häufige Fragen', 'faq.p': 'Kurze Antworten. Mehr Details auf der FAQ-Seite.', 'faq.more': 'Alle Fragen lesen',
      'faq.q1': 'Ist UpscaleNest wirklich kostenlos?',
      'faq.a1': '<p>Ja. 2×- und 4×-Upscaling sind kostenlos und unbegrenzt, ohne Anmeldung und ohne Wasserzeichen. Das KI-Modell läuft auf deinem Gerät, daher entstehen keine Serverkosten pro Bild.</p>',
      'faq.q2': 'Werden meine Bilder auf einen Server hochgeladen?',
      'faq.a2': '<p>Nein. Dein Bild wird vollständig in deinem Browser dekodiert, hochskaliert und exportiert. Heruntergeladen werden nur die Seite selbst, die ONNX-Runtime-Bibliothek (von jsDelivr) und die KI-Modelldatei von dieser Website — danach liegen sie im Browsercache.</p>',
      'faq.q3': 'Wie skaliere ich ein Bild hoch?',
      'faq.a3': '<p>Ziehe eine PNG-, JPG- oder WebP-Datei in das Feld (oder füge sie mit Strg+V ein), wähle 2× oder 4× und klicke auf <strong>Hochskalieren</strong>. Vergleiche mit dem Regler und lade als PNG, JPG oder WebP herunter.</p>',
      'faq.q4': 'Was ist der Unterschied zwischen 2× und 4×?',
      'faq.a4': '<p>Das Modell arbeitet nativ mit 4×. 2× führt dasselbe 4×-Modell aus und halbiert das Ergebnis — schneller und weicher. 4× behält das volle neuronale Detail für die schärfste Ausgabe.</p>',
      'faq.q5': 'Welche Ausgabegröße und Formate bekomme ich?',
      'faq.a5': '<p>Genau 2× oder 4× der ursprünglichen Breite und Höhe — nichts wird verkleinert. Export als PNG, JPG oder WebP; das Limit liegt bei 24 Megapixeln (zum Beispiel 6000 × 4000).</p>',
      'faq.q6': 'Welches KI-Modell wird verwendet und unter welcher Lizenz?',
      'faq.a6': '<p>Real-ESRGAN general-x4v3 von Xintao Wang (BSD-3-Clause), konvertiert zu ONNX und ausgeführt mit onnxruntime-web (MIT). Beide erlauben kommerzielle Nutzung. Die Gewichte entsprechen der offiziellen Real-ESRGAN-Version.</p>',
      'faq.q7': 'Funktioniert es offline?',
      'faq.a7': '<p>Nach dem ersten Lauf werden Modell und Runtime im Browsercache gespeichert, sodass spätere Besuche schnell starten. Ein vollständiger Offline-PWA-Modus ist für Pro geplant.</p>',
      'faq.q8': 'Läuft es auf meinem Smartphone?',
      'faq.a8': '<p>Ja, in einem modernen mobilen Browser — Smartphones haben aber weniger Speicher und meist noch kein WebGPU, daher eignen sich kleine Bilder (bis etwa 1 Megapixel) am besten. Desktop-Chrome oder Edge mit WebGPU sind am schnellsten.</p>',
      'faq.q9': 'Darf ich die Ergebnisse kommerziell nutzen?',
      'faq.a9': '<p>Ja. Die Modelllizenz (BSD-3-Clause) erlaubt kommerzielle Nutzung, und das Ergebnis gehört dir. Stelle sicher, dass du die Rechte am Originalfoto hast.</p>',
      'faq.q10': 'Warum ist es auf manchen Computern langsam?',
      'faq.a10': '<p>Ohne WebGPU läuft das Modell über WebAssembly auf der CPU in einem einzelnen Thread (GitHub Pages erlaubt keine Cross-Origin-Isolation), was mehrere Male länger dauert. Mit einer schnellen GPU und WebGPU wird ein 512 × 512-Bild in unter einer Sekunde verarbeitet.</p>',
      'faq.q11': 'Bleibt die Transparenz von PNG-Dateien erhalten?',
      'faq.a11': '<p>Ja. Bei transparenten Bildern skaliert das Modell auch den Alphakanal hoch, und der PNG-Export behält ihn. JPG füllt transparente Bereiche mit Weiß (WebP behält Alpha).</p>',
      'faq.q12': 'Eignet es sich für Gesichter, Text oder gescannte Dokumente?',
      'faq.a12': '<p>Es ist für Fotos, Illustrationen und Produktbilder abgestimmt. KI-Upscaling erfindet plausible Details, daher können Gesichter zu glatt und kleine Schriften verzerrt wirken. Nutze es nicht als Beweis oder für Akten — bewahre das Original auf und verwende für Dokumente spezialisierte Werkzeuge.</p>',

      'pro.kicker': 'Pro', 'pro.soon': 'Demnächst · Geplant', 'pro.h2': 'UpscaleNest Pro — 9 $ Einmalzahlung',
      'pro.p': 'Für Power-User, die viele Bilder bearbeiten. Kostenpflichtige Funktionen sind für eine spätere Version geplant — der kostenlose Upscaler bleibt gratis und unbegrenzt.',
      'pro.price_sub': 'Einmalzahlung · geplant, noch nicht im Verkauf',
      'pro.f1': 'Stapelverarbeitung mit ZIP-Download — bis zu 30 Bilder in einer Warteschlange',
      'pro.f2': 'Hochwertigstes Real-ESRGAN-x4plus-Modell und 8×-Ausgabe',
      'pro.f3': 'Multi-Kachel-Engine für große Eingaben und Vorher/Nachher-Stapelexport',
      'pro.f4': 'Offline-PWA-Paket und vorrangiger Zugang zu neuen Modellen',
      'pro.cta': 'Geplant — noch nicht verfügbar',
      'pro.note': 'Heute wird nichts berechnet. Das kostenlose Werkzeug bleibt gratis: unbegrenzt 2×/4×, kein Wasserzeichen.',

      'cta.h2': 'Bereit, ein unscharfes Bild scharf zu machen?', 'cta.p': 'Probiere es mit deinem eigenen Foto aus — nichts verlässt diesen Browser.', 'cta.btn': 'Jetzt ein Bild hochskalieren',

      'page.faq.h1': 'Häufige Fragen', 'page.faq.lead': 'Alles über UpscaleNest, das KI-Modell, Datenschutz und Grenzen.',
      'page.about.h1': 'Über UpscaleNest', 'page.about.lead': 'Ein kostenloser, privater KI-Bild-Upscaler, der auf deinem Gerät läuft.',
      'page.privacy.h1': 'Datenschutzerklärung', 'page.privacy.lead': 'Kurzfassung: Deine Bilder verlassen dein Gerät nie. Hier sind die Details.',
      'page.lang_note': 'Diese Seite ist auf English, 한국어, 日本語, Español und Deutsch verfügbar (Sprachmenü oben). Der Artikeltext unten ist auf Englisch.',
      'nf.h1': 'Seite nicht gefunden', 'nf.p': 'Dieser Link existiert nicht. Geh zurück zum Upscaler.', 'nf.btn': 'Upscaler öffnen',
    },
  };


  /* @@EXTRA_I18N_START@@ (generated by tools/i18n_overrides.py) */
  const EXTRA_I18N = {"en": {"tab.single": "Single image", "tab.batch": "Batch upscale", "batch.locked_title": "Batch upscale is part of UpscaleNest Pro", "batch.locked_p": "Upscale up to 30 images in one queue, convert them all to PNG, JPG or WebP, choose a custom output size and download everything as a single ZIP. One-time $9, lifetime license — the free single-image upscaler stays free.", "batch.locked_f1": "Batch queue — up to 30 PNG, JPG or WebP files in one run", "batch.locked_f2": "ZIP download — every result in one upscalenest-batch.zip", "batch.locked_f3": "Batch format conversion — PNG, JPG or WebP with a quality slider", "batch.locked_f4": "Custom output size — 2×, 4× or any long side up to 8192 px", "batch.unlocked": "Unlocked", "batch.drop_title": "Drop images here", "batch.drop_sub": "Up to 30 PNG, JPG or WebP files · 50 MB each · nothing is uploaded", "batch.drop_aria": "Choose images for batch upscale, drag and drop them here", "batch.choose": "Choose images", "batch.clear": "Clear list", "batch.size_label": "Output size", "batch.size_4": "4× — max detail", "batch.size_2": "2× — fast", "batch.size_custom": "Custom long side…", "batch.long_label": "Long side (px)", "batch.go": "Upscale all", "batch.cancel": "Cancel", "batch.zip": "Download ZIP", "batch.zip_saved": "Saved {name} — {n} image(s)", "batch.progress": "Image {i} / {n} · {name}", "batch.progress_tile": "Image {i} / {n} · Tile {done} / {total}", "batch.empty_toast": "Add up to 30 images to start a batch.", "batch.added_toast": "Added {n} image(s) to the batch.", "batch.over_toast": "A batch holds up to {max} images — {over} extra file(s) were not added.", "batch.skip_toast": "{n} file(s) were skipped (only PNG, JPG or WebP up to 50 MB).", "batch.done_all_toast": "Batch complete — {done} image(s) ready. Download the ZIP.", "batch.done_partial_toast": "Batch finished — {done} done, {failed} failed.", "batch.cancelled_toast": "Batch cancelled — {done} image(s) kept.", "batch.no_items_toast": "No finished images to download yet.", "batch.chip_waiting": "Waiting", "batch.chip_processing": "Upscaling…", "batch.chip_done": "Done", "batch.chip_error": "Failed", "batch.chip_cancelled": "Cancelled", "batch.meta_wait": "{w} × {h} px · {fmt} · {size}", "batch.meta_done": "{sw} × {sh} → {dw} × {dh} px · {label} · {size}", "batch.err_too_big": "Too large for the 24 MP output limit", "batch.err_decode": "Couldn’t read this image", "batch.err_engine": "Upscale engine error", "batch.zip_note": "Every finished image is saved in the ZIP as {fmt} with a manifest.json.", "pro.included": "Included", "pro.one_time": "one-time", "footer.guides": "Guides", "pro.h2": "UpscaleNest Pro — batch upscale & ZIP", "pro.p": "For power users who work with many images. The free single-image upscaler stays free and unlimited.", "pro.price_sub": "one-time · lifetime license · every device you use", "pro.card1.t": "Batch upscale + ZIP", "pro.card1.p": "Drop up to 30 PNG, JPG or WebP images, upscale them one after another on your device and download every result in one ZIP.", "pro.card2.t": "Custom output size", "pro.card2.p": "Pick 2× or 4×, or set any long side up to 8192 px for a batch — the 4× model result is resampled to your exact target.", "pro.card3.t": "Batch format conversion", "pro.card3.p": "Export every image in the batch as PNG, JPG or WebP with a quality slider — transparency is kept in PNG and WebP.", "pro.buy": "Buy UpscaleNest Pro — $9", "pro.activate_btn": "Already bought? Activate license", "pro.manage": "Manage license", "pro.state_inactive": "Pro is not active on this browser yet.", "pro.state_active": "Pro is active on this browser (license {key}).", "pro.fineprint": "Checkout is handled securely by Gumroad (card, PayPal and local methods; VAT may apply). License keys are verified with Gumroad’s license API — your images are never sent anywhere. The free single-image upscaler stays free forever.", "modal.title": "Unlock UpscaleNest Pro — $9 lifetime", "modal.lead": "One-time payment. One license key works on every browser and device you use.", "modal.f1": "Batch upscale — up to 30 images per run + one ZIP download", "modal.f2": "Custom output size — 2×, 4× or any long side up to 8192 px", "modal.f3": "Batch format conversion — PNG, JPG or WebP with a quality slider", "modal.f4": "The free single-image upscaler stays free forever", "modal.buy": "Buy on Gumroad — $9", "modal.buy_note": "Opens Gumroad checkout in a new tab. Your key appears on the receipt and by email.", "modal.divider": "Already bought? Activate your license", "modal.label": "License key", "modal.placeholder": "Paste your Gumroad license key", "modal.activate": "Activate license", "modal.active": "Pro is active on this browser.", "modal.deactivate": "Deactivate this browser", "guides.kicker": "Free guides", "guides.h2": "Upscale images for every job", "guides.p": "Task-specific tips — every guide uses the same free on-device upscaler.", "guide1.link": "Upscale image free", "guide2.link": "Increase image resolution locally", "guide3.link": "AI photo enhancer — no upload", "guide4.link": "Upscale anime & illustration", "guide1.t": "Upscale an image free", "guide1.p": "How to enlarge a photo 2× or 4× free, with no sign-up, no watermark and no upload.", "guide2.t": "Increase image resolution locally", "guide2.p": "Why local AI beats resizing, what 2× and 4× really change, and the 24 MP limit.", "guide3.t": "AI photo enhancer without upload", "guide3.p": "Make old, blurry or compressed photos sharper — privately, inside your browser.", "guide4.t": "Upscale anime & illustration", "guide4.p": "How Real-ESRGAN handles line art and flat colours, and when 4× is worth it.", "faq.q13": "What is UpscaleNest Pro and how much does it cost?", "faq.a13": "<p>UpscaleNest Pro is an optional one-time $9 lifetime license. It adds batch upscaling of up to 30 images with one ZIP download, batch format conversion (PNG, JPG or WebP) and a custom output-size preset. The free single-image upscaler stays free and unlimited. After buying on Gumroad you receive a license key by email and on your receipt; open the Pro section and paste it to unlock Pro in that browser.</p>", "faq.a7": "<p>After the first run, the model and runtime are stored in your browser cache, so returning visits start fast. There is no offline app or PWA — the tool always runs in this tab.</p>", "hero.cta_primary": "Upscale an image — free", "hero.cta_secondary": "See Pro — $9 once", "hero.answer": "<strong>Free plan:</strong> single-image 2× and 4× upscales, unlimited — no account, no watermark. <strong>Pro is $9 once</strong> (not a subscription): batch up to 30 images + ZIP, custom output size, batch format conversion.", "dz.model": "First upscale loads the AI model once (2.4 MB on WebGPU / 4.9 MB on CPU) — then it is cached.", "pro.cmp_head": "What you get", "pro.cmp_free": "Free", "pro.cmp_pro": "Pro — $9 once", "pro.cmp_r1": "Single-image upscale (2× or 4×)", "pro.cmp_r1f": "Unlimited · up to 24 MP output · no watermark", "pro.cmp_r1p": "Same — stays free", "pro.cmp_r2": "Batch upscale + one ZIP", "pro.cmp_r2f": "Not included", "pro.cmp_r2p": "Up to 30 images per run", "pro.cmp_r3": "Output size", "pro.cmp_r3f": "2× or 4×", "pro.cmp_r3p": "2×, 4× or any long side up to 8192 px", "pro.cmp_r4": "Format conversion", "pro.cmp_r4f": "PNG, JPG or WebP (single image)", "pro.cmp_r4p": "Whole batch to PNG, JPG or WebP with quality slider", "pro.cmp_r5": "Account / sign-up", "pro.cmp_r5f": "Not needed", "pro.cmp_r5p": "Not needed — license key only", "pro.cmp_r6": "Price", "pro.cmp_r6f": "Free forever", "pro.cmp_r6p": "$9 one time · no subscription", "guide5.link": "Let's Enhance alternative", "guide5.t": "Let's Enhance alternative", "guide5.p": "How this local upscaler compares with Let's Enhance: credits, watermark and the 8 MP free cap."}, "ko": {"tab.single": "단일 이미지", "tab.batch": "일괄 업스케일", "batch.locked_title": "일괄 업스케일은 UpscaleNest Pro 기능입니다", "batch.locked_p": "최대 30장을 한 번에 큐에 넣고, 모두 PNG·JPG·WebP로 변환하고, 원하는 출력 크기를 고른 뒤 결과를 하나의 ZIP으로 내려받으세요. $9 일회성 평생 라이선스 — 무료 단일 이미지 업스케일러는 계속 무료입니다.", "batch.locked_f1": "배치 큐 — 한 번에 최대 30개의 PNG·JPG·WebP 파일", "batch.locked_f2": "ZIP 다운로드 — 모든 결과를 upscalenest-batch.zip 하나로", "batch.locked_f3": "일괄 포맷 변환 — 품질 슬라이더가 있는 PNG·JPG·WebP", "batch.locked_f4": "커스텀 출력 크기 — 2배, 4배 또는 최대 8192 px 긴 변", "batch.unlocked": "해제됨", "batch.drop_title": "여기에 이미지를 놓으세요", "batch.drop_sub": "최대 30개의 PNG·JPG·WebP 파일 · 각 50 MB · 업로드 없음", "batch.drop_aria": "일괄 업스케일할 이미지 선택, 여기로 끌어다 놓기", "batch.choose": "이미지 선택", "batch.clear": "목록 비우기", "batch.size_label": "출력 크기", "batch.size_4": "4배 — 최대 디테일", "batch.size_2": "2배 — 빠름", "batch.size_custom": "긴 변 직접 입력…", "batch.long_label": "긴 변 (px)", "batch.go": "전체 업스케일", "batch.cancel": "취소", "batch.zip": "ZIP 다운로드", "batch.zip_saved": "{name} 저장됨 — 이미지 {n}장", "batch.progress": "이미지 {i} / {n} · {name}", "batch.progress_tile": "이미지 {i} / {n} · 타일 {done} / {total}", "batch.empty_toast": "일괄 업스케일을 시작하려면 이미지를 최대 30장 추가하세요.", "batch.added_toast": "이미지 {n}장을 배치에 추가했습니다.", "batch.over_toast": "배치는 최대 {max}장까지입니다 — 초과한 {over}장은 추가되지 않았습니다.", "batch.skip_toast": "{n}개 파일을 건너뛰었습니다 (PNG·JPG·WebP, 50 MB 이하만 지원).", "batch.done_all_toast": "배치 완료 — 이미지 {done}장 준비됨. ZIP을 내려받으세요.", "batch.done_partial_toast": "배치 종료 — {done}장 완료, {failed}장 실패.", "batch.cancelled_toast": "배치 취소됨 — 이미지 {done}장 유지.", "batch.no_items_toast": "아직 내려받을 결과 이미지가 없습니다.", "batch.chip_waiting": "대기", "batch.chip_processing": "업스케일 중…", "batch.chip_done": "완료", "batch.chip_error": "실패", "batch.chip_cancelled": "취소됨", "batch.meta_wait": "{w} × {h} px · {fmt} · {size}", "batch.meta_done": "{sw} × {sh} → {dw} × {dh} px · {label} · {size}", "batch.err_too_big": "2400만 화소 출력 한도를 초과해 너무 큽니다", "batch.err_decode": "이 이미지를 읽을 수 없습니다", "batch.err_engine": "업스케일 엔진 오류", "batch.zip_note": "완료된 모든 이미지는 {fmt} 형식으로 manifest.json과 함께 ZIP에 저장됩니다.", "pro.included": "포함", "pro.one_time": "일회성", "footer.guides": "가이드", "pro.h2": "UpscaleNest Pro — 일괄 업스케일 & ZIP", "pro.p": "많은 이미지를 다루는 분들을 위한 선택형 업그레이드입니다. 무료 단일 이미지 업스케일러는 계속 무료·무제한입니다.", "pro.price_sub": "일회성 · 평생 라이선스 · 모든 기기에서 사용", "pro.card1.t": "일괄 업스케일 + ZIP", "pro.card1.p": "최대 30개의 PNG·JPG·WebP 이미지를 넣고 기기에서 차례로 업스케일한 뒤 모든 결과를 하나의 ZIP으로 내려받으세요.", "pro.card2.t": "커스텀 출력 크기", "pro.card2.p": "2배 또는 4배를 고르거나 배치의 긴 변을 최대 8192 px까지 지정하세요 — 4배 모델 결과를 원하는 크기로 다시 샘플링합니다.", "pro.card3.t": "일괄 포맷 변환", "pro.card3.p": "배치의 모든 이미지를 품질 슬라이더와 함께 PNG·JPG·WebP로 내보내세요 — PNG와 WebP는 투명도를 유지합니다.", "pro.buy": "UpscaleNest Pro 구매 — $9", "pro.activate_btn": "이미 구매하셨나요? 라이선스 활성화", "pro.manage": "라이선스 관리", "pro.state_inactive": "이 브라우저에서는 아직 Pro가 활성화되지 않았습니다.", "pro.state_active": "이 브라우저에서 Pro가 활성화되었습니다 (라이선스 {key}).", "pro.fineprint": "결제는 Gumroad에서 안전하게 처리됩니다(카드, PayPal 및 현지 결제 수단; VAT가 붙을 수 있음). 라이선스 키는 Gumroad 라이선스 API로 검증되며 이미지는 어디에도 전송되지 않습니다. 무료 단일 이미지 업스케일러는 계속 무료입니다.", "modal.title": "UpscaleNest Pro 잠금 해제 — $9 평생", "modal.lead": "일회성 결제. 라이선스 키 하나로 모든 브라우저와 기기에서 사용할 수 있습니다.", "modal.f1": "일괄 업스케일 — 한 번에 최대 30장 + ZIP 다운로드 하나", "modal.f2": "커스텀 출력 크기 — 2배, 4배 또는 최대 8192 px 긴 변", "modal.f3": "일괄 포맷 변환 — 품질 슬라이더가 있는 PNG·JPG·WebP", "modal.f4": "무료 단일 이미지 업스케일러는 계속 무료", "modal.buy": "Gumroad에서 구매 — $9", "modal.buy_note": "새 탭에서 Gumroad 결제가 열립니다. 키는 영수증과 이메일로 전달됩니다.", "modal.divider": "이미 구매하셨나요? 라이선스 활성화", "modal.label": "라이선스 키", "modal.placeholder": "Gumroad 라이선스 키 붙여넣기", "modal.activate": "라이선스 활성화", "modal.active": "이 브라우저에서 Pro가 활성화되었습니다.", "modal.deactivate": "이 브라우저 비활성화", "guides.kicker": "무료 가이드", "guides.h2": "어떤 작업이든 이미지를 업스케일하세요", "guides.p": "작업별 팁 — 모든 가이드가 같은 무료 로컬 업스케일러를 사용합니다.", "guide1.link": "이미지 무료 업스케일", "guide2.link": "이미지 해상도 로컬에서 높이기", "guide3.link": "업로드 없는 AI 사진 보정", "guide4.link": "애니메이션·일러스트 업스케일", "guide1.t": "이미지를 무료로 업스케일", "guide1.p": "가입 없이, 워터마크 없이, 업로드 없이 사진을 2배·4배로 무료 확대하는 방법.", "guide2.t": "이미지 해상도를 로컬에서 높이기", "guide2.p": "로컬 AI가 단순 리사이즈보다 나은 이유, 2배·4배가 실제로 바꾸는 것, 2400만 화소 한도.", "guide3.t": "업로드 없는 AI 사진 보정", "guide3.p": "오래되고 흐릿하거나 압축된 사진을 브라우저 안에서 비공개로 선명하게.", "guide4.t": "애니메이션·일러스트 업스케일", "guide4.p": "Real-ESRGAN이 선화와 단색을 처리하는 방식, 4배가 가치 있는 순간.", "faq.q13": "UpscaleNest Pro는 무엇이고 얼마인가요?", "faq.a13": "<p>UpscaleNest Pro는 선택형 $9 일회성 평생 라이선스입니다. 최대 30장 배치 업스케일과 ZIP 하나 다운로드, 일괄 포맷 변환(PNG·JPG·WebP), 커스텀 출력 크기 프리셋을 제공합니다. 무료 단일 이미지 업스케일은 계속 무료·무제한입니다. Gumroad에서 구매하면 영수증과 이메일로 라이선스 키를 받아 Pro 섹션에 붙여넣으면 해당 브라우저에서 Pro가 활성화됩니다.</p>", "faq.a7": "<p>처음 실행한 뒤 모델과 런타임이 브라우저 캐시에 저장되어 다시 방문하면 빠르게 시작됩니다. 별도의 오프라인 앱이나 PWA는 없으며, 이 도구는 항상 이 탭에서 실행됩니다.</p>", "hero.cta_primary": "이미지 업스케일 — 무료", "hero.cta_secondary": "Pro 보기 — $9 1회", "hero.answer": "<strong>무료 플랜:</strong> 단일 이미지 2배·4배 업스케일 무제한 — 계정·워터마크 없음. <strong>Pro는 $9 1회</strong>(구독 아님): 최대 30장 배치 + ZIP, 커스텀 출력 크기, 일괄 포맷 변환.", "dz.model": "첫 업스케일 시 AI 모델을 한 번 불러옵니다(WebGPU 2.4 MB / CPU 4.9 MB) — 이후에는 캐시됩니다.", "pro.cmp_head": "제공 내용", "pro.cmp_free": "무료", "pro.cmp_pro": "Pro — $9 1회", "pro.cmp_r1": "단일 이미지 업스케일(2배 또는 4배)", "pro.cmp_r1f": "무제한 · 최대 2400만 화소 · 워터마크 없음", "pro.cmp_r1p": "동일 — 계속 무료", "pro.cmp_r2": "일괄 업스케일 + ZIP 하나", "pro.cmp_r2f": "미포함", "pro.cmp_r2p": "한 번에 최대 30장", "pro.cmp_r3": "출력 크기", "pro.cmp_r3f": "2배 또는 4배", "pro.cmp_r3p": "2배, 4배 또는 최대 8192 px 긴 변", "pro.cmp_r4": "포맷 변환", "pro.cmp_r4f": "PNG, JPG, WebP (단일 이미지)", "pro.cmp_r4p": "배치 전체를 품질 슬라이더와 함께 PNG·JPG·WebP로", "pro.cmp_r5": "계정 / 가입", "pro.cmp_r5f": "필요 없음", "pro.cmp_r5p": "필요 없음 — 라이선스 키만", "pro.cmp_r6": "가격", "pro.cmp_r6f": "영구 무료", "pro.cmp_r6p": "$9 1회 · 구독 없음", "guide5.link": "Let's Enhance 대안", "guide5.t": "Let's Enhance 대안", "guide5.p": "로컬 업스케일러와 Let's Enhance 비교 — 크레딧, 워터마크, 무료 8MP 한도."}, "ja": {"tab.single": "単一画像", "tab.batch": "一括アップスケール", "batch.locked_title": "一括アップスケールは UpscaleNest Pro の機能です", "batch.locked_p": "最大30枚をキューに入れ、すべて PNG・JPG・WebP に変換し、出力サイズを選んで結果を1つの ZIP でダウンロード。$9 の買い切りライセンスです — 無料の単一画像アップスケーラーはこれまでどおり無料です。", "batch.locked_f1": "バッチキュー — 1回で最大30枚の PNG・JPG・WebP ファイル", "batch.locked_f2": "ZIP ダウンロード — すべての結果を upscalenest-batch.zip に", "batch.locked_f3": "一括フォーマット変換 — 品質スライダー付きの PNG・JPG・WebP", "batch.locked_f4": "カスタム出力サイズ — 2倍・4倍、または最大 8192 px の長辺", "batch.unlocked": "有効", "batch.drop_title": "ここに画像をドロップ", "batch.drop_sub": "最大30枚の PNG・JPG・WebP ファイル · 各 50 MB · アップロードなし", "batch.drop_aria": "一括アップスケールする画像を選択、ここにドラッグ＆ドロップ", "batch.choose": "画像を選択", "batch.clear": "リストをクリア", "batch.size_label": "出力サイズ", "batch.size_4": "4倍 — 最大ディテール", "batch.size_2": "2倍 — 高速", "batch.size_custom": "長辺を指定…", "batch.long_label": "長辺 (px)", "batch.go": "すべてアップスケール", "batch.cancel": "キャンセル", "batch.zip": "ZIP をダウンロード", "batch.zip_saved": "{name} を保存しました — 画像 {n} 枚", "batch.progress": "画像 {i} / {n} · {name}", "batch.progress_tile": "画像 {i} / {n} · タイル {done} / {total}", "batch.empty_toast": "一括アップスケールを始めるには画像を最大30枚追加してください。", "batch.added_toast": "画像 {n} 枚をバッチに追加しました。", "batch.over_toast": "バッチは最大 {max} 枚です — 余分な {over} ファイルは追加されませんでした。", "batch.skip_toast": "{n} 個のファイルをスキップしました（PNG・JPG・WebP、50 MB 以下のみ対応）。", "batch.done_all_toast": "バッチ完了 — 画像 {done} 枚の準備ができました。ZIP をダウンロードしてください。", "batch.done_partial_toast": "バッチ終了 — {done} 枚成功、{failed} 枚失敗。", "batch.cancelled_toast": "バッチをキャンセルしました — 画像 {done} 枚を保持。", "batch.no_items_toast": "ダウンロードできる完了済みの画像がまだありません。", "batch.chip_waiting": "待機中", "batch.chip_processing": "アップスケール中…", "batch.chip_done": "完了", "batch.chip_error": "失敗", "batch.chip_cancelled": "キャンセル", "batch.meta_wait": "{w} × {h} px · {fmt} · {size}", "batch.meta_done": "{sw} × {sh} → {dw} × {dh} px · {label} · {size}", "batch.err_too_big": "2400万画素の出力上限を超えて大きすぎます", "batch.err_decode": "この画像を読み込めませんでした", "batch.err_engine": "アップスケールエンジンのエラー", "batch.zip_note": "完了したすべての画像は {fmt} 形式で manifest.json とともに ZIP に保存されます。", "pro.included": "含まれる", "pro.one_time": "買い切り", "footer.guides": "ガイド", "pro.h2": "UpscaleNest Pro — 一括アップスケール & ZIP", "pro.p": "大量の画像を扱う方のための任意のアップグレードです。無料の単一画像アップスケーラーはこれまでどおり無料・無制限です。", "pro.price_sub": "買い切り · 生涯ライセンス · すべての端末で利用可", "pro.card1.t": "一括アップスケール + ZIP", "pro.card1.p": "最大30枚の PNG・JPG・WebP 画像を追加し、端末上で順番にアップスケールして、すべての結果を1つの ZIP にまとめてダウンロード。", "pro.card2.t": "カスタム出力サイズ", "pro.card2.p": "2倍・4倍を選ぶか、バッチの長辺を最大 8192 px まで指定 — 4倍モデルの結果をちょうどそのサイズに再サンプリングします。", "pro.card3.t": "一括フォーマット変換", "pro.card3.p": "バッチ内のすべての画像を品質スライダー付きで PNG・JPG・WebP に書き出し — PNG と WebP は透過を保持します。", "pro.buy": "UpscaleNest Pro を購入 — $9", "pro.activate_btn": "購入済みですか？ライセンスを有効化", "pro.manage": "ライセンスを管理", "pro.state_inactive": "このブラウザではまだ Pro が有効になっていません。", "pro.state_active": "このブラウザで Pro が有効です（ライセンス {key}）。", "pro.fineprint": "決済は Gumroad で安全に処理されます（カード、PayPal、現地の支払い方法、VAT がかかる場合あり）。ライセンスキーは Gumroad のライセンス API で検証され、画像はどこにも送信されません。無料の単一画像アップスケーラーはこれまでどおり無料です。", "modal.title": "UpscaleNest Pro を解放 — $9 買い切り", "modal.lead": "1回の支払い。1つのライセンスキーですべてのブラウザと端末で利用できます。", "modal.f1": "一括アップスケール — 1回で最大30枚 + ZIP ダウンロード1つ", "modal.f2": "カスタム出力サイズ — 2倍・4倍、または最大 8192 px の長辺", "modal.f3": "一括フォーマット変換 — 品質スライダー付きの PNG・JPG・WebP", "modal.f4": "無料の単一画像アップスケーラーはこれまでどおり無料", "modal.buy": "Gumroad で購入 — $9", "modal.buy_note": "新しいタブで Gumroad の決済が開きます。キーは領収書とメールで届きます。", "modal.divider": "購入済みですか？ライセンスを有効化", "modal.label": "ライセンスキー", "modal.placeholder": "Gumroad のライセンスキーを貼り付け", "modal.activate": "ライセンスを有効化", "modal.active": "このブラウザで Pro が有効です。", "modal.deactivate": "このブラウザを無効化", "guides.kicker": "無料ガイド", "guides.h2": "どんな用途でも画像をアップスケール", "guides.p": "用途別のヒント — どのガイドも同じ無料ローカルアップスケーラーを使います。", "guide1.link": "画像を無料でアップスケール", "guide2.link": "画像解像度をローカルで上げる", "guide3.link": "アップロードなしの AI 写真補正", "guide4.link": "アニメ・イラストのアップスケール", "guide1.t": "画像を無料でアップスケール", "guide1.p": "登録なし・透かしなし・アップロードなしで写真を2倍・4倍に無料拡大する方法。", "guide2.t": "画像解像度をローカルで上げる", "guide2.p": "ローカル AI が単純リサイズに勝る理由、2倍・4倍が本当に変えるもの、2400万画素の上限。", "guide3.t": "アップロードなしの AI 写真補正", "guide3.p": "古い・ぼやけた・圧縮された写真をブラウザの中でプライベートに鮮明に。", "guide4.t": "アニメ・イラストのアップスケール", "guide4.p": "Real-ESRGAN が線画とフラット塗りをどう扱うか、4倍が価値ある瞬間。", "faq.q13": "UpscaleNest Pro とは何で、いくらですか？", "faq.a13": "<p>UpscaleNest Pro は任意の $9 買い切り生涯ライセンスです。最大30枚の一括アップスケールと ZIP 1つでのダウンロード、一括フォーマット変換（PNG・JPG・WebP）、カスタム出力サイズのプリセットが追加されます。無料の単一画像アップスケールはこれまでどおり無料・無制限です。Gumroad で購入すると領収書とメールでライセンスキーが届き、Pro セクションに貼り付けるとそのブラウザで Pro が有効になります。</p>", "faq.a7": "<p>初回の実行後、モデルとランタイムはブラウザのキャッシュに保存されるため、再訪時はすぐに始まります。オフラインアプリや PWA はなく、このツールは常にこのタブ内で動作します。</p>", "hero.cta_primary": "画像をアップスケール — 無料", "hero.cta_secondary": "Pro を見る — $9 一度", "hero.answer": "<strong>無料プラン：</strong>単一画像の2倍・4倍アップスケールが無制限 — アカウント不要、透かしなし。<strong>Pro は $9 の買い切り</strong>（サブスクではありません）：最大30枚のバッチ + ZIP、カスタム出力サイズ、一括フォーマット変換。", "dz.model": "初回のアップスケール時に AI モデルを一度だけ読み込みます（WebGPU 2.4 MB / CPU 4.9 MB）— その後はキャッシュされます。", "pro.cmp_head": "内容", "pro.cmp_free": "無料", "pro.cmp_pro": "Pro — $9 買い切り", "pro.cmp_r1": "単一画像アップスケール（2倍・4倍）", "pro.cmp_r1f": "無制限 · 最大2400万画素 · 透かしなし", "pro.cmp_r1p": "同じ — 無料のまま", "pro.cmp_r2": "一括アップスケール + ZIP 1つ", "pro.cmp_r2f": "含まれない", "pro.cmp_r2p": "1回最大30枚", "pro.cmp_r3": "出力サイズ", "pro.cmp_r3f": "2倍・4倍", "pro.cmp_r3p": "2倍・4倍、または最大 8192 px の長辺", "pro.cmp_r4": "フォーマット変換", "pro.cmp_r4f": "PNG・JPG・WebP（単一画像）", "pro.cmp_r4p": "バッチ全体を品質スライダー付きで PNG・JPG・WebP に", "pro.cmp_r5": "アカウント / 登録", "pro.cmp_r5f": "不要", "pro.cmp_r5p": "不要 — ライセンスキーのみ", "pro.cmp_r6": "価格", "pro.cmp_r6f": "ずっと無料", "pro.cmp_r6p": "$9 買い切り · サブスクなし", "guide5.link": "Let's Enhance の代替", "guide5.t": "Let's Enhance の代替", "guide5.p": "ローカルアップスケーラーと Let's Enhance の比較 — クレジット、透かし、無料 8MP 上限。"}, "es": {"tab.single": "Imagen única", "tab.batch": "Escalado por lotes", "batch.locked_title": "El escalado por lotes forma parte de UpscaleNest Pro", "batch.locked_p": "Escala hasta 30 imágenes en una cola, conviértelas todas a PNG, JPG o WebP, elige un tamaño de salida personalizado y descarga todo en un solo ZIP. Licencia única de $9 — el escalador gratuito de una imagen sigue siendo gratis.", "batch.locked_f1": "Cola por lotes — hasta 30 archivos PNG, JPG o WebP por tanda", "batch.locked_f2": "Descarga ZIP — todos los resultados en un upscalenest-batch.zip", "batch.locked_f3": "Conversión de formato en lote — PNG, JPG o WebP con control de calidad", "batch.locked_f4": "Tamaño de salida personalizado — 2×, 4× o cualquier lado largo hasta 8192 px", "batch.unlocked": "Desbloqueado", "batch.drop_title": "Suelta las imágenes aquí", "batch.drop_sub": "Hasta 30 archivos PNG, JPG o WebP · 50 MB cada uno · nada se sube", "batch.drop_aria": "Elige imágenes para escalar por lotes, arrástralas y suéltalas aquí", "batch.choose": "Elegir imágenes", "batch.clear": "Vaciar lista", "batch.size_label": "Tamaño de salida", "batch.size_4": "4× — máximo detalle", "batch.size_2": "2× — rápido", "batch.size_custom": "Lado largo personalizado…", "batch.long_label": "Lado largo (px)", "batch.go": "Escalar todo", "batch.cancel": "Cancelar", "batch.zip": "Descargar ZIP", "batch.zip_saved": "Guardado {name} — {n} imagen(es)", "batch.progress": "Imagen {i} / {n} · {name}", "batch.progress_tile": "Imagen {i} / {n} · Tesela {done} / {total}", "batch.empty_toast": "Añade hasta 30 imágenes para iniciar un lote.", "batch.added_toast": "Se añadieron {n} imagen(es) al lote.", "batch.over_toast": "Un lote admite hasta {max} imágenes — {over} archivo(s) extra no se añadieron.", "batch.skip_toast": "{n} archivo(s) se omitieron (solo PNG, JPG o WebP de hasta 50 MB).", "batch.done_all_toast": "Lote completo — {done} imagen(es) listas. Descarga el ZIP.", "batch.done_partial_toast": "Lote terminado — {done} correctas, {failed} fallidas.", "batch.cancelled_toast": "Lote cancelado — {done} imagen(es) conservadas.", "batch.no_items_toast": "Aún no hay imágenes terminadas para descargar.", "batch.chip_waiting": "En espera", "batch.chip_processing": "Escalando…", "batch.chip_done": "Listo", "batch.chip_error": "Error", "batch.chip_cancelled": "Cancelado", "batch.meta_wait": "{w} × {h} px · {fmt} · {size}", "batch.meta_done": "{sw} × {sh} → {dw} × {dh} px · {label} · {size}", "batch.err_too_big": "Demasiado grande para el límite de salida de 24 MP", "batch.err_decode": "No se pudo leer esta imagen", "batch.err_engine": "Error del motor de escalado", "batch.zip_note": "Cada imagen terminada se guarda en el ZIP como {fmt} junto con manifest.json.", "pro.included": "Incluido", "pro.one_time": "pago único", "footer.guides": "Guías", "pro.h2": "UpscaleNest Pro — escalado por lotes y ZIP", "pro.p": "Una mejora opcional para quienes trabajan con muchas imágenes. El escalador gratuito de una imagen sigue gratis e ilimitado.", "pro.price_sub": "pago único · licencia de por vida · en todos tus dispositivos", "pro.card1.t": "Escalado por lotes + ZIP", "pro.card1.p": "Añade hasta 30 imágenes PNG, JPG o WebP, escálalas una tras otra en tu dispositivo y descarga todos los resultados en un ZIP.", "pro.card2.t": "Tamaño de salida personalizado", "pro.card2.p": "Elige 2× o 4×, o fija cualquier lado largo hasta 8192 px para un lote — el resultado del modelo 4× se reescala a tu objetivo exacto.", "pro.card3.t": "Conversión de formato en lote", "pro.card3.p": "Exporta cada imagen del lote como PNG, JPG o WebP con control de calidad — la transparencia se conserva en PNG y WebP.", "pro.buy": "Comprar UpscaleNest Pro — $9", "pro.activate_btn": "¿Ya lo compraste? Activar licencia", "pro.manage": "Gestionar licencia", "pro.state_inactive": "Pro aún no está activo en este navegador.", "pro.state_active": "Pro está activo en este navegador (licencia {key}).", "pro.fineprint": "El pago lo gestiona Gumroad de forma segura (tarjeta, PayPal y métodos locales; puede aplicar IVA). Las claves se verifican con la API de licencias de Gumroad — tus imágenes nunca se envían a ninguna parte. El escalador gratuito de una imagen sigue siendo gratis.", "modal.title": "Desbloquea UpscaleNest Pro — $9 de por vida", "modal.lead": "Pago único. Una clave de licencia sirve en todos los navegadores y dispositivos que uses.", "modal.f1": "Escalado por lotes — hasta 30 imágenes por tanda + una descarga ZIP", "modal.f2": "Tamaño de salida personalizado — 2×, 4× o cualquier lado largo hasta 8192 px", "modal.f3": "Conversión de formato en lote — PNG, JPG o WebP con control de calidad", "modal.f4": "El escalador gratuito de una imagen sigue siendo gratis para siempre", "modal.buy": "Comprar en Gumroad — $9", "modal.buy_note": "Abre el pago de Gumroad en una pestaña nueva. Tu clave aparece en el recibo y por correo.", "modal.divider": "¿Ya lo compraste? Activa tu licencia", "modal.label": "Clave de licencia", "modal.placeholder": "Pega tu clave de licencia de Gumroad", "modal.activate": "Activar licencia", "modal.active": "Pro está activo en este navegador.", "modal.deactivate": "Desactivar este navegador", "guides.kicker": "Guías gratuitas", "guides.h2": "Escala imágenes para cualquier tarea", "guides.p": "Consejos por tarea — todas las guías usan el mismo escalador local gratuito.", "guide1.link": "Escalar imagen gratis", "guide2.link": "Aumentar la resolución localmente", "guide3.link": "Mejorar fotos con IA sin subir", "guide4.link": "Escalar anime e ilustración", "guide1.t": "Escalar una imagen gratis", "guide1.p": "Cómo ampliar una foto 2× o 4× gratis, sin registro, sin marca de agua y sin subirla.", "guide2.t": "Aumentar la resolución de imagen localmente", "guide2.p": "Por qué la IA local gana al redimensionado, qué cambian realmente 2× y 4× y el límite de 24 MP.", "guide3.t": "Mejorador de fotos con IA sin subir archivos", "guide3.p": "Haz más nítidas fotos viejas, borrosas o comprimidas — en privado, dentro de tu navegador.", "guide4.t": "Escalar anime e ilustración", "guide4.p": "Cómo trata Real-ESRGAN el line art y los colores planos, y cuándo merece la pena 4×.", "faq.q13": "¿Qué es UpscaleNest Pro y cuánto cuesta?", "faq.a13": "<p>UpscaleNest Pro es una licencia opcional de $9 de por vida, pago único. Añade escalado por lotes de hasta 30 imágenes con una descarga ZIP, conversión de formato en lote (PNG, JPG o WebP) y un tamaño de salida personalizado. El escalador gratuito de una imagen sigue siendo gratis e ilimitado. Tras comprar en Gumroad recibes una clave de licencia por correo y en el recibo; abre la sección Pro y pégala para activar Pro en ese navegador.</p>", "faq.a7": "<p>Después de la primera ejecución, el modelo y el entorno se guardan en la caché del navegador, así que las visitas siguientes empiezan rápido. No hay app offline ni PWA: la herramienta siempre se ejecuta en esta pestaña.</p>", "hero.cta_primary": "Escalar una imagen — gratis", "hero.cta_secondary": "Ver Pro — $9 una vez", "hero.answer": "<strong>Plan gratuito:</strong> escalado de una imagen 2× y 4× ilimitado — sin cuenta y sin marca de agua. <strong>Pro cuesta $9 una vez</strong> (no es suscripción): lote de hasta 30 imágenes + ZIP, tamaño de salida personalizado, conversión de formato por lotes.", "dz.model": "El primer escalado carga el modelo de IA una vez (2.4 MB en WebGPU / 4.9 MB en CPU); después queda en caché.", "pro.cmp_head": "Qué incluye", "pro.cmp_free": "Gratis", "pro.cmp_pro": "Pro — $9 una vez", "pro.cmp_r1": "Escalado de una imagen (2× o 4×)", "pro.cmp_r1f": "Ilimitado · hasta 24 MP de salida · sin marca de agua", "pro.cmp_r1p": "Igual — sigue gratis", "pro.cmp_r2": "Escalado por lotes + un ZIP", "pro.cmp_r2f": "No incluido", "pro.cmp_r2p": "Hasta 30 imágenes por tanda", "pro.cmp_r3": "Tamaño de salida", "pro.cmp_r3f": "2× o 4×", "pro.cmp_r3p": "2×, 4× o cualquier lado largo hasta 8192 px", "pro.cmp_r4": "Conversión de formato", "pro.cmp_r4f": "PNG, JPG o WebP (una imagen)", "pro.cmp_r4p": "Todo el lote a PNG, JPG o WebP con control de calidad", "pro.cmp_r5": "Cuenta / registro", "pro.cmp_r5f": "No hace falta", "pro.cmp_r5p": "No hace falta — solo clave de licencia", "pro.cmp_r6": "Precio", "pro.cmp_r6f": "Gratis para siempre", "pro.cmp_r6p": "$9 una vez · sin suscripción", "guide5.link": "Alternativa a Let's Enhance", "guide5.t": "Alternativa a Let's Enhance", "guide5.p": "Cómo se compara este escalador local con Let's Enhance: créditos, marca de agua y límite gratuito de 8 MP."}, "de": {"tab.single": "Einzelbild", "tab.batch": "Stapel-Upscaling", "batch.locked_title": "Stapel-Upscaling ist Teil von UpscaleNest Pro", "batch.locked_p": "Skaliere bis zu 30 Bilder in einer Warteschlange hoch, konvertiere alle in PNG, JPG oder WebP, wähle eine eigene Ausgabegröße und lade alles in einem ZIP herunter. Einmalig $9, lebenslange Lizenz — der kostenlose Einzelbild-Upscaler bleibt kostenlos.", "batch.locked_f1": "Stapel-Warteschlange — bis zu 30 PNG-, JPG- oder WebP-Dateien pro Durchlauf", "batch.locked_f2": "ZIP-Download — alle Ergebnisse in einer upscalenest-batch.zip", "batch.locked_f3": "Stapel-Formatkonvertierung — PNG, JPG oder WebP mit Qualitätsregler", "batch.locked_f4": "Eigene Ausgabegröße — 2×, 4× oder beliebige lange Seite bis 8192 px", "batch.unlocked": "Freigeschaltet", "batch.drop_title": "Bilder hier ablegen", "batch.drop_sub": "Bis zu 30 PNG-, JPG- oder WebP-Dateien · je 50 MB · nichts wird hochgeladen", "batch.drop_aria": "Bilder für das Stapel-Upscaling wählen, hierher ziehen und ablegen", "batch.choose": "Bilder wählen", "batch.clear": "Liste leeren", "batch.size_label": "Ausgabegröße", "batch.size_4": "4× — maximale Details", "batch.size_2": "2× — schnell", "batch.size_custom": "Eigene lange Seite…", "batch.long_label": "Lange Seite (px)", "batch.go": "Alle hochskalieren", "batch.cancel": "Abbrechen", "batch.zip": "ZIP herunterladen", "batch.zip_saved": "{name} gespeichert — {n} Bild(er)", "batch.progress": "Bild {i} / {n} · {name}", "batch.progress_tile": "Bild {i} / {n} · Kachel {done} / {total}", "batch.empty_toast": "Füge bis zu 30 Bilder hinzu, um einen Stapel zu starten.", "batch.added_toast": "{n} Bild(er) zum Stapel hinzugefügt.", "batch.over_toast": "Ein Stapel fasst bis zu {max} Bilder — {over} zusätzliche Datei(en) wurden nicht hinzugefügt.", "batch.skip_toast": "{n} Datei(en) wurden übersprungen (nur PNG, JPG oder WebP bis 50 MB).", "batch.done_all_toast": "Stapel fertig — {done} Bild(er) bereit. Lade das ZIP herunter.", "batch.done_partial_toast": "Stapel beendet — {done} fertig, {failed} fehlgeschlagen.", "batch.cancelled_toast": "Stapel abgebrochen — {done} Bild(er) behalten.", "batch.no_items_toast": "Noch keine fertigen Bilder zum Herunterladen.", "batch.chip_waiting": "Wartet", "batch.chip_processing": "Wird skaliert…", "batch.chip_done": "Fertig", "batch.chip_error": "Fehlgeschlagen", "batch.chip_cancelled": "Abgebrochen", "batch.meta_wait": "{w} × {h} px · {fmt} · {size}", "batch.meta_done": "{sw} × {sh} → {dw} × {dh} px · {label} · {size}", "batch.err_too_big": "Zu groß für das Ausgabelimit von 24 MP", "batch.err_decode": "Dieses Bild konnte nicht gelesen werden", "batch.err_engine": "Fehler der Upscaling-Engine", "batch.zip_note": "Jedes fertige Bild wird als {fmt} mit einer manifest.json im ZIP gespeichert.", "pro.included": "Enthalten", "pro.one_time": "Einmalig", "footer.guides": "Anleitungen", "pro.h2": "UpscaleNest Pro — Stapel-Upscaling & ZIP", "pro.p": "Ein optionales Upgrade für alle, die mit vielen Bildern arbeiten. Der kostenlose Einzelbild-Upscaler bleibt kostenlos und unbegrenzt.", "pro.price_sub": "Einmalzahlung · lebenslange Lizenz · auf allen Geräten", "pro.card1.t": "Stapel-Upscaling + ZIP", "pro.card1.p": "Gib bis zu 30 PNG-, JPG- oder WebP-Bilder hinzu, skaliere sie nacheinander auf deinem Gerät hoch und lade alle Ergebnisse in einem ZIP herunter.", "pro.card2.t": "Eigene Ausgabegröße", "pro.card2.p": "Wähle 2× oder 4× oder lege für einen Stapel eine beliebige lange Seite bis 8192 px fest — das 4×-Modellergebnis wird auf dein Ziel neu abgetastet.", "pro.card3.t": "Stapel-Formatkonvertierung", "pro.card3.p": "Exportiere jedes Bild im Stapel als PNG, JPG oder WebP mit Qualitätsregler — Transparenz bleibt in PNG und WebP erhalten.", "pro.buy": "UpscaleNest Pro kaufen — $9", "pro.activate_btn": "Schon gekauft? Lizenz aktivieren", "pro.manage": "Lizenz verwalten", "pro.state_inactive": "Pro ist in diesem Browser noch nicht aktiv.", "pro.state_active": "Pro ist in diesem Browser aktiv (Lizenz {key}).", "pro.fineprint": "Die Zahlung wird sicher von Gumroad abgewickelt (Karte, PayPal und lokale Methoden; ggf. zzgl. MwSt.). Lizenzschlüssel werden über Gumroads Lizenz-API geprüft — deine Bilder werden nirgendwohin gesendet. Der kostenlose Einzelbild-Upscaler bleibt für immer kostenlos.", "modal.title": "UpscaleNest Pro freischalten — $9 lebenslang", "modal.lead": "Einmalzahlung. Ein Lizenzschlüssel gilt für jeden Browser und jedes Gerät, das du nutzt.", "modal.f1": "Stapel-Upscaling — bis zu 30 Bilder pro Lauf + ein ZIP-Download", "modal.f2": "Eigene Ausgabegröße — 2×, 4× oder beliebige lange Seite bis 8192 px", "modal.f3": "Stapel-Formatkonvertierung — PNG, JPG oder WebP mit Qualitätsregler", "modal.f4": "Der kostenlose Einzelbild-Upscaler bleibt für immer kostenlos", "modal.buy": "Auf Gumroad kaufen — $9", "modal.buy_note": "Öffnet die Gumroad-Kasse in einem neuen Tab. Dein Schlüssel erscheint auf der Quittung und per E-Mail.", "modal.divider": "Schon gekauft? Lizenz aktivieren", "modal.label": "Lizenzschlüssel", "modal.placeholder": "Gumroad-Lizenzschlüssel einfügen", "modal.activate": "Lizenz aktivieren", "modal.active": "Pro ist in diesem Browser aktiv.", "modal.deactivate": "Diesen Browser deaktivieren", "guides.kicker": "Kostenlose Anleitungen", "guides.h2": "Bilder für jede Aufgabe hochskalieren", "guides.p": "Tipps nach Aufgabe — jede Anleitung nutzt denselben kostenlosen lokalen Upscaler.", "guide1.link": "Bild kostenlos hochskalieren", "guide2.link": "Bildauflösung lokal erhöhen", "guide3.link": "KI-Fotoverbesserer ohne Upload", "guide4.link": "Anime & Illustration hochskalieren", "guide1.t": "Ein Bild kostenlos hochskalieren", "guide1.p": "So vergrößerst du ein Foto kostenlos 2× oder 4× — ohne Anmeldung, ohne Wasserzeichen und ohne Upload.", "guide2.t": "Bildauflösung lokal erhöhen", "guide2.p": "Warum lokale KI besser ist als reines Vergrößern, was 2× und 4× wirklich ändern und das 24-MP-Limit.", "guide3.t": "KI-Fotoverbesserer ohne Upload", "guide3.p": "Mache alte, unscharfe oder komprimierte Fotos schärfer — privat, direkt im Browser.", "guide4.t": "Anime & Illustration hochskalieren", "guide4.p": "Wie Real-ESRGAN mit Line Art und Flächen umgeht und wann sich 4× lohnt.", "faq.q13": "Was ist UpscaleNest Pro und was kostet es?", "faq.a13": "<p>UpscaleNest Pro ist eine optionale lebenslange Lizenz für einmalig $9. Sie ergänzt Stapel-Upscaling von bis zu 30 Bildern mit einem ZIP-Download, Stapel-Formatkonvertierung (PNG, JPG oder WebP) und ein eigenes Ausgabegrößen-Preset. Der kostenlose Einzelbild-Upscaler bleibt kostenlos und unbegrenzt. Nach dem Kauf bei Gumroad erhältst du einen Lizenzschlüssel per E-Mail und auf der Quittung; öffne den Pro-Bereich und füge ihn ein, um Pro in diesem Browser freizuschalten.</p>", "faq.a7": "<p>Nach dem ersten Lauf werden Modell und Laufzeit im Browsercache gespeichert, sodass weitere Besuche schnell starten. Es gibt keine Offline-App und keine PWA — das Tool läuft immer in diesem Tab.</p>", "hero.cta_primary": "Bild hochskalieren — kostenlos", "hero.cta_secondary": "Pro ansehen — $9 einmalig", "hero.answer": "<strong>Kostenloser Plan:</strong> Einzelbild-Upscaling 2× und 4×, unbegrenzt — kein Konto, kein Wasserzeichen. <strong>Pro kostet einmalig $9</strong> (kein Abo): Stapel mit bis zu 30 Bildern + ZIP, eigene Ausgabegröße, Formatkonvertierung im Stapel.", "dz.model": "Beim ersten Hochskalieren wird das KI-Modell einmal geladen (2,4 MB mit WebGPU / 4,9 MB mit CPU) — danach ist es zwischengespeichert.", "pro.cmp_head": "Was du bekommst", "pro.cmp_free": "Kostenlos", "pro.cmp_pro": "Pro — einmalig $9", "pro.cmp_r1": "Einzelbild-Upscaling (2× oder 4×)", "pro.cmp_r1f": "Unbegrenzt · bis zu 24 MP Ausgabe · kein Wasserzeichen", "pro.cmp_r1p": "Gleich — bleibt kostenlos", "pro.cmp_r2": "Stapel-Upscaling + ein ZIP", "pro.cmp_r2f": "Nicht enthalten", "pro.cmp_r2p": "Bis zu 30 Bilder pro Lauf", "pro.cmp_r3": "Ausgabegröße", "pro.cmp_r3f": "2× oder 4×", "pro.cmp_r3p": "2×, 4× oder beliebige lange Seite bis 8192 px", "pro.cmp_r4": "Formatkonvertierung", "pro.cmp_r4f": "PNG, JPG oder WebP (Einzelbild)", "pro.cmp_r4p": "Der ganze Stapel als PNG, JPG oder WebP mit Qualitätsregler", "pro.cmp_r5": "Konto / Anmeldung", "pro.cmp_r5f": "Nicht nötig", "pro.cmp_r5p": "Nicht nötig — nur Lizenzschlüssel", "pro.cmp_r6": "Preis", "pro.cmp_r6f": "Für immer kostenlos", "pro.cmp_r6p": "$9 einmalig · kein Abo", "guide5.link": "Let's Enhance Alternative", "guide5.t": "Let's Enhance Alternative", "guide5.p": "Wie dieser lokale Upscaler im Vergleich zu Let's Enhance abschneidet: Credits, Wasserzeichen und 8-MP-Gratislimit."}};
  Object.keys(EXTRA_I18N).forEach(function (code) { if (STR[code]) Object.assign(STR[code], EXTRA_I18N[code]); });
  /* @@EXTRA_I18N_END@@ */

  function normalize(code) {
    if (!code) return null;
    const c = String(code).toLowerCase().split(/[-_]/)[0];
    return STR[c] ? c : null;
  }

  function detectLang() {
    try {
      const q = new URLSearchParams(location.search).get('lang');
      const ql = normalize(q);
      if (ql) return ql;
    } catch (e) { /* ignore */ }
    try {
      const s = normalize(localStorage.getItem('upscalenest_lang'));
      if (s) return s;
    } catch (e) { /* ignore */ }
    const nav = (navigator.languages && navigator.languages[0]) || navigator.language || 'en';
    return normalize(nav) || 'en';
  }

  let lang = detectLang();

  function t(key, vars) {
    let s = (STR[lang] && STR[lang][key]);
    if (s === undefined) s = STR.en[key];
    if (s === undefined) return key;
    if (vars) {
      s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? String(vars[k]) : m));
    }
    return s;
  }

  function translateAttrs(el) {
    const spec = el.getAttribute('data-i18n-attr');
    if (!spec) return;
    spec.split(';').forEach((pair) => {
      const i = pair.indexOf(':');
      if (i < 1) return;
      el.setAttribute(pair.slice(0, i).trim(), t(pair.slice(i + 1).trim()));
    });
  }

  function apply(root) {
    const scope = root || document;
    scope.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.getAttribute('data-i18n')); });
    scope.querySelectorAll('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.getAttribute('data-i18n-html')); });
    scope.querySelectorAll('[data-i18n-attr]').forEach(translateAttrs);
    scope.querySelectorAll('[data-i18n-placeholder]').forEach((el) => { el.setAttribute('placeholder', t(el.getAttribute('data-i18n-placeholder'))); });

    const html = document.documentElement;
    html.setAttribute('lang', lang);
    const titleKey = html.getAttribute('data-i18n-title') || (document.body && document.body.getAttribute('data-i18n-title'));
    if (titleKey) document.title = t(titleKey);

    document.querySelectorAll('select.lang-select').forEach((sel) => {
      if (!sel.options.length) {
        LANGS.forEach((l) => {
          const o = document.createElement('option');
          o.value = l.code; o.textContent = l.label;
          sel.appendChild(o);
        });
      }
      sel.value = lang;
      sel.setAttribute('aria-label', t('nav.lang'));
    });

    // FAQ items rendered from the dictionary (data-faq-q="1")
    document.querySelectorAll('[data-faq-q]').forEach((item) => {
      const n = item.getAttribute('data-faq-q');
      const q = item.querySelector('summary .faq-q-text');
      const a = item.querySelector('.faq-a');
      if (q) q.textContent = t('faq.q' + n);
      if (a) {
        const key = 'faq.a' + n;
        const html = t(key);
        if (html && html !== key) a.innerHTML = html;
      }
    });

    document.dispatchEvent(new CustomEvent('ul:lang', { detail: { lang } }));
  }

  function setLang(code) {
    const n = normalize(code) || 'en';
    lang = n;
    try { localStorage.setItem('upscalenest_lang', n); } catch (e) { /* ignore */ }
    apply(document);
  }

  function init() {
    // Remove ?lang= from the URL? Keep it so the chosen language can be shared.
    apply(document);
    document.querySelectorAll('select.lang-select').forEach((sel) => {
      sel.addEventListener('change', () => setLang(sel.value));
    });
  }

  window.ULI18N = { get lang() { return lang; }, langs: LANGS, t, apply, setLang };
  document.addEventListener('DOMContentLoaded', init);
  if (document.readyState === 'interactive' || document.readyState === 'complete') init();
})();
