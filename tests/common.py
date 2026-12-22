"""Shared helpers for the UpscaleNest end-to-end tests (local server + live site)."""
import base64
import functools
import http.server
import os
import pathlib
import threading
import time

import numpy as np
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent          # site/
FIX = ROOT / "tests" / "fixtures"
SHOTS = ROOT.parent / "screenshots"
DL = SHOTS / "downloads"
SHOTS.mkdir(parents=True, exist_ok=True)
DL.mkdir(parents=True, exist_ok=True)

PROD_URL = "https://upscalenest.runlocaltools.com/"
ALLOWED_LOCAL_HOSTS = {"127.0.0.1", "localhost", "cdn.jsdelivr.net", "www.googletagmanager.com", "api.gumroad.com"}
ALLOWED_LIVE_HOSTS = {"upscalenest.runlocaltools.com", "cdn.jsdelivr.net", "www.googletagmanager.com", "api.gumroad.com"}

GA_ID = "G-K6XWZ07ZSF"
GUMROAD_PRODUCT_ID = "C2Bprmh5yYSJVETXZYFC9g=="
GUMROAD_VERIFY_URL = "https://api.gumroad.com/v2/licenses/verify"
GUMROAD_PRODUCT_URL = "https://2chil.gumroad.com/l/upscalenest-pro"


def install_stubs(ctx, verify_calls=None):
    """Stub the GA script and the Gumroad license API so the tests stay offline."""
    import json as _json

    def _ga(route):
        route.fulfill(status=200, content_type="application/javascript", body="/* gtag stub */")

    def _verify(route):
        body = route.request.post_data or ""
        if verify_calls is not None:
            verify_calls.append((route.request.method, body))
        if "TEST-VALID-KEY-1234" in body:
            route.fulfill(status=200, content_type="application/json", body=_json.dumps({
                "success": True,
                "purchase": {"product_id": GUMROAD_PRODUCT_ID, "license_key": "TEST-VALID-KEY-1234",
                             "email": "buyer@example.com", "refunded": False, "chargebacked": False,
                             "disputed": False, "product_name": "UpscaleNest Pro — Lifetime License"},
            }))
        else:
            route.fulfill(status=200, content_type="application/json", body=_json.dumps(
                {"success": False, "message": "That license does not exist for the provided product."}))

    ctx.route("https://www.googletagmanager.com/gtag/js*", _ga)
    ctx.route(GUMROAD_VERIFY_URL, _verify)


def ga_events(pg):
    return pg.evaluate("() => (window.dataLayer || []).filter(a => a[0] === 'event').map(a => ({name: a[1], params: a[2] || {}}))")


def ga_entries(pg):
    return pg.evaluate("() => (window.dataLayer || []).map(a => Array.from(a))")


def event_names(pg):
    return [e["name"] for e in ga_events(pg)]


class Check:
    def __init__(self):
        self.passed = 0
        self.failed = []
        self.lines = []

    def section(self, title):
        self.lines.append("")
        self.lines.append(f"== {title} ==")

    def ok(self, name, cond, detail=""):
        cond = bool(cond)
        if cond:
            self.passed += 1
            self.lines.append(f"PASS  {name}" + (f"  [{detail}]" if detail else ""))
        else:
            self.failed.append(name)
            self.lines.append(f"FAIL  {name}" + (f"  [{detail}]" if detail else ""))
        return cond

    def note(self, text):
        self.lines.append(f"      {text}")

    def summary(self):
        self.lines.append("")
        self.lines.append(f"TOTAL: {self.passed} passed, {len(self.failed)} failed")
        if self.failed:
            for f in self.failed:
                self.lines.append(f"  FAILED: {f}")
        return self.passed, self.failed


class Audit:
    """Collects console errors, page errors, failed requests and every request issued by a page."""

    def __init__(self, page, label=""):
        self.label = label
        self.console_errors = []
        self.console_warnings = []
        self.page_errors = []
        self.failed = []
        self.requests = []
        page.on("console", self._console)
        page.on("pageerror", lambda e: self.page_errors.append(str(e)))
        page.on("requestfailed", lambda r: self.failed.append(f"{r.method} {r.url} :: {r.failure}"))
        page.on("request", lambda r: self.requests.append((r.method, r.url)))

    def _console(self, msg):
        if msg.type == "error":
            self.console_errors.append(msg.text)
        elif msg.type == "warning":
            self.console_warnings.append(msg.text)

    def clean(self):
        return not self.console_errors and not self.page_errors and not self.failed

    def report(self, chk, name):
        ok = self.clean()
        chk.ok(f"{name}: no console errors / page errors / failed requests", ok,
               f"console={len(self.console_errors)} page={len(self.page_errors)} failed={len(self.failed)}"
               + ("" if ok else " :: " + str((self.console_errors + self.page_errors + self.failed)[:3])))
        return ok


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


def serve(directory=None):
    directory = directory or ROOT
    handler = functools.partial(QuietHandler, directory=str(directory))
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, srv.server_address[1]


# ---------- image helpers ----------
def img_info(path):
    im = Image.open(path)
    return im.size, im.format, im.mode


def sharpness(im):
    a = np.asarray(im.convert("L"), dtype=np.float32)
    lap = a[1:-1, 1:-1] * 4 - a[:-2, 1:-1] - a[2:, 1:-1] - a[1:-1, :-2] - a[1:-1, 2:]
    return float(lap.var())


def bicubic_reference(src_path, size):
    im = Image.open(src_path).convert("RGB")
    return im.resize(size, Image.BICUBIC)


# ---------- browser interaction helpers ----------
DROP_JS = """async ({name, mime, b64}) => {
  const bin = atob(b64); const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  const file = new File([arr], name, {type: mime});
  const dt = new DataTransfer(); dt.items.add(file);
  window.dispatchEvent(new DragEvent('dragenter', {bubbles: true, cancelable: true, dataTransfer: dt}));
  window.dispatchEvent(new DragEvent('drop', {bubbles: true, cancelable: true, dataTransfer: dt}));
}"""

PASTE_JS = """async ({name, mime, b64}) => {
  const bin = atob(b64); const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  const file = new File([arr], name, {type: mime});
  const dt = new DataTransfer(); dt.items.add(file);
  const ev = new ClipboardEvent('paste', {bubbles: true, cancelable: true, clipboardData: dt});
  document.dispatchEvent(ev);
}"""


def drop_file(pg, path, mime):
    p = pathlib.Path(path)
    b64 = base64.b64encode(p.read_bytes()).decode()
    pg.evaluate(DROP_JS, {"name": p.name, "mime": mime, "b64": b64})


def paste_file(pg, path, mime, name=None):
    p = pathlib.Path(path)
    b64 = base64.b64encode(p.read_bytes()).decode()
    pg.evaluate(PASTE_JS, {"name": name or p.name, "mime": mime, "b64": b64})


def download(pg, click_selector, timeout=40000):
    with pg.expect_download(timeout=timeout) as di:
        pg.click(click_selector)
    d = di.value
    name = d.suggested_filename
    out = DL / name
    d.save_as(str(out))
    return out


def wait_result(pg, timeout=180000):
    pg.wait_for_selector("#panelResult.active", timeout=timeout)
    pg.wait_for_timeout(320)  # let the panel fade-in animation finish before screenshots
    return pg.inner_text("#resultMeta")


def panel(pg):
    return pg.evaluate("document.querySelector('.panel.active')?.id || ''")


def text_of(pg, sel):
    return pg.inner_text(sel)


def visible(pg, sel):
    return pg.is_visible(sel)


def run_upscale(pg, scale=None, timeout=180000):
    """From the ready panel: optionally choose 2×/4×, click Upscale and wait for the result."""
    if scale == 2:
        pg.click("#seg2")
    elif scale == 4:
        pg.click("#seg4")
    pg.click("#btnGo")
    return wait_result(pg, timeout=timeout)


def reset_to_idle(pg):
    if visible(pg, "#btnNew"):
        pg.click("#btnNew")
    elif visible(pg, "#btnOther"):
        pg.click("#btnOther")
    elif visible(pg, "#btnErrorNew"):
        pg.click("#btnErrorNew")
    pg.wait_for_selector("#panelIdle.active", timeout=5000)


def wait_ready(pg, timeout=20000):
    pg.wait_for_selector("#panelReady.active", timeout=timeout)
    return pg.inner_text("#readyInfo")
