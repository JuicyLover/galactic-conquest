# Galactic Conquest V0.2 — TEST command interface

Open `index.html` from a local static server. For phone installation, upload the contents of this folder to a GitHub Pages repository (or another HTTPS static host). On iPhone, open the hosted URL in Safari, then Share → Add to Home Screen. An initial online load is needed to cache the app. No backend required. Local data belongs to the browser/origin; export campaigns for backup.

## Run on PC

```
python -m http.server 8000
```

Open `http://localhost:8000` (from this folder). Run core checks with `node test.js`.

- `DESIGN.md`: consolidated design source of truth and outstanding work.
- `data.js`: verified menu values, compatibility and proposed map network.
- `engine.js`: initial strategy engine.
- `index.html`: mobile-first UI.
- `manifest.webmanifest`, `sw.js`, `icon.svg`: initial PWA assets.
- `test.js`: engine smoke/invariant checks, including V0.2 movement regressions.
- `v02.js`, `v02.css`: mobile command interface and animation layer.

Use New campaign, select era/faction, then select your fleet and a highlighted destination. Build fleets at friendly unoccupied territories. End turn to trigger enemy AI; when a battle appears, play it on your console and report victory/defeat, or simulate. Confirm any result before proceeding. All seven modes can be toggled, but Onslaught operations are not implemented yet. Missions Attack/Defend faction behavior and STB unit labels still need PlayStation testing. The prototype does not yet implement bonuses, all specialties, advanced AI, boarding, operations or final save features. V0.2 still needs live iPhone/PlayStation and hosted service-worker verification.


## V0.2 TEST
Mobile command map, procedural planet illustrations and faction-inspired silhouettes, fleet travel animation, enemy activity and fleet intelligence, fixed bottom navigation, setup and battle briefing. Existing save key and schema retained. No new bonus or special-operation functionality. Reduced-motion setting respected. Enemy movement recorded in campaign state. Export saves before refreshing; do not clear browser data.

## V0.2.6 TEST
Star Wars-inspired cinematic gold wordmark, black-space palette, angular command-console panels, redesigned navigation icons, gold primary buttons, themed setup, fleet and battle screens, and matching app icon. No font or external asset downloads. All prior V0.2.x features and save schema retained. Engine rules unchanged.

## V0.2.6 TEST
Map-only update: spread display coordinates while preserving the graph; screen-size planet/fleet markers, collision-aware labels, and orbit marker placement. Pinch/pan and save schema unchanged.

## V0.2.7 TEST
Full-viewport repeating starfield/grid, six original capital ship silhouettes tied to the campaign faction, editable friendly fleet names (32 characters), and optional four-digit local campaign PIN. Existing saves default to unlocked; set/change/remove PIN from Campaigns. PIN guards continue, delete, import and export from campaign list; it is only an accidental-access guard, not encryption or online authentication. Back up saves and keep PINs recorded; browser storage remains local and editable.

## V0.2.8 TEST
Numeric PIN inputs and dialogs throughout. Chronological Action Report beneath galaxy map, newest event at bottom, four-line scrolling viewport, with both sides’ actions and existing campaign history. Custom fleet names replace default display name; internal IDs remain unchanged. Named map markers display labels when space allows. Added log entries for turn transitions and battle rewards. No gameplay or save schema changes.

## V0.2.9 TEST
Color-coded Action Report: friendly cyan, enemy coral, neutral/system silver, credit amounts gold. Battle outcomes and fleet losses emphasized; each line has a matching side stripe. Existing historical entries use the same message classifier. Report location, font size, scroll behavior, game rules and save schema are unchanged.

## V0.2.10 TEST
The Intelligence page's Campaign Log shares the Action Report's existing actor classifier, colors, legend, round styling, credit highlights and side stripes; it retains its newest-first ordering and scrollable history. Six original, simplified tactical capital-ship glyphs take inspiration from the Venator, Lucrehulk, MC80, Imperial-class, MC85 and Resurgent classes. The same faction glyph follows the fleet through the map, fleet list, enemy intelligence and animated movement. No official artwork or external image assets are used. Rules, save schema and development roadmap remain unchanged.
