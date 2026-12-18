# Clocks – ToDo

Port of github.com/bart4223/Clocks (Java/JavaFX, 2014) to a Mac app (Claude artifact, `dist/Clocks.html`).
Plan: `clocks_plan.md`. Status: ⬜ open · 🔶 in progress · ✅ done

## Phase 0 – Preparation ✅
- ✅ Read the original and the Uniwork tick generator, assessed its quirks
- ✅ Decisions: draggable panels in one window, no Quit, restore via checkbox, small console
- ✅ Storage checked: `db` with `user` (private per person) is possible, fallback `localStorage`
- ✅ Scaffold: TypeScript, esbuild, node:test, build to `dist/Clocks.html`
- ✅ Playwright check of the empty page (no errors), published as artifact (desktop, db, user declared)
- **Milestone:** empty `Clocks.html` builds and runs as an artifact

## Phase 1 – Core + one analog clock ✅
- ✅ `time`, `angles`, `geometry`, `format` with tests (golden values, plus a comparison with the Java integer formulas for all hours/minutes/seconds; 18 tests)
- ✅ Clock face and hands on canvas (face cached, hands per frame), smooth second hand, Retina, log line, one shared animation ticker
- **Milestone:** one clock in local time, looks like the original

## Phase 2 – Controller and several clocks ✅
- ✅ Add / Show / Close (Show/Close only active when clocks exist), draggable and resizable panels, time zone search field with autocomplete, close (✕) and remove (🗑) per clock
- ✅ Core: `ClocksManager` (list, visibility, cascade positions, bounds), `zones` (search, resolve); 35 tests; browser check with three clocks (`tools/check_phase2.py`)
- Note: like the Java original, the app starts empty; use Add
- **Milestone:** three clocks run in parallel and correctly, also across midnight

## Phase 3 – Console ✅
- ✅ Console docked at the bottom (output, input line, history with Up/Down, autocomplete with Tab/click, Console button shows/hides it)
- ✅ Command table as the single source for parser, help and autocomplete: `Clock.Add [zone]`, `Clock.Remove <nr>`, `Clock.SetZone <nr> <zone>`, `Clocks.ShowAll`, `Clocks.CloseAll`, `Clocks.List`, `Help [command]`, `Clear`; zones accept a unique part of the name ("new york")
- ✅ 50 tests, browser check `tools/check_phase3.py`; clock numbers are now assigned per manager
- **Milestone:** create and change clocks using the console only

## Phase 4 – Restore and Mac app polish ✅
- ✅ Checkbox "Restore clocks on start" (off by default): saves clocks, time zones and panel positions/sizes automatically (debounced, only on change); restored only when no clock exists yet
- ✅ Storage: private per-person document (db) with localStorage as fallback; corrupt data is ignored
- ✅ Mac app: application menu (Edit, Clocks: New Clock Cmd+N, Show/Close All, Console Cmd+J, Restore Clocks on Start), Dock icon drawn from the clock geometry, window title "Clocks"; no Quit entry
- ✅ 59 tests, browser check `tools/check_phase4.py` (with mocked db and desktop)
- ✅ Color choice per clock: own palette picker in the panel for dial/hands, second hand and background, and console commands `Clock.SetColor`, `Clock.SetSecondColor`, `Clock.SetBackground` `<nr> <color>` (names, `#rgb`, `#rrggbb`; Tab lists names); colors are restored too; 65 tests, `tools/check_colors.py`
- **Milestone:** restart the app, clocks are as you left them

## Phase 5 – More clock faces ✅
- ✅ Five faces per clock: Analog, numerals 1–12, Roman I–XII, Digital (HH:MM in the main color, :SS in the second color), Binary (BCD, 6 columns HH MM SS)
- ✅ Face buttons in the panel and console command `Clock.SetFace <nr> <face>` (Tab completes); the face is restored with the clocks
- ✅ Face interface now receives the time parts, so non-analog faces share the same ticker; 69 tests, browser check `tools/check_phase5.py`
- **Milestone:** every clock can show its own kind of face, in its own colors
- ⬜ Left for later: more ideas (e.g. 12/24 h, date line, sweeping vs. ticking second hand)

## Extra – Modern look ✅
- ✅ Checkbox "Modern look" in the controller bar (like in Classify): rounded panels and pill buttons, soft shadows, light and dark; the setting is remembered even without "Restore clocks on start"
- ✅ Console command `Look.Modern [on|off]` and a "Modern Look" item in the Clocks menu of the Mac app (stays in sync with the checkbox); 71 tests, `tools/check_look.py`

## Wrap-up – Wiki ✅
- ✅ One GIF per phase (1–5), 640×480, recorded from the finished app with `tools/make_gifs.py`
- ✅ `wiki/wiki.md` with the English headings matching this file (Phase 0 has nothing to show)
