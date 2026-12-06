# Browser-Check Phase 2: Controller, mehrere Panels, Zeitzonen-Suche, Ziehen, Show/Close/Remove
import pathlib, sys
from playwright.sync_api import sync_playwright

FIXED = 1796548230000  # 2026-12-06 09:10:30.000 UTC
html = pathlib.Path("dist/Clocks.html").resolve().as_uri()
shot = sys.argv[1] if len(sys.argv) > 1 else "/tmp/phase2"
fails = []

def check(name, cond, info=""):
    print(("OK   " if cond else "FAIL ") + name + (f"  [{info}]" if info and not cond else ""))
    if not cond: fails.append(name)

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1200, "height": 800}, timezone_id="Europe/Berlin", device_scale_factor=1)
    pg = ctx.new_page()
    errs = []
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.add_init_script(f"Date.now = () => {FIXED};")
    pg.goto(html)

    check("Start: keine Uhr", pg.locator(".panel").count() == 0)
    check("Start: Add aktiv", pg.locator("#btn-add").is_enabled())
    check("Start: Show/Close deaktiviert", pg.locator("#btn-show").is_disabled() and pg.locator("#btn-close").is_disabled())
    check("Willkommenstext", "Welcome to clocks" in pg.input_value("#log"))

    for _ in range(3):
        pg.click("#btn-add")
    check("3 Panels", pg.locator(".panel").count() == 3)
    check("Show/Close aktiv", pg.locator("#btn-show").is_enabled() and pg.locator("#btn-close").is_enabled())
    check("Titel Clock 1..3", [t for t in pg.locator(".panel-title span").all_inner_texts()] == ["Clock 1", "Clock 2", "Clock 3"])
    check("Standardzone lokal", pg.locator(".zone-input").nth(0).input_value() == "Europe/Berlin")

    # Panels auseinanderziehen (Titelleiste greifen)
    def drag(n, dx, dy):
        box = pg.locator(".panel-title").nth(n).bounding_box()
        x, y = box["x"] + 40, box["y"] + 10
        pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x + dx / 2, y + dy / 2); pg.mouse.move(x + dx, y + dy); pg.mouse.up()
    before = pg.locator(".panel").nth(2).bounding_box()
    drag(2, 760, 20)
    after = pg.locator(".panel").nth(2).bounding_box()
    check("Ziehen verschiebt Panel", abs(after["x"] - before["x"] - 760) < 3 and abs(after["y"] - before["y"] - 20) < 3, f"{before} -> {after}")
    drag(1, 380, 10)

    # Zeitzone per Tippen + Enter
    inp = pg.locator(".zone-input").nth(1)
    inp.click(); inp.fill("tokyo")
    check("Liste offen mit Tokyo", pg.locator(".zone-list:not([hidden]) .zone-item").first.inner_text().startswith("Asia/Tokyo"))
    pg.screenshot(path=shot + "_list.png")
    inp.press("Enter")
    check("Tokyo übernommen", inp.input_value() == "Asia/Tokyo")
    pg.wait_for_timeout(250)
    check("Tokyo Logzeile 18:10:30", "06.12.2026 18:10:30.000" in pg.locator(".clock-log").nth(1).input_value(), pg.locator(".clock-log").nth(1).input_value())

    # Zeitzone per Klick auf Listeneintrag
    inp3 = pg.locator(".zone-input").nth(2)
    inp3.click(); inp3.fill("new york")
    pg.locator(".zone-list:not([hidden]) .zone-item").first.dispatch_event("pointerdown")
    pg.wait_for_timeout(250)
    check("New York übernommen", inp3.input_value() == "America/New_York")
    check("New York Logzeile 04:10:30", "06.12.2026 04:10:30.000" in pg.locator(".clock-log").nth(2).input_value(), pg.locator(".clock-log").nth(2).input_value())

    # Ungültige Eingabe wird zurückgesetzt
    inp.click(); inp.fill("xyzxyz"); inp.press("Enter")
    check("Ungültig: zurück auf Tokyo", inp.input_value() == "Asia/Tokyo")
    # Escape setzt zurück
    inp.click(); inp.fill("lon"); inp.press("Escape")
    check("Escape: zurück auf Tokyo", inp.input_value() == "Asia/Tokyo")

    # Uhren zeigen unterschiedliche Zeiten: Zeiger-Pixel Tokyo (18:10:30) vs Berlin (10:10:30)
    pg.screenshot(path=shot + "_three.png")

    # Close / Show
    pg.click("#btn-close")
    check("Close: alle ausgeblendet", pg.locator(".panel:visible").count() == 0)
    pg.click("#btn-show")
    check("Show: alle wieder da", pg.locator(".panel:visible").count() == 3)
    pg.wait_for_timeout(200)
    sizes = pg.evaluate("[...document.querySelectorAll('.clock canvas')].map(c=>c.style.width)")
    check("Canvas nach Show mit Größe", all(s not in ("", "0px") for s in sizes), str(sizes))

    # einzelnes ✕
    pg.locator(".panel-title button").nth(0).click()
    check("✕ blendet nur Clock 1 aus", pg.locator(".panel:visible").count() == 2)
    pg.click("#btn-show")
    check("Show holt Clock 1 zurück", pg.locator(".panel:visible").count() == 3)

    # Entfernen
    pg.locator(".panel-title button").nth(3).click()  # 🗑 von Clock 2
    check("Entfernen: 2 Panels", pg.locator(".panel").count() == 2)
    check("Titel danach Clock 1, Clock 3", pg.locator(".panel-title span").all_inner_texts() == ["Clock 1", "Clock 3"])

    # Bühne verkleinern: Panels bleiben greifbar
    pg.set_viewport_size({"width": 700, "height": 500})
    pg.wait_for_timeout(300)
    ok = pg.evaluate("""() => { const s = document.getElementById('stage').getBoundingClientRect();
      return [...document.querySelectorAll('.panel')].every(p => { const r = p.getBoundingClientRect();
        return r.left < s.right - 40 && r.right > s.left + 40 && r.top < s.bottom - 20 && r.top >= s.top - 1; }); }""")
    check("Nach Verkleinern Panels erreichbar", ok)

    pg.set_viewport_size({"width": 1200, "height": 800})
    pg.locator(".panel-title button").nth(1).click()
    pg.locator(".panel-title button").nth(1).click()
    check("Alle entfernt", pg.locator(".panel").count() == 0)
    check("Show/Close wieder deaktiviert", pg.locator("#btn-show").is_disabled() and pg.locator("#btn-close").is_disabled())
    pg.click("#btn-add")
    check("Add danach wieder möglich", pg.locator(".panel").count() == 1)

    check("keine Konsolenfehler", not errs, str(errs))
    b.close()

print("\nFEHLER:", fails if fails else "keine")
sys.exit(1 if fails else 0)
