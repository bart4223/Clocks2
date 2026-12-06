# Clocks

Clocks shows different clocks in different time zones. A rebuild of the Java school project
[bart4223/Clocks](https://github.com/bart4223/Clocks) as a Mac app (Claude artifact).

(C) by Erik Höltmann & Nils Grimmer MMXIV

## Build

    npm install
    npm run build       # creates dist/Clocks.html
    npm run typecheck
    npm test

## Structure

- `src/core` – logic without DOM (time, angles, geometry, commands), tested in `tests/`
- `src/ui` – user interface (clock face, panels, console)
- `src/page.html` – page skeleton, `src/texts` – embedded texts
- Status and phases: `ToDo.md`
