# Galactic Conquest V0.5 — TEST command interface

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

Use New campaign, select era/faction, then select your fleet and a highlighted destination. Build fleets at friendly unoccupied territories. End turn to trigger enemy AI; when a battle appears, play it on your console and report victory/defeat, or simulate. Confirm any result before proceeding. All seven modes are individually toggleable. Onslaught modes are used for special operations, not territorial captures. V0.4 implements military bonuses, all specialties, operations, HQ rebuilding and provisional boarding. Missions Attack/Defend faction behavior and STB unit labels still need PlayStation testing; V0.5 adds strategic AI, detailed campaign statistics and save management; undo and final release polish remain subsequent work. Live iPhone/PlayStation and hosted service-worker verification are required.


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

## V0.4 TEST — Strategic depth
Approved rules: one special operation per faction every five rounds (first at round 5), expiry after three rounds (round 5–7 inclusive), no fleet loss or reward on failure, HQ rebuild costs 1,000 CR only after HQ loss, boarding is optional and defaults off, successful boarding defense saves the threatened ship and retreats it.

- All 22 planetary specialties: existing 13 benefits preserved, remaining nine implemented. Disabled/unusable specialty effects grant +50 base territorial income while controlled; no benefits when specialties disabled. Battle-reward specialties use the selected economy, including the turn-based no-battle-reward rule. Ryloth pays only for combat capture while controlling Ryloth; Jakku excludes last-fleet replacement. Scarif reveals opponent inventory, not the committed selection. Yavin 4 reveals the AI's actual current one-step forecast, which can change after fleet construction or other actions.
- Operations: use a compatible enabled Onslaught mode at a controlled location with a stationed fleet. Issued each fifth round at each side's command start; closest eligible sites prioritized, ground/space alternated when equally reachable, types rotated per mode. If no native eligible controlled location exists, no mission is issued. Operation consumes one movement, never captures a territory, and gives one reward on success; the AI simulates its operations. Difficulty profiles use 25/50/75 eliminations, 3:00/2:00/1:30 start, 5/3/3 sec elimination bonus, and Off/Off/On last stand. Tactical Support available if its modifier actually changes the applicable settings (Rookie already has five seconds). No opposing bonus in a solo operation.
- Eight operation rewards: Supply Depot Raid 400 CR; Vehicle/Starfighter Sabotage grants Sabotage; Intelligence Raid forecasts movement; Elite Forces/Ace Squadron random compatible bonus; Convoy Interception steals up to 400 CR or the available balance; Reconnaissance reveals inventory. Full or unusable bonus rewards convert to half base price (150 CR fallback if no compatible random reward exists). Takodana boosts credit rewards including conversions by 25%; any extra convoy bonus comes from the specialty and not from a negative opponent balance. Intelligence lasts through the following round. Simulation draft success chances are 80/60/45% plus the same applicable V0.3 bonus modifier. Operation outcomes are counted separately and do not collect normal battle income.
- HQ capture immediately removes the active HQ and its +200 base income; HQ victory ends the campaign immediately. Otherwise, select a controlled territory and pay 1,000 CR to rebuild without consuming movement. AI rebuilds under the same rules. Recapturing a lost HQ site does not restore it for free.
- Optional boarding follows an eligible fleet-vs-fleet space battle before any planetary invasion. Both ships remain pending until the boarding stage determines their fate. Winner boards threatened ship; failed boarding retreats the surviving threatened ship to an empty adjacent friendly territory or junction (original departure prioritized for attacker). If no legal retreat, compatible capital map, enabled mission mode, or space briefing exists, standard fleet resolution applies. The four supplied capital ship interiors are provisional Attack/Defend faction mappings: verify console compatibility before committing the boarding bonus. A pre-commit fallback button skips unsupported boarding without consuming another bonus or awarding a boarding reward. No Civil War interiors. Separate mission-stage bonus and 300/100 CR rewards; same invasion rules resume after boarding.
- Legacy saves keep prior pending battle orders. Existing campaigns default to operations enabled when compatible modes are enabled and boarding off. No retroactive operations spawned; next fifth-round issuance applies. Existing local storage key unchanged. No fleet names or PIN rules changed.
- Test commands: `node test.js`, `node test-v03.js`, `node test-v04.js`, `node test-ui-v03.js`, `node test-ui-v04.js`. Markup harness is not a live browser rendering test. Use the TEST branch and export campaigns before upgrading. V0.5 remains advanced AI and balancing; V1.0 remains polish and release.

## V0.5 TEST — Campaign intelligence, strategic AI & save reliability

Install on the existing TEST branch: export important saves first, extract the update ZIP, upload its files at the repository root, commit to TEST, and wait for Pages to deploy. Open the existing hosted page; verify the permanent TEST · V0.5 indicator. The ZIP includes all static app files and tests. It does not contain personal campaign saves.

### Strategic AI
- Rookie uses simple immediate opportunities and greater decision variation; Normal scores legal immediate captures, battles and progress toward targets; Veteran evaluates opportunities up to three hyperspace jumps ahead and guards threatened HQs; Expert additionally anticipates nearby counterattacks, prioritizes high-value threats and can hold an exposed HQ. These are heuristic planning levels, not perfect adversarial search.
- Balanced, Aggressive, Defensive, Expansionist and Tactician weight different goals. Random selects one personality on campaign creation and keeps it for the campaign. Its identity stays concealed until the campaign finishes.
- AI chooses legal construction sites and rebuilds HQ under the approved 1,000 CR rule. It maintains a 300 CR purchase/construction reserve where applicable; Veteran/Expert choose fleet targets based on territory and strategic needs. Tactician values compatible battle bonuses and timed operations. AI uses the same ownership, movement, credit, bonus and operation restrictions as the player.
- Forecast remains based on the current board and can change after actions/construction. Simulation outcomes use saved RNG state; console results remain manually reported. Operation chance, enemy neutral simulation chance and bonus odds adjustments retain V0.4/V0.3 values. No secret enemy inventory is exposed through campaign statistics. AI-vs-AI is test-only, not a gameplay mode.
- Existing approved combat, economy, invasion, specialty, operation, HQ and boarding rules are unchanged.

### Intelligence and saving
- Friendly economy and military totals (credits received, credits paid/lost, fleet construction and replacement, fleet losses and enemy fleet destructions, captures, bonus purchases/activations, HQ rebuilding); chronological battle and operation history with result, mode, location, console/simulated marker and revealed bonuses; round-by-round friendly treasury/fleet and both sides' visible territorial history. Completed saves can be reviewed. A capture total counts capture events, including recaptures; lost fleet excludes successful boarding retreat. Enemy inventory and treasury remain restricted during a campaign.
- On the campaign list use Manage campaign to rename, duplicate, export, archive, restore, change/set PIN or delete. A duplicate copies current state, including pending commitments and PIN; it becomes an independent slot. Archive is reversible; delete is permanent after confirmation. All manage actions use existing PIN protection; the PIN is only local protection from accidental access, not server-side authentication.
- Existing local storage key and v1 JSON envelope retained with schemaVersion 2; RNG and analytics migrate automatically. Legacy detailed statistics begin at the migration round, earlier manual win/loss/simulation totals and campaign log remain. Valid original saves and committed battles are preserved; malformed/future schema imports are rejected. Old versions may ignore new fields, so back up before updating or downgrading. Undo of unconfirmed strategy actions is not yet implemented.
- Save and reload all pending battle stages, including operation and boarding. Imports create a new slot and never overwrite another campaign.

### Automated tests
Run from project root:
```sh
node test.js
node test-v03.js
node test-v04.js
node test-v05.js
node test-ui-v03.js
node test-ui-v04.js
node test-ui-v05.js
```
The final V0.5 run included 96 deterministic AI-vs-AI campaigns covering four scopes, four strategic levels, six personality settings and both factions; 3,903 resolved engagements, 51 friendly wins / 45 enemy wins under the 20-round limit. These figures are regression smoke-test outcomes, not proof that difficulty win rates are calibrated. All seven test commands passed. UI tests verify generated markup and interactions in a Node VM. Live iPhone Safari, real console and GitHub Pages service worker testing remains necessary.

### V0.5 acceptance checklist
Report PASSED / FAILED / NOT TESTED:
- Existing V0.4 campaign loads; earlier logs, credits, fleets, HQ, bonuses and pending battle remain intact.
- New campaign setup shows Rookie → Normal → Veteran → Expert and all six personality options.
- Strategic difficulty/personality settings persist; Random remains stable across reopening and is hidden during play.
- Enemy continues to move, build, defend, buy/use bonuses, launch operations; forecasts update where intelligence is available.
- Enemy attacks still require a reported console outcome when a playable mode is available.
- Intelligence shows friendly campaign stats; verify after purchase, build, victory/defeat and operation.
- Battle history records each resolved battle or operation, including staged space/ground/boarding and bonus details.
- Territory and treasury history updates after turn progression; old campaigns explain partial detailed statistics.
- Campaign name can be changed; duplicate loads independently with correct state/PIN; archive hides it, restore returns it; deletion asks for confirmation.
- Export/import creates a separate valid campaign; invalid JSON and unsupported schema are rejected without touching existing saves.
- A pending committed bonus and saved battle survive closing/reopening without double consumption.
- PIN authorization remains numeric and protects management; TEST · V0.5 persists; all four bottom navigation tabs and existing map functions still work.

Single player only. Multiplayer and Legacy are post-V1 projects; no roadmap change.
