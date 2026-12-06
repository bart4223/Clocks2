# Browser-Check Phase 5: Zifferblatt-Arten (Knoepfe, Konsole, Zeichnung, Wiederherstellen)
import pathlib, sys
from playwright.sync_api import sync_playwright

FIXED = 1796548230000  # 10:10:30 in Berlin
html = pathlib.Path("dist/Clocks.html").resolve().as_uri()
shot = sys.argv[1] if len(sys.argv) > 1 else "/tmp/phase5.png"
fails = []
def check(name, cond, info=""):
    print(("OK   " if cond else "FAIL ") + name + (f"  [{info}]" if info and not cond else ""))
    if not cond: fails.append(name)

HASH = "() => { const c = document.querySelector('.panel canvas'); return c.toDataURL().length + ':' + c.toDataURL().slice(-60); }"
INK = """() => { const c = document.querySelector('.panel canvas'); const d = c.getContext('2d').getImageData(0,0,c.width,c.height).data;
  let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i+3] && !(d[i]===135 && d[i+1]===206 && d[i+2]===250)) n++; return n; }"""

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1500, "height": 900}, timezone_id="Europe/Berlin")
    pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.add_init_script(f"Date.now = () => {FIXED};")
    pg.goto(html); pg.wait_for_timeout(200)
    pg.click("#btn-add"); pg.wait_for_timeout(200)
    btns = pg.locator(".panel-faces button")
    check("fuenf Knoepfe", btns.count() == 5 and btns.all_inner_texts() == ["Analog", "1–12", "I–XII", "Digital", "Binary"], btns.all_inner_texts())
    check("Analog aktiv", "active" in btns.nth(0).get_attribute("class"))
    hashes = {}
    names = ["analog", "numerals", "roman", "digital", "binary"]
    for i, n in enumerate(names):
        btns.nth(i).click(); pg.wait_for_timeout(250)
        hashes[n] = pg.evaluate(HASH)
        check(f"{n}: Knopf aktiv", "active" in btns.nth(i).get_attribute("class") and sum("active" in x for x in [btns.nth(j).get_attribute("class") or "" for j in range(5)]) == 1)
        check(f"{n}: Zeichnung hat Inhalt", pg.evaluate(INK) > 200, pg.evaluate(INK))
    check("alle Zifferblaetter sehen verschieden aus", len(set(hashes.values())) == 5)
    # Konsole
    inp = pg.locator(".console-input")
    inp.click(); inp.fill("Clock.SetFace 1 roman"); inp.press("Enter"); pg.wait_for_timeout(250)
    check("Konsole: Ausgabe", "Clock 1: face set to roman (I–XII)." in pg.input_value("#log"))
    check("Konsole: Knopf folgt", "active" in btns.nth(2).get_attribute("class"))
    check("Konsole: Zeichnung = roman", pg.evaluate(HASH) == hashes["roman"])
    inp.fill("Clock.SetFace 1 rund"); inp.press("Enter")
    check("Fehler bei unbekannter Art", "Unknown face" in pg.input_value("#log"))
    inp.fill("Clock.SetFace 1 d"); inp.press("Tab")
    check("Tab vervollstaendigt", pg.input_value(".console-input").startswith("Clock.SetFace 1 digital"), pg.input_value(".console-input"))
    inp.fill("")
    # Uebersicht: fuenf Uhren, je eine Art
    for _ in range(4): pg.click("#btn-add")
    pg.wait_for_timeout(200)
    for i, n in enumerate(names):
        inp.fill(f"Clock.SetFace {i+1} {n}"); inp.press("Enter")
    inp.fill("Clock.SetColor 4 navy"); inp.press("Enter")
    inp.fill("Clock.SetBackground 5 black"); inp.press("Enter")
    inp.fill("Clock.SetColor 5 lime"); inp.press("Enter")
    # Panels nebeneinander legen
    pg.evaluate("""() => document.querySelectorAll('.panel').forEach((p, i) => { p.style.left = (10 + i * 290) + 'px'; p.style.top = '10px'; p.style.width = '280px'; p.style.height = '420px'; })""")
    pg.wait_for_timeout(500)
    pg.screenshot(path=shot)
    # Wiederherstellen
    pg.check("#chk-restore"); pg.wait_for_timeout(600)
    pg.reload(); pg.wait_for_timeout(500)
    faces = [pg.locator(".panel").nth(i).locator(".panel-faces button.active").inner_text() for i in range(5)]
    check("Neustart: Zifferblaetter wiederhergestellt", faces == ["Analog", "1–12", "I–XII", "Digital", "Binary"], str(faces))
    check("keine Seitenfehler", not errs, str(errs))
    b.close()
print("\nFEHLER:" if fails else "\nalles OK", fails or "")
sys.exit(1 if fails else 0)
