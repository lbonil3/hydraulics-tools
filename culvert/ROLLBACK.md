# Culvert Studio — how to go back

The live site is GitHub Pages from `main`. These notes are only about `/culvert/`.
Do not revert other tools unless a commit also touched a shared file (the Rational handoff lives in `culvert/flows.js`).

| Tag to cut when this ships | What it is |
|---|---|
| `culvert-v1` | Culvert Studio as it was on `main` before v2 (equal barrels, one outlet-control headwater, fixed 1.2 / 15 ft/s checks) |
| `culvert-v2` | Units preserved across the US/SI toggle, both outlet-control headwaters, one criteria object, dissimilar barrels, CMP n by corrugation, HEC-14 scour note, engineering graphics |

## Undo v2 (files only)

```
git revert --no-edit <v2-commit-shas-newest-first>
node culvert/test.js
```

Saved projects from v2 (`version: 2`, `criteria`, `extras`) still open in v1: unknown fields are ignored. v1 will not convert units or show the HDS-5 full-flow headwater.

## Undo the auto-size / checks / profile-particle work

```
git revert --no-edit <that-commit-sha>
node culvert/test.js
```

That work adds `culvert/design.js`, `culvert/designui.js` and `culvert/particles.js`, and bumps the service worker cache to `culvert-studio-v4`. Revert those commits together so `index.html` does not keep a script tag for a deleted file. The isometric view is not part of this work and stays removed.

New form fields (`blockage`, `freeboard`, `minCover`, `sedOn`, `Qsed`, `fishOn`, `Qfish`) are stored with the project because every field is saved. Older Culvert Studio ignores unknown fields. Debris, sediment and fish passage stay off unless the user turns them on. Undo/redo is memory only and is not saved.

The profile-section fix after that ships as its own commit and bumps the service worker cache to `culvert-studio-v5`. Revert that commit on its own if you only want the previous profile drawing back. It does not restore an isometric view.

## Undo the flow picture

```
git revert --no-edit <flow-picture-commit>
node culvert/test.js
```

That commit adds `culvert/flowsim.js` and `culvert/flowview.js` and bumps the service worker cache to `culvert-studio-v7`. Revert it together with the script tags in `index.html`. The picture is a shallow-water visualization drawn on the fixed profile, with a velocity color legend that uses the same ramp as the water. The HDS-5 numbers stay the design result. It does not add an isometric or 3D view.

## Undo the desktop layout and HY-8 validation panel

```
git revert --no-edit <desktop-hy8-commit>
node culvert/test.js
```

That commit rearranges the desktop page, adds `culvert/hy8val.js` and `culvert/hy8panel.js`, and bumps the service worker cache to `culvert-studio-v13`.

A later commit on `cursor/culvert-10x-c7d5` adds design-by-cost, HY-8 file import and export, storm frequencies, passage checks, a seal block on the PDF, and a three-option comparison. It bumps the cache to `culvert-studio-v17` and adds `culvert/hy8file.js`, `culvert/storms.js`, `culvert/studio.js`, and `culvert/fixtures/dg131-crossing.hy8`. Revert that commit on its own branch. It does not add an isometric or 3D view. The slope-tapered bend check is a 0.2·V²/2g screening loss on the throat chart, not a re-digitized bend nomograph. Revert it together with the script tags in `index.html`. The validation table repeats published HDS-5 Design Guideline 1 numbers, compared on headwater depth. It does not add an isometric or 3D view.

The profile telemetry pass after that bumps the cache to `culvert-studio-v18`, and the crest, tab, and curve cleanup after that bumps it to `culvert-studio-v19`. The live profile pass after that bumps it to `culvert-studio-v20`. The focus-alignment and embankment fix after that bumps it to `culvert-studio-v21`. The HUD cell and air-gap placement after that bumps it to `culvert-studio-v23`. The pool clip and surface ease after that bumps it to `culvert-studio-v24`. Stopping the pools at the headwalls bumps it to `culvert-studio-v25`. The overtopping sheet after that bumps it to `culvert-studio-v27`. The form and report pass after that bumps it to `culvert-studio-v28`. The print-sheet and header fix after that bumps it to `culvert-studio-v29`. The verdict, collapsed-section, and print-keep pass after that bumps it to `culvert-studio-v30`. It moves the readout into a strip above the elevation, draws the barrel water only up to the free surface, and checks that profile labels do not overlap at 1280, 1440, and 1920. Revert that commit on its own if you want the previous dark elevation back. It does not add an isometric or 3D view.

## What v2 stores

Optional `criteria` and `extras` on the project JSON, plus `culvert.criteria`, `culvert.extras` and `culvert.units` in localStorage. Older code ignores them.
