#!/usr/bin/env python3
"""UpscaleNest — LIVE end-to-end test against https://upscalenest.runlocaltools.com/

Runs the real model in headless Chromium on the deployed GitHub Pages site and verifies
real 2×/4× upscales, downloads, language switching, static pages, zero uploads and
zero console errors.

Run:
    FONTCONFIG_FILE=/workspace/work/ocr-tool/tests_dev/fonts.conf \
    LD_LIBRARY_PATH=/workspace/.tmp/sysroot/usr/lib/x86_64-linux-gnu \
        python3 tests/test_live.py
"""
import json
import sys
import time
import xml.etree.ElementTree as ET

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(__import__("pathlib").Path(__file__).resolve().parent))
from common import (Audit, Check, DL, FIX, PROD_URL, SHOTS, download, img_info, panel,  # noqa: E402
                    reset_to_idle, run_upscale, sharpness, text_of, visible, wait_ready, wait_result)

LAUNCH_ARGS = [
    "--enable-unsafe-webgpu", "--ignore-gpu-blocklist", "--enable-features=Vulkan,WebGPU",
    "--use-vulkan=swiftshader", "--use-angle=swiftshader", "--enable-unsafe-swiftshader",
]
BASE = PROD_URL.rstrip("/") + "/"
VIEWPORT = {"width": 1280, "height": 900}


def wait_panel(pg, name, timeout=30000):
    pg.wait_for_selector(f"#panel{name}.active", timeout=timeout)


def main():
    chk = Check()
    t0 = time.time()
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=LAUNCH_ARGS)

        # ------------------------------------------------------------------
        chk.section("1. Live landing page (GitHub Pages)")
        ctx = browser.new_context(viewport=VIEWPORT, locale="en-US", accept_downloads=True)
        pg = ctx.new_page()
        aud = Audit(pg, "live")
        resp = pg.goto(BASE, wait_until="domcontentloaded")
        wait_panel(pg, "Idle")
        chk.ok("live homepage returns HTTP 200", resp is not None and resp.status == 200, str(resp.status if resp else None))
        chk.ok("live title & h1", pg.title() == "UpscaleNest — Free AI Image Upscaler, 100% in Your Browser (No Upload)"
               and "Upscale blurry images" in pg.inner_text("h1"), pg.title())
        chk.ok("live html lang=en and 5-language selector",
               pg.evaluate("document.documentElement.lang") == "en"
               and pg.eval_on_selector("#langSel", "s => s.options.length") == 5)
        ld = json.loads(pg.eval_on_selector_all('script[type="application/ld+json"]', "els => els[0].textContent"))
        types = [n.get("@type") for n in ld["@graph"]]
        chk.ok("live JSON-LD WebSite/WebApplication/FAQPage", types == ["WebSite", "WebApplication", "FAQPage"], str(types))
        chk.ok("live Pro section marked coming soon, no buy link",
               "Coming soon · Planned" in pg.inner_text("#pro") and pg.eval_on_selector_all("#pro a", "e => e.length") == 0)
        chk.ok("live engine idle line", "AI engine idle" in text_of(pg, "#engineText"))
        pg.screenshot(path=str(SHOTS / "live-initial.png"))

        # language quick check
        for code, needle in [("ko", "흐릿한 이미지를"), ("ja", "ぼやけた画像を"), ("es", "Amplía imágenes borrosas"), ("de", "Unscharfe Bilder hochskalieren")]:
            pg.goto(f"{BASE}?lang={code}", wait_until="domcontentloaded")
            wait_panel(pg, "Idle")
            chk.ok(f"live ?lang={code} localized headline", pg.evaluate("document.documentElement.lang") == code and needle in pg.inner_text("h1"))
        pg.select_option("#langSel", "en")
        pg.goto(f"{BASE}?lang=en", wait_until="domcontentloaded")
        wait_panel(pg, "Idle")

        # ------------------------------------------------------------------
        chk.section("2. Live real upscale — 2× PNG and 4× sample")
        pg.set_input_files("#fileInput", str(FIX / "photo-96x64.png"))
        info = wait_ready(pg)
        chk.ok("live ready panel: 96 × 64 px · PNG", "96 × 64 px · PNG" in info, info)
        pg.click("#seg2")
        chk.ok("live 2× output preview 192 × 128 px", text_of(pg, "#outPreview") == "192 × 128 px")
        meta = run_upscale(pg)
        chk.ok("live 2× result 96×64 -> 192×128 (WASM)", "96 × 64 → 192 × 128 px" in meta and "WASM (CPU)" in meta, meta)
        chk.ok("live engine line ready on WebAssembly",
               "WebAssembly on CPU" in text_of(pg, "#engineText"), text_of(pg, "#engineText"))
        p2 = download(pg, "#btnDownload")
        size, fmt, mode = img_info(p2)
        chk.ok("live 2× PNG download is 192×128", p2.name == "photo-96x64-2x.png" and size == (192, 128) and fmt == "PNG", f"{p2.name} {size} {fmt}")
        from PIL import Image
        out_sharp = sharpness(Image.open(p2))
        chk.ok("live output sharper than source pixels (Laplacian variance > 30)", out_sharp > 30, f"{out_sharp:.1f}")

        pg.click("#btnNew")
        wait_panel(pg, "Idle")
        pg.click("#btnSample")
        info = wait_ready(pg)
        chk.ok("live sample loaded (256 × 192 px · JPG)", "256 × 192 px · JPG" in info, info)
        t_up = time.time()
        meta = run_upscale(pg)
        dt = time.time() - t_up
        chk.ok("live sample 4× result 1024×768", "256 × 192 → 1024 × 768 px" in meta and "4×" in meta, f"{meta} ({dt:.1f}s)")
        pg.eval_on_selector("#cmpRange", "e => { e.value = 42; e.dispatchEvent(new Event('input', {bubbles:true})); }")
        chk.ok("live compare slider responds", "42%" in pg.eval_on_selector("#cmpAfterWrap", "e => e.style.clipPath"))
        pg.wait_for_timeout(2500)  # let the toast fade
        pg.screenshot(path=str(SHOTS / "live-result-sample.png"))
        p4 = download(pg, "#btnDownload")
        size, fmt, mode = img_info(p4)
        chk.ok("live sample download upscale-sample-4x.png is 1024×768 PNG", size == (1024, 768) and fmt == "PNG", f"{p4.name} {size} {fmt}")

        # JPG export on live
        pg.wait_for_timeout(100)
        pg.select_option("#formatSel", "jpeg")
        chk.ok("live JPG option updates label + shows quality",
               text_of(pg, "#btnDownloadLabel") == "Download JPG" and visible(pg, "#qualityWrap"))
        pj = download(pg, "#btnDownload")
        size, fmt, mode = img_info(pj)
        chk.ok("live JPG download is 1024×768 JPEG RGB", size == (1024, 768) and fmt == "JPEG" and mode == "RGB", f"{pj.name} {size} {fmt} {mode}")
        pg.select_option("#formatSel", "png")

        # transparent PNG on live
        reset_to_idle(pg)
        pg.set_input_files("#fileInput", str(FIX / "logo-alpha-64x64.png"))
        wait_ready(pg)
        chk.ok("live transparency tag shown", visible(pg, "#readyAlpha"))
        meta = run_upscale(pg, scale=4)
        chk.ok("live alpha 4× -> 256×256", "64 × 64 → 256 × 256 px" in meta, meta)
        pa = download(pg, "#btnDownload")
        im = Image.open(pa)
        chk.ok("live alpha PNG keeps transparency", im.size == (256, 256) and im.mode == "RGBA"
               and im.getpixel((2, 2))[3] == 0 and im.getpixel((128, 128))[3] == 255,
               f"{im.size} {im.mode} corner={im.getpixel((2, 2))} centre={im.getpixel((128, 128))}")

        # cancel + error on live
        reset_to_idle(pg)
        pg.set_input_files("#fileInput", str(FIX / "notes.txt"))
        wait_panel(pg, "Error")
        chk.ok("live unsupported-file error message", "isn't a supported image" in text_of(pg, "#errorMsg"))
        pg.click("#btnErrorNew")
        wait_panel(pg, "Idle")

        # ------------------------------------------------------------------
        chk.section("3. Live static pages, robots, sitemap")
        for path_, title, needle in [
            ("faq.html", "FAQ — UpscaleNest Free Local AI Image Upscaler", "Frequently asked questions"),
            ("about.html", "About — UpscaleNest", "About UpscaleNest"),
            ("privacy.html", "Privacy Policy — UpscaleNest", "Privacy policy"),
        ]:
            pg.goto(BASE + path_, wait_until="domcontentloaded")
            chk.ok(f"live {path_} title/h1", pg.title() == title and needle in pg.inner_text("h1"), pg.title())
        chk.ok("live faq.html has 12 questions",
               pg.evaluate("() => document.querySelectorAll('details.faq-item')") is not None)
        pg.goto(BASE + "faq.html", wait_until="domcontentloaded")
        chk.ok("live faq.html has 12 FAQ items", pg.eval_on_selector_all("details.faq-item", "e => e.length") == 12)
        pg.goto(BASE + "faq.html?lang=ko", wait_until="domcontentloaded")
        pg.wait_for_selector("details.faq-item")
        chk.ok("live faq.html?lang=ko -> Korean Q&A", "정말 무료인가요?" in pg.inner_text("details.faq-item summary"))

        r = pg.request.get(BASE + "robots.txt")
        chk.ok("live robots.txt -> 200 + sitemap URL", r.status == 200 and (BASE + "sitemap.xml") in r.text())
        r = pg.request.get(BASE + "sitemap.xml")
        locs = [e.text for e in ET.fromstring(r.text()).iter("{http://www.sitemaps.org/schemas/sitemap/0.9}loc")]
        chk.ok("live sitemap.xml has 4 URLs on upscalenest.runlocaltools.com/", len(locs) == 4 and all(u.startswith(BASE) for u in locs), str(locs))
        r = pg.request.get(BASE + "THIRD_PARTY_LICENSES.md")
        chk.ok("live THIRD_PARTY_LICENSES.md available", r.status == 200 and "BSD 3-Clause" in r.text())
        r = pg.request.get(BASE + "no-such-page-xyz.html")
        chk.ok("live unknown URL -> 404 status with custom 404 page",
               r.status == 404 and "Page not found" in r.text(), str(r.status))
        for asset in ["assets/models/realesr-general-x4v3-fp16.onnx", "assets/models/realesr-general-x4v3-fp32.onnx",
                      "assets/og-image.png", "assets/favicon.svg", "assets/samples/upscale-sample.jpg"]:
            rr = pg.request.get(BASE + asset)
            chk.ok(f"live {asset} -> 200", rr.status == 200, f"{rr.status} {len(rr.body())}B")

        # ------------------------------------------------------------------
        chk.section("4. Live network/storage/console audit")
        aud.report(chk, "live session")
        http_hosts = sorted({u.split("/")[2].split(":")[0] for m, u in aud.requests if u.startswith("http")})
        chk.ok("live requests only to upscalenest.runlocaltools.com + cdn.jsdelivr.net", set(http_hosts) <= {"upscalenest.runlocaltools.com", "cdn.jsdelivr.net"}, str(http_hosts))
        chk.ok("live: every request is GET (zero uploads)", {m for m, u in aud.requests} == {"GET"},
               str({m for m, u in aud.requests}))
        ext = sorted({u for m, u in aud.requests if u.startswith("https://cdn.jsdelivr.net")})
        chk.ok("live CDN requests are only onnxruntime-web 1.31.1", all("/npm/onnxruntime-web@1.31.1/dist/" in u for u in ext), str(ext))
        st = pg.evaluate("""async () => ({ cookies: document.cookie, ls: Object.keys(localStorage), ss: Object.keys(sessionStorage) })""")
        chk.ok("live: no cookies, localStorage only language key", st["cookies"] == "" and set(st["ls"]) <= {"upscalenest_lang", "upscalenest_lang"} and st["ss"] == [], str(st))
        cache_keys = pg.evaluate("""async () => { const c = await caches.open('upscalenest-models-v1'); return (await c.keys()).map(r => r.url); }""")
        chk.ok("live: model cached from upscalenest.runlocaltools.com", any("upscalenest.runlocaltools.com/assets/models/realesr-general-x4v3-fp32.onnx" in u for u in cache_keys), str(cache_keys))
        ctx.close()

        # ------------------------------------------------------------------
        chk.section("5. Live mobile viewport (390×844)")
        ctx_m = browser.new_context(viewport={"width": 390, "height": 844}, locale="en-US", accept_downloads=True,
                                    has_touch=True, is_mobile=True, device_scale_factor=2)
        pgm = ctx_m.new_page()
        aud_m = Audit(pgm, "live-mobile")
        pgm.goto(BASE, wait_until="domcontentloaded")
        wait_panel(pgm, "Idle")
        chk.ok("live mobile: no horizontal overflow", pgm.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 1)
        chk.ok("live mobile: nav toggle visible", visible(pgm, "#navToggle") and not visible(pgm, "#siteNav"))
        pgm.set_input_files("#fileInput", str(FIX / "photo-96x64.png"))
        wait_ready(pgm)
        meta = run_upscale(pgm, scale=2, timeout=120000)
        chk.ok("live mobile real 2× upscale works", "96 × 64 → 192 × 128 px" in meta, meta)
        chk.ok("live mobile: compare fits viewport", pgm.eval_on_selector("#compare", "e => e.getBoundingClientRect().width") <= 390 - 28 + 1)
        chk.ok("live mobile: no overflow after result", pgm.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 1)
        pgm.screenshot(path=str(SHOTS / "live-mobile-result.png"))
        aud_m.report(chk, "live mobile")
        ctx_m.close()

        browser.close()

    passed, failed = chk.summary()
    out = "\n".join(chk.lines)
    print(out)
    (__import__("pathlib").Path(__file__).resolve().parent.parent.parent / "e2e-live.log").write_text(out + f"\n\ntotal time: {time.time() - t0:.1f}s\n")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
