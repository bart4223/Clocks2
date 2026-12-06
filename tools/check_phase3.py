# Browser-Check Phase 3: Konsole (Befehle, Fehler, Historie, Autovervollständigung, Ein-/Ausblenden)
import pathlib, sys
from playwright.sync_api import sync_playwright

FIXED = 1796548230000  # 2026-12-06 09:10:30.000 UTC
html = pathlib.Path("dist/Clocks.html").resolve().as_uri()
shot = sys.argv[1] if len(sys.argv) > 1 else "/tmp/phase3"
fails = []

def check(name, cond, info=""):
    print(("OK   " if cond else "FAIL ") + name + (f"  [{info}]" if info and not cond else ""))
    if not cond: fails.append(name)

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1200, "height": 800}, timezone_id="Europe/Berlin")
    pg = ctx.new_page()
    errs = []
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.add_init_script(f"Date.now = () => {FIXED};")
    pg.goto(html)

    inp = pg.locator(".console-input")
    out = lambda: pg.input_value("#log")
    def cmd(line):
        inp.click(); inp.fill(line); inp.press("Enter")

    check("Willkommenstext in der Konsole", "Welcome to clocks" in out() and "Type Help" in out())
    cmd("help")
    check("Help listet Befehle", "Clock.SetZone <nr> <zone>" in out() and "Clocks.List" in out())
    cmd("Clock.Add tokyo")
    check("Clock.Add tokyo: Panel + Zone", pg.locator(".panel").count() == 1 and pg.locator(".zone-input").nth(0).input_value() == "Asia/Tokyo")
    check("Ausgabe 'Clock 1 added'", "Clock 1 added (Asia/Tokyo)." in out())
    cmd("Clock.Add")
    check("zweite Uhr, lokale Zone", pg.locator(".panel").count() == 2 and pg.locator(".zone-input").nth(1).input_value() == "Europe/Berlin")
    cmd("clock.setzone 2 new york")
    pg.wait_for_timeout(250)
    check("SetZone: Panel 2 New York", pg.locator(".zone-input").nth(1).input_value() == "America/New_York")
    check("SetZone: Logzeile 04:10:30", "06.12.2026 04:10:30.000" in pg.locator(".clock-log").nth(1).input_value(), pg.locator(".clock-log").nth(1).input_value())
    cmd("Clocks.List")
    check("List mit Zeiten", "Clock 1  Asia/Tokyo  18:10:30  shown" in out() and "Clock 2  America/New_York  04:10:30  shown" in out())
    cmd("Clocks.CloseAll")
    check("CloseAll blendet aus", pg.locator(".panel:visible").count() == 0 and "2 clocks closed." in out())
    cmd("Clocks.ShowAll")
    check("ShowAll blendet ein", pg.locator(".panel:visible").count() == 2)
    pg.wait_for_timeout(200)
    check("Canvas nach ShowAll mit Größe", all(s not in ("", "0px") for s in pg.evaluate("[...document.querySelectorAll('.clock canvas')].map(c=>c.style.width)")))

    # Fehler
    cmd("Clock.Remove 99")
    check("Fehler: keine Uhr 99", "Error: No clock 99." in out())
    cmd("foo")
    check("Fehler: unbekannter Befehl", 'Error: Unknown command "foo".' in out())
    cmd("Clock.SetZone 2")
    check("Fehler: fehlender Parameter", "Missing parameter <zone>" in out())
    cmd("Clock.Add asia")
    check("Fehler: mehrdeutige Zone", "ambiguous: Asia/" in out())
    check("Fehler legen keine Uhr an", pg.locator(".panel").count() == 2)
    cmd("// nur ein Kommentar")
    check("Kommentar ist still", out().rstrip().endswith("› // nur ein Kommentar"))

    # Historie
    inp.click(); inp.press("ArrowUp")
    check("ArrowUp: letzte Eingabe", inp.input_value() == "// nur ein Kommentar", inp.input_value())
    inp.press("ArrowUp")
    check("ArrowUp weiter zurück", inp.input_value() == "Clock.Add asia", inp.input_value())
    inp.press("ArrowDown"); inp.press("ArrowDown")
    check("ArrowDown bis leer", inp.input_value() == "", inp.input_value())

    # Autovervollständigung
    inp.fill("cl")
    items = pg.locator(".console-list:not([hidden]) .console-item").all_inner_texts()
    check("Vorschläge für 'cl'", "Clock.Add" in items and "Clocks.List" in items and "Clear" in items, str(items))
    inp.fill("Clock.SetZ")
    inp.press("Tab")
    check("Tab setzt Befehl + Leerzeichen", inp.input_value() == "Clock.SetZone ", repr(inp.input_value()))
    items = pg.locator(".console-list:not([hidden]) .console-item").all_inner_texts()
    check("Vorschläge für Uhrnummer", items == ["1", "2"], str(items))
    inp.type("2 berl")
    items = pg.locator(".console-list:not([hidden]) .console-item").all_inner_texts()
    check("Vorschlag Europe/Berlin", items == ["Europe/Berlin"], str(items))
    pg.screenshot(path=shot + "_complete.png")
    inp.press("Tab")
    check("Tab setzt Zone", inp.input_value() == "Clock.SetZone 2 Europe/Berlin", inp.input_value())
    inp.press("Enter")
    pg.wait_for_timeout(250)
    check("Befehl danach ausgeführt", pg.locator(".zone-input").nth(1).input_value() == "Europe/Berlin")
    inp.fill("Clock.Remove ")
    inp.press("ArrowDown"); inp.press("Enter")
    check("Pfeile + Enter laufen Befehl, kein Auswahl-Übernehmen", "Error: Missing parameter" in out() or pg.locator(".panel").count() == 2, str(pg.locator(".panel").count()))
    # Klick auf Vorschlag
    inp.fill("Clock.Remove ")
    pg.locator(".console-list:not([hidden]) .console-item").first.dispatch_event("pointerdown")
    check("Klick auf Vorschlag übernimmt", inp.input_value() == "Clock.Remove 1", inp.input_value())
    inp.press("Escape")
    check("Escape schließt Liste", pg.locator(".console-list:not([hidden])").count() == 0)
    inp.press("Enter")
    check("Clock.Remove 1 über Vorschlag", pg.locator(".panel").count() == 1 and "Clock 1 removed." in out())

    pg.screenshot(path=shot + "_console.png")

    # Clear, Ein-/Ausblenden
    cmd("Clear")
    check("Clear leert die Ausgabe", out() == "")
    pg.click("#btn-console")
    check("Console-Button blendet aus", not pg.locator("#console").is_visible())
    pg.click("#btn-console")
    check("Console-Button blendet ein + Fokus", pg.locator("#console").is_visible() and pg.evaluate("document.activeElement.className") == "console-input")

    check("keine Konsolenfehler", not errs, str(errs))
    b.close()

print("\nFEHLER:", fails if fails else "keine")
sys.exit(1 if fails else 0)
