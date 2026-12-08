# Culvert Claude

A separate culvert crossing tool that sits next to Culvert Studio. It does not share code with `culvert/`.

## What it computes (US customary units)

- **Inlet control:** HDS-5 (2012) Appendix A, Form 1 and Form 2, with the 3.5 to 4.0 transition. It covers 8 pipe inlets and 8 box inlets (Charts 1–3 and 8–10).
- **Outlet control:** a water-surface profile stepped upstream from max(dc, TW), with Manning friction. It switches to pressure flow at the crown and adds Ke·V²/2g at the entrance, as HY-8 does. The HDS-5 nomograph head, ho = max(TW, (dc+D)/2), is shown next to it for comparison.
- **Supercritical barrels:** an S2 profile from critical depth at the inlet, plus a momentum check for a hydraulic jump against the tailwater.
- **Roadway overtopping:** a broad-crested weir (HDS-5 Eq. 3.9, Fig. 3.11 Cr and kt), balanced with the culvert by bisection.
- **Tailwater:** free outfall, a constant elevation, or Manning normal depth in a trapezoidal channel.
- **Classification:** a profile type (M1, M2, S1, S2, FF) and the USGS flow type (1–6).
- **Outlet protection:** a HEC-14 riprap apron.
- **Sizing:** auto-size over standard pipe and box sizes.

## Files

| File | Role |
|---|---|
| `engine.js` | All hydraulics, no DOM. Runs in node and the browser. |
| `draw.js` | Profile with animated flow, sections, performance chart, flow-type gallery, apron. |
| `anim.js` | Motion layer for the profile: changes glide between solved states, smooth Q sweep, mini HW–Q curve, energy-budget braces, guided walk-through. |
| `explain.js` | The plain-language narrative and the worked calculation. |
| `app.js` | Inputs, tabs, saving (localStorage), CSV, sizing, compare. |
| `test.js` | Published HDS-5/TxDOT/HY-8 values, plus a cross-check against `culvert/calc.js`. |

Run `node culvert-claude/test.js`. CI runs it next to the Culvert Studio tests.

## How to undo it

Revert the commit that added this folder. That also removes the home card and the `scripts/check-home.js` and CI entries. Saved designs stay in each browser under `culvertClaude.*` keys, where nothing else reads them.
