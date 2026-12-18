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

## V0.3 TEST — Military supply depot and battle orders

- Supply tab: three inventory slots per faction, initially empty; duplicate purchases allowed. Purchases require credits, a compatible enabled conquest mode and the buyer's command turn. Inventory and purchases are saved automatically. All 12 catalog entries are listed when relevant; Tactical Support is deferred until Onslaught operations (V0.4). Incompatible items are explained but cannot be bought.
- Prices use the approved catalog. Bonus-specific territorial discounts now work for player and AI (Felucia, Kashyyyk, Kamino, Endor, Bespin, Ajan Kloss, Starkiller Base, Unknown Regions, Tatooine); additive discounts capped at 30%. Remaining specialties are still part of V0.4. Disabling specialties disables those discounts.
- Each compatible engagement has a pre-battle bonus selection. Opponent commits privately at queue time. Locking orders consumes one selected item per participating faction, reveals selections and generates final menu settings. Incompatible inventory is retained. Competing effects on a shared menu setting cancel where equal and opposite. In staged invasions, the orbital battle and ground battle are distinct. No compatible console mode means simulation only, without bonus consumption.
- Battle mode preference: Hybrid (prefer native compatible Missions; alternate available Supremacy/Team Battle), Classic (prefer native Supremacy), Tactical (prefer Missions and same-era Missions substitution). All preferences prioritize native compatible maps before same-era alternatives. Onslaught is not yet a territory battle.
- AI buys at most one affordable, useful bonus per turn with a 300 CR reserve. Existing fleet/economy mechanics remain; advanced strategy is later. Simulated combat uses the pre-existing base odds plus or minus a draft 8 percentage points for an applicable committed bonus per side. This is only an app-side rule, not a claim about Battlefront combat balance.
- Existing local saves and already-pending battles migrate in place; prior pending settings are preserved without a new bonus commitment, while new pending orders persist their selections, consumption and final settings.
- The approved catalog approximates original bonus concepts using the settings provided by the user; shared Arcade controls (especially AI Health and Ability Recharge), mission faction behavior, Starfighter Play As terminology and real gameplay balance still need console verification. Enemy-only effects with no supported independent setting are not offered. A hero restriction is an honor rule where the console cannot enforce it.
- Run `node test.js`, `node test-v03.js`, and `node test-ui-v03.js` for regression tests, exhaustive modifier/transaction tests, and a Node markup/interaction harness. The latter does not replace live browser or iPhone testing. Do not clear browser storage when upgrading; export saves first.
