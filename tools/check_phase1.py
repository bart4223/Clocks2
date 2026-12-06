# Browser-Check Phase 1: feste Zeit, Pixel- und Logprüfung, Screenshot
import pathlib, sys
from playwright.sync_api import sync_playwright

FIXED = 1796548230000  # 2026-12-06 09:10:30.000 UTC = 10:10:30 Berlin
html = pathlib.Path("dist/Clocks.html").resolve().as_uri()
out = sys.argv[1] if len(sys.argv) > 1 else "/tmp/phase1.png"

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 900, "height": 700}, timezone_id="Europe/Berlin", device_scale_factor=2)
    pg = ctx.new_page()
    errs = []
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.add_init_script(f"Date.now = () => {FIXED};")
    pg.goto(html)
    pg.click("#btn-add")  # seit Phase 2 startet die App ohne Uhr
    pg.wait_for_timeout(500)
    print("clock log:", pg.input_value(".clock-log"))
    r = pg.evaluate("""() => {
      const c = document.querySelector('.clock canvas');
      const g = c.getContext('2d');
      const dpr = c.width / parseFloat(c.style.width);
      const size = parseFloat(c.style.width);
      const R = size*0.4, mid = size/2;
      const px = (x,y) => Array.from(g.getImageData(Math.round(x*dpr), Math.round(y*dpr), 1, 1).data);
      const pt = (a,l) => [mid + Math.sin(a*Math.PI/180)*l, mid - Math.cos(a*Math.PI/180)*l];
      return {
        size, dpr, cw: c.width,
        second: px(...pt(180, R*0.5)),
        minute: px(...pt(63, R*0.5)),
        hour: px(...pt(305, R*0.3)),
        empty: px(...pt(120, R*0.5)),
        tick12: px(...pt(0, R*0.95)),
        bg: px(2,2),
      };
    }""")
    print(r)
    pg.screenshot(path=out)
    print("errors:", errs)
    b.close()
