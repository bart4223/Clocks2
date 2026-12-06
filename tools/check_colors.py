# Browser-Check Farbwahl: Farbfelder im Panel, Konsole, Wiederherstellen
import pathlib, sys
from playwright.sync_api import sync_playwright

FIXED = 1796548230000
html = pathlib.Path("dist/Clocks.html").resolve().as_uri()
shot = sys.argv[1] if len(sys.argv) > 1 else "/tmp/colors.png"
fails = []
def check(name, cond, info=""):
    print(("OK   " if cond else "FAIL ") + name + (f"  [{info}]" if info and not cond else ""))
    if not cond: fails.append(name)

JS_CENTER = """() => { const c = document.querySelector('.clock-face canvas'); const g = c.getContext('2d');
  const d = g.getImageData(c.width/2, c.height/2, 1, 1).data; return [d[0], d[1], d[2]]; }"""

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1200, "height": 800}, timezone_id="Europe/Berlin")
    pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.add_init_script(f"Date.now = () => {FIXED};")
    pg.goto(str(html)); pg.wait_for_timeout(200)
    pg.click("#btn-add"); pg.wait_for_timeout(200)
    btns = pg.locator(".panel-color .color-button")
    bg = lambda i: btns.nth(i).evaluate("e => getComputedStyle(e).backgroundColor")
    check("zwei Farbflaechen", btns.count() == 2)
    check("Startfarben", bg(0) == "rgb(0, 0, 0)" and bg(1) == "rgb(255, 0, 0)", (bg(0), bg(1)))
    check("Mitte schwarz", pg.evaluate(JS_CENTER) == [0, 0, 0])
    btns.nth(0).click()
    check("Palette offen mit 16 Farben", pg.locator(".color-popup .color-swatch").count() == 16)
    pg.locator('.color-swatch[title="blue"]').click(); pg.wait_for_timeout(200)
    check("Palette schliesst nach Wahl", pg.locator(".color-popup").count() == 0)
    check("Panel: Mitte blau", pg.evaluate(JS_CENTER) == [0, 0, 255], pg.evaluate(JS_CENTER))
    check("Farbflaeche folgt", bg(0) == "rgb(0, 0, 255)", bg(0))
    btns.nth(0).click(); pg.wait_for_timeout(80); pg.keyboard.press("Escape")
    check("Escape schliesst", pg.locator(".color-popup").count() == 0)
    btns.nth(1).click(); pg.wait_for_timeout(80); pg.mouse.click(900, 400)
    check("Klick daneben schliesst", pg.locator(".color-popup").count() == 0)
    btns.nth(0).click()
    pg.locator(".color-other input").evaluate("e => { e.value = '#123456'; e.dispatchEvent(new Event('input', {bubbles: true})); }"); pg.wait_for_timeout(100)
    check("Other: beliebige Farbe", pg.evaluate(JS_CENTER) == [18, 52, 86], pg.evaluate(JS_CENTER))
    pg.keyboard.press("Escape")
    inp = pg.locator(".console-input")
    inp.click(); inp.fill("Clock.SetColor 1 green"); inp.press("Enter"); pg.wait_for_timeout(200)
    check("Konsole: Ausgabe", "Clock 1: color set to green." in pg.input_value("#log"))
    check("Konsole: Farbfeld folgt", bg(0) == "rgb(0, 128, 0)")
    check("Konsole: Mitte gruen", pg.evaluate(JS_CENTER) == [0, 128, 0], pg.evaluate(JS_CENTER))
    inp.fill("Clock.SetSecondColor 1 #ff00ff"); inp.press("Enter"); pg.wait_for_timeout(200)
    check("Sekundenfarbe im Feld", bg(1) == "rgb(255, 0, 255)")
    inp.fill("Clock.SetColor 1 bunt"); inp.press("Enter")
    check("Fehler bei unbekannter Farbe", "Unknown color" in pg.input_value("#log"))
    pg.check("#chk-restore"); pg.wait_for_timeout(600)
    pg.screenshot(path=shot)
    pg.reload(); pg.wait_for_timeout(500)
    check("Neustart: Farben wiederhergestellt", bg(0) == "rgb(0, 128, 0)" and bg(1) == "rgb(255, 0, 255)")
    check("keine Seitenfehler", not errs, str(errs))
    b.close()
print("\nFEHLER:" if fails else "\nalles OK", fails or "")
sys.exit(1 if fails else 0)
