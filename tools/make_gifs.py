# Erzeugt je Phase ein kurzes GIF (640x480) fuer das Wiki aus der fertigen App (dist/Clocks.html).
import io, pathlib, sys
from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

html = pathlib.Path("dist/Clocks.html").resolve().as_uri()
out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "wiki"); out.mkdir(exist_ok=True)
VIEW = (840, 630)
FONT = next((ImageFont.truetype(p, 13) for p in ["/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", "/usr/share/fonts/dejavu/DejaVuSans.ttf"] if pathlib.Path(p).exists()), ImageFont.load_default())

def arrange(pg):
    # Panels nebeneinander (schmaler, damit drei in die Aufnahme passen)
    pg.evaluate("""() => document.querySelectorAll('.panel').forEach((p, i) => {
      p.style.width = '262px'; p.style.height = '360px'; p.style.left = (10 + i * 275) + 'px'; p.style.top = '10px'; })""")
    pg.wait_for_timeout(120)

class Rec:
    def __init__(self, pg, label):
        self.pg, self.label, self.frames = pg, label, []
    def snap(self, ms=120):
        im = Image.open(io.BytesIO(self.pg.screenshot())).convert("RGB").resize((640, 480), Image.LANCZOS)
        d = ImageDraw.Draw(im, "RGBA")
        w = d.textlength(self.label, font=FONT)
        d.rectangle((640 - w - 14, 480 - 24, 640, 480), fill=(0, 0, 0, 150))
        d.text((640 - w - 7, 480 - 20), self.label, font=FONT, fill=(255, 255, 255, 230))
        self.frames.append((im, ms))
    def run(self, n, ms=120, gap=100):
        for _ in range(n):
            self.snap(ms); self.pg.wait_for_timeout(gap)
    def type(self, loc, text, every=3):
        loc.click()
        for i, ch in enumerate(text):
            loc.press_sequentially(ch)
            if i % every == 1: self.snap(70)
        self.snap(250)
    def save(self, name):
        pal = [f.convert("P", palette=Image.ADAPTIVE, colors=48) for f, _ in self.frames]
        pal[0].save(out / name, save_all=True, append_images=pal[1:], duration=[d for _, d in self.frames], loop=0, optimize=True, disposal=2)
        print(name, len(self.frames), "Bilder,", round((out / name).stat().st_size / 1024), "KB")

with sync_playwright() as p:
    b = p.chromium.launch()
    def page(init=""):
        ctx = b.new_context(viewport={"width": VIEW[0], "height": VIEW[1]}, timezone_id="Europe/Berlin", locale="en-GB")
        pg = ctx.new_page()
        if init: pg.add_init_script(init)
        pg.goto(html); pg.wait_for_timeout(300)
        return ctx, pg

    # Phase 1: eine analoge Uhr
    ctx, pg = page(); r = Rec(pg, "Phase 1 · One analog clock")
    r.run(3)
    pg.click("#btn-add"); pg.wait_for_timeout(150)
    r.run(26, gap=130); r.save("phase1-clock.gif"); ctx.close()

    # Phase 2: mehrere Uhren, Zeitzonen, Show/Close
    ctx, pg = page(); r = Rec(pg, "Phase 2 · Controller and several clocks")
    r.run(2)
    pg.click("#btn-add"); arrange(pg); r.run(3)
    for zone in ["Asia/Tokyo", "America/New_York"]:
        pg.click("#btn-add"); arrange(pg)
        z = pg.locator(".zone-input").last
        z.click(); z.fill(zone[:5]); r.snap(300); z.fill(zone); z.press("Enter"); r.run(3)
    r.run(5, gap=200)
    pg.click("#btn-close"); r.run(4, gap=150)
    pg.click("#btn-show"); r.run(8, gap=150)
    r.save("phase2-controller.gif"); ctx.close()

    # Phase 3: Konsole
    ctx, pg = page(); r = Rec(pg, "Phase 3 · Console")
    r.run(4)
    inp = pg.locator(".console-input")
    for line in ["help", "Clock.Add tokyo", "Clock.Add new york", "Clock.SetZone 2 london", "Clocks.List"]:
        r.type(inp, line); inp.press("Enter"); pg.wait_for_timeout(200); arrange(pg)
        r.run(4 if line != "help" else 5, gap=150)
    r.run(6, gap=150); r.save("phase3-console.gif"); ctx.close()

    # Phase 4: Wiederherstellen + Farben
    ctx, pg = page(); r = Rec(pg, "Phase 4 · Restore and colors")
    pg.click("#btn-add"); pg.click("#btn-add"); pg.wait_for_timeout(200)
    z = pg.locator(".zone-input").nth(1); z.click(); z.fill("Asia/Tokyo"); z.press("Enter")
    def drag(i, dx, dy, steps=6, shoot=True):
        box = pg.locator(".panel").nth(i).bounding_box()
        pg.mouse.move(box["x"] + 60, box["y"] + 10); pg.mouse.down()
        for k in range(1, steps + 1):
            pg.mouse.move(box["x"] + 60 + dx * k / steps, box["y"] + 10 + dy * k / steps)
            if shoot: r.snap(70)
        pg.mouse.up(); pg.wait_for_timeout(100)
    drag(1, 380, -30)
    r.run(3)
    pg.locator(".color-button").first.click(); pg.wait_for_timeout(120); r.snap(500)
    pg.locator('.color-swatch[title="navy"]').click(); r.run(2)
    pg.locator(".color-button").nth(2).click(); pg.wait_for_timeout(120); r.snap(500)
    pg.locator('.color-swatch[title="lightgray"]').click(); r.run(3)
    pg.check("#chk-restore"); r.run(3); pg.wait_for_timeout(700)
    drag(1, -120, 60)
    pg.wait_for_timeout(700)
    r.run(2, gap=200)
    pg.reload(); pg.wait_for_timeout(200); r.snap(900)
    pg.wait_for_timeout(500); r.run(10, gap=150)
    r.save("phase4-restore.gif"); ctx.close()

    # Phase 5: Zifferblaetter
    ctx, pg = page(); r = Rec(pg, "Phase 5 · More clock faces")
    pg.click("#btn-add"); r.run(3)
    btns = pg.locator(".panel-faces button")
    for i in [1, 2, 3, 4]:
        btns.nth(i).click(); pg.wait_for_timeout(150); r.run(5, gap=150)
    pg.locator(".color-button").first.click(); pg.wait_for_timeout(100)
    pg.locator('.color-swatch[title="lime"]').click(); pg.wait_for_timeout(100)
    pg.locator(".color-button").nth(2).click(); pg.wait_for_timeout(100)
    pg.locator('.color-swatch[title="black"]').click(); r.run(6, gap=150)
    btns.nth(0).click(); pg.wait_for_timeout(150); r.run(5, gap=150)
    r.save("phase5-faces.gif"); ctx.close()
    b.close()
