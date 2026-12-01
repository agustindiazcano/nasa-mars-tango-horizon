# Tango Horizon: 6-Minute Explained Video Script (English)

Recorded directly from the simulator: open `/?present=1` and press **Record + Play all** in the scenes panel (or **Play all** to preview). Press **C** (or use the **CC Subtitles** checkbox in the panel) to toggle the black-bar English narration subtitles. Left and right arrow keys step between scenes while playing.

The deck plays 20 scenes in `DECK_ORDER` (`web/src/demo/demoScenes.ts`) for **6:00 total** (`360 s`):
`C0, P0, S1, S2, A1, U1, G1, S3, H1, V1, T1, S4, L1, S5, T2, S6, S7, Q1, ML1, E1`.

## Timeline

| Time | Scene | Duration | On screen | Layer |
|---|---|---|---|---|
| 0:00–0:10 | `C0` Cover | 10 s | Starship on launch pad, Tango Horizon patch, partner logos, key stats | optical |
| 0:10–0:20 | `P0` The Problem | 10 s | Mars Base Alpha and rover; 4–24 minute one-way radio delay | optical |
| 0:20–0:34 | `S1` Mars Base Alpha | 14 s | Aerial orbit of Mars Base Alpha over 4 × 4 km HiRISE 1 m/px Gale Crater terrain | optical |
| 0:34–0:52 | `S2` Tactical Map & Fleet | 18 s | Live NASA/USGS-style map with timed pulsing callouts for base, 4 astronauts, 4 m pit, rovers, drones, and `rescue-1` A* route | optical |
| 0:52–1:10 | `A1` Multi-Agent Architecture | 18 s | Animated graph: 14 agents, 6 MCP servers, `<5 ms` local suit commands, cloud failover + offline rule engine | optical |
| 1:10–1:46 | `U1` Inside the Helmet | 36 s | First-person visor at eye height: live natural-language voice UI demo (hide menu, show menu, open Fleet section, switch to Spanish & back to English), then 4-DOF arm lifting basalt rock, drone takeoff, rover approach, weather & health replies | optical |
| 1:46–2:12 | `G1` GUARDIAN & 3-Model Vote | 26 s | MAGI-style triangular 3-model consensus board (`MODEL 1` Gemini 4 Carbon, `MODEL 2` Gemini 4 Argon, `MODEL 3` Meta Muse Wonder) around central `ORCHESTRATOR` + `BACKUP` bar: Case 1 `ALLOW`, Case 2 `ASK HUMAN` | optical |
| 2:12–2:32 | `S3` The Accident | 20 s | EVA astronaut falls into the 4 m natural pit; suit breach alert, coordinates, and live vitals drop | optical |
| 2:32–2:54 | `H1` Predictive Health & RAG | 22 s | `SUIT.HEALTH` trends, Early Warning Score 1 → 3, blood-flow strain model, `NASA-STD-3001` page citation, alarm to `BASE` | optical |
| 2:54–3:08 | `V1` Voice Mayday & Dispatch | 14 s | Astronaut voice call, coordinates lock, single official `BASE` dispatch and `GUARDIAN` approval | optical |
| 3:08–3:22 | `T1` Incoming Dust Storm | 14 s | Satellite top view + 3-sol Storm Nowcaster fan chart; walking back switches to `NO-GO` | optical |
| 3:22–3:40 | `S4` Convoy & Drones | 18 s | `drone-1` and `drone-2` climb to 22 m / 28 m overwatch; `rescue-1` drives 1.7 km along A* route raising dust | optical |
| 3:40–4:06 | `L1` Life-Support Cannon + SALERNO | 26 s | Ballistic 8 kg pod launch, continuous follow through parachute landing on a rock-free clearing 32 m out, SALERNO approaches the landed pod, then clean cut | optical |
| 4:06–4:24 | `S5` Arrival at the Pit | 18 s | `rescue-1` parks at safe rim standoff, lowers ramp, `rescue-bot-1` descends into the pit | optical |
| 4:24–4:34 | `T2` Inside the Storm | 10 s | First-person helmet view in dense dust; drones grounded; `rescue-1` floodlights | optical |
| 4:34–5:00 | `S6` Extraction | 26 s | Side-on shot: `rescue-bot-1` hooks suit harness and tows casualty up the ramp while SALERNO boards | optical |
| 5:00–5:12 | `S7` Safe Return | 12 s | Ramp seals; both astronauts and robot inside pressurized bay; convoy heads back through the storm | optical |
| 5:12–5:26 | `Q1` Predictive RAG | 14 s | 1,047 chunks, 30 NASA sources, `<2 ms` in-memory search for health, maintenance (FDIR), and weather | optical |
| 5:26–5:48 | `ML1` 3 Custom ML Models | 22 s | Hydration Prospector (DAN), Storm Nowcaster (REMS), Mineral Vein Detector (DINOv2) over live hydration layer | hydration |
| 5:48–6:00 | `E1` Closing | 12 s | Starship pad, partner logos, `tangohorizon.vercel.app` | optical |

## Narration (English — Synced with On-Screen Subtitles)

### `[0:00–0:10]` `C0` · Opening
> "This is Tango Horizon. Built in Buenos Aires, Impact Category winner at the NASA Space Apps Challenge. A multi-agent AI system that runs a Mars base by voice, checks every move for safety, and executes autonomous rescues."

### `[0:10–0:20]` `P0` · The Problem
> "On Mars, a radio signal to Earth takes four to twenty-four minutes one way, and pressurized gloves leave no room for keyboards. When a suit leaks or a dust storm hits, Houston arrives too late. Local autonomy is survival."

### `[0:20–0:34]` `S1` · Mars Base Alpha
> "Everything you see runs in real time over a 4 by 4 km map of Gale Crater, built from NASA HiRISE laser data at 1 meter per pixel. Habitat, solar power, comms, and a full robotic fleet all moving under real Martian physics."

### `[0:34–0:52]` `S2` · Tactical Map & Fleet
> "On the live tactical map: Mars Base Alpha, the life-support cannon, and all four astronauts—two at control and two on EVA 1.7 km away. Beside a 4-meter natural pit, we track the science rovers, the arm robot, and two aerial overwatch drones. And rescue-1 stands ready at base with an A-star route already planned over real terrain slopes."

### `[0:52–1:10]` `A1` · Multi-Agent Architecture & Local Mars Deployment
> "Fourteen AI agents and six tool servers run the whole base. Crew voice hits a fast suit agent—with local emergency commands in under 5 milliseconds. Complex orders escalate to the BASE orchestrator, which delegates to health, routes, weather, maintenance, and one planner per robot. We use Google and Meta cloud models here as an example—on a real Mars mission, this same architecture runs on local on-base models plus an offline rule engine."

### `[1:10–1:46]` `U1` · Inside the Helmet: Natural-Language Voice UI & Real Robotics
> "Inside the helmet, the astronaut controls the entire interface and every operation in natural language—even hiding the menu for a clear visor. One natural phrase brings the menu back, opens any section like Fleet status, and switches the whole UI between five languages on the fly. The same natural voice runs the robots: the 4-joint arm solves real-time geometry to drive over and lift a dark basalt rock. Call the drone, and GUARDIAN clears its flight path before takeoff. Call rover two, and it pulls right up to you. Ask about outside air pressure or suit vitals—or use your phone by QR as a laser pointer—all hands-free without putting tools down."

### `[1:46–2:12]` `G1` · GUARDIAN: Crew Integrity, Prompt-Injection Defense & 3-Model Consensus
> "No robot moves without passing GUARDIAN: first hard safety limits to protect astronaut physical integrity, then a safety judge blocking prompt injection and jailbreaks. For critical actions, three independent models vote around the orchestrator: Model 1 Gemini Carbon, Model 2 Gemini Argon, and Model 3 Meta Muse. When all three agree, the order executes. If even one model rejects with high confidence, the system halts and asks a human. In a real Mars operation this runs on local base models; in this demo, cloud backup switches across AI Studio, Meta Muse, and our offline rule engine."

### `[2:12–2:32]` `S3` · The Accident
> "Now watch a live emergency. While collecting rock samples near the 4-meter pit, an astronaut slips and falls to the bottom. The suit suffers a breach: pressure drops immediately and suit sensors fire an automatic fall alert with exact coordinates. SUIT.HEALTH starts tracking the leak in real time and calculates how many minutes remain before hypoxia."

### `[2:32–2:54]` `H1` · Predictive Health & Medical RAG
> "SUIT.HEALTH monitors every astronaut's vital signs in real time—tracking oxygen, CO2, heart rate, and blood-flow strain against each personal baseline. As oxygen drops, it computes minutes to breach and raises the Early Warning Score from 1 to 3, citing the exact NASA-STD-3001 limit. The alarm triggers and alerts BASE—always as decision support for the crew, never as a medical diagnosis."

### `[2:54–3:08]` `V1` · Voice Mayday & Single Dispatch
> "The astronaut calls for help by voice. In that same second, BASE triggers the autonomous rescue and locks the crew's coordinates. GUARDIAN checks terrain slopes and keep-out zones, then clears pressurized rescue-1, the extraction robot, and both drones."

### `[3:08–3:22]` `T1` · Incoming Dust Storm
> "At the same time, WEATHER-RAD and our Storm Nowcaster forecast a dust front arriving over the next three sols. Dust opacity is climbing fast: walking back to base switches to NO-GO, making robotic extraction the only safe option."

### `[3:22–3:40]` `S4` · Convoy & Aerial Overwatch
> "Both drones climb to 22 and 28 meters to cover the pit from a safe 25-meter standoff, streaming aerial overwatch. Below them, rescue-1 crosses 1.7 kilometers of Martian terrain along its A-star route, kicking up dust on its way to the pit."

### `[3:40–4:06]` `L1` · Ballistic Life-Support Cannon + SALERNO
> "Oxygen falls below 40 percent while rescue-1 is still over two minutes away. BASE fires an 8-kilogram ballistic life-support pod. Our physics solver accounts for gravity, drag, and wind—guiding the pod to a safe clearing 32 meters away, outside the 15-meter keep-out. The parachute opens for a soft touchdown. Crewmate SALERNO sprints up to the landed pod to stabilize oxygen while rescue-1 closes in."

### `[4:06–4:24]` `S5` · Arrival at the Pit
> "With the casualty stabilized, rescue-1 reaches the pit rim at a safe standoff distance and lowers its rear ramp. Tracked extraction robot rescue-bot-1 reverses out of the bay and descends the ramp into the pit on its own."

### `[4:24–4:34]` `T2` · Inside the Storm
> "The dust storm hits full strength. Both drones land automatically as dust exceeds their flight limit. From inside the helmet, visibility drops near zero—only rescue-1's floodlights guide the crew through the dust."

### `[4:34–5:00]` `S6` · Extraction
> "At the bottom of the pit, rescue-bot-1 reaches the injured astronaut and lowers its arm to hook the suit harness. With the harness locked, it tows the casualty smoothly up the ramp toward the pressurized bay as dust opacity climbs. The injured astronaut slides safely inside rescue-1 while SALERNO climbs aboard right beside them."

### `[5:00–5:12]` `S7` · Safe Return
> "Rear ramp sealed. Both astronauts and the rescue robot are safe inside the pressurized cabin. The convoy departs through the storm for the 1.7-kilometer return to Mars Base Alpha."

### `[5:12–5:26]` `Q1` · Predictive RAG
> "Behind every alert runs our in-memory search engine: 1,047 chunks from 30 official NASA sources queried in under 2 milliseconds. It powers predictive health, equipment maintenance, and weather warnings—always citing the exact NASA document and page."

### `[5:26–5:48]` `ML1` · Three Custom ML Models
> "We also trained three custom ML models on real Curiosity data: Hydration Prospector maps subsurface water from 1,567 neutron stops and orbital maps. Storm Nowcaster reads REMS pressure tides to forecast dust storms 1 to 3 sols ahead, tested on the Mars Year 34 global storm. And Mineral Vein Detector uses DINOv2 vision to flag ancient-water mineral veins in real rover photos, showing where to drill."

### `[5:48–6:00]` `E1` · Closing
> "Real NASA and USGS data, real Martian physics, three custom ML models, fourteen AI agents under verified safety, and full voice control. Tango Horizon: safety, autonomy, and voice to keep humanity alive on Mars. Try it live at tangohorizon.vercel.app."
