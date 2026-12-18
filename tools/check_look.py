# Browser-Check "Modern look": Checkbox, Konsole, Speichern, Mac-Menue
import pathlib, sys, json
from playwright.sync_api import sync_playwright

FIXED = 1796548230000
html = pathlib.Path("dist/Clocks.html").resolve().as_uri()
shot = sys.argv[1] if len(sys.argv) > 1 else "/tmp/look"
fails = []
def check(name, cond, info=""):
    print(("OK   " if cond else "FAIL ") + name + (f"  [{info}]" if info and not cond else ""))
    if not cond: fails.append(name)

MOCK = """window.__menu = null;
window.claude = { use: async (n) => { if (n === 'desktop') return { Menu: { setApplicationMenu: async (t) => { window.__menu = t; } }, app: { dock: { setIcon: async () => {} } } };
  throw new Error('no ' + n); } };"""
is_modern = "document.body.classList.contains('modern')"

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1000, "height": 720}, timezone_id="Europe/Berlin")
    pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.add_init_script(f"Date.now = () => {FIXED};")
    pg.goto(html); pg.wait_for_timeout(300)
    pg.click("#btn-add"); pg.click("#btn-add"); pg.wait_for_timeout(200)
    check("Start klassisch", not pg.evaluate(is_modern) and not pg.is_checked("#chk-modern"))
    pg.screenshot(path=shot + "_classic.png")
    pg.check("#chk-modern"); pg.wait_for_timeout(300)
    check("Haken: modern", pg.evaluate(is_modern))
    check("Modern: Panel rund", pg.evaluate("getComputedStyle(document.querySelector('.panel')).borderRadius") == "16px")
    pg.screenshot(path=shot + "_modern.png")
    pg.locator(".panel").nth(1).locator(".color-button").first.click(); pg.wait_for_timeout(100)
    pg.screenshot(path=shot + "_modern_popup.png"); pg.keyboard.press("Escape")
    inp = pg.locator(".console-input")
    inp.click(); inp.fill("Look.Modern off"); inp.press("Enter"); pg.wait_for_timeout(200)
    check("Konsole: aus", "Modern look is off." in pg.input_value("#log") and not pg.evaluate(is_modern) and not pg.is_checked("#chk-modern"))
    inp.fill("Look.Modern on"); inp.press("Enter"); pg.wait_for_timeout(700)
    check("Konsole: an", pg.evaluate(is_modern) and pg.is_checked("#chk-modern"))
    st = json.loads(pg.evaluate("localStorage.getItem('clocks.state')"))
    check("gespeichert (ohne Wiederherstellen)", st["modern"] is True and st["restore"] is False and st["clocks"] == [], str(st)[:120])
    pg.reload(); pg.wait_for_timeout(500)
    check("Neustart: modern, keine Uhren", pg.evaluate(is_modern) and pg.is_checked("#chk-modern") and pg.locator(".panel").count() == 0)
    pg.uncheck("#chk-modern"); pg.wait_for_timeout(700)
    pg.reload(); pg.wait_for_timeout(500)
    check("Neustart: wieder klassisch", not pg.evaluate(is_modern))
    pg.close()
    # dunkles Schema
    ctx2 = b.new_context(viewport={"width": 1000, "height": 720}, timezone_id="Europe/Berlin", color_scheme="dark")
    pg = ctx2.new_page(); pg.add_init_script(f"Date.now = () => {FIXED};"); pg.goto(html); pg.wait_for_timeout(300)
    pg.click("#btn-add"); pg.check("#chk-modern"); pg.wait_for_timeout(300); pg.screenshot(path=shot + "_modern_dark.png"); pg.close()
    # Mac-Menue
    pg = ctx.new_page(); pg.add_init_script(MOCK); pg.add_init_script("localStorage.clear()"); pg.goto(html); pg.wait_for_timeout(500)
    def item():
        sub = next(m for m in pg.evaluate("window.__menu") if m.get("label") == "Clocks")["submenu"]
        return next(s for s in sub if s.get("label") == "Modern Look")
    check("Menue: Modern Look aus", item()["checked"] is False)
    pg.check("#chk-modern"); pg.wait_for_timeout(300)
    check("Menue folgt der Checkbox", item()["checked"] is True)
    check("keine Seitenfehler", not errs, str(errs))
    b.close()
print("\nFEHLER:" if fails else "\nalles OK", fails or "")
sys.exit(1 if fails else 0)
