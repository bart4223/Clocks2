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

## Phase 4 – Restore and Mac app polish ⬜
- ⬜ Checkbox "Restore clocks on start" (clocks, time zones, panel positions)
- ⬜ Dock icon, application menu, window title
- **Milestone:** restart the app, clocks are as you left them

## Phase 5 – Ideas (optional) ⬜
- ⬜ More clock faces (digital, Roman, binary …), color choice, numerals

## Wrap-up – Wiki ⬜
- ⬜ One GIF per phase, 640×480, with an English heading in `wiki.md`
