# Galactic Conquest Companion — Master Game Design Specification
Version: 0.1 design baseline | 2026-12-15

## 1. Product and scope
Unofficial, mobile-first, single-player strategic companion for the unmodified PlayStation edition of Star Wars Battlefront II (2017). The app manages the galaxy; the player manually configures and plays battles on the console and enters their result. No telemetry, mods, online matchmaking, accounts or multiplayer. Offline-capable PWA hosted via HTTPS (e.g. GitHub Pages); local multiple saves and import/export. Original interface/artwork; do not assume permission to reuse third-party Star Wars assets. Visual direction: dark holographic command center, portrait-first layout, blue friendly, red enemy, gray neutral, gold resources/selection. Use zoomable interactive SVG. Maintain separate test/live releases when deployed.

Status terminology: **approved** = agreed design; **draft** = initial balancing/design value to test; **pending** = unresolved implementation or verification. `data.js` is the structured compatibility and proposed map baseline, and `engine.js` is an initial implementation, not full fulfillment of this spec. The user's PlayStation menu observations are the compatibility authority; no PC-only values should be generated. Settings/locations below transcribe the conversation; no live gameplay verification performed.

## 2. Campaign configuration (approved)
- Era: Clone Wars (Republic / Separatists, 6 territories), Galactic Civil War (Rebels / Empire, 9), Age of Resistance (Resistance / First Order, 7), Galactic Domination (22); choose faction. Full galaxy converts combat factions by light/dark alignment in each local era without changing campaign allegiance. Custom subset support planned.
- Individually toggle all seven combat modes: Supremacy, Missions Attack, Missions Defend, Team Battle, Onslaught, Starfighter Team Battle, Starfighter Onslaught. Disabled modes must never be generated. Presets: all, classic, ground only. At least one enabled. Validate campaign playability. Unavailable location policy: substitute same-era same-combat-type battlefield (default); alternatively exclude/reconnect or simulate. Simulate if no valid substitute exists. Optional mid-campaign changes only with no pending battle and valid campaign.
- Starting scenario: Classic (default), Randomized (economically balanced), Galactic Expansion (HQs only, other territories neutral), Against All Odds (player HQ only, AI owns remainder).
- Battle mode preference: Hybrid default (invasion/defense Missions where compatible, Supremacy or Team Battle otherwise; variety planned), Classic prefers Supremacy, Tactical prefers Missions. Onslaught modes are special operations, not standard conquest by default.
- Invasion: Staged default; Classic; Separate Turns. Neutral capture: Local Resistance default (Rookie); Unopposed; Fortified (standard difficulty). Economy: Hybrid default, Classic, Turn-based. Specialties and special operations independently toggle, default enabled. Optional capital ship boarding where supported. Combat difficulty Rookie/Normal/Expert, separate strategic difficulty Rookie/Normal/Veteran/Expert (Normal default). Commander personality Balanced (default), Aggressive, Defensive, Expansionist, Tactician, or Random. Victory Total Conquest (default), Galactic Majority (75%), Headquarters Conquest, Turn Limit.

## 3. Galaxy and route network
Approved hybrid geography: lore-based planet positions, custom bidirectional hyperspace lanes. Proposed coordinates are approximate and need verification against official Standard Galactic Grid (https://www.starwars.com/star-wars-galaxy-map); layout adjusted for readability. Death Star II adjacent to Endor; Starkiller Base represents Ilum; Unknown Regions custom sector. Capital ships not permanent map nodes. 18 ground-capable territories + 4 space-only (Ryloth, Fondor, D’Qar, Unknown Regions); Endor and Kamino support both. 8 permanent neutral junctions: no income, no construction, no capture; fleets can occupy and fight there. Visual lane crossings are not intersections. All edges cost one move. See `data.js` for coordinates, exact adjacency lists and map entries. Each era graph remains connected independently.

| Scope | Territory | Junctions | Edges |
|---|---:|---:|---:|
| CW | 6 | 2 | 10 |
| GCW | 9 | 4 | 16 |
| AR | 7 | 2 | 11 |
| All | 22 | 8 | 46 |

CW routes: Felucia–Kashyyyk–Eastern Junction–Felucia; Eastern Junction–Kamino–Southern Junction–Eastern Junction; Southern Junction–Naboo–Ryloth–Geonosis–Southern Junction.
GCW: Yavin 4–Northern Junction–Kessel–Rim Junction–Core Junction–Northern Junction; Core Junction–Fondor–Western Junction–Endor–Death Star II–Hoth–Bespin–Western Junction; Hoth–Rim Junction–Tatooine–Scarif–Rim Junction.
AR: Starkiller Base–Unknown Regions–Jakku–Frontier Junction–Starkiller Base; Frontier Junction–Ajan Kloss; Jakku–Takodana–Resistance Junction–Jakku; Resistance Junction–Crait–D’Qar–Resistance Junction.
Cross-era: Felucia–Yavin 4; Kashyyyk–Kessel; Kamino–Scarif; Geonosis–Tatooine; Naboo–D’Qar; Fondor–Jakku; Endor–Takodana; Yavin 4–Ajan Kloss; Hoth–Crait.

Classic starts (★ HQ; one active HQ each in full galaxy, according to selected faction era):
| Era | Light side | Dark side | Neutral | Income light/dark before HQ and multipliers, specialties on |
|---|---|---|---|---|
| CW | Kamino★, Kashyyyk, Felucia | Geonosis★, Naboo, Ryloth | None | 450/525 |
| GCW | Yavin 4★, Hoth, Kessel, Tatooine | Death Star II★, Endor, Bespin, Scarif | Fondor | 650/600 |
| AR | Ajan Kloss★, D’Qar, Crait | Starkiller Base★, Jakku, Unknown Regions | Takodana | 400/400 |
| Full | 10 locations | 10 locations | 2 | 1500/1525 |
Full galaxy income with specialties 3325 CR, including neutral sites. Base income excluding specialties = 3150 CR. HQ adds 200. Numbers derived from territory table, not a gameplay balance guarantee. HQ capture removes benefit; HQ can be replaced for cost (price pending); HQ conquest ends campaign instead.

## 4. Core strategic loop
Start one fleet, 1000 CR, zero bonuses. Collect income if applicable; construct fleet(s) and purchase bonuses; move one fleet along one edge or hold / perform operation / launch pending ground invasion; fight if necessary; manually resolve; AI gets same turn structure. Round = player and AI turns. Fleet cost = active fleet count × 1000 CR less applicable discounts; first/free replacement free. Build only on owned, unoccupied territory; no stacking of same-side fleets; no maintenance, fuel, persistent damage, upgrades or repairs. Defeated participating fleet destroyed; last fleet gets free replacement at available friendly territory if campaign continues. No artificial fleet cap. Move onto friendly/empty junction normally; enemy territory triggers ground battle or space battle for space-only territory; opposing fleet at same node triggers space battle first. Neutral capture according to rules. Neutral territories have no turns, fleets, bonuses.

Invasion with orbital defender: Classic captures planet on space victory; Staged follows with ground battle same turn; Separate Turns leaves an orbiting fleet which may invade on a later turn at movement cost. Space-only sectors captured by winning space combat. Space defeat destroys attacking fleet; ground invasion defeat destroys attacker; successful defense retains territory; failed defense loses territory. Staged loss in second phase means both participating fleets have been destroyed and defender retains planet. Optional boarding: after fleet engagement, attack or defend threatened capital ship, winner determines threatened fleet survival. Exact sequencing with Staged, bonus consumption on boarding, retreats, and no available free replacement site remain pending. Each battle stage permits its own bonus.

## 5. Economy (initial values)
| Rule | Classic | Turn-based | Hybrid |
|---|---|---|---|
| Territorial income after battle | 100% | None | None |
| Territorial income per faction turn | None | 100% | 50% |
| Battle rewards | Yes | No | Yes |
Planetary win/loss 500/200; fleet 300/100; boarding 300/100; neutral combat 200/0; special operation specific. Draft: classic pay both factions after each resolved battle; round half-credit amounts down if needed. Passive credit starts at each faction's turn including first (prototype decision; review). Neutral and unopposed capture does not award a battle reward. No upkeep. Same economic rules apply to AI. Territorial value tiers 100/150/200 CR; HQ +200.

## 6. All territory specialties (initial balancing values)
| Territory | Base CR | Specialty | Effect |
|---|---:|---|---|
| Kamino | 200 | Cloning Facilities | Garrison 25% discount |
| Geonosis | 200 | Droid Factories | Fleet construction 15% discount |
| Naboo | 150 | Royal Treasury | +75 territorial income |
| Kashyyyk | 150 | Wookiee Warriors | Elite Reinforcements 25% discount |
| Felucia | 100 | Medical Resources | Combat Shielding 25% discount |
| Ryloth | 100 | Liberation Forces | +150 CR neutral capture via combat |
| Bespin | 150 | Tibanna Gas | Supplies / Enhanced Blasters 20% discount |
| Death Star II | 200 | Military Superstation | +100 CR planetary wins |
| Endor | 100 | Ambush Tactics | Sabotage 25% discount |
| Fondor | 200 | Imperial Shipyards | Fleet construction 20% discount |
| Hoth | 150 | Echo Base | +100 CR successful planetary defenses |
| Kessel | 150 | Spice Mines | +100 territorial income |
| Scarif | 150 | Imperial Archives | Reveal opposing bonus inventory |
| Tatooine | 100 | Black Market | All bonuses 10% discount |
| Yavin 4 | 150 | Intelligence Network | Reveal intended next enemy move (may replan) |
| Ajan Kloss | 150 | Jedi Training Grounds | Leader 25% discount |
| Crait | 100 | Fortified Bunkers | +150 CR defense of Crait |
| D’Qar | 150 | Starfighter Command | +100 CR fleet wins |
| Jakku | 100 | Salvage Operations | +200 CR qualifying fleet loss (free replacement loophole excluded; precise condition pending) |
| Starkiller Base | 200 | Military Command | Communications Jammer 25% discount |
| Takodana | 100 | Smuggler Network | Operation credit reward +25% |
| Unknown Regions | 100 | Uncharted Resources | Energy Boost 25% discount |
Specialty follows ownership, no garrison required. Combined fleet discount cap 25%, bonus discount cap 30%; no zero paid price. If disabled rules make a specialty unusable, use +50 territorial income instead; if all specialties disabled, no benefits. Prototype currently only implements direct Naboo/Kessel income and Geonosis/Fondor discounts, not other specialty effects or fallback.

## 7. Battlefront II compatibility database (PlayStation)
Source: user's menu lists and corrected faction observations. All settings values are discrete; never interpolate values not listed. Mode abbreviations SUP, ATT, DEF, TB, ON, STB, SON.

- Difficulty = Rookie, Normal, Expert. Battle Points = Slow, Default, Fast. Round Length = Short, Medium, Long. AI Count 0–14, Hero Count 0–4, Reinforcement Count 0–20, Vehicle Count 0–2 (integers). Enemy Vehicles On/Off.
- Ticket/elimination count = 10,25,50,75,100,125,150,200,250,300,500,999. Player team size = 0,2,4,8,10; enemy size = 2,4,8,10. Ground Play As = Default, Heroes Only, Troopers Only, Free For All. Space Play As = Default, Hero Ships Only, Starfighters Only, Free For All (STB label to verify; user previously reported ground terminology, SON verified). Ability Recharge = No Abilities, Slow, Default, Fast. Player Health = Default, Half, One Hit, Double. AI/Enemy Health = Default, Weak, One Hit, Tough. Classes = Any, Assault/Heavy Only, Officer/Specialist Only, Assault Only, Heavy Only. Minimap = Radar, Precise, Off.
- Start Time = 0:03,0:10,0:20,0:40,1:00,1:30,2:00,3:00,4:00,5:00,10:00; Elimination Bonus = 1,3,5 seconds; Last Stand On/Off; ground Onslaught Intensity = Low, Medium, High.

| Mode | Settings (besides location and playable faction) |
|---|---|
| SUP | AI Difficulty, Round Length, Battle Points, Friendly/Enemy AI Count, Hero Count, Reinforcement Count, Vehicle Count |
| ATT, DEF | AI Difficulty, Battle Points, Friendly Hero Count, Friendly Reinforcement Count, Enemy Vehicles |
| TB | Troops Available, Player/Enemy Team Size, Play As, AI Difficulty, Ability Recharge, Player Health, AI Health, AI Class, Minimap |
| ON | Start Time, Eliminations Required, Play As, Enemy Difficulty, Onslaught Intensity, Elimination Bonus, Last Stand, Ability Recharge, Player Health, Enemy Health, AI Class, Minimap |
| STB | Starfighters Available, Player/Enemy Team Size, Play As, AI Difficulty, Ability Recharge |
| SON | Start Time, Eliminations Required, Play As, Enemy Difficulty, Elimination Bonus, Last Stand, Ability Recharge |

Map lists, each paired with both factions of its era unless otherwise specified:
| Era | SUP | TB and ON | STB and SON |
|---|---|---|---|
| CW | Geonosis, Naboo, Kamino, Kashyyyk, Felucia | Naboo Palace Hangar, Geonosis, Kashyyyk, Kamino, Naboo Throne Room | Ryloth, Kamino |
| GCW | Death Star II, Yavin 4, Tatooine, Scarif, Hoth | Kessel, Tatooine Mos Eisley, Endor, Hoth, Death Star II, Yavin 4, Bespin, Tatooine Jabba’s Palace | Endor, Fondor |
| AR | Ajan Kloss, Takodana, Jakku | Jakku, Starkiller Base, Takodana, Crait | D’Qar, Unknown Regions |

Missions maps, reported playable faction (ATT/DEF reversal unresolved; do not assume both support the same faction without test):
| Faction | Reported locations |
|---|---|
| Republic | Naboo, Kamino, Kashyyyk, Republic Attack Cruiser |
| Separatists | Geonosis, Felucia, Separatist Dreadnought |
| Rebels | Kessel, Tatooine Mos Eisley, Hoth, Yavin 4 |
| Empire | Tatooine Jabba’s Palace, Endor, Death Star II, Scarif |
| Resistance | Jakku, Takodana, Ajan Kloss, MC85 Star Cruiser |
| First Order | Starkiller Base, Resurgent-Class Star Destroyer |
Capital ship interiors are excluded from planetary maps. No Civil War equivalent in supplied list. Same-era space proxy if encounter location lacks space map. Prefer native battlefield, then representative same-era map, then simulation. Distinguish strategic faction from playable faction. Mission faction restriction must be checked; draft build labels this uncertainty.

Baseline settings: SUP Medium, Normal, Default battle points, 10 friendly/enemy AI, 0 friendly/enemy hero, 4 friendly/enemy reinforcement, 1 friendly/enemy vehicle. Missions Normal, Default points, 0 friendly heroes, 4 friendly reinforcements, enemy vehicles On. TB 100 troops, 8/8 teams, Troopers Only, Normal, Default ability/health, Any AI class, Radar. STB 100 starfighters, 8/8, Starfighters Only, Normal, Default recharge. ON/SON 2:00, 50 eliminations, 3 sec, Last Stand Off, Normal, default recharge, normal health/class/radar for ON, High intensity, standard units only. These are draft balancing choices, not game factory defaults. Player hero restriction honor system if necessary; verify actual Play As/AI settings. No unsupported settings.

## 8. Military bonuses (approved catalog, draft balance)
3 slots, duplicates allowed, optional, 1 per faction per battle, hidden enemy selection until both commit; consume at battle start. Skip incompatible/no-effect bonuses; filter store by enabled modes. Separate bonuses for each staged battle. Apply relative to baseline using valid discrete settings, counteract competing changes; no arithmetic that yields invalid menu values. Same costs/discounts for AI. Player hero availability restricted by Leader where feasible. A bonus may not have an effect on both sides in all modes.
| Bonus | CR | SUP | ATT/DEF | TB | ON | STB | SON |
|---|---:|---|---|---|---|---|---|
| Energy Boost | 200 | — | — | recharge Fast | same | same | same |
| Garrison | 200 | friendly AI 10→14 | — | team 8→10 | — | team 8→10 | — |
| Supplies | 300 | points Fast | points Fast | — | — | — | — |
| Advanced Recon | 300 | — | — | Precise radar | same | — | — |
| Tactical Support | 300 | — | — | — | bonus time 3→5s | — | same |
| Elite Reinforcements | 400 | friendly reinf. 4→8 | same | — | — | — | — |
| Armored Division | 500 | friendly vehicles 1→2 | — | — | — | — | — |
| Combat Shielding | 600 | — | — | player Double health | same | — | — |
| Enhanced Blasters | 600 | — | — | AI Weak (test) | enemy Weak | — | — |
| Sabotage | 600 | enemy vehicles 1→0 | vehicles Off | enemy team 8→4 | intensity High→Medium | enemy team 8→4 | — |
| Communications Jammer | 700 | difficulty one step lower | same | same | same | same | same |
| Leader | 800 | friendly hero 0→1 | same | Free For All | same | Free For All | same |
Enemy counterparts: recharge Slow; enemy team increase; points Slow; radar Off; time bonus reduce; enemy reinforcement increase; enemy vehicle increase; enemy health Tough where valid; player health Half; friendly resource reduction; difficulty one step higher; enemy hero count +1 if available. Counteracting modifiers restore baseline where both opposite, e.g. Supplies/Supplies, Energy/Energy, Jammer/Jammer, Shielding/Enhanced Blasters, Armor/Sabotage, Recon/Recon. Test team AI health/classes scope, tickets shared vs independent, actual hero restrictions; don't offer effects if unavailable. Retired original bonuses Bacta Tanks and Auto-Turrets due to unsupported effects; original Enhanced Blasters and Combat Shielding approximated via health.

## 9. Special operations (approved direction; tuning pending)
Optional, enabled by default if modes enabled. Periodic operation at eligible location; fleet present; consumes movement; fail no reward but fleet survives; expire, grant once, no direct territory capture; AI simulates its attempts. Ground ON: supply depot raid (credits), vehicle sabotage (free Sabotage), intelligence raid (enemy plans), elite forces (random bonus). Space SON: convoy interception (steal credits), starfighter sabotage (free Sabotage), reconnaissance (enemy bonuses), ace squadron (random bonus). Actual objectives are Onslaught elimination challenges; strategic consequences handled by app, not game. Initial easy/standard/hard tuning: time 3:00/2:00/1:30; 25/50/75 kills; Rookie/Normal/Expert; bonus 5/3/3 sec; last stand Off/Off/On; ground intensity Medium/High/High. Spawn rate, expiration, exact rewards and AI simulations pending.

## 10. AI and victory
Same credits, construction, moves, bonus restrictions, specialty benefits. Balanced considers all; Aggressive attacks fleets/territory; Defensive guards HQ and chokepoints; Expansionist pursues territory/economy; Tactician plans bonus/operations. Random chooses personality. Strategic Rookie simple errors; Normal immediate evaluation; Veteran several-turn planning; Expert anticipates threats. Weighted legal action scoring using path distances, value, threat, defense, expansion, resource management. AI-vs-AI internal test mode only. AI neutral battles and operations simulated with challenge/bonus effects, not automatic wins. Player fights enemy attacks or interceptions. Enemy turns shown via map movement and log, speed/skip option planned. No cheating.
Total Conquest: control every conquerable location; 75% Galactic Majority (round up); HQ conquest immediate if active enemy HQ captured; Turn Limit most territories, then territorial income, then credits; tie draw. Edge cases such as eliminated side while neutral territory remains pending explicit handling; prototype lets surviving side finish capture.

## 11. Saves, UI and statistics
Multiple local saves, autosave each action and pending battle; export/import versioned JSON; rename/duplicate/archive/delete; undo unconfirmed strategic actions only (not confirmed battles); retain completed history. Data: round, phase, faction, credits, ownership, fleets, HQ, bonuses, settings, current battle, RNG/state and event log; future stats battle history by mode/location/outcome/bonus, territory and treasury history, fleets lost/destroyed, credits earned, bonuses, victory. Tabs Galaxy/Fleets/Armory/Battles/Intelligence; responsive map, selectable fleet and node, routes highlighting, visual ownership and strategic specialty panel; command actions reachable on phone. Setup collapsible categories and defaults. No external copyrighted assets embedded.

## 12. Implementation roadmap and known limitations
V0.1 prototype: structured compatibility data, four connected map graphs, ownership/scenarios, classic fleets, turns and basic AI, invasion rules, neutral rules, basic economy, draft battle briefing, manually reported results, basic stats, autosave/export/import. No deployment yet. Not production-ready. User has approved the broad designs; values above are initial balancing, not final verified game behavior. V0.2: verify geography and exact menu/faction behavior, mobile map polish, route and starting balance tests, improve AI decision difficulty and validation, full rule configuration; V0.3: complete battle generation, bonus store and modifiers/counteracts; V0.4: specialties, HQ relocation, operations and boarding; V0.5: richer AI, campaign simulation tests, stats and robust save schema; V1.0: polished offline PWA and real-device testing. Order may change.
Current prototype intentionally omits purchasing/applying bonuses, special operations, capital ship boarding, HQ relocation, full specialties, separate combat preference presets, custom location subsets, mode changes in ongoing games, full AI personalities/levels, animations, undo, archive/rename/duplicate, full stats. Onslaught toggles are recorded but operations aren't generated. Random ownership is basic not economically optimized. AI is an initial one-step path scoring implementation; not full planning. Map uses approximate prior coordinates. Mission faction labels require Attack/Defend verification; STB unit label to verify. No console integration. Browser storage can be cleared; export regularly. Hosted HTTPS required for PWA service worker; standalone HTML for local preview only.

## V0.3 implementation record (TEST)
The approved military bonus catalog and three shared faction inventory slots are now implemented, including one commitment per side per engagement, selected before console setup and consumed immediately. Applicable effects are bounded to the menu's discrete options. For the same opposing slider, equal and opposite changes restore the baseline; unsupported independent enemy effects are not invented. The Tactical Support bonus is recorded in the complete catalog but cannot be purchased until special operations are enabled in a future version. Bonus-related owned-territory discounts are implemented as part of the depot, capped at 30%; other specialties, fallback income, HQ relocation, operations and boarding retain their V0.4 placement. AI purchase priority is deliberately simple (one affordable compatible bonus per command turn, 300 CR reserve); advanced AI is V0.5. Simulations use a provisional 8-percentage-point odds adjustment per participating side with a committed bonus, rather than claiming calibrated gameplay effects. Hybrid/Classic/Tactical combat preference is now available for new campaigns, with native compatible maps before substitutes. Pre-V0.3 pending battles keep their saved settings and resolve normally. Existing save version and local storage key remain the same. No multiplayer or Legacy work is part of this milestone.

## V0.4 approved rules and implementation record (TEST)
User approved all existing specialty benefits, operations at five-round intervals per faction, no fleet loss on failed operation, 1,000 CR replacement HQ only after losing the old HQ, optional boarding default off, and surviving defeated fleets retreat when boarding is repelled. Operations expire three rounds after issue, first issue round 5; a native compatible map at a controlled location is required. Ground/space and type selection rotate and prioritize accessible sites. No extra navigation tab; map operation markers/cards, fleet operation actions, lost-HQ rebuild controls, Intelligence forecast/inventory/specialties, setup toggles and battle-stage briefings are implemented. Eight operation rewards, Takodana multiplier, and full-inventory half-base-value conversion are implemented. No-compatible-mode reward also converts; fallback random value 150 CR. Intelligence lasts through the next round. AI operations/boarded fleets obey the same economy, inventory, location and movement rules. Draft operation simulation odds are 80% Rookie, 60% Normal, 45% Expert plus applicable bonus effect. AI uses deterministic one-step scoring for Yavin 4 forecasts; build and territory changes may cause replans. Captured HQ becomes inactive even if its former location is reclaimed; relocation required. HQ conquest ends on active HQ capture. Boarding is queued only after a compatible space encounter with both fleets present, an enabled mission mode and a legal adjacent retreat destination. Supplied CW/AR ship maps are provisional: verify console faction/mode before committing; pre-commit skip yields standard fleet fate without another reward or bonus. No GCW capital interior is generated. All saved battle stages and selections persist, old saves migrate with boarding off and operations enabled when compatible. No change to remaining V1 roadmap.

## V0.5 implementation record (TEST)
Four distinct heuristic strategic levels and five commander personalities plus persisted random selection. Normal uses immediate board scoring; Veteran evaluates up to three-hop opportunities and HQ protection; Expert incorporates next-move threats and exposed HQ defense. Dynamic fleet targets and ranked build/relocation sites are constrained by the same costs, movement, inventory and specialty rules. Tactician favors operations and useful battle bonuses. No hidden player bonus selection or extra resources. Existing battle simulation probabilities and V0.4 gameplay rules preserved; persisted RNG for reproducible simulated outcomes and random scenario/reward choices. Yavin forecast uses current deterministic scoring and may change after strategic actions. AI-vs-AI is internal testing only.
Schema v2 fields within the backward-compatible v1 envelope track per-faction action counters, individual engagements (including simulated and operations), active round snapshots, and RNG. Old saves migrate with partial-history notice; prior counters, log, ownership and committed battle state are retained. Intelligence displays friendly military/economy totals, battle/operation history, territory/treasury trends; no restricted enemy stock is revealed. Campaign manager supports rename, duplicate, archive/restore, export, import with structural validation and PIN-protected deletion. Archive is reversible. No undo yet, as strategic actions commit immediately; V1 polish and real-device/console/PWA testing remain. No multiplayer or Legacy until after V1.

## V1.0-RC1 release candidate record
V0.5 provisionally accepted; preserve existing single-player strategy, modes, costs, rewards, and console mechanics. Polish main menu, guide, result and command confirmations. Only peaceful friendly-territory/waypoint movement is undoable in current session before any other action; confirmed battle/capture/purchase/turn remains irreversible. Offer explicit surrender only if player has no owned territory or fleet; no change to automatic victory conditions. Keep long histories, page their display. Existing TEST key and save schema retained; previous local list snapshot and explicit recovery, concurrent-tab write protection, validation and write failure warnings. Distinct future LIVE key and deployment scope; no public LIVE promotion until acceptance. All runtime assets are local and cached together in a scope-specific release cache with explicit update activation. Automated matrix passed; real device/console and actual hosted cache checks remain. Major releases formally defined: V1.0 single-player, V2.0 multiplayer, V3.0 Legacy; minor updates as needed.

## V1.0 LIVE release record
RC1 accepted by user; no changes to strategic gameplay. Publish from main root as LIVE with independent local save key and cache version, and retain the TEST baseline at /test/ with the original save key and scope-specific worker. Keep TEST source branch unchanged. Users may export and import campaigns intentionally between channels. V2.0 multiplayer and V3.0 Legacy remain separate future major releases.
