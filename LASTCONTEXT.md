# Last context

**Date:** 2026-12-01 (Argentina)

## Work done (branch `fix/deck-duplicates-pod-pickup`, on top of PR #81)

- Deck (`demoScenes.ts` `DECK_ORDER`): dropped the takes that repeat another one: `F1` (its unique chips moved into `K1`), `O1` (map; `S2` caption names the A* route), `R1` (rescue summary), `L0` (pod decision, already in `G1` and `L1`), `M1`-`M3` (shown together in `ML1`). The scenes stay selectable one by one. Play all is now about 9 min 47 s.
- `H1` vitals continue from `S3` (76 %) and end near the `L1` start (41 %).
- `L1` (46 s): SALERNO (`crew-2`) runs to the pod landing point, picks the pod up, carries it down the pit ramp and sets it beside the casualty, who is connected to it (`world/podPickup.ts`, schedule in `POD_PICKUP`). The landed pod gets a ground ring and a `LIFE-SUPPORT POD` tag; `PodBallistics.hold` and `rest` place it. Takes from scenario 118 s to 240 s show the delivered pod in the pit. `crew.place` accepts `run`.
- Rescue towing filmed once, side-on: `S5` and `S6` follow the robot perpendicular to the pit ramp (`rescueSideOffset`), `T2` keeps only the helmet view (12 s) and plays before `S6`. The repeated towing photo was removed from `S5` and `S6`. New `SceneDef.hideLabels` hides the world name tags in `L1`, `S5`, `S6`.

- `S2` map ("Where everyone is", now 0.4-18 s): map callouts (`MapItem.callouts`, `hud/mapCallouts.ts`) introduce the base, the four astronauts, the traverse site, the rovers, the drones and the rescue vehicle in turn, with pulsing rings on every member and a label placed where it covers none of them. The crew grid follows at 18.4 s.

## Decisions

- Cameras of `L1`, `S5`, `S6` sit on the `-1` side of the pit axis: on the other side the large rocks around the pit block the view.
- The runner speed is derived from the distance so the pick-up stays at about 21 s and the set-down at 39 s; the `L1` captions and vitals are keyed to that schedule.

## State

Committed and pushed; PR to `feat/obs-recording-full-deck` open. Checked live in Chrome: `L1` landing, carry and set-down, `S6` side-on drag, `S2` map callouts. Not checked: `S5` side shot, `T2` after the cut, the full Play all.
