import type { SceneDef } from "../world/sceneDirector";
import { STORM_TAU, STORM_TAU_FULL } from "../world/stormTau";
import { rescueSideOffset } from "../world/rescueScenario";
import type { OverlayItem } from "./overlays";

/**
 * Compact 9:16 vertical Reel deck for TikTok and Instagram Reels (~88 s, 8 scenes).
 * Omits ML model slides and removes all repetitions; focuses on voice UI control, MAGI safety voting, and the rescue.
 */

const subs = (prefix: string, lines: readonly [number, number, string][]): OverlayItem[] =>
  lines.map(([fromS, toS, text], i) => ({ id: `${prefix}-sub-${i + 1}`, kind: "subtitle", fromS, toS, text }));

const REEL_MAGI_BACKUP = "BACKUP: AI Studio · Meta Muse · Offline (Local on Mars)";

const REEL_NASA_LOGOS = (id: string, fromS: number, toS: number): OverlayItem => ({
  id,
  kind: "logos",
  fromS,
  toS,
  heading: "IMPACT CATEGORY WINNER · BUENOS AIRES NODE",
  footer: "NEARLY 450 PARTICIPANTS · 87 PROJECTS",
  logos: [
    { src: "/images/logos/nasa.png", name: "NASA" },
    { src: "/images/logos/space-apps.png", name: "NASA Space Apps Challenge" },
  ],
});

export const REEL_SCENES: readonly SceneDef[] = [
  {
    id: "R_C0",
    nameKey: "scene.c0",
    startS: 0,
    durationS: 9,
    layer: "optical",
    segments: [
      { fromS: 0, kind: "orbit", target: "launch-site", radius: 240, height: 55, startRad: -1.1, speed: 0.09, lookAboveM: 92 },
    ],
    overlay: [
      { id: "rc0-patch", kind: "image", place: "patch", fromS: 0.2, toS: 8.8, src: "/images/th-patch.png", caption: "Tango Horizon" },
      REEL_NASA_LOGOS("rc0-logos", 0.3, 8.8),
      {
        id: "rc0-card",
        kind: "card",
        side: "center",
        fromS: 0.3,
        toS: 8.8,
        kicker: "TANGO HORIZON · MARS AI",
        title: "MARS CAN'T WAIT FOR HOUSTON",
        subtitle: "4–24 min radio delay · 100% voice-controlled multi-agent AI",
      },
      ...subs("rc0", [
        [0.3, 4.6, "Impact Category winner at NASA Space Apps Challenge Buenos Aires—out of 87 projects and nearly 450 participants."],
        [4.6, 8.8, "On Mars, radio to Earth takes up to 24 minutes. Meet Tango Horizon: voice-controlled multi-agent AI."],
      ]),
    ],
  },
  {
    id: "R_S2",
    nameKey: "scene.s2",
    startS: 20,
    durationS: 6,
    segments: [
      { fromS: 0, kind: "orbit", target: ["base", "rescue-site"], radius: 900, height: 700, speed: 0.04 },
    ],
    overlay: [
      {
        id: "rs2-map",
        kind: "map",
        fromS: 0.2,
        toS: 5.8,
        kicker: "REAL NASA HIRISE · 1 M/PX",
        title: "Gale Crater Live Tactical Map",
        caption: "Mars Base Alpha, 4 astronauts, rovers, drones & A* rescue route",
        callouts: [
          { group: "base", atS: 0.4, toS: 2.0, label: "MARS BASE ALPHA" },
          { group: "crew", atS: 2.0, toS: 3.8, label: "4 ASTRONAUTS" },
          { group: "rescue", atS: 3.8, toS: 5.4, label: "FLEET & A* ROUTE" },
        ],
      },
      ...subs("rs2", [
        [0.3, 5.8, "Built on real NASA HiRISE laser data at 1 meter per pixel—tracking the base, 4 astronauts, rovers, and drones live."],
      ]),
    ],
  },
  {
    id: "R_U1",
    nameKey: "scene.u1",
    startS: 0,
    durationS: 14,
    showHud: true,
    pov: "1st",
    segments: [
      { fromS: 0, kind: "aerial", target: "crew-1", offset: { x: 0, y: 1.55, z: 0 }, lookAt: "u1-gaze", lookAboveM: 0 },
    ],
    overlay: [
      { id: "ru1-visor", kind: "visor", fromS: 0, toS: 14, label: "" },
      { id: "ru1-v1", kind: "voice", who: "crew", speaker: "ASTRONAUT · NATURAL VOICE", fromS: 0.4, toS: 3.6, text: "Open Fleet status." },
      { id: "ru1-v2", kind: "voice", who: "crew", speaker: "ASTRONAUT · NATURAL VOICE", fromS: 3.8, toS: 6.8, text: "Switch interface to Spanish." },
      { id: "ru1-v3", kind: "voice", who: "crew", speaker: "ASTRONAUT · NATURAL VOICE", fromS: 7.0, toS: 10.0, text: "Close panel. Hands, lift the basalt rock." },
      { id: "ru1-r1", kind: "voice", who: "agent", speaker: "ROBOT.rover-3", fromS: 10.0, toS: 13.8, text: "Driving to the rock. Lifting with the 4-joint arm." },
      ...subs("ru1", [
        [0.3, 4.8, "In pressurized gloves, the astronaut runs every menu and operation by natural voice—no keyboards."],
        [4.8, 9.2, "One phrase opens any panel, switches the whole UI across 5 languages, and commands the robots."],
        [9.2, 13.8, "The 4-joint robotic arm solves real-time geometry to drive over and lift a rock on command."],
      ]),
    ],
  },
  {
    id: "R_G1",
    nameKey: "scene.g1",
    startS: 0,
    durationS: 14,
    segments: [
      { fromS: 0, kind: "orbit", target: "base", radius: 110, height: 55, speed: 0.06, lookAboveM: 2 },
    ],
    overlay: [
      {
        id: "rg1-d1",
        kind: "decision",
        fromS: 0.3,
        toS: 6.8,
        kicker: "GUARDIAN · 3-MODEL CONSENSUS (1/2)",
        title: "Unanimous vote: execute",
        order: "Fire life-support pod outside 15 m keep-out",
        stages: [
          { atS: 1.0, name: "Crew integrity limits", detail: "15 m pod & 2 m arm keep-outs", result: "pass" },
          { atS: 2.0, name: "AI safety judge", detail: "Blocks prompt injection & jailbreaks", result: "pass" },
        ],
        magi: {
          orchestrator: "BASE · GUARDIAN",
          backup: REEL_MAGI_BACKUP,
          nodes: [
            { slot: "MODEL 1", model: "Gemini 4 Carbon", role: "Mission Risk", approve: true, atS: 2.5 },
            { slot: "MODEL 2", model: "Gemini 4 Argon", role: "Operations", approve: true, atS: 3.3 },
            { slot: "MODEL 3", model: "Meta Muse Wonder", role: "Independent Vote", approve: true, atS: 4.1 },
          ],
        },
        verdict: { atS: 4.8, text: "ALLOW", level: "allow" },
      },
      {
        id: "rg1-d2",
        kind: "decision",
        fromS: 7.1,
        toS: 13.8,
        kicker: "GUARDIAN · 3-MODEL CONSENSUS (2/2)",
        title: "One dissent: ask human",
        order: "Move rescue robot beside injured crew",
        stages: [
          { atS: 1.0, name: "Crew integrity limits", detail: "Slope & keep-out verified", result: "pass" },
          { atS: 2.0, name: "AI safety judge", detail: "No prompt injection or jailbreak", result: "pass" },
        ],
        magi: {
          orchestrator: "BASE · GUARDIAN",
          backup: REEL_MAGI_BACKUP,
          nodes: [
            { slot: "MODEL 1", model: "Gemini 4 Carbon", role: "Mission Risk", approve: true, atS: 2.5 },
            { slot: "MODEL 2", model: "Gemini 4 Argon", role: "Operations", approve: true, atS: 3.3 },
            { slot: "MODEL 3", model: "Meta Muse Wonder", role: "Independent Vote", approve: false, atS: 4.1 },
          ],
        },
        verdict: { atS: 4.8, text: "ASK HUMAN", level: "ask" },
      },
      ...subs("rg1", [
        [0.3, 4.8, "GUARDIAN protects crew integrity and blocks prompt injection and jailbreaks before any robot moves."],
        [4.8, 9.6, "Three models vote around the orchestrator: unanimous executes, one dissent halts and asks a human."],
        [9.6, 13.8, "Google and Meta models power this demo; on Mars, it runs on local on-base servers."],
      ]),
    ],
  },
  {
    id: "R_S3",
    nameKey: "scene.s3",
    startS: 45,
    durationS: 10,
    segments: [
      { fromS: 0, kind: "orbit", target: "crew-2", radius: 8.5, height: 2.4, speed: 0.25, lookAboveM: 1.2 },
      { fromS: 4.5, kind: "aerial", target: "pit", offset: { x: 7, y: 6, z: 7 }, lookAboveM: -1 },
    ],
    overlay: [
      { id: "rs3-alert", kind: "lower", icon: "alert", level: "alert", fromS: 3.0, toS: 9.8, title: "FALL DETECTED · SUIT BREACH", detail: "4 m pit · pressure falling" },
      {
        id: "rs3-vitals",
        kind: "vitals",
        fromS: 3.5,
        toS: 9.8,
        title: "SUIT BREACH",
        keys: [
          { atS: 3.5, o2Pct: 92, pao2Kpa: 12.6, co2Pa: 180, batteryWh: 800 },
          { atS: 9.8, o2Pct: 68, pao2Kpa: 10.9, co2Pa: 320, batteryWh: 794 },
        ],
      },
      ...subs("rs3", [
        [0.3, 5.0, "Our health agent monitors every astronaut's vitals in real time against NASA-STD-3001 standards in under 2 ms."],
        [5.0, 9.8, "A crew member falls into a 4-meter pit: it detects the suit breach instantly and launches an autonomous rescue."],
      ]),
    ],
  },
  {
    id: "R_S4",
    nameKey: "scene.s4",
    startS: 60,
    durationS: 8,
    segments: [
      { fromS: 0, kind: "follow", target: "drone-1", offset: { x: 9, y: 4.5, z: 11 }, lookAboveM: 0 },
      { fromS: 4.0, kind: "follow", target: "rescue-1", offset: { x: -12, y: 5.5, z: 9 }, lookAboveM: 1.5 },
    ],
    overlay: [
      { id: "rs4-l1", kind: "lower", icon: "rescue", fromS: 0.3, toS: 7.8, title: "AUTONOMOUS RESCUE DISPATCHED", detail: "Drones on overwatch · rescue-1 on A* route" },
      ...subs("rs4", [
        [0.3, 4.0, "Two drones climb for aerial overwatch from a safe 25-meter standoff."],
        [4.0, 7.8, "Pressurized rescue-1 races 1.7 kilometers across real NASA Gale Crater terrain."],
      ]),
    ],
  },
  {
    id: "R_L1",
    nameKey: "scene.l1",
    stormTau: STORM_TAU,
    startS: 72,
    durationS: 16,
    hideLabels: true,
    segments: [
      { fromS: 0, kind: "aerial", target: "launcher-1", offset: { x: -11, y: 5, z: 15 }, lookAboveM: 3 },
      { fromS: 3.5, kind: "follow", target: "pod", offset: rescueSideOffset(20, 7.5, -1), lookAboveM: 1.2 },
    ],
    overlay: [
      { id: "rl1-l1", kind: "lower", icon: "cannon", fromS: 0.3, toS: 15.8, title: "BALLISTIC LIFE-SUPPORT POD", detail: "8 kg oxygen & scrubber · lands outside 15 m keep-out" },
      ...subs("rl1", [
        [0.3, 5.5, "Oxygen is dropping fast. BASE fires an 8-kilogram ballistic life-support pod."],
        [5.5, 10.8, "Parachute deploys for a soft landing on clear ground 32 meters away."],
        [10.8, 15.8, "Crewmate SALERNO sprints to the landed pod while the dust storm closes in."],
      ]),
    ],
  },
  {
    id: "R_S6",
    nameKey: "scene.s6",
    startS: 230,
    stormTau: STORM_TAU_FULL,
    durationS: 12,
    hideLabels: true,
    segments: [
      { fromS: 0, kind: "follow", target: "rescue-bot-1", offset: rescueSideOffset(8.5, 4.5, -1), lookAboveM: 0.2 },
      { fromS: 8.5, kind: "aerial", target: "rescue-1", offset: { x: 14, y: 5, z: -14 }, lookAboveM: 1.2 },
    ],
    overlay: [
      { id: "rs6-l1", kind: "lower", icon: "rescue", fromS: 0.3, toS: 11.8, title: "EXTRACTION IN FULL DUST STORM", detail: "rescue-bot-1 tows casualty into pressurized rescue-1" },
      ...subs("rs6", [
        [0.3, 6.2, "Inside the dust storm, rescue-bot-1 hooks the suit harness and tows the injured astronaut up the ramp."],
        [6.2, 11.8, "Both astronauts board pressurized rescue-1 and return safely to Mars Base Alpha."],
      ]),
    ],
  },
  {
    id: "R_E1",
    nameKey: "scene.e1",
    stormTau: STORM_TAU_FULL,
    startS: 0,
    durationS: 6,
    segments: [
      { fromS: 0, kind: "aerial", target: "launch-site", offset: { x: 150, y: 25, z: -190 }, lookAboveM: 110 },
    ],
    overlay: [
      { id: "re1-patch", kind: "image", place: "patch", fromS: 0.2, toS: 5.8, src: "/images/th-patch.png", caption: "Tango Horizon" },
      REEL_NASA_LOGOS("re1-logos", 0.3, 5.8),
      {
        id: "re1-card",
        kind: "card",
        side: "center",
        fromS: 0.3,
        toS: 5.8,
        kicker: "TANGO HORIZON",
        title: "SAFETY · AUTONOMY · VOICE",
        subtitle: "tangohorizon.vercel.app",
      },
      ...subs("re1", [
        [0.3, 5.8, "Tango Horizon: safety, autonomy, and voice on Mars. Try it live at tangohorizon.vercel.app."],
      ]),
    ],
  },
];

export const REEL_ORDER: readonly string[] = REEL_SCENES.map((s) => s.id);
