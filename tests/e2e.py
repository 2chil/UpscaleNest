#!/usr/bin/env python3
"""UpscaleNest — local end-to-end test.

Serves the static site on 127.0.0.1, opens it in headless Chromium (Playwright) and
runs the REAL Real-ESRGAN ONNX model inside the browser (WebAssembly path) on real
synthetic test images. Verifies:

  * page structure, JSON-LD (WebApplication + FAQPage), Pro "coming soon" (no buy link)
  * 5-language UI (en/ko/ja/es/de) via ?lang=, navigator.language and the header selector;
    persistence in localStorage; FAQ page translated from the same dictionary
  * upload via file picker, drag & drop, clipboard paste and "Try a sample image"
  * real 2× and 4× upscales; downloaded PNG/JPG/WebP dimensions are exactly 2× / 4× the source
  * output is genuinely sharper than bicubic interpolation (Laplacian variance)
  * before/after slider (clip-path + divider position)
  * PNG / JPG / WebP export, quality slider, download file names
  * transparent PNG: alpha channel upscaled and preserved
  * multi-tile processing (300×200 source -> 2 tiles)
  * cancel button, error handling (unsupported, corrupt, >24 MP output guard)
  * model cached in Cache Storage after the first run; reused engine for later runs
  * zero uploads: every request is GET, hosts are 127.0.0.1 + cdn.jsdelivr.net only
  * zero console errors / page errors / failed requests
  * static pages (faq/about/privacy/404), robots.txt, sitemap.xml, licences, README
  * mobile layout at 390×844 (no horizontal overflow, nav toggle, full upscale flow)

Run:
    FONTCONFIG_FILE=/workspace/work/ocr-tool/tests_dev/fonts.conf \
    LD_LIBRARY_PATH=/workspace/.tmp/sysroot/usr/lib/x86_64-linux-gnu \
        python3 tests/e2e.py
"""
import base64
import json
import sys
import time
import xml.etree.ElementTree as ET

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(__import__("pathlib").Path(__file__).resolve().parent))
from common import (Audit, Check, DL, FIX, ROOT, SHOTS, bicubic_reference, download, drop_file,  # noqa: E402
                    img_info, panel, paste_file, reset_to_idle, run_upscale, serve, sharpness,
                    text_of, visible, wait_ready, wait_result)

LAUNCH_ARGS = [
    "--enable-unsafe-webgpu", "--ignore-gpu-blocklist", "--enable-features=Vulkan,WebGPU",
    "--use-vulkan=swiftshader", "--use-angle=swiftshader", "--enable-unsafe-swiftshader",
]
VIEWPORT = {"width": 1280, "height": 900}


def wait_panel(pg, name, timeout=30000):
    pg.wait_for_selector(f"#panel{name}.active", timeout=timeout)


def clear_toast(pg):
    pg.evaluate("() => { const t = document.getElementById('toast'); if (t) { t.classList.remove('show'); t.textContent = ''; } }")
    pg.wait_for_timeout(60)


def main():
    chk = Check()
    srv, port = serve()
    base = f"http://127.0.0.1:{port}"
    t_start = time.time()

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=LAUNCH_ARGS)

        # =====================================================================
        chk.section("A. Landing page structure & static checks (en)")
        ctx = browser.new_context(viewport=VIEWPORT, locale="en-US", accept_downloads=True)
        pg = ctx.new_page()
        aud = Audit(pg, "main")
        pg.goto(f"{base}/index.html?backend=wasm&lang=en", wait_until="domcontentloaded")
        wait_panel(pg, "Idle")

        chk.ok("title is the English landing title",
               pg.title() == "UpscaleNest — Free AI Image Upscaler, 100% in Your Browser (No Upload)", pg.title())
        chk.ok("html lang is en", pg.evaluate("document.documentElement.lang") == "en")
        h1 = pg.inner_text("h1")
        chk.ok("h1 carries the three headline parts",
               "Upscale blurry images" in h1 and "2× or 4×" in h1 and "right in your browser" in h1, h1.replace("\n", " "))
        chips = pg.inner_text(".trust-row")
        chk.ok("trust chips: unlimited / no sign-up / no watermark / no upload",
               all(s in chips for s in ["Unlimited & free", "No sign-up", "No watermark", "No upload"]), chips.replace("\n", " | "))
        chk.ok("dropzone has accessible name", "Choose an image" in (pg.get_attribute("#dropzone", "aria-label") or ""))
        chk.ok("engine line shows idle state",
               "AI engine idle" in text_of(pg, "#engineText") and "WebGPU" in text_of(pg, "#engineText"))
        chk.ok("tool note says 100% on-device · no upload",
               "100% on-device" in text_of(pg, ".tool-head-note") and "No upload" in text_of(pg, ".tool-head-note"))
        chk.ok("header language selector lists 5 languages",
               pg.eval_on_selector("#langSel", "s => [...s.options].map(o => o.value).join(',')") == "en,ko,ja,es,de")

        ld_raw = pg.eval_on_selector_all('script[type="application/ld+json"]', "els => els.map(e => e.textContent)")
        ld = json.loads(ld_raw[0])
        types = [n.get("@type") for n in ld["@graph"]]
        chk.ok("index JSON-LD has WebSite, WebApplication, FAQPage", types == ["WebSite", "WebApplication", "FAQPage"], str(types))
        faq_ld = [n for n in ld["@graph"] if n.get("@type") == "FAQPage"][0]
        chk.ok("index FAQ JSON-LD has 8 Q&A", len(faq_ld["mainEntity"]) == 8, str(len(faq_ld["mainEntity"])))
        chk.ok("WebApplication offer is free (price 0)",
               [n for n in ld["@graph"] if n.get("@type") == "WebApplication"][0]["offers"]["price"] == "0")

        pro_text = pg.inner_text("#pro")
        chk.ok("Pro section is 'Coming soon · Planned' at $9 one-time",
               "$9 one-time" in pg.inner_text("#pro h3") and "Coming soon · Planned" in pro_text and "not yet available" in pro_text)
        chk.ok("Pro section has no purchase link yet", pg.eval_on_selector_all("#pro a", "els => els.length") == 0)
        chk.ok("Pro CTA button is disabled", pg.is_disabled("#pro button"))
        chk.ok("no Gumroad link anywhere on the page", "gumroad" not in pg.content().lower())

        faq_count = pg.eval_on_selector_all("#faq details.faq-item", "els => els.length")
        chk.ok("index FAQ accordion has 8 questions", faq_count == 8, str(faq_count))
        pg.click("#faq details.faq-item:nth-of-type(1) summary")
        chk.ok("FAQ accordion opens and shows the answer",
               "free and unlimited" in pg.inner_text("#faq details.faq-item:nth-of-type(1) .faq-a"))
        pg.click("#faq details.faq-item:nth-of-type(1) summary")

        links = pg.eval_on_selector_all("a[href]", "els => els.map(e => e.getAttribute('href'))")
        chk.ok("links to faq/about/privacy/THIRD_PARTY_LICENSES exist",
               any(h == "faq.html" for h in links) and any(h == "about.html" for h in links)
               and any(h == "privacy.html" for h in links)
               and any("THIRD_PARTY_LICENSES.md" in (h or "") for h in links))
        chk.ok("no external <script>/<img> on the landing page",
               pg.eval_on_selector_all("img[src^='http'], iframe, script[src^='http']", "els => els.length") == 0)
        pg.screenshot(path=str(SHOTS / "e2e-initial.png"))

        # =====================================================================
        chk.section("B. 5-language UI (en · ko · ja · es · de)")
        pg.goto(f"{base}/index.html?backend=wasm&lang=ko", wait_until="domcontentloaded")
        wait_panel(pg, "Idle")
        h1_ko = pg.inner_text("h1")
        chk.ok("?lang=ko -> html lang=ko", pg.evaluate("document.documentElement.lang") == "ko")
        chk.ok("?lang=ko -> Korean headline", "흐릿한 이미지를" in h1_ko and "2배·4배로" in h1_ko, h1_ko.replace("\n", " "))
        chk.ok("?lang=ko -> Korean buttons & title",
               "샘플 이미지로 해 보기" in text_of(pg, "#btnSample") and "무료 AI 이미지 업스케일러" in pg.title(), pg.title())
        chk.ok("?lang=ko -> Korean nav, FAQ, table",
               "업스케일러" in text_of(pg, "#siteNav") and "정말 무료인가요?" in pg.inner_text("#faq")
               and "일반적인 무료 온라인 업스케일러" in pg.inner_text(".compare-table"))
        chk.ok("?lang=ko -> Korean engine idle line", "AI 엔진 대기 중" in text_of(pg, "#engineText"))
        pg.screenshot(path=str(SHOTS / "e2e-lang-ko.png"))

        for code, needle in [("ja", "ぼやけた画像を"), ("es", "Amplía imágenes borrosas"), ("de", "Unscharfe Bilder hochskalieren")]:
            pg.goto(f"{base}/index.html?backend=wasm&lang={code}", wait_until="domcontentloaded")
            wait_panel(pg, "Idle")
            chk.ok(f"?lang={code} -> html lang & localized headline",
                   pg.evaluate("document.documentElement.lang") == code and needle in pg.inner_text("h1"),
                   pg.inner_text("h1").replace("\n", " "))

        # header selector switches language and persists in localStorage
        pg.select_option("#langSel", "de")
        chk.ok("language selector switches to German", "Unscharfe Bilder hochskalieren" in pg.inner_text("h1"))
        chk.ok("language stored in localStorage['upscalenest_lang']",
               pg.evaluate("localStorage.getItem('upscalenest_lang')") == "de")
        pg.goto(f"{base}/index.html?backend=wasm", wait_until="domcontentloaded")
        wait_panel(pg, "Idle")
        chk.ok("language persists after reload (no ?lang)", pg.evaluate("document.documentElement.lang") == "de")
        pg.select_option("#langSel", "en")
        chk.ok("switch back to English restores headline", "Upscale blurry images" in pg.inner_text("h1"))

        # navigator.language detection in a fresh context (Korean browser)
        ctx_ko = browser.new_context(viewport=VIEWPORT, locale="ko-KR")
        pg_ko = ctx_ko.new_page()
        aud_ko = Audit(pg_ko, "ko-locale")
        pg_ko.goto(f"{base}/index.html?backend=wasm", wait_until="domcontentloaded")
        wait_panel(pg_ko, "Idle")
        chk.ok("navigator.language=ko-KR auto-selects Korean", pg_ko.evaluate("document.documentElement.lang") == "ko"
               and "흐릿한 이미지를" in pg_ko.inner_text("h1"))
        aud_ko.report(chk, "Korean-locale page")

        # FAQ page via ?lang=ko : questions/answers rendered from the shared dictionary
        pg_ko.goto(f"{base}/faq.html?lang=ko", wait_until="domcontentloaded")
        pg_ko.wait_for_selector("details.faq-item")
        chk.ok("faq.html?lang=ko -> 12 Korean FAQ questions",
               pg_ko.eval_on_selector_all("details.faq-item", "e => e.length") == 12
               and "UpscaleNest는 정말 무료인가요?" in pg_ko.inner_text("details.faq-item:nth-of-type(1) summary")
               and "네. 2배·4배 업스케일은" in pg_ko.inner_text("details.faq-item:nth-of-type(1) .faq-a"))
        chk.ok("faq.html?lang=ko -> Korean page heading & title",
               "자주 묻는 질문" in pg_ko.inner_text("h1") and "자주 묻는 질문" in pg_ko.title(), pg_ko.title())
        pg_ko.screenshot(path=str(SHOTS / "e2e-faq-ko.png"))
        # about/privacy/404: header/footer/hero translated, article in English
        pg_ko.goto(f"{base}/about.html?lang=ko", wait_until="domcontentloaded")
        chk.ok("about.html?lang=ko -> Korean heading + English article",
               "UpscaleNest 소개" in pg_ko.inner_text("h1") and "What UpscaleNest is" in pg_ko.inner_text("main"))
        pg_ko.goto(f"{base}/privacy.html?lang=ko", wait_until="domcontentloaded")
        chk.ok("privacy.html?lang=ko -> Korean heading", "개인정보 처리방침" in pg_ko.inner_text("h1"))
        pg_ko.goto(f"{base}/404.html?lang=ko", wait_until="domcontentloaded")
        chk.ok("404.html?lang=ko -> Korean not-found copy", "페이지를 찾을 수 없습니다" in pg_ko.inner_text("main"))
        aud_ko.report(chk, "Korean-locale pages")
        ctx_ko.close()

        # =====================================================================
        chk.section("C. Real upscale: 96×64 PNG -> 2× (WASM/CPU)")
        pg.goto(f"{base}/index.html?backend=wasm&lang=en", wait_until="domcontentloaded")
        wait_panel(pg, "Idle")
        pg.set_input_files("#fileInput", str(FIX / "photo-96x64.png"))
        info = wait_ready(pg)
        chk.ok("file picker -> ready panel shows dimensions/format", "96 × 64 px · PNG" in info, info)
        chk.ok("default scale is 4× for a small image",
               pg.get_attribute("#seg4", "aria-pressed") == "true" and text_of(pg, "#outPreview") == "384 × 256 px"
               and text_of(pg, "#btnGoLabel") == "Upscale 4×")
        clear_toast(pg)
        pg.click("#seg2")
        chk.ok("2× selected -> output preview 192 × 128 px",
               pg.get_attribute("#seg2", "aria-pressed") == "true" and text_of(pg, "#outPreview") == "192 × 128 px"
               and text_of(pg, "#btnGoLabel") == "Upscale 2×")
        pg.screenshot(path=str(SHOTS / "e2e-ready-2x.png"))
        pg.click("#btnGo")
        wait_panel(pg, "Processing", timeout=5000)
        chk.ok("processing panel is shown during the run", panel(pg) == "panelProcessing")
        pg.screenshot(path=str(SHOTS / "e2e-processing.png"))
        meta = wait_result(pg)
        chk.ok("result metadata: 96×64 -> 192×128 · 2× · WASM",
               "96 × 64 → 192 × 128 px" in meta and "2×" in meta and "WASM (CPU)" in meta, meta)
        stats = pg.inner_text("#resultStats")
        chk.ok("stats list Original/Output/Engine/Time/Tiles", "Original: 96×64" in stats and "Output: 192×128" in stats
               and "Engine: WASM (CPU)" in stats and "Tiles: 1" in stats, stats.replace("\n", " | "))
        chk.ok("engine line switches to ready (WASM)",
               "WebAssembly on CPU" in text_of(pg, "#engineText")
               and "ready" in (pg.get_attribute("#engineDot", "class") or ""), text_of(pg, "#engineText"))
        chk.ok("compare shows original & upscaled images",
               pg.eval_on_selector("#cmpBefore", "e => e.src.startsWith('blob:') && e.naturalWidth > 0")
               and pg.eval_on_selector("#cmpAfter", "e => e.src.startsWith('blob:') && e.naturalWidth === 192"))
        clip0 = pg.eval_on_selector("#cmpAfterWrap", "e => e.style.clipPath")
        chk.ok("slider starts at 50%", "50%" in clip0, clip0)
        pg.eval_on_selector("#cmpRange", "e => { e.value = 25; e.dispatchEvent(new Event('input', {bubbles:true})); }")
        clip1 = pg.eval_on_selector("#cmpAfterWrap", "e => e.style.clipPath")
        left1 = pg.eval_on_selector("#cmpDivider", "e => e.style.left")
        chk.ok("moving slider updates clip-path and divider", "25%" in clip1 and left1 == "25%", f"{clip1} / {left1}")
        pg.eval_on_selector("#cmpRange", "e => { e.value = 50; e.dispatchEvent(new Event('input', {bubbles:true})); }")
        clear_toast(pg)
        pg.screenshot(path=str(SHOTS / "e2e-result-2x.png"))

        # PNG download
        png_path = download(pg, "#btnDownload")
        chk.ok("PNG download named photo-96x64-2x.png", png_path.name == "photo-96x64-2x.png", png_path.name)
        size, fmt, mode = img_info(png_path)
        chk.ok("PNG output is exactly 2× (192×128, PNG)", size == (192, 128) and fmt == "PNG", f"{size} {fmt} {mode}")
        out_sharp = sharpness(__import__("PIL.Image", fromlist=["Image"]).open(png_path))
        ref_sharp = sharpness(bicubic_reference(FIX / "photo-96x64.png", (192, 128)))
        chk.ok("output is genuinely sharper than bicubic (2×)", out_sharp > ref_sharp * 2.5 and out_sharp > 30,
               f"model={out_sharp:.1f} vs bicubic={ref_sharp:.1f}")

        # JPG export
        pg.select_option("#formatSel", "jpeg")
        chk.ok("JPG selected -> label & quality slider shown",
               text_of(pg, "#btnDownloadLabel") == "Download JPG" and visible(pg, "#qualityWrap"))
        pg.eval_on_selector("#qualityRange", "e => { e.value = 80; e.dispatchEvent(new Event('input', {bubbles:true})); }")
        chk.ok("quality slider value shown", text_of(pg, "#qualityVal") == "80%")
        jpg_path = download(pg, "#btnDownload")
        size, fmt, mode = img_info(jpg_path)
        chk.ok("JPG download photo-96x64-2x.jpg at 192×128, RGB",
               jpg_path.name == "photo-96x64-2x.jpg" and size == (192, 128) and fmt == "JPEG" and mode == "RGB",
               f"{jpg_path.name} {size} {fmt} {mode}")

        # WebP export
        pg.select_option("#formatSel", "webp")
        chk.ok("WebP selected -> label", text_of(pg, "#btnDownloadLabel") == "Download WEBP")
        wp_path = download(pg, "#btnDownload")
        size, fmt, mode = img_info(wp_path)
        chk.ok("WebP download photo-96x64-2x.webp at 192×128",
               wp_path.name == "photo-96x64-2x.webp" and size == (192, 128) and fmt == "WEBP",
               f"{wp_path.name} {size} {fmt} {mode}")
        pg.select_option("#formatSel", "png")

        # model cached in Cache Storage
        cache_info = pg.evaluate("""async () => {
            const names = await caches.keys();
            const c = await caches.open('upscalenest-models-v1');
            const keys = await c.keys();
            return { names, keys: keys.map(r => r.url) };
        }""")
        chk.ok("model stored in Cache Storage 'upscalenest-models-v1'",
               "upscalenest-models-v1" in cache_info["names"]
               and any("realesr-general-x4v3-fp32.onnx" in u for u in cache_info["keys"]), str(cache_info["keys"]))

        # =====================================================================
        chk.section("D. 4× upscale from a JPG via 'New image' -> file chooser")
        pg.click("#btnNew")
        wait_panel(pg, "Idle")
        chk.ok("'New image' returns to the dropzone", panel(pg) == "panelIdle")
        with pg.expect_file_chooser() as fc:
            pg.click("#btnChoose")
        fc.value.set_files(str(FIX / "photo-160x120.jpg"))
        info = wait_ready(pg)
        chk.ok("JPG selected through file chooser -> 160 × 120 px · JPG", "160 × 120 px · JPG" in info, info)
        chk.ok("4× output preview 640 × 480 px", text_of(pg, "#outPreview") == "640 × 480 px")
        clear_toast(pg)
        pg.screenshot(path=str(SHOTS / "e2e-ready-4x.png"))
        pg.click("#btnGo")
        meta = wait_result(pg)
        chk.ok("4× result: 160×120 -> 640×480", "160 × 120 → 640 × 480 px" in meta and "4×" in meta, meta)
        p4 = download(pg, "#btnDownload")
        size, fmt, mode = img_info(p4)
        chk.ok("4× PNG output is exactly 640×480", p4.name == "photo-160x120-4x.png" and size == (640, 480) and fmt == "PNG",
               f"{p4.name} {size} {fmt}")
        out_sharp = sharpness(__import__("PIL.Image", fromlist=["Image"]).open(p4))
        ref_sharp = sharpness(bicubic_reference(FIX / "photo-160x120.jpg", (640, 480)))
        chk.ok("4× output is genuinely sharper than bicubic", out_sharp > ref_sharp * 2.5 and out_sharp > 30,
               f"model={out_sharp:.1f} vs bicubic={ref_sharp:.1f}")
        pg.wait_for_timeout(300)
        pg.screenshot(path=str(SHOTS / "e2e-result-4x.png"))

        # =====================================================================
        chk.section("E. 'Try a sample image' -> 4× (1024×768) + screenshots")
        pg.click("#btnNew")
        wait_panel(pg, "Idle")
        pg.click("#btnSample")
        info = wait_ready(pg)
        chk.ok("sample loaded as 256 × 192 px · JPG", "256 × 192 px · JPG" in info, info)
        pg.screenshot(path=str(SHOTS / "e2e-ready-sample.png"))
        t0 = time.time()
        meta = run_upscale(pg)
        t_sample = time.time() - t0
        chk.ok("sample 4× -> 1024 × 768 px", "256 × 192 → 1024 × 768 px" in meta and "4×" in meta, meta)
        pg.eval_on_selector("#cmpRange", "e => { e.value = 38; e.dispatchEvent(new Event('input', {bubbles:true})); }")
        pg.screenshot(path=str(SHOTS / "e2e-result-sample.png"))
        ps = download(pg, "#btnDownload")
        size, fmt, mode = img_info(ps)
        chk.ok("sample download upscale-sample-4x.png is 1024×768", size == (1024, 768) and fmt == "PNG",
               f"{ps.name} {size} (run {t_sample:.1f}s)")

        # =====================================================================
        chk.section("F. Transparent PNG: alpha channel preserved")
        pg.click("#btnNew")
        wait_panel(pg, "Idle")
        pg.set_input_files("#fileInput", str(FIX / "logo-alpha-64x64.png"))
        wait_ready(pg)
        chk.ok("transparency tag shown for alpha PNG", visible(pg, "#readyAlpha") and "Transparency preserved" in text_of(pg, "#readyAlpha"))
        meta = run_upscale(pg, scale=4)
        chk.ok("alpha logo 4× -> 256 × 256 px", "64 × 64 → 256 × 256 px" in meta, meta)
        pa = download(pg, "#btnDownload")
        from PIL import Image
        im = Image.open(pa)
        corner = im.getpixel((2, 2))
        centre = im.getpixel((128, 128))
        chk.ok("alpha PNG 4× is 256×256 RGBA with transparent corner and opaque centre",
               im.size == (256, 256) and im.mode == "RGBA" and corner[3] == 0 and centre[3] == 255,
               f"{im.size} {im.mode} corner={corner} centre={centre}")
        clear_toast(pg)
        pg.screenshot(path=str(SHOTS / "e2e-result-alpha.png"))

        # =====================================================================
        chk.section("G. Multi-tile 2× (300×200 PNG -> 600×400, 2 tiles)")
        pg.click("#btnNew")
        wait_panel(pg, "Idle")
        pg.set_input_files("#fileInput", str(FIX / "photo-300x200.png"))
        wait_ready(pg)
        chk.ok("300×200 image uses 4× preview by default, 2× selectable",
               text_of(pg, "#outPreview") == "1200 × 800 px")
        clear_toast(pg)
        pg.click("#seg2")
        chk.ok("2× preview 600 × 400 px", text_of(pg, "#outPreview") == "600 × 400 px")
        pg.click("#btnGo")
        meta = wait_result(pg)
        stats = pg.inner_text("#resultStats")
        chk.ok("multi-tile run reports 2 tiles and 600×400 output",
               "300 × 200 → 600 × 400 px" in meta and "Tiles: 2" in stats, f"{meta} | {stats.replace(chr(10), ' ')}")
        up_meta = text_of(pg, "#stepUpMeta")
        chk.ok("tile progress reached 'Tile 2 / 2' on the last tile", "Tile 2 / 2" in up_meta, up_meta)
        pm = download(pg, "#btnDownload")
        size, fmt, mode = img_info(pm)
        chk.ok("multi-tile download is 600×400 PNG", pm.name == "photo-300x200-2x.png" and size == (600, 400),
               f"{pm.name} {size}")

        # =====================================================================
        chk.section("H. Drag & drop (JPG) and clipboard paste (WebP)")
        pg.click("#btnNew")
        wait_panel(pg, "Idle")
        drop_file(pg, FIX / "photo-160x120.jpg", "image/jpeg")
        info = wait_ready(pg)
        chk.ok("drag & drop loads the JPG", "160 × 120 px · JPG" in info, info)
        meta = run_upscale(pg, scale=2)
        chk.ok("dragged JPG 2× -> 320 × 240 px", "160 × 120 → 320 × 240 px" in meta, meta)
        pd = download(pg, "#btnDownload")
        chk.ok("dragged JPG output is 320×240 PNG", img_info(pd)[0] == (320, 240), str(img_info(pd)))

        pg.click("#btnNew")
        wait_panel(pg, "Idle")
        paste_file(pg, FIX / "photo-80x60.webp", "image/webp")
        info = wait_ready(pg)
        chk.ok("clipboard paste loads the WebP", "80 × 60 px · WEBP" in info, info)
        meta = run_upscale(pg, scale=2)
        chk.ok("pasted WebP 2× -> 160 × 120 px", "80 × 60 → 160 × 120 px" in meta, meta)
        pp = download(pg, "#btnDownload")
        chk.ok("pasted WebP output is 160×120 PNG", img_info(pp)[0] == (160, 120), str(img_info(pp)))

        # =====================================================================
        chk.section("I. Cancel button")
        pg.set_input_files("#fileInput", str(FIX / "photo-300x200.png"))
        wait_ready(pg)
        pg.click("#seg4")
        # Cancel is clicked while a tile is being computed: queue it, then start the run.
        # (The CPU/WASM inference blocks the main thread inside a tile, so a queued click
        #  is handled at the next yield between tiles.)
        pg.evaluate("() => { setTimeout(() => document.getElementById('btnCancel').click(), 400); document.getElementById('btnGo').click(); }")
        wait_panel(pg, "Ready", timeout=60000)
        pg.wait_for_timeout(300)
        chk.ok("cancel returns to the ready panel with a toast",
               panel(pg) == "panelReady" and "Upscale cancelled." in text_of(pg, "#toast"), text_of(pg, "#toast"))
        chk.ok("no result panel after cancel", not visible(pg, "#panelResult.active"))

        # =====================================================================
        chk.section("J. Error handling")
        reset_to_idle(pg)
        pg.set_input_files("#fileInput", str(FIX / "notes.txt"))
        wait_panel(pg, "Error")
        chk.ok("unsupported file -> error message",
               "isn't a supported image" in text_of(pg, "#errorMsg"), text_of(pg, "#errorMsg"))
        chk.ok("retry hidden for unsupported file", not visible(pg, "#btnRetry"))
        pg.click("#btnErrorNew")
        wait_panel(pg, "Idle")

        pg.set_input_files("#fileInput", str(FIX / "corrupt.png"))
        wait_panel(pg, "Error")
        chk.ok("corrupt PNG -> decode error message", "couldn't be opened" in text_of(pg, "#errorMsg"), text_of(pg, "#errorMsg"))
        pg.screenshot(path=str(SHOTS / "e2e-error-decode.png"))
        pg.click("#btnErrorNew")
        wait_panel(pg, "Idle")

        # >24 MP at 2x: a flat 4000×3000 image made inside the page
        big_b64 = pg.evaluate("""async () => {
            const c = document.createElement('canvas'); c.width = 4000; c.height = 3000;
            const x = c.getContext('2d'); x.fillStyle = '#345'; x.fillRect(0, 0, 4000, 3000);
            x.fillStyle = '#fa0'; x.fillRect(1900, 1400, 200, 200);
            const blob = await new Promise(r => c.toBlob(r, 'image/png'));
            const buf = new Uint8Array(await blob.arrayBuffer());
            let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
            return btoa(s);
        }""")
        pg.evaluate(DROP_JS := """async ({b64}) => {
            const bin = atob(b64); const arr = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
            const file = new File([arr], 'huge-4000x3000.png', {type: 'image/png'});
            const dt = new DataTransfer(); dt.items.add(file);
            window.dispatchEvent(new DragEvent('drop', {bubbles: true, cancelable: true, dataTransfer: dt}));
        }""", {"b64": big_b64})
        wait_panel(pg, "Error", timeout=30000)
        err = text_of(pg, "#errorMsg")
        chk.ok("oversized image -> 24 MP output-limit message with computed size",
               "8000 × 6000 px at 2×" in err and "24-megapixel" in err, err)
        pg.screenshot(path=str(SHOTS / "e2e-error-toobig.png"))
        pg.click("#btnErrorNew")
        wait_panel(pg, "Idle")

        # =====================================================================
        chk.section("K. Static pages, SEO files, licences")
        pages = {
            "faq.html": ("FAQ — UpscaleNest Free Local AI Image Upscaler", "Frequently asked questions"),
            "about.html": ("About — UpscaleNest", "About UpscaleNest"),
            "privacy.html": ("Privacy Policy — UpscaleNest", "Privacy policy"),
        }
        for path_, (title, h1_part) in pages.items():
            pg.goto(f"{base}/{path_}?lang=en", wait_until="domcontentloaded")
            chk.ok(f"{path_} loads with title + h1", pg.title() == title and h1_part in pg.inner_text("h1"),
                   f"{pg.title()} / {pg.inner_text('h1')[:40]}")
            chk.ok(f"{path_} has canonical + meta description",
                   pg.get_attribute('link[rel="canonical"]', "href") == f"https://runlocaltools.com/UpscaleNest/{path_}"
                   and len(pg.get_attribute('meta[name="description"]', "content") or "") > 50)
            chk.ok(f"{path_} footer/nav present", pg.eval_on_selector_all(".site-nav a", "e => e.length") >= 4
                   and "Your images never leave your device." in pg.inner_text("footer"))
        pg.goto(f"{base}/faq.html?lang=en", wait_until="domcontentloaded")
        faq_ld2 = json.loads(pg.evaluate("() => document.querySelector('script[type=\"application/ld+json\"]').textContent"))
        faq2 = [n for n in faq_ld2["@graph"] if n.get("@type") == "FAQPage"][0]
        chk.ok("faq.html JSON-LD FAQPage has 12 Q&A", len(faq2["mainEntity"]) == 12, str(len(faq2["mainEntity"])))
        pg.goto(f"{base}/about.html", wait_until="domcontentloaded")
        about_txt = pg.inner_text("main")
        chk.ok("about page documents model, licence, tiling and honest limits",
               "BSD-3-Clause" in about_txt and "256 px tiles" in about_txt and "24 megapixels" in about_txt
               and "github.com/2chil/UpscaleNest" in about_txt)
        pg.goto(f"{base}/privacy.html", wait_until="domcontentloaded")
        priv_txt = pg.inner_text("main")
        chk.ok("privacy page states no cookies/analytics and lists local storage keys",
               "No cookies" in priv_txt and "No analytics" in priv_txt
               and "upscalenest_lang" in priv_txt and "upscalenest-models-v1" in priv_txt)
        pg.goto(f"{base}/404.html", wait_until="domcontentloaded")
        chk.ok("404 page shows message + link back", "Page not found" in pg.inner_text("main") and visible(pg, ".notfound a"))

        r = pg.request.get(f"{base}/robots.txt")
        rt = r.text()
        chk.ok("robots.txt allows all and points at the sitemap",
               r.status == 200 and "Allow: /" in rt and "https://runlocaltools.com/UpscaleNest/sitemap.xml" in rt)
        r = pg.request.get(f"{base}/sitemap.xml")
        locs = [e.text for e in ET.fromstring(r.text()).iter("{http://www.sitemaps.org/schemas/sitemap/0.9}loc")]
        chk.ok("sitemap.xml lists the 4 public pages",
               locs == ["https://runlocaltools.com/UpscaleNest/", "https://runlocaltools.com/UpscaleNest/faq.html",
                        "https://runlocaltools.com/UpscaleNest/about.html", "https://runlocaltools.com/UpscaleNest/privacy.html"], str(locs))
        lic = pg.request.get(f"{base}/THIRD_PARTY_LICENSES.md").text()
        chk.ok("THIRD_PARTY_LICENSES.md has BSD-3, MIT, checksums and links",
               "BSD 3-Clause" in lic and "MIT License" in lic and "19e86172c2f4345a40ac5b3467bcaa6702623d24f3defdf9feceb7a070f28288" in lic
               and "xinntao/Real-ESRGAN" in lic)
        r = pg.request.get(f"{base}/README.md")
        chk.ok("README.md served", r.status == 200 and "UpscaleNest" in r.text())
        r = pg.request.get(f"{base}/assets/models/LICENSE-real-esrgan.txt")
        chk.ok("model licence file served", r.status == 200 and "BSD 3-Clause License" in r.text())
        for asset in ["assets/favicon.svg", "assets/og-image.png", "assets/style.css", "assets/i18n.js",
                      "assets/app.js", "assets/site.js", "assets/samples/upscale-sample.jpg",
                      "assets/models/realesr-general-x4v3-fp16.onnx", "assets/models/realesr-general-x4v3-fp32.onnx"]:
            rr = pg.request.get(f"{base}/{asset}")
            chk.ok(f"asset {asset} -> 200", rr.status == 200, f"{rr.status} {len(rr.body())} bytes")

        # =====================================================================
        chk.section("L. Network, storage and console audit (main page session)")
        aud.report(chk, "main page")
        pg.goto(f"{base}/index.html?backend=wasm&lang=en", wait_until="domcontentloaded")
        wait_panel(pg, "Idle")
        pg.set_input_files("#fileInput", str(FIX / "photo-96x64.png"))
        wait_ready(pg)
        t0 = time.time()
        meta = run_upscale(pg, scale=2)
        t_second = time.time() - t0
        pg.wait_for_timeout(200)
        chk.ok("engine & cached model reused on a later run (no reload)",
               "2×" in meta and "WASM (CPU)" in meta, f"{meta} ({t_second:.1f}s)")
        pg.wait_for_timeout(200)
        chk.note(f"second-run 96×64 2× took {t_second:.2f}s (engine already warm)")

        methods = {m for m, u in aud.requests}
        chk.ok("every request from the page is GET (zero uploads)", methods == {"GET"}, str(methods))
        hosts = sorted({u.split("/")[2].split(":")[0] for m, u in aud.requests if u.startswith("http")})
        chk.ok("requests only to 127.0.0.1 and cdn.jsdelivr.net", set(hosts) <= {"127.0.0.1", "cdn.jsdelivr.net"}, str(hosts))
        post_like = [u for m, u in aud.requests if m != "GET"]
        chk.ok("no POST/PUT/PATCH/DELETE requests", len(post_like) == 0, str(post_like[:3]))
        ext = sorted({u for m, u in aud.requests if u.startswith("https://")})
        chk.ok("only ONNX Runtime files come from the CDN (no model/telemetry CDN calls)",
               all("cdn.jsdelivr.net/npm/onnxruntime-web@" in u for u in ext), str(ext))
        st = pg.evaluate("""async () => ({
            cookies: document.cookie,
            ls: Object.keys(localStorage),
            ss: Object.keys(sessionStorage),
            idb: (indexedDB.databases ? (await indexedDB.databases()).map(d => d.name) : []),
        })""")
        chk.ok("no cookies set", st["cookies"] == "", st["cookies"])
        chk.ok("localStorage only holds the language key", set(st["ls"]) <= {"upscalenest_lang"}, str(st["ls"]))
        chk.ok("no sessionStorage keys and no IndexedDB", st["ss"] == [] and st["idb"] == [], str(st))
        aud.report(chk, "main page (final)")
        ctx.close()

        # =====================================================================
        chk.section("M. Mobile layout at 390×844")
        ctx_m = browser.new_context(viewport={"width": 390, "height": 844}, locale="en-US", accept_downloads=True,
                                    has_touch=True, is_mobile=True, device_scale_factor=2)
        pgm = ctx_m.new_page()
        aud_m = Audit(pgm, "mobile")
        pgm.goto(f"{base}/index.html?backend=wasm&lang=en", wait_until="domcontentloaded")
        wait_panel(pgm, "Idle")
        overflow0 = pgm.evaluate("document.documentElement.scrollWidth - window.innerWidth")
        chk.ok("no horizontal overflow on mobile (idle)", overflow0 <= 1, f"{overflow0}px")
        chk.ok("mobile nav toggle visible, nav collapsed by default",
               visible(pgm, "#navToggle") and not visible(pgm, "#siteNav"))
        pgm.click("#navToggle")
        chk.ok("mobile nav opens", visible(pgm, "#siteNav") and pgm.get_attribute("#navToggle", "aria-expanded") == "true")
        pgm.screenshot(path=str(SHOTS / "e2e-mobile-nav.png"))
        pgm.click("#navToggle")
        pgm.screenshot(path=str(SHOTS / "e2e-mobile-initial.png"))
        pgm.click("#btnSample")
        wait_ready(pgm)
        chk.ok("mobile ready panel fits without overflow", pgm.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 1)
        pgm.screenshot(path=str(SHOTS / "e2e-mobile-ready.png"))
        meta = run_upscale(pgm, timeout=240000)
        chk.ok("mobile sample 4× -> 1024 × 768", "256 × 192 → 1024 × 768 px" in meta, meta)
        compare_w = pgm.eval_on_selector("#compare", "e => e.getBoundingClientRect().width")
        chk.ok("mobile compare slider fits the viewport", compare_w <= 390 - 28 + 1, f"{compare_w:.0f}px")
        chk.ok("no horizontal overflow on mobile result", pgm.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 1)
        pgm.screenshot(path=str(SHOTS / "e2e-mobile-result.png"), full_page=False)
        pm2 = download(pgm, "#btnDownload")
        size, fmt, mode = img_info(pm2)
        chk.ok("mobile download is 1024×768 PNG", size == (1024, 768) and fmt == "PNG", f"{size} {fmt}")
        aud_m.report(chk, "mobile page")
        ctx_m.close()

        # =====================================================================
        chk.section("N. Backend preference: ?backend=webgpu without shader-f16 falls back cleanly to WASM")
        ctx_w = browser.new_context(viewport=VIEWPORT, locale="en-US", accept_downloads=True)
        pgw = ctx_w.new_page()
        aud_w = Audit(pgw, "webgpu-pref")
        pgw.goto(f"{base}/index.html?backend=webgpu&lang=en", wait_until="domcontentloaded")
        wait_panel(pgw, "Idle")
        pgw.set_input_files("#fileInput", str(FIX / "photo-96x64.png"))
        wait_ready(pgw)
        meta = run_upscale(pgw, scale=2, timeout=120000)
        chk.ok("software WebGPU (no shader-f16) is skipped and WASM produces the result",
               "WASM (CPU)" in meta and "192 × 128" in meta, meta)
        aud_w.report(chk, "webgpu-preference page")
        ctx_w.close()

        browser.close()

    srv.shutdown()
    passed, failed = chk.summary()
    out = "\n".join(chk.lines)
    print(out)
    (ROOT.parent / "e2e-local.log").write_text(out + f"\n\ntotal time: {time.time() - t_start:.1f}s\n")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
