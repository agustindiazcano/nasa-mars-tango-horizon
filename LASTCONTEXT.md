# Last context

**Date:** 2026-12-01 (Argentina)

## Work done (branch `feat/video-trim-subtitles-magi`, stacked on `fix/deck-duplicates-pod-pickup`)

- **Cinema subtitles + `CC` toggle:** Added `kind: "subtitle"` in `web/src/demo/overlays.ts`, `web/src/demo/overlayLayer.ts`, and `web/src/demo/overlay.css` (solid dark bar at bottom center, lifting voice bubbles, lower-thirds, and cover/closing logos cleanly above it). Added `CC Subtitles (EN · key C)` toggle in `web/src/hud/scenePanel.ts` and wired it in `web/src/main.ts`.
- **Evangelion MAGI-style 3-model consensus board (`G1`) & local-on-Mars note (`A1`/`G1`):** Added `magi` triangle layout to `DecisionItem` (`overlayLayer.ts` + `overlay.css`), displaying `MODEL 1 · Gemini 4 Carbon`, `MODEL 2 · Gemini 4 Argon`, and `MODEL 3 · Meta Muse Wonder` around `ORCHESTRATOR` (`BASE · GUARDIAN`) with an explicit `BACKUP` bar. Explicitly stated in `A1`, `G1`, subtitles, and `VIDEO_SCRIPT_6MIN.md` that GUARDIAN protects astronaut physical integrity and blocks prompt injection/jailbreaks, and that cloud models (Google/Meta) are used as a demo example while a real Mars mission runs on local on-base models.
- **Trimmed `DECK_ORDER` (9:47 → 6:00, 20 scenes):** Updated `web/src/demo/demoScenes.ts` and `web/src/world/sceneDirector.ts` to `C0, P0, S1, S2, A1, U1, G1, S3, H1, V1, T1, S4, L1, S5, T2, S6, S7, Q1, ML1, E1` (360 s). Removed `K1`, `W1`, the duplicate crew grid in `S2`, the repeated rocket cut in `S1`, and duplicate BASE dispatches in `H1` and `T1`. Added synced plain-English subtitles across all 20 scenes while keeping `U1` (`uiTourScript.ts`) choreography intact.
- **`L1` pod landing clearing & continuous follow shot:** Added 16 m rock-exclusion clearing at the pod impact zone (plus 9 m corridor along SALERNO's approach) in `web/src/main.ts` so the pod never lands on a decorative rock. Updated `L1` (26 s) to follow the pod continuously through flight, parachute deployment, and touchdown while SALERNO runs up to it and stops beside it (no carry/drag), then cuts cleanly to `S5`.
- **`U1` live natural-language voice UI demo & helmet pacing:** Added a snappy live voice UI sequence in `U1` (`main.ts` + `demoScenes.ts`): astronaut speaks in natural language to hide the HUD (`3.6 s`), bring it back (`5.6 s`), open the Fleet section (`6.4 s`), switch the entire live HUD + panel to Spanish (`8.0 s`), and return to English / close the panel (`10.6 s`) before the robot orders; restores language and panel state on exit. Also fixed `sceneDirector.ts` so `pov: "1st"` scenes clamp at `1.2 m` AGL (restoring `1.55 m` eye height) with slower spacesuit head turns (`targetRate = 2.4` and slower `U1_GAZE`).
- **9:16 Vertical Reel Mode (`TikTok / Instagram Reels`, 88 s, no ML):** Added `web/src/demo/reelScenes.ts` (`REEL_SCENES`, `REEL_ORDER`: 8 scenes, 88 s total, omitting ML slides and repetitions), 9:16 vertical stage CSS + stacked MAGI layout in `web/src/demo/overlay.css`, `setReelMode` in `overlayLayer.ts` + native 9:16 `camera.aspect` / renderer resize in `web/src/main.ts`, and `📱 Reel 9:16 (1:28)` / `● Record Reel 9:16` / `9:16 Reel frame` controls in `web/src/hud/scenePanel.ts` (also supports `?reel=1`).
- **Updated presentation scripts:** Rewrote `docs/slides/VIDEO_SCRIPT_6MIN.md` (100 % English, synced to the 6:00 `DECK_ORDER`) and updated `docs/slides/PRESENTATION_SCRIPT_3MIN.md` (SALERNO, 1.7 km, 3-model vote).

## Decisions

- Kept `U1` at 36 s and `L1` at 46 s so `uiTourScript.ts` (drone arrival at 31 s) and `POD_PICKUP` (SALERNO set-down at 39 s, connect at 41 s) stay physically synced without rewriting their choreography.
- Removed academic jargon and avoided the word "deterministic" in all on-screen overlays, subtitles, and scripts.

## State

Verified with `npm --workspace @th/web run typecheck` and `npm --workspace @th/web test` (42 files / 393 tests passing, including `overlays.test.ts` and `sceneDirector.test.ts`). Committed atomically and pushed to `origin/feat/video-trim-subtitles-magi`; PR opened against `fix/deck-duplicates-pod-pickup`. Live browser visual check of the new `G1` MAGI board and subtitle spacing remains in `B50`.
