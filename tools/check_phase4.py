# Browser-Check Phase 4: Wiederherstellen (localStorage), db-Ablage, Desktop-Menue und Dock-Icon (Mocks)
import pathlib, sys, json
from playwright.sync_api import sync_playwright

FIXED = 1796548230000
html = pathlib.Path("dist/Clocks.html").resolve().as_uri()
shot = sys.argv[1] if len(sys.argv) > 1 else "/tmp/phase4"
fails = []

def check(name, cond, info=""):
    print(("OK   " if cond else "FAIL ") + name + (f"  [{info}]" if info and not cond else ""))
    if not cond: fails.append(name)

MOCK = """
window.__db = {}; window.__menu = null; window.__icon = null; window.__sets = 0;
window.claude = { use: async (n) => {
  if (n === 'user') return { id: async () => 'u_test' };
  if (n === 'db') return { collection: (path) => ({ doc: (name) => ({
    get: async () => { const v = window.__db[path + '/' + name]; return { exists: v !== undefined, data: () => v }; },
    set: async (v) => { window.__sets++; window.__db[path + '/' + name] = v; } }) }) };
  if (n === 'desktop') return { Menu: { setApplicationMenu: async (t) => { window.__menu = t; } },
    app: { dock: { setIcon: async (u) => { window.__icon = u; } } } };
  throw new Error('unknown ' + n);
} };
"""

def newpage(ctx, mock=False, init=None):
    pg = ctx.new_page()
    pg.errs = []
    pg.on("console", lambda m: pg.errs.append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: pg.errs.append(str(e)))
    pg.add_init_script(f"Date.now = () => {FIXED};")
    if mock: pg.add_init_script(MOCK)
    if init: pg.add_init_script(init)
    pg.goto(html)
    pg.wait_for_timeout(300)
    return pg

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1200, "height": 800}, timezone_id="Europe/Berlin")

    # 1) ohne Plattform: localStorage-Rueckfall
    pg = newpage(ctx)
    check("Start leer, Checkbox aus", pg.locator(".panel").count() == 0 and not pg.is_checked("#chk-restore"))
    pg.click("#btn-add"); pg.click("#btn-add")
    pg.fill(".zone-input >> nth=1", "Asia/Tokyo"); pg.keyboard.press("Enter")
    pg.wait_for_timeout(500)
    check("ohne Haken: nichts gemerkt", json.loads(pg.evaluate("localStorage.getItem('clocks.state')") or "{}").get("clocks", []) == [])
    pg.check("#chk-restore")
    pg.wait_for_timeout(300)
    box = pg.locator(".panel").nth(0).bounding_box()
    hdr = pg.locator(".panel .panel-title, .panel .titlebar, .panel header").first
    pg.mouse.move(box["x"] + 60, box["y"] + 8); pg.mouse.down(); pg.mouse.move(box["x"] + 200, box["y"] + 120, steps=5); pg.mouse.up()
    pg.wait_for_timeout(600)
    saved = json.loads(pg.evaluate("localStorage.getItem('clocks.state')"))
    check("Haken: Zustand gespeichert (2 Uhren, restore)", saved["restore"] is True and len(saved["clocks"]) == 2, str(saved)[:200])
    pg.close()

    # 2) Neustart: wiederhergestellt (gleicher Kontext = gleiches localStorage)
    pg = newpage(ctx)
    check("Neustart: 2 Panels", pg.locator(".panel").count() == 2, pg.locator(".panel").count())
    check("Neustart: Haken gesetzt", pg.is_checked("#chk-restore"))
    zones = [pg.locator(".zone-input").nth(i).input_value() for i in range(pg.locator(".panel").count())]
    check("Neustart: Zonen", zones == [c["timeZone"] for c in saved["clocks"]], str(zones))
    box2 = pg.locator(".panel").nth(0).bounding_box()
    check("Neustart: Position erhalten", abs(box2["x"] - box["x"] - 140) < 6 and abs(box2["y"] - box["y"] - 112) < 6, f"{box} -> {box2}")
    pg.uncheck("#chk-restore"); pg.wait_for_timeout(300)
    check("Haken weg: Uhren aus Speicher entfernt", json.loads(pg.evaluate("localStorage.getItem('clocks.state')"))["clocks"] == [])
    pg.close()
    pg = newpage(ctx)
    check("Neustart ohne Haken: leer", pg.locator(".panel").count() == 0)
    pg.close()

    # 3) kaputter Speicher
    pg = newpage(ctx, init="localStorage.setItem('clocks.state','{kaputt')")
    check("Kaputtes JSON: Start leer, kein Fehler", pg.locator(".panel").count() == 0 and not pg.errs, str(pg.errs))
    pg.close()

    # 4) Mock: db + Desktop
    pg = newpage(ctx, mock=True, init="localStorage.clear()")
    check("Mock: Menue gesetzt", pg.evaluate("window.__menu !== null"))
    menu = pg.evaluate("window.__menu")
    check("Menue: editMenu behalten", any(m.get("role") == "editMenu" for m in menu))
    sub = next(m for m in menu if m.get("label") == "Clocks")["submenu"]
    labels = [s.get("label") for s in sub]
    check("Menue: Eintraege", "New Clock" in labels and "Restore Clocks on Start" in labels and "Console" in labels, str(labels))
    check("Menue: kein Quit", not any("quit" in json.dumps(m).lower() for m in menu))
    check("Dock-Icon gesetzt (PNG)", (pg.evaluate("window.__icon") or "").startswith("data:image/png;base64,"))
    pg.evaluate("document.getElementById('btn-add').click()")
    pg.check("#chk-restore"); pg.wait_for_timeout(600)
    d = pg.evaluate("window.__db['data/users/u_test/clocks']")
    check("db: Zustand in privatem Dokument", d is not None and d["restore"] is True and len(d["clocks"]) == 1, str(d))
    sets = pg.evaluate("window.__sets"); pg.wait_for_timeout(600)
    check("db: keine Schreib-Schleife", pg.evaluate("window.__sets") == sets)
    # Menuepunkt 'Restore' schaltet Haken und baut Menue neu
    sub = next(m for m in pg.evaluate("window.__menu") if m.get("label") == "Clocks")["submenu"]
    check("Menue: Restore angehakt", next(s for s in sub if s.get("label") == "Restore Clocks on Start")["checked"] is True)
    pg.screenshot(path=shot + "_mock.png")
    pg.close()

    # 5) Mock: db hat Vorrang, wiederherstellen aus db
    seed = "window.__seed = {version:1, restore:true, clocks:[{timeZone:'America/New_York',visible:true,x:300,y:200,width:360,height:440}]};"
    pg = ctx.new_page(); pg.errs = []
    pg.on("pageerror", lambda e: pg.errs.append(str(e)))
    pg.add_init_script(f"Date.now = () => {FIXED};")
    pg.add_init_script("localStorage.clear();" + MOCK + seed + "window.__db['data/users/u_test/clocks'] = window.__seed;")
    pg.goto(html); pg.wait_for_timeout(400)
    check("db-Restore: 1 Panel New York", pg.locator(".panel").count() == 1 and pg.locator(".zone-input").first.input_value() == "America/New_York")
    pg.screenshot(path=shot + "_restore.png")
    check("keine Seitenfehler", not pg.errs, str(pg.errs))
    b.close()

print("\nFEHLER:" if fails else "\nalles OK", fails if fails else "")
sys.exit(1 if fails else 0)
