import type { SceneDef } from "../world/sceneDirector";
import { STORM_TAU, STORM_TAU_FULL } from "../world/stormTau";
import { rescueSideOffset } from "../world/rescueScenario";
import type { OverlayItem } from "./overlays";

/**
 * Scenes of the explained video (plan 25). Time is scenario time: the camera and the overlays are keyed to the
 * scene start, so the take can be recorded again at any moment with the same result.
 */

const DIAZ_CANO = { label: "ASTRONAUT", lat: "4.7560° S", lon: "137.4241° E" } as const;

/** Builds timed cinema subtitle items (English) for a scene. */
const subs = (prefix: string, lines: readonly [number, number, string][]): OverlayItem[] =>
  lines.map(([fromS, toS, text], i) => ({ id: `${prefix}-sub-${i + 1}`, kind: "subtitle", fromS, toS, text }));

/** The Tango Horizon patch (project logo) at the top of the cover and the closing slide. */
const PATCH = (id: string, fromS: number, toS: number): OverlayItem => ({
  id,
  kind: "image",
  place: "patch",
  fromS,
  toS,
  src: "/images/th-patch.png",
  caption: "Tango Horizon: Mars Exploration",
});

/** Partner logos, cropped from the project banner and shown as a row with their names. */
const SUPPORTERS = (id: string, fromS: number, toS: number): OverlayItem => ({
  id,
  kind: "logos",
  fromS,
  toS,
  heading: "SUPPORTED BY",
  footer: "LOCAL NODE: BUENOS AIRES, ARGENTINA · 87 PROJECTS · 450 PARTICIPANTS",
  logos: [
    { src: "/images/logos/space-apps.png", name: "NASA Space Apps Challenge" },
    { src: "/images/logos/nasa.png", name: "NASA" },
    { src: "/images/logos/conae.png", name: "CONAE", sub: "Comisión Nacional de Actividades Espaciales" },
    { src: "/images/logos/up.png", name: "Universidad de Palermo" },
    { src: "/images/logos/ibm.png", name: "IBM" },
  ],
});

const COVER: OverlayItem[] = [
  PATCH("cover-patch", 0.3, 9.8),
  SUPPORTERS("cover-logos", 1.0, 9.8),
  {
    id: "cover",
    kind: "card",
    side: "center",
    fromS: 0.4,
    toS: 9.8,
    kicker: "NASA SPACE APPS CHALLENGE · BUENOS AIRES 2026 · IMPACT CATEGORY WINNER",
    title: "TANGO HORIZON: AI SYSTEMS FOR EVA AND MARS EXPLORATION",
    subtitle: "A multi-agent AI system that runs the robots and the whole base by voice, with a GUARDIAN safety layer, predictive health and equipment monitoring over NASA standards, and autonomous rescues",
    stats: [
      { value: "5", label: "LLMs (Gemini 4 ×3, Muse ×2)", icon: "brain" },
      { value: "3", label: "custom ML models", icon: "flask" },
      { value: "14", label: "AI agents", icon: "robot" },
      { value: "6", label: "MCP servers", icon: "layers" },
      { value: "5", label: "voice languages", icon: "globe" },
    ],
  },
  ...subs("c0", [
    [0.3, 5.1, "This is Tango Horizon. Built in Buenos Aires, Impact Category winner at the NASA Space Apps Challenge."],
    [5.1, 9.8, "A multi-agent AI system that runs a Mars base by voice, checks every move for safety, and executes autonomous rescues."],
  ]),
];

const PROBLEM: OverlayItem[] = [
  {
    id: "problem",
    kind: "card",
    side: "left",
    fromS: 0.4,
    toS: 9.8,
    kicker: "THE PROBLEM",
    icon: "clock",
    title: "Mars cannot wait for Houston",
    bulletIcons: ["radio", "mic", "alert"],
    bullets: [
      "4 to 24 minutes of one-way radio delay",
      "Pressurized gloves: controls must work by voice",
      "Suit leaks, dust storms and equipment faults leave no time to wait",
    ],
    note: "Goal: protect the crew with local autonomy.",
  },
  ...subs("p0", [
    [0.3, 5.0, "On Mars, a radio signal to Earth takes four to twenty-four minutes one way, and pressurized gloves leave no room for keyboards."],
    [5.0, 9.8, "When a suit leaks or a dust storm hits, Houston arrives too late. Local autonomy is survival."],
  ]),
];

/** The full capability list, taken from the "Core Features" section of the README. */
const CAPABILITIES: OverlayItem[] = [
  {
    id: "caps",
    kind: "grid",
    fromS: 0.5,
    toS: 30,
    kicker: "CAPABILITIES",
    title: "Everything Tango Horizon does",
    chips: [
      { icon: "mic", label: "Hands-free voice", detail: "5 languages, local emergency intents under 5 ms, radio tones" },
      { icon: "brain", label: "Autonomous orchestration", detail: "BASE, five specialists and one agent per robot run the whole base" },
      { icon: "shield", label: "GUARDIAN safety", detail: "Hard rules, an AI judge and a three-model vote; an offline engine if every cloud model fails" },
      { icon: "rescue", label: "Autonomous rescue", detail: "Started by voice or by suit, rover and storm alarms" },
      { icon: "pod", label: "Life-support pod", detail: "8 kg ballistic pod: oxygen, CO2 scrubber and battery" },
      { icon: "heart", label: "Predictive health (RAG)", detail: "Trends, time to breach and warning score, with NASA-STD-3001 citations" },
      { icon: "book", label: "RAG over NASA standards", detail: "1,047 chunks in under 2 ms feed health, fault and weather warnings, with page citations" },
      { icon: "wrench", label: "Operations monitoring", detail: "Predictive maintenance of suit, rovers, base power and ISRU: fault codes and remaining life" },
      { icon: "route", label: "Routes without GPS", detail: "A* routes by slope, energy and dose; map matching, UWB ranging and flash LiDAR" },
      { icon: "eye", label: "Vision and robot arm", detail: "Helmet, rover and drone cameras read by vision models; 4-DOF arm with inverse kinematics" },
      { icon: "flask", label: "3 custom ML models", detail: "Water, dust storms and mineral veins from NASA data" },
      { icon: "map", label: "NASA data on 6 map layers", detail: "HiRISE, CTX, CRISM, DAN, REMS and more; the phone works as a laser pointer" },
    ],
  },
];

/** Predictive use of the document search for health, maintenance and weather (README: Predictive Telemetry). */
const PREDICTIVE_RAG: OverlayItem[] = [
  {
    id: "q-card",
    kind: "card",
    side: "left",
    fromS: 0.4,
    toS: 13.8,
    kicker: "PREDICTIVE RAG",
    icon: "book",
    title: "Search that warns before the failure",
    bullets: [
      "Health: minutes to breach and a 0 to 3 warning score per astronaut",
      "Maintenance: remaining useful life and fault codes for suit, rovers and base",
      "Weather: pressure tides and dust ramps trigger early maneuvers",
      "Each answer cites its NASA document and page",
    ],
    bulletIcons: ["heart", "wrench", "storm", "check"],
    stats: [
      { value: "1,047", label: "chunks", icon: "layers" },
      { value: "30", label: "sources", icon: "book" },
      { value: "<2 ms", label: "search", icon: "clock" },
    ],
    note: "Decision support advisory only; not a medical diagnosis.",
  },
  ...subs("q1", [
    [0.4, 7.0, "Behind every alert runs our in-memory search engine: 1,047 chunks from 30 official NASA sources queried in under 2 milliseconds."],
    [7.0, 13.6, "It powers predictive health, equipment maintenance, and weather warnings—always citing the exact NASA document and page."],
  ]),
];

const ARCHITECTURE: OverlayItem[] = [
  {
    id: "arch",
    kind: "graph",
    fromS: 0.4,
    toS: 17.8,
    kicker: "ARCHITECTURE · AUTONOMOUS ORCHESTRATION",
    title: "One AI team runs the whole base on its own",
    nodes: [
      { id: "voice", label: "ASTRONAUT", detail: "Hands-free voice, 5 languages", x: 16, y: 6, w: 26, tone: "crew", atS: 0.4 },
      { id: "exec", label: "SUIT.VOICE-EXEC", detail: "Fast tier, under 5 ms locally", x: 16, y: 17, w: 26, tone: "agent", atS: 1.5 },
      { id: "base", label: "BASE", detail: "Orchestrator: plans and delegates", x: 50, y: 27, w: 28, tone: "agent", atS: 2.6 },
      { id: "health", label: "SUIT.HEALTH", detail: "Vitals and trends", x: 86, y: 5, w: 24, tone: "agent", atS: 3.6 },
      { id: "eva", label: "EVA-PLANNER", detail: "Routes by slope and dose", x: 86, y: 14.5, w: 24, tone: "agent", atS: 4.2 },
      { id: "weather", label: "WEATHER-RAD", detail: "Dust and radiation", x: 86, y: 24, w: 24, tone: "agent", atS: 4.8 },
      { id: "maint", label: "MAINTENANCE", detail: "Faults and spares", x: 86, y: 33.5, w: 24, tone: "agent", atS: 5.4 },
      { id: "robots", label: "ROBOT planners", detail: "Rover, drones, arm, rescue", x: 50, y: 40, w: 28, tone: "robot", atS: 6.4 },
      { id: "guard", label: "GUARDIAN", detail: "Rules, judge, 3-model vote", x: 50, y: 50.5, w: 28, tone: "guard", atS: 7.6 },
      { id: "sim", label: "SIMULATOR", detail: "Every robot moves", x: 16, y: 50.5, w: 26, tone: "world", atS: 8.8 },
    ],
    edges: [
      { from: "voice", to: "exec", atS: 1.0 },
      { from: "exec", to: "base", atS: 2.0 },
      { from: "base", to: "health", atS: 3.1 },
      { from: "base", to: "eva", atS: 3.7 },
      { from: "base", to: "weather", atS: 4.3 },
      { from: "base", to: "maint", atS: 4.9 },
      { from: "base", to: "robots", atS: 5.9 },
      { from: "robots", to: "guard", atS: 7.0 },
      { from: "guard", to: "sim", atS: 8.2, label: "approved" },
    ],
  },
  { id: "a-crew", kind: "voice", who: "crew", speaker: "ASTRONAUT · VOICE", fromS: 0.8, toS: 6.5, text: "Send the rover to the pit." },
  { id: "a-base", kind: "voice", who: "agent", speaker: "BASE", fromS: 3.2, toS: 10.5, text: "Route from EVA-PLANNER, motion from the rover planner." },
  { id: "a-guard", kind: "voice", who: "guardian", speaker: "GUARDIAN", fromS: 8.2, toS: 16.5, text: "Slope and keep-out checked. Approved." },
  {
    id: "arch-failover",
    kind: "lower",
    fromS: 10.2,
    toS: 17.6,
    title: "Backup chain: Vertex AI → AI Studio → Meta Muse → offline engine",
    detail: "If every cloud model is unreachable, the offline rule engine still answers.",
  },
  ...subs("a1", [
    [0.4, 6.2, "Fourteen AI agents and six tool servers run the whole base. Crew voice hits a fast suit agent—with local emergency commands in under 5 milliseconds."],
    [6.2, 12.2, "Complex orders escalate to the BASE orchestrator, which delegates to health, routes, weather, maintenance, and one planner per robot."],
    [12.2, 17.6, "Cloud models fail over automatically across Vertex AI, AI Studio, and Meta Muse—backed by an offline rule engine if every cloud drops."],
  ]),
];

const MAGI_BACKUP = "BACKUP: AI Studio · Meta Muse · Offline Rule Engine";

const DECISIONS: OverlayItem[] = [
  {
    id: "d1",
    kind: "decision",
    fromS: 0.4,
    toS: 12.8,
    kicker: "GUARDIAN · 3-MODEL CONSENSUS (1 OF 2)",
    title: "All three models agree: execute",
    order: "Launch the life-support pod to 32 m from the astronaut",
    stages: [
      { atS: 1.5, name: "Hard safety limits", detail: "Impact outside the 15 m crew keep-out (and 2 m arm limit)", result: "pass" },
      { atS: 3.5, name: "AI safety judge", detail: "Matches crew intent, no untrusted instructions", result: "pass" },
      { atS: 5.8, name: "3-model triangle vote", detail: "Critical action: three independent models decide around the orchestrator", result: "vote", votes: [{ model: "Model 1: Gemini Carbon", approve: true }, { model: "Model 2: Gemini Argon", approve: true }, { model: "Model 3: Muse Wonder", approve: true }] },
    ],
    magi: {
      orchestrator: "BASE · GUARDIAN",
      backup: MAGI_BACKUP,
      nodes: [
        { slot: "MODEL 1", model: "Gemini 4 Carbon", role: "Mission Risk & Strategy", approve: true, atS: 6.2 },
        { slot: "MODEL 2", model: "Gemini 4 Argon", role: "Telemetry & Operations", approve: true, atS: 7.4 },
        { slot: "MODEL 3", model: "Meta Muse Wonder", role: "Independent Safety Vote", approve: true, atS: 8.6 },
      ],
    },
    verdict: { atS: 9.8, text: "ALLOW", level: "allow" },
  },
  {
    id: "d3",
    kind: "decision",
    fromS: 13.2,
    toS: 25.8,
    kicker: "GUARDIAN · 3-MODEL CONSENSUS (2 OF 2)",
    title: "One confident dissent hands control to a human",
    order: "Send the rescue robot right beside the injured crew member",
    stages: [
      { atS: 1.5, name: "Hard safety limits", detail: "Slope within the 20 degree limit, keep-outs respected", result: "pass" },
      { atS: 3.5, name: "AI safety judge", detail: "Consistent with the rescue mission", result: "pass" },
      { atS: 5.8, name: "3-model triangle vote", detail: "Safety override: one high-confidence reject (0.85+) stops and escalates", result: "vote", votes: [{ model: "Model 1: Gemini Carbon", approve: true }, { model: "Model 2: Gemini Argon", approve: true }, { model: "Model 3: Muse Wonder", approve: false }] },
    ],
    magi: {
      orchestrator: "BASE · GUARDIAN",
      backup: MAGI_BACKUP,
      nodes: [
        { slot: "MODEL 1", model: "Gemini 4 Carbon", role: "Mission Risk & Strategy", approve: true, atS: 6.2 },
        { slot: "MODEL 2", model: "Gemini 4 Argon", role: "Telemetry & Operations", approve: true, atS: 7.4 },
        { slot: "MODEL 3", model: "Meta Muse Wonder", role: "Independent Safety Vote", approve: false, atS: 8.6 },
      ],
    },
    verdict: { atS: 9.8, text: "ASK HUMAN", level: "ask" },
  },
  ...subs("g1", [
    [0.4, 6.5, "No robot moves without passing GUARDIAN: first hard safety limits—like 15-meter pod keep-outs and 2 meters around the arm—then a safety judge."],
    [6.5, 13.0, "For critical actions, three independent models vote in parallel around the orchestrator: Model 1 Gemini Carbon, Model 2 Gemini Argon, and Model 3 Meta Muse."],
    [13.0, 19.5, "When all three agree, the order executes. If even one model rejects with high confidence, the system halts and asks a human."],
    [19.5, 25.6, "Automatic cloud backup switches between AI Studio, Meta Muse, and our offline rule engine so safety never goes down."],
  ]),
];

const EVERYTHING: OverlayItem[] = [
  {
    id: "everything",
    kind: "grid",
    fromS: 0.5,
    toS: 27,
    kicker: "AND MORE",
    title: "Everything else we built",
    chips: [
      { icon: "phone", label: "Phone as pointer", detail: "QR-paired gyroscope laser pointer and push-to-talk" },
      { icon: "eye", label: "Multimodal vision", detail: "Rover camera frames read by a vision agent" },
      { icon: "roverArm", label: "4-DOF robot arm", detail: "Analytic inverse kinematics: drill, sample, photograph, hand over" },
      { icon: "drone", label: "Sky-Crane drones", detail: "Tether pendulum physics and LiDAR cone" },
      { icon: "satellite", label: "GPS-denied navigation", detail: "Map-relative localization, UWB ranging, VIO, flash LiDAR" },
      { icon: "route", label: "Route planning", detail: "A* over the 1 m HiRISE terrain by slope, energy and dose" },
      { icon: "layers", label: "NASA and USGS data", detail: "HiRISE, CTX, THEMIS, CRISM, DAN, REMS, RAD, DONKI, MOXIE" },
      { icon: "wrench", label: "Predictive maintenance", detail: "FDIR trends and remaining useful life for suit and rovers" },
      { icon: "storm", label: "Weather and radiation", detail: "Dust, pressure tides and solar-storm alerts" },
      { icon: "book", label: "Standards search", detail: "1,047 chunks of NASA documents in under 2 ms" },
      { icon: "mic", label: "Hands-free voice", detail: "5 languages, radio tones, neural speech" },
      { icon: "offline", label: "Offline fallback", detail: "Rule-based offline engine when every cloud model fails" },
    ],
  },
];

const VOICE_RESCUE: OverlayItem[] = [
  { id: "v-crew", kind: "voice", who: "crew", speaker: "ASTRONAUT · VOICE", fromS: 0.3, toS: 5.5, text: "Base, I fell into the pit. My suit is leaking." },
  { id: "v-base", kind: "voice", who: "agent", speaker: "BASE", fromS: 3.0, toS: 9.5, text: "Rescue started. Dispatching rescue-1, the rescue robot and both drones." },
  { id: "v-guard", kind: "voice", who: "guardian", speaker: "GUARDIAN", fromS: 6.2, toS: 13.6, text: "Route slope within the 25 degree limit, 15 m keep-out respected. Approved." },
  { id: "v-coords", kind: "coords", fromS: 1.5, toS: 13.8, ...DIAZ_CANO },
  { id: "v-l1", kind: "lower", icon: "rescue", fromS: 4.5, toS: 9.5, title: "rescue-1 on its way", detail: "1.7 km to the site, ETA about 2 min 20 s" },
  { id: "v-l2", kind: "lower", icon: "drone", fromS: 9.5, toS: 13.8, title: "drone-1 and drone-2 flying to the pit", detail: "Overwatch at a 25 m standoff, ETA about 2 min" },
  ...subs("v1", [
    [0.4, 7.0, "The astronaut calls for help by voice. In that same second, BASE triggers the autonomous rescue and locks the crew's coordinates."],
    [7.0, 13.6, "GUARDIAN checks terrain slopes and keep-out zones, then clears pressurized rescue-1, the extraction robot, and both drones."],
  ]),
];

/**
 * The launch take: the pod flies about 2.2 times faster than real time (34 s become about 15 s), a side-view animation
 * shows the arc, then SALERNO runs to the landing point, carries the pod down the pit ramp and connects it to the
 * casualty (schedule in `world/podPickup.ts`: run 9 s, pick-up about 21 s, set down 39 s, connected 41 s).
 */
const LIFE_SUPPORT: OverlayItem[] = [
  { id: "l-armed", kind: "lower", icon: "cannon", fromS: 0.5, toS: 6, title: "Life-support cannon armed", detail: "6 m tube, 90 m/s maximum, 45° elevation" },
  { id: "l-base", kind: "voice", who: "agent", speaker: "BASE", fromS: 1, toS: 11, text: "Launching the 8 kg life-support pod. Impact 32 m from the astronaut, outside the 15 m keep-out." },
  { id: "l-guard", kind: "voice", who: "guardian", speaker: "GUARDIAN", fromS: 5, toS: 15, text: "Trajectory and keep-out verified. Approved." },
  {
    id: "l-arc",
    kind: "arc",
    fromS: 0.5,
    toS: 13,
    kicker: "LIFE-SUPPORT LAUNCH · SIDE VIEW",
    title: "From the launcher to the astronaut",
    caption: "Ballistic arc from the cannon, parachute opening and touchdown outside the 15 m keep-out (sped up, not to scale)",
  },
  { id: "l-run", kind: "lower", icon: "astronaut", fromS: 13.5, toS: 20.5, title: "SALERNO runs to the landing point", detail: "The pod comes down 32 m from the casualty, outside the 15 m keep-out" },
  { id: "l-salerno", kind: "voice", who: "crew", speaker: "SALERNO · VOICE", fromS: 10, toS: 18, text: "I see the canopy. Running to the pod." },
  { id: "l-pick", kind: "lower", icon: "pod", fromS: 21, toS: 31, title: "Pod picked up", detail: "8 kg on Mars weigh about 3 kg: one astronaut carries it" },
  { id: "l-carry", kind: "voice", who: "crew", speaker: "SALERNO · VOICE", fromS: 23, toS: 32, text: "Pod in hand. Carrying it down the ramp to the casualty." },
  { id: "l-connect", kind: "lower", icon: "heart", fromS: 39.5, toS: 45.5, title: "Life support connected", detail: "Oxygen, CO2 scrubber and battery feed the damaged suit until rescue-1 arrives" },
  { id: "l-health", kind: "voice", who: "agent", speaker: "SUIT.HEALTH", fromS: 41.5, toS: 45.8, text: "Pod connected. Pressure and CO2 are recovering." },
  {
    id: "l-vitals",
    kind: "vitals",
    fromS: 0.5,
    toS: 45.5,
    title: "ASTRONAUT · LIFE SUPPORT",
    keys: [
      { atS: 0.5, o2Pct: 41, pao2Kpa: 9.2, co2Pa: 520, batteryWh: 640 },
      { atS: 16.3, o2Pct: 30, pao2Kpa: 8.2, co2Pa: 610, batteryWh: 625 },
      { atS: 39, o2Pct: 22, pao2Kpa: 7.4, co2Pa: 690, batteryWh: 610 },
      { atS: 41, o2Pct: 22, pao2Kpa: 7.4, co2Pa: 690, batteryWh: 610 },
      { atS: 44.5, o2Pct: 96, pao2Kpa: 13.2, co2Pa: 150, batteryWh: 810 },
    ],
    events: [
      { atS: 4, text: "Pod launched, flight about 34 s (sped up)" },
      { atS: 9, text: "SALERNO running to the landing point" },
      { atS: 16.3, text: "Parachute deployed" },
      { atS: 19.5, text: "Pod landed 32 m from the crew" },
      { atS: 21.5, text: "Pod picked up" },
      { atS: 39, text: "Pod set down beside the casualty" },
      { atS: 41, text: "Life-support pod supplies connected to the suit" },
      { atS: 44.5, text: "Pressure and CO2 restored" },
    ],
  },
  ...subs("l1", [
    [0.4, 8.5, "Oxygen falls below 40 percent while rescue-1 is still over two minutes away. BASE fires an 8-kilogram ballistic life-support pod."],
    [8.5, 17.5, "Our physics solver accounts for gravity, drag, and wind—landing the pod 32 meters away, safely outside the 15-meter keep-out."],
    [17.5, 27.0, "The parachute opens. In Martian gravity, 8 kilograms weigh only about 3: crewmate SALERNO sprints to the landing zone and lifts the pod."],
    [27.0, 37.5, "She carries oxygen, a CO2 scrubber, and battery power straight down the pit ramp while suit oxygen drops toward 22 percent."],
    [37.5, 45.6, "SALERNO connects the pod to the damaged suit—and within seconds, oxygen recovers from 22 percent back to 96 percent."],
  ]),
];

const HEALTH: OverlayItem[] = [
  {
    id: "h-card",
    kind: "card",
    side: "left",
    fromS: 0.4,
    toS: 21.6,
    kicker: "PREDICTIVE HEALTH MONITORING",
    icon: "heart",
    title: "SUIT.HEALTH predicts problems before the alarm",
    bulletIcons: ["heart", "chart", "alert", "dna", "book"],
    bullets: [
      "Live heart rate, SpO2, core temperature, suit pressure and CO2",
      "Sliding-window trends give a time to breach, not just an alarm",
      "Early Warning Score 0 to 3 against each astronaut's own baseline",
      "Blood-flow strain model (viscosity and yield stress)",
      "RAG over NASA-STD-3001 supplies the limits and cites the page; advisory only, never a diagnosis",
    ],
  },
  {
    id: "h-vitals",
    kind: "vitals",
    fromS: 3.0,
    toS: 21.6,
    title: "ASTRONAUT · SUIT LEAK",
    keys: [
      // Continues the fall take S3 (ends at 76 %) and hands over to the pod launch L1 (starts at 41 %).
      { atS: 3.0, o2Pct: 76, pao2Kpa: 11.6, co2Pa: 260, batteryWh: 796 },
      { atS: 9.5, o2Pct: 63, pao2Kpa: 10.6, co2Pa: 360, batteryWh: 792 },
      { atS: 15.0, o2Pct: 52, pao2Kpa: 9.8, co2Pa: 450, batteryWh: 788 },
      { atS: 21.0, o2Pct: 43, pao2Kpa: 9.3, co2Pa: 510, batteryWh: 784 },
    ],
    events: [
      { atS: 6.5, text: "Early Warning Score 1: pressure trend" },
      { atS: 11.0, text: "Early Warning Score 2: oxygen dropping" },
      { atS: 15.0, text: "Early Warning Score 3: ALARM" },
    ],
  },
  { id: "h-alarm", kind: "lower", level: "alert", fromS: 15.0, toS: 21.6, title: "ALARM: astronaut in danger", detail: "Pressure and SpO2 falling, hypoxia in about 9 minutes. BASE notified." },
  { id: "h-agent", kind: "voice", who: "agent", speaker: "SUIT.HEALTH", fromS: 15.2, toS: 21.6, text: "Alarm raised: pressure and SpO2 are falling, hypoxia in about 9 minutes. Notifying BASE (NASA-STD-3001 limit exceeded)." },
  ...subs("h1", [
    [0.4, 7.2, "SUIT.HEALTH does not wait for a crisis. It tracks oxygen, CO2, heart rate, and blood-flow strain against each astronaut's personal baseline."],
    [7.2, 14.8, "As oxygen drops, it computes minutes to breach and raises the Early Warning Score from 1 to 3, citing the exact NASA-STD-3001 limit."],
    [14.8, 21.6, "The alarm triggers and alerts BASE—always as decision support for the crew, never as a medical diagnosis."],
  ]),
];

const TOWING_IMAGE = (id: string, fromS: number, toS: number): OverlayItem => ({
  id,
  kind: "image",
  fromS,
  toS,
  src: "/media/rescue-robot-towing.jpg",
  caption: "rescue-bot-1 tows the casualty on the stretcher",
});

/** Column slot of the decision graphs (drawing units). */
const slot = (i: number): number => 6.5 + i * 10.5;
const FLOW_X = 19;
const BASE_PT = { x: 50, y: 34 } as const;
const PIT_PT = { x: 76, y: 14 } as const;

/** Straight leg from `a` to `b`, timed `t0` to `t1`. */
const leg = (a: { x: number; y: number }, b: { x: number; y: number }, t0: number, t1: number) => [
  { atS: t0, x: a.x, y: a.y },
  { atS: t1, x: b.x, y: b.y },
];

/** Chain edges between consecutive boxes: each arrow is drawn one second after its source box appears. */
const chain = (ids: string[], atS: number[], labels: Record<number, string> = {}) =>
  ids.slice(0, -1).map((id, i) => ({ from: id, to: ids[i + 1], atS: atS[i] + 1, label: labels[i] }));

/** Worked example of a voice order: the astronaut sends two drones to the pit and the AI chain runs. */
const VOICE_TO_DRONE_FULL: OverlayItem[] = [
  {
    id: "w-graph",
    kind: "graph",
    fromS: 0.5,
    toS: 50,
    kicker: "FROM VOICE TO ROBOT",
    title: "How a spoken order moves a drone",
    nodes: [
      { id: "voice", label: "ASTRONAUT", detail: "Voice order, gloves on", x: FLOW_X, y: slot(0), tone: "crew", atS: 0.8 },
      { id: "exec", label: "SUIT.VOICE-EXEC", detail: "Fast tier: intent and language", x: FLOW_X, y: slot(1), tone: "agent", atS: 3.4 },
      { id: "base", label: "BASE", detail: "Orchestrator: picks the robots", x: FLOW_X, y: slot(2), tone: "agent", atS: 5.6 },
      { id: "robots", label: "ROBOT.drone-1 · drone-2", detail: "Each plans path and altitude", x: FLOW_X, y: slot(3), tone: "robot", atS: 7.8 },
      { id: "guard", label: "GUARDIAN", detail: "Keep-out, slope, judge, vote", x: FLOW_X, y: slot(4), tone: "guard", atS: 10 },
      { id: "act", label: "SIMULATOR · fly_to ×2", detail: "Both drones take off", x: 79, y: 6.5, w: 38, tone: "world", atS: 12.2 },
    ],
    edges: [
      ...chain(["voice", "exec", "base", "robots", "guard"], [0.8, 3.4, 5.6, 7.8]),
      { from: "guard", to: "act", atS: 11.2, label: "approved" },
    ],
    map: {
      live: true,
      x: 59.5,
      y: 11,
      w: 40,
      h: 40,
      label: "TOP VIEW · SCHEMATIC",
      marks: [
        { ...BASE_PT, label: "BASE", tone: "world" },
        { ...PIT_PT, label: "PIT · ASTRONAUT", r: 5, tone: "crew" },
      ],
    },
    tokens: [
      { id: "t-d1", label: "DRONE-1", tone: "robot", path: [{ atS: 1, x: BASE_PT.x - 6, y: BASE_PT.y - 5 }, ...leg({ x: BASE_PT.x - 6, y: BASE_PT.y - 5 }, { x: 70, y: 18 }, 11.5, 47.5)] },
      {
        id: "t-d2",
        label: "DRONE-2",
        tone: "robot",
        path: [{ atS: 1, x: BASE_PT.x + 5, y: BASE_PT.y - 5 }, ...leg({ x: BASE_PT.x + 5, y: BASE_PT.y - 5 }, { x: 84, y: 20 }, 11.5, 47.5)],
      },
    ],
  },
  { id: "w-visor", kind: "visor", fromS: 0, toS: 33, label: "" },
  { id: "w-crew", kind: "voice", who: "crew", speaker: "ASTRONAUT · VOICE", fromS: 1, toS: 10, text: "Drones, fly to the pit and keep watch from 25 meters." },
  { id: "w-exec", kind: "voice", who: "agent", speaker: "SUIT.VOICE-EXEC", fromS: 3.8, toS: 14, text: "Intent: fly_to and overwatch, two robots. Escalating to BASE." },
  { id: "w-base", kind: "voice", who: "agent", speaker: "BASE", fromS: 6, toS: 18, text: "Assigning drone-1 and drone-2. Standoff 25 m, altitudes 22 m and 28 m." },
  { id: "w-guard", kind: "voice", who: "guardian", speaker: "GUARDIAN", fromS: 10.4, toS: 22, text: "Flight corridor and keep-out checked. Approved." },
  { id: "w-drone", kind: "voice", who: "agent", speaker: "ROBOT.drone-1", fromS: 14, toS: 30, text: "Taking off. On station in about two minutes." },
  { id: "w-lower", kind: "lower", icon: "voicewave", fromS: 30, toS: 48, title: "The astronaut only speaks", detail: "Five agents and three safety checks turn the order into two flight plans." },
];

/** Helmet view with the live HUD: a glow tour of each panel, then voice orders to the rover, drone and base. */
const HELMET_TOUR: OverlayItem[] = [
  { id: "u-visor", kind: "visor", fromS: 0, toS: 36, label: "" },
  { id: "u-g-top", kind: "glow", target: "#hud-top", fromS: 0.6, toS: 2.8, icon: "hud", label: "MISSION BAR", detail: "Clock, link, language and AI latency", side: "below" },
  { id: "u-g-left", kind: "glow", target: "#hud-left", fromS: 2.8, toS: 5.0, icon: "heart", label: "LIFE SUPPORT", detail: "O2, pressure, CO2, battery and coolant, live", side: "right" },
  { id: "u-g-right", kind: "glow", target: "#hud-right", fromS: 5.0, toS: 7.2, icon: "storm", label: "ENVIRONMENT", detail: "Dust, wind, radiation and the storm forecast", side: "left" },
  { id: "u-g-crew", kind: "glow", target: "#hud-crew", fromS: 7.2, toS: 9.4, icon: "astronaut", label: "CREW TRACKER", detail: "Every astronaut: status and distance", side: "right" },
  { id: "u-g-bottom", kind: "glow", target: "#hud-bottom", fromS: 9.4, toS: 11.6, icon: "mic", label: "VOICE AND CONTROLS", detail: "Push-to-talk, QR phone pointer and cameras", side: "above" },
  { id: "u-c1", kind: "voice", who: "crew", speaker: "ASTRONAUT · VOICE", fromS: 12.2, toS: 17.5, text: "Hands, pick up the dark basalt rock." },
  { id: "u-r1", kind: "voice", who: "agent", speaker: "ROBOT.rover-3", fromS: 14.5, toS: 20.0, text: "Driving to the rock. Lowering the scoop arm to lift it." },
  { id: "u-c2", kind: "voice", who: "crew", speaker: "ASTRONAUT · VOICE", fromS: 20.2, toS: 25.0, text: "Drone one, come to my position." },
  { id: "u-gd", kind: "voice", who: "guardian", speaker: "GUARDIAN", fromS: 22.5, toS: 27.0, text: "Flight path and keep-out checked. Approved." },
  { id: "u-c3", kind: "voice", who: "crew", speaker: "ASTRONAUT · VOICE", fromS: 27.0, toS: 30.5, text: "Rover two, move closer. Base, how is the air and my suit?" },
  { id: "u-w", kind: "voice", who: "agent", speaker: "WEATHER-RAD", fromS: 30.2, toS: 35.8, text: "Air pressure 7 hectopascals. Suit oxygen, pressure and CO2 are nominal." },
  ...subs("u1", [
    [0.5, 6.5, "Inside the helmet visor: live life support, weather, crew positions, and hands-free voice control in five languages."],
    [6.5, 12.5, "You can even pair a phone by QR code as a gyroscopic laser pointer and push-to-talk mic."],
    [12.5, 20.0, "One spoken command: the 4-joint robotic arm solves real-time geometry to drive over and lift a dark basalt rock."],
    [20.0, 27.5, "Call the drone, and GUARDIAN clears its flight path before takeoff. Call rover two, and it pulls right up to you."],
    [27.5, 35.6, "Ask about outside air pressure or suit vitals—weather and health agents answer immediately, without putting your tools down."],
  ]),
];

/** Big map at the start of the operation: where every robot and astronaut is, and the route A* found for rescue-1. */
const OPERATION_MAP: OverlayItem[] = [
  {
    id: "o-map",
    kind: "map",
    fromS: 0.4,
    toS: 17,
    kicker: "OPERATION MAP",
    title: "Where everyone is when the rescue starts",
    caption: "Route of rescue-1 found by A* over the terrain slope grid · rovers, drones and the four astronauts update live",
  },
];

/** Compresses the timing of an overlay list by `k` (graph boxes, arrows and tokens included). */
const scaleTiming = (items: OverlayItem[], k: number): OverlayItem[] =>
  items.map((i) => {
    const base = { ...i, fromS: i.fromS * k, toS: i.toS * k };
    if (i.kind !== "graph") return base as OverlayItem;
    return {
      ...base,
      nodes: i.nodes.map((n) => ({ ...n, atS: n.atS * k })),
      edges: i.edges.map((e) => ({ ...e, atS: e.atS * k })),
      tokens: i.tokens?.map((t) => ({ ...t, path: t.path.map((p) => ({ ...p, atS: p.atS * k })) })),
    } as OverlayItem;
  });

/** The rescue as one animated flow: alarm, decision, planning, robots, safety gate, motion. */
const RESCUE_FLOW_FULL: OverlayItem[] = [
  {
    id: "r-graph",
    kind: "graph",
    fromS: 0.5,
    toS: 46,
    kicker: "RESCUE FLOW",
    title: "From alarm to extraction",
    nodes: [
      { id: "health", label: "SUIT.HEALTH", detail: "Alarm: leak, hypoxia in about 9 min", x: FLOW_X, y: slot(0), tone: "agent", atS: 0.8 },
      { id: "base", label: "BASE", detail: "Decision: rescue now, storm coming", x: FLOW_X, y: slot(1), tone: "agent", atS: 3.4 },
      { id: "plan", label: "EVA + WEATHER", detail: "EVA-PLANNER route, storm window", x: FLOW_X, y: slot(2), tone: "agent", atS: 6 },
      { id: "robots", label: "ROBOTS", detail: "rescue-1, rescue-bot-1, drone-1, drone-2", x: FLOW_X, y: slot(3), tone: "robot", atS: 8.6 },
      { id: "guard", label: "GUARDIAN", detail: "Every action: rules, judge, vote", x: FLOW_X, y: slot(4), tone: "guard", atS: 11.2 },
      { id: "act", label: "SIMULATOR", detail: "Dispatch, hook, drag, return", x: 79, y: 6.5, w: 38, tone: "world", atS: 13.8 },
    ],
    edges: [
      ...chain(["health", "base", "plan", "robots", "guard"], [0.8, 3.4, 6, 8.6]),
      { from: "guard", to: "act", atS: 12.8, label: "approved" },
    ],
    map: {
      live: true,
      x: 59.5,
      y: 11,
      w: 40,
      h: 40,
      label: "TOP VIEW · SCHEMATIC, TIME COMPRESSED",
      marks: [
        { ...BASE_PT, label: "BASE", tone: "world" },
        { ...PIT_PT, label: "PIT", r: 4, tone: "crew" },
      ],
    },
    tokens: [
      { id: "t-r1", label: "RESCUE-1", tone: "robot", path: [{ atS: 1, ...BASE_PT }, { atS: 14.5, ...BASE_PT }, { atS: 26, x: 72, y: 19 }, { atS: 34, x: 72, y: 19 }, { atS: 44, ...BASE_PT }] },
      { id: "t-d1", label: "DRONE-1", tone: "robot", path: [{ atS: 1, x: BASE_PT.x - 6, y: BASE_PT.y - 5 }, { atS: 14.5, x: BASE_PT.x - 6, y: BASE_PT.y - 5 }, { atS: 22, x: 70, y: 8 }] },
      { id: "t-bot", label: "ROBOT", tone: "robot", path: [{ atS: 26, x: 72, y: 19 }, { atS: 30, ...PIT_PT }, { atS: 34, x: 72, y: 19 }] },
    ],
  },
  TOWING_IMAGE("r-img", 24, 36),
  { id: "r-l1", kind: "lower", icon: "rescue", fromS: 15, toS: 24, title: "Robots dispatched", detail: "rescue-1 with the rescue robot, drones on overwatch" },
  { id: "r-l2", kind: "lower", icon: "rescue", fromS: 26, toS: 34, title: "rescue-bot-1 reaches the astronaut", detail: "Hooks the harness and drags the crew member to rescue-1" },
  { id: "r-l3", kind: "lower", icon: "base", fromS: 35, toS: 45, title: "Convoy returns to base", detail: "Through the dust storm, drones grounded at their limit" },
];

const RESCUE_FLOW: OverlayItem[] = scaleTiming(RESCUE_FLOW_FULL, 0.6);
const VOICE_TO_DRONE: OverlayItem[] = scaleTiming(VOICE_TO_DRONE_FULL, 0.76);

/** Arc of the life-support pod over the map: sampled so the token follows a parabola. */
const podArc = (from: { x: number; y: number }, to: { x: number; y: number }, t0: number, t1: number, rise: number) =>
  Array.from({ length: 9 }, (_, i) => {
    const u = i / 8;
    return { atS: t0 + (t1 - t0) * u, x: from.x + (to.x - from.x) * u, y: from.y + (to.y - from.y) * u - Math.sin(Math.PI * u) * rise };
  });

/** Slide shown before the cannon takes: what happens between the alarm and the launch. */
const LIFE_SUPPORT_FLOW: OverlayItem[] = [
  {
    id: "ls-graph",
    kind: "graph",
    fromS: 0.5,
    toS: 32,
    kicker: "LIFE-SUPPORT LAUNCH",
    title: "Supplies on the way before the rescue arrives",
    nodes: [
      { id: "health", label: "SUIT.HEALTH", detail: "Primary O2 falling: 41 %", x: FLOW_X, y: slot(0), tone: "agent", atS: 0.8 },
      { id: "base", label: "BASE", detail: "Decision: fire the cannon now", x: FLOW_X, y: slot(1), tone: "agent", atS: 3.2 },
      { id: "ballistic", label: "ROBOT.launcher-1", detail: "Ballistics: 45°, wind, 90 m/s limit", x: FLOW_X, y: slot(2), tone: "robot", atS: 5.6 },
      { id: "guard", label: "GUARDIAN", detail: "Impact outside the 15 m keep-out", x: FLOW_X, y: slot(3), tone: "guard", atS: 8 },
      { id: "fire", label: "CANNON FIRES", detail: "8 kg pod, parachute landing", x: FLOW_X, y: slot(4), tone: "world", atS: 10.4 },
    ],
    edges: chain(["health", "base", "ballistic", "guard", "fire"], [0.8, 3.2, 5.6, 8], { 3: "approved" }),
    map: {
      live: true,
      x: 59.5,
      y: 11,
      w: 40,
      h: 40,
      label: "TOP VIEW · SCHEMATIC",
      marks: [
        { x: 48, y: 36, label: "LAUNCHER-1", tone: "world" },
        { x: 78, y: 14, label: "ASTRONAUT", r: 6, tone: "crew" },
        { x: 66, y: 26, label: "IMPACT 32 m", tone: "robot" },
      ],
    },
    tokens: [{ id: "t-pod", label: "POD", tone: "robot", path: [{ atS: 11, x: 48, y: 36 }, ...podArc({ x: 48, y: 36 }, { x: 66, y: 26 }, 12, 20, 9), { atS: 26, x: 66, y: 26 }] }],
  },
  { id: "ls-health", kind: "voice", who: "agent", speaker: "SUIT.HEALTH", fromS: 1.2, toS: 9, text: "Oxygen 41 % and falling. Rescue is more than two minutes away." },
  { id: "ls-base", kind: "voice", who: "agent", speaker: "BASE", fromS: 4, toS: 14, text: "Launching the life-support pod: oxygen, CO2 scrubber and battery." },
  { id: "ls-guard", kind: "voice", who: "guardian", speaker: "GUARDIAN", fromS: 9, toS: 18, text: "Pod lands 32 m from the crew, outside the 15 m keep-out. Approved." },
  { id: "ls-lower", kind: "lower", icon: "pod", fromS: 20, toS: 31, title: "Next: the cannon takes", detail: "The pod flies about 34 seconds and lands beside the crew member." },
];

/** Rescue dialogue in the extraction scenes, so the conversation stays readable while the robot works. */
export const RESCUE_DIALOGUE_S5: OverlayItem[] = [
  { id: "s5-l1", kind: "lower", icon: "rescue", fromS: 0.4, toS: 7.0, title: "rescue-1 arrives at the pit", detail: "Parks at the safe distance from the rim and opens its rear ramp" },
  { id: "s5-guard", kind: "voice", who: "guardian", speaker: "GUARDIAN", fromS: 4.5, toS: 12.0, text: "rescue-1 stopped at the keep-out distance from the pit rim. Ramp open." },
  { id: "s5-bot", kind: "voice", who: "agent", speaker: "ROBOT.rescue-bot-1", fromS: 7.0, toS: 17.6, text: "Reversing out of the rear bay and descending the access ramp into the pit." },
  ...subs("s5", [
    [0.4, 8.5, "With the casualty stabilized, rescue-1 reaches the pit rim at a safe standoff distance and lowers its rear ramp."],
    [8.5, 17.6, "Tracked extraction robot rescue-bot-1 reverses out of the bay and descends the ramp into the pit on its own."],
  ]),
];

export const RESCUE_DIALOGUE_S6: OverlayItem[] = [
  { id: "s6-l1", kind: "lower", icon: "rescue", fromS: 0.3, toS: 9.0, title: "rescue-bot-1 at the casualty", detail: "The arm lowers to the harness straps; hook, winch, then drag" },
  { id: "s6-bot", kind: "voice", who: "agent", speaker: "ROBOT.rescue-bot-1", fromS: 2.5, toS: 10.0, text: "Reached the astronaut. Harness hooked and arm raised for the drag." },
  { id: "s6-base", kind: "voice", who: "agent", speaker: "BASE", fromS: 9.5, toS: 20.0, text: "Dragging the astronaut up the ramp to rescue-1. Dust opacity is rising." },
  { id: "s6-health", kind: "voice", who: "agent", speaker: "SUIT.HEALTH", fromS: 20.5, toS: 25.8, text: "The astronaut is in the bay of rescue-1. SALERNO aboard." },
  ...subs("s6", [
    [0.4, 8.5, "At the bottom of the pit, rescue-bot-1 reaches the injured astronaut and lowers its arm to hook the suit harness."],
    [8.5, 18.0, "With the harness locked, it tows the casualty smoothly up the ramp toward the pressurized bay as dust opacity climbs."],
    [18.0, 25.6, "The injured astronaut slides safely inside rescue-1 while SALERNO climbs aboard right beside them."],
  ]),
];

export const RESCUE_DIALOGUE_S7: OverlayItem[] = [
  { id: "s7-l1", kind: "lower", icon: "rescue", fromS: 0.4, toS: 6.0, title: "Ramp closes, both astronauts aboard", detail: "The casualty and the robot are inside the pressurized bay" },
  { id: "s7-l2", kind: "lower", icon: "base", fromS: 6.0, toS: 11.6, title: "Convoy returns to base", detail: "Through the dust storm, 1.7 km, drones grounded" },
  { id: "s7-health", kind: "voice", who: "agent", speaker: "SUIT.HEALTH", fromS: 1.5, toS: 6.5, text: "Both astronauts are aboard the pressurized rescue-1." },
  { id: "s7-base", kind: "voice", who: "agent", speaker: "BASE", fromS: 6.2, toS: 11.6, text: "rescue-1 is leaving for the base through the storm." },
  ...subs("s7", [
    [0.4, 6.0, "Rear ramp sealed. Both astronauts and the rescue robot are safe inside the pressurized cabin."],
    [6.0, 11.6, "The convoy departs through the storm for the 1.7-kilometer return to Mars Base Alpha."],
  ]),
];

/** Base aerial: what the base is and what stands on it. */
export const INTRO_S1: OverlayItem[] = [
  {
    id: "i1-card",
    kind: "card",
    side: "left",
    fromS: 0.4,
    toS: 13.6,
    kicker: "MARS BASE ALPHA · GALE CRATER",
    icon: "base",
    title: "A base on real NASA terrain",
    bulletIcons: ["base", "layers", "satellite"],
    bullets: [
      "Main habitat, solar array field and antenna farm",
      "A 4 × 4 km model of the crater built from the 1 m per pixel HiRISE terrain",
      "Every robot and astronaut you see is driven by the AI team",
    ],
    stats: [
      { value: "4 × 4 km", label: "terrain", icon: "map" },
      { value: "1 m/px", label: "HiRISE", icon: "satellite" },
    ],
  },
  ...subs("s1", [
    [0.4, 7.0, "Everything you see runs in real time over a 4 by 4 km map of Gale Crater, built from NASA HiRISE laser data at 1 meter per pixel."],
    [7.0, 13.6, "Habitat, solar power, comms, and a full robotic fleet all moving under real Martian physics."],
  ]),
];

/** Where everyone is: live NASA-style map with timed group callouts. */
export const INTRO_S2: OverlayItem[] = [
  {
    id: "i2-map",
    kind: "map",
    fromS: 0.3,
    toS: 17.8,
    kicker: "THE ZONE",
    title: "Where everyone is",
    caption: "Base, science traverse site, rovers, drones and the four astronauts, live on the NASA and USGS style map · rescue-1 route found by A* over the terrain slope grid",
    callouts: [
      { group: "base", atS: 0.6, toS: 3.4, label: "MARS BASE ALPHA", detail: "Habitat, power and the life-support cannon" },
      { group: "crew", atS: 3.4, toS: 6.4, label: "THE FOUR ASTRONAUTS", detail: "Two at base control, two on a science traverse" },
      { group: "traverse", atS: 6.4, toS: 9.0, label: "SCIENCE TRAVERSE SITE", detail: "Sampling beside a pit 4 m deep, 1.7 km out" },
      { group: "rovers", atS: 9.0, toS: 11.6, label: "ROVERS", detail: "Pressurized rover, science rover and arm robot" },
      { group: "drones", atS: 11.6, toS: 14.2, label: "DRONES", detail: "drone-1 and drone-2: overwatch from the air" },
      { group: "rescue", atS: 14.2, toS: 17.2, label: "RESCUE VEHICLE AND ROBOT", detail: "rescue-1 and rescue-bot-1, ready at the base" },
    ],
  },
  ...subs("s2", [
    [0.4, 6.2, "On the live tactical map: Mars Base Alpha, the life-support cannon, and all four astronauts—two at control and two on EVA 1.7 km away."],
    [6.2, 12.2, "Beside a 4-meter natural pit, we track the science rovers, the arm robot, and two aerial overwatch drones."],
    [12.2, 17.6, "And rescue-1 stands ready at base with an A-star route already planned over real terrain slopes."],
  ]),
];

/** Accident close-up: the fall and the first vitals. */
export const INTRO_S3: OverlayItem[] = [
  { id: "i3-l1", kind: "lower", icon: "astronaut", fromS: 0.4, toS: 7.5, title: "Science traverse", detail: "Two astronauts collecting samples near a pit 4 m deep" },
  { id: "i3-alert", kind: "lower", icon: "alert", level: "alert", fromS: 8.0, toS: 19.6, title: "FALL DETECTED", detail: "Astronaut in the pit, suit breached: pressure falling" },
  { id: "i3-coords", kind: "coords", fromS: 8.5, toS: 19.6, ...DIAZ_CANO },
  {
    id: "i3-vitals",
    kind: "vitals",
    fromS: 8.5,
    toS: 19.6,
    title: "ASTRONAUT · SUIT BREACH",
    keys: [
      { atS: 8.5, o2Pct: 96, pao2Kpa: 13.1, co2Pa: 150, batteryWh: 800 },
      { atS: 14.0, o2Pct: 86, pao2Kpa: 12.3, co2Pa: 205, batteryWh: 798 },
      { atS: 19.5, o2Pct: 76, pao2Kpa: 11.6, co2Pa: 260, batteryWh: 796 },
    ],
    events: [
      { atS: 9.5, text: "Fall detected by the suit sensors" },
      { atS: 12.5, text: "Suit pressure dropping" },
      { atS: 16.0, text: "SUIT.HEALTH computing time to hypoxia" },
    ],
  },
  { id: "i3-agent", kind: "voice", who: "agent", speaker: "SUIT.HEALTH", fromS: 10.0, toS: 19.5, text: "Fall detected. Suit pressure is dropping. Computing the time to hypoxia." },
  ...subs("s3", [
    [0.4, 6.8, "Now watch a live emergency. While collecting rock samples near the 4-meter pit, an astronaut slips and falls to the bottom."],
    [6.8, 13.4, "The suit suffers a breach: pressure drops immediately and suit sensors fire an automatic fall alert with exact coordinates."],
    [13.4, 19.6, "SUIT.HEALTH starts tracking the leak in real time and calculates how many minutes remain before hypoxia."],
  ]),
];

/** Convoy and drone launch: the dispatch seen from the air. */
export const INTRO_S4: OverlayItem[] = [
  { id: "i4-l1", kind: "lower", icon: "drone", fromS: 0.4, toS: 8.0, title: "Drones climb and fly ahead", detail: "drone-1 and drone-2 head for the pit at 22 m and 28 m" },
  { id: "i4-d1", kind: "voice", who: "agent", speaker: "ROBOT.drone-1", fromS: 1.0, toS: 8.2, text: "Climbing to 22 m. Heading to the pit, 25 m standoff." },
  { id: "i4-l2", kind: "lower", icon: "rescue", fromS: 8.4, toS: 17.6, title: "rescue-1 drives to the pit", detail: "1.7 km of terrain with the rescue robot in the rear bay; the wheels raise dust" },
  { id: "i4-r1", kind: "voice", who: "agent", speaker: "ROBOT.rescue-1", fromS: 9.0, toS: 17.6, text: "Driving to the pit. Slope under the 25 degree limit, 15 m keep-out respected." },
  ...subs("s4", [
    [0.4, 8.5, "Both drones climb to 22 and 28 meters to cover the pit from a safe 25-meter standoff, streaming aerial overwatch."],
    [8.5, 17.6, "Below them, rescue-1 crosses 1.7 kilometers of Martian terrain along its A-star route, kicking up dust on its way to the pit."],
  ]),
];

/** Satellite alert: what the base sees when the storm front is reported. */
const STORM_ALERT: OverlayItem[] = [
  { id: "t1-alert", kind: "lower", icon: "storm", level: "alert", fromS: 0.4, toS: 13.6, title: "DUST STORM ALERT", detail: "Opacity rising: walking back to the base is NO-GO" },
  { id: "t1-weather", kind: "voice", who: "agent", speaker: "WEATHER-RAD", fromS: 1.5, toS: 12.5, text: "Dust storm front reported over the next three sols. Walking back to base is NO-GO." },
  { id: "t1-coords", kind: "coords", fromS: 2.0, toS: 13.6, ...DIAZ_CANO },
  { id: "t1-forecast", kind: "forecast", fromS: 2.5, toS: 13.6, kicker: "STORM NOWCASTER", title: "Dust opacity forecast, next 3 sols", caption: "Median, 80 % band and the storm level; the verdict applies the EVA limits." },
  ...subs("t1", [
    [0.4, 7.0, "At the same time, WEATHER-RAD and our Storm Nowcaster forecast a dust front arriving over the next three sols."],
    [7.0, 13.6, "Dust opacity is climbing fast: walking back to base switches to NO-GO, making robotic extraction the only safe option."],
  ]),
];

/** In the storm: the helmet view of the astronaut who walks to the rescue vehicle. */
const STORM_HELMET: OverlayItem[] = [
  { id: "t2-visor", kind: "visor", fromS: 0, toS: 10, label: "" },
  { id: "t2-lower", kind: "lower", icon: "storm", level: "alert", fromS: 0.4, toS: 9.6, title: "DUST STORM AT FULL STRENGTH", detail: "Drones grounded. Floodlights on at rescue-1." },
  { id: "t2-crew", kind: "voice", who: "crew", speaker: "ASTRONAUT · HELMET", fromS: 0.8, toS: 9.6, text: "Visibility is very low. Walking to rescue-1 by its floodlights." },
  ...subs("t2", [
    [0.4, 5.2, "The dust storm hits full strength. Both drones land automatically as dust exceeds their flight limit."],
    [5.2, 9.6, "From inside the helmet, visibility drops near zero—only rescue-1's floodlights guide the crew through the dust."],
  ]),
];

const mlCard = (id: string, n: number, title: string, subtitle: string, bullets: string[], note: string, icon: string, bulletIcons: string[]): OverlayItem[] => [
  { id, kind: "card", side: "left", fromS: 0.5, toS: 24, kicker: `ML MODEL ${n} OF 3`, icon, title, subtitle, bullets, bulletIcons, note },
];

const HYDRATION = mlCard(
  "ml-hydration",
  1,
  "Hydration Prospector",
  "Where to look for water",
  [
    "Maps a relative hydrogen indicator over the 4 × 4 km scene, with its uncertainty",
    "Trained on 1,567 Curiosity DAN neutron stops plus CRISM, THEMIS and CTX layers",
    "500 m blocked validation: Spearman 0.58, error 0.37 against 0.49 for the baseline",
  ],
  "A relative H/OH indicator, not percent water.",
  "waterdrop",
  ["map", "chip", "chart"],
);

const STORM = mlCard(
  "ml-storm",
  2,
  "Storm Nowcaster",
  "Is it safe to go outside?",
  [
    "Quantile gradient boosting forecasts dust opacity 1 to 3 sols ahead",
    "28 pressure-tide features from the REMS station; Mars Year 34 global storm held out",
    "Spearman 0.77 to 0.80 and better than seasonal climatology",
  ],
  "A trend and early-warning indicator: it does not beat persistence on single-station data.",
  "storm",
  ["chart", "clock", "check"],
);

const VEINS = mlCard(
  "ml-veins",
  3,
  "Mineral Vein Detector",
  "Where to drill",
  [
    "DINOv2-small features and a logistic head flag bright-vein candidates in Curiosity photos",
    "117 audited Mastcam and MAHLI images from 22 sols, validated by sol",
    "ROC-AUC 0.85, precision 0.79, recall 0.66, permutation p = 0.002",
  ],
  "A visual candidate only: mineral identity needs ChemCam or CheMin.",
  "vein",
  ["eye", "camera", "chart"],
);

/** The three custom ML models on one slide (replaces the three single-model slides in the deck). */
const ML_MODELS: OverlayItem[] = [
  {
    id: "ml-all",
    kind: "grid",
    cols: 3,
    fromS: 0.4,
    toS: 21.6,
    kicker: "3 CUSTOM ML MODELS",
    title: "Trained on real NASA data",
    chips: [
      { icon: "waterdrop", label: "Hydration Prospector", detail: "Where to look for water: 1,567 Curiosity DAN stops plus CRISM, THEMIS and CTX. Spearman 0.58, error 0.37 against 0.49 for the baseline. A relative H/OH indicator, not percent water." },
      { icon: "storm", label: "Storm Nowcaster", detail: "Is it safe to go outside: dust opacity 1 to 3 sols ahead from REMS pressure tides; the Mars Year 34 storm held out. Spearman 0.77 to 0.80. A trend indicator: it does not beat persistence on one station." },
      { icon: "vein", label: "Mineral Vein Detector", detail: "Where to drill: DINOv2-small features flag bright veins in 117 audited Curiosity photos. ROC-AUC 0.85, precision 0.79, recall 0.66. A visual candidate only: minerals need ChemCam or CheMin." },
    ],
  },
  ...subs("ml1", [
    [0.4, 7.5, "We also trained three custom ML models on real Curiosity data: Hydration Prospector maps subsurface water from 1,567 neutron stops and orbital maps."],
    [7.5, 14.8, "Storm Nowcaster reads REMS pressure tides to forecast dust storms 1 to 3 sols ahead, tested on the Mars Year 34 global storm."],
    [14.8, 21.6, "And Mineral Vein Detector uses DINOv2 vision to flag ancient-water mineral veins in real rover photos, showing where to drill."],
  ]),
];

const CLOSING: OverlayItem[] = [
  PATCH("closing-patch", 0.3, 11.8),
  SUPPORTERS("closing-logos", 1.0, 11.8),
  {
    id: "closing",
    kind: "card",
    side: "center",
    fromS: 0.4,
    toS: 11.8,
    kicker: "TANGO HORIZON",
    icon: "rocket",
    title: "SAFETY, AUTONOMY, VOICE",
    subtitle: "tangohorizon.vercel.app",
    note: "github.com/agustindiazcano/nasa-mars-tango-horizon · NASA Space Apps Challenge, Buenos Aires",
  },
  ...subs("e1", [
    [0.4, 6.2, "Real NASA and USGS data, real Martian physics, three custom ML models, fourteen AI agents under verified safety, and full voice control."],
    [6.2, 11.6, "Tango Horizon: safety, autonomy, and voice to keep humanity alive on Mars. Try it live at tangohorizon.vercel.app."],
  ]),
];

export const DEMO_SCENES: readonly SceneDef[] = [
  {
    id: "C0",
    nameKey: "scene.c0",
    startS: 0,
    durationS: 10,
    layer: "optical",
    segments: [
      { fromS: 0, kind: "orbit", target: "launch-site", radius: 260, height: 60, startRad: -1.2, speed: 0.08, lookAboveM: 90 },
      { fromS: 5, kind: "aerial", target: "launch-site", offset: { x: 150, y: 25, z: -190 }, lookAboveM: 110 },
    ],
    overlay: COVER,
  },
  {
    id: "P0",
    nameKey: "scene.p0",
    startS: 20,
    durationS: 10,
    segments: [
      { fromS: 0, kind: "orbit", target: "base", radius: 95, height: 60, speed: 0.12, lookAboveM: 2 },
      { fromS: 5, kind: "aerial", target: "rover-1", offset: { x: 16, y: 5, z: 14 }, lookAboveM: 1.2 },
    ],
    overlay: PROBLEM,
  },
  {
    id: "A1",
    nameKey: "scene.a1",
    startS: 0,
    durationS: 18,
    segments: [
      { fromS: 0, kind: "orbit", target: "base", radius: 120, height: 70, speed: 0.07, lookAboveM: 2 },
      { fromS: 10, kind: "aerial", target: "launch-site", offset: { x: 240, y: 40, z: -210 }, lookAboveM: 95 },
    ],
    overlay: ARCHITECTURE,
  },
  {
    id: "W1",
    nameKey: "scene.w1",
    pov: "1st",
    startS: 56,
    durationS: 38,
    segments: [
      // Point of view of the player astronaut at head height, looking at the drone as it takes off and flies away.
      { fromS: 0, kind: "aerial", target: "crew-1", offset: { x: 0, y: 1.6, z: 0 }, lookAt: "drone-1", lookAboveM: 0 },
      { fromS: 26, kind: "follow", target: "drone-1", offset: { x: 18, y: 7, z: 18 }, lookAboveM: 0 },
    ],
    overlay: VOICE_TO_DRONE,
  },
  {
    id: "K1",
    nameKey: "scene.k1",
    startS: 0,
    durationS: 30,
    segments: [{ fromS: 0, kind: "orbit", target: "base", radius: 130, height: 60, speed: 0.05, lookAboveM: 2 }],
    overlay: CAPABILITIES,
  },
  {
    id: "Q1",
    nameKey: "scene.q1",
    stormTau: STORM_TAU_FULL,
    startS: 0,
    durationS: 14,
    segments: [
      { fromS: 0, kind: "orbit", target: "rover-1", radius: 16, height: 5, speed: 0.14, lookAboveM: 1.2 },
      { fromS: 7, kind: "orbit", target: "base", radius: 90, height: 35, speed: 0.08, lookAboveM: 3 },
    ],
    overlay: PREDICTIVE_RAG,
  },
  {
    id: "U1",
    nameKey: "scene.u1",
    startS: 0,
    durationS: 36,
    showHud: true,
    pov: "1st",
    segments: [
      // Head height of the walking player, looking where the script points the gaze (crew-4, sky, rover, drone).
      { fromS: 0, kind: "aerial", target: "crew-1", offset: { x: 0, y: 1.55, z: 0 }, lookAt: "u1-gaze", lookAboveM: 0 },
    ],
    overlay: HELMET_TOUR,
  },
  {
    id: "G1",
    nameKey: "scene.g1",
    startS: 0,
    durationS: 26,
    segments: [
      { fromS: 0, kind: "orbit", target: "base", radius: 110, height: 55, speed: 0.05, lookAboveM: 2 },
      { fromS: 13, kind: "aerial", target: "rover-1", offset: { x: 18, y: 6, z: 16 }, lookAboveM: 1.2 },
    ],
    overlay: DECISIONS,
  },
  {
    id: "F1",
    nameKey: "scene.f1",
    startS: 0,
    durationS: 28,
    segments: [{ fromS: 0, kind: "orbit", target: "base", radius: 140, height: 80, speed: 0.04, lookAboveM: 2 }],
    overlay: EVERYTHING,
  },
  {
    id: "O1",
    nameKey: "scene.o1",
    stormTau: STORM_TAU,
    startS: 48,
    durationS: 17,
    segments: [{ fromS: 0, kind: "orbit", target: ["base", "rescue-site"], radius: 900, height: 700, speed: 0.04 }],
    overlay: OPERATION_MAP,
  },
  {
    id: "V1",
    nameKey: "scene.v1",
    stormTau: STORM_TAU,
    startS: 55,
    durationS: 14,
    segments: [
      { fromS: 0, kind: "orbit", target: "crew-2", radius: 12, height: 3, speed: 0.2, lookAboveM: 1.2 },
      { fromS: 4.5, kind: "follow", target: "rescue-1", offset: { x: 12, y: 3.5, z: 11 }, lookAboveM: 1.2 },
      { fromS: 9.5, kind: "follow", target: "drone-1", offset: { x: 9, y: 4, z: 11 }, lookAboveM: 0 },
    ],
    overlay: VOICE_RESCUE,
  },
  {
    id: "R1",
    nameKey: "scene.r1",
    stormTau: STORM_TAU,
    startS: 64,
    durationS: 29,
    segments: [{ fromS: 0, kind: "orbit", target: ["base", "rescue-site"], radius: 900, height: 700, speed: 0.04 }],
    overlay: RESCUE_FLOW,
  },
  {
    id: "L0",
    nameKey: "scene.l0",
    stormTau: STORM_TAU,
    startS: 72,
    durationS: 33,
    segments: [{ fromS: 0, kind: "orbit", target: "launcher-1", radius: 40, height: 14, speed: 0.08, lookAboveM: 3 }],
    overlay: LIFE_SUPPORT_FLOW,
  },
  {
    id: "L1",
    nameKey: "scene.l1",
    stormTau: STORM_TAU,
    startS: 72,
    durationS: 46,
    hideLabels: true,
    segments: [
      { fromS: 0, kind: "aerial", target: "launcher-1", offset: { x: -12, y: 5, z: 16 }, lookAboveM: 3 },
      { fromS: 4.4, kind: "follow", target: "pod", offset: { x: 30, y: 10, z: 26 }, lookAboveM: 0 },
      // Side view of the landing point: the canopy comes down while SALERNO runs to it.
      { fromS: 13, kind: "aerial", target: ["pod-target", "pod-runner"], offset: rescueSideOffset(24, 12, -1), lookAboveM: 2 },
      // Pick-up and carry, side-on.
      { fromS: 22, kind: "follow", target: "pod-runner", offset: rescueSideOffset(10, 5, -1), lookAboveM: 0.8 },
      // Down at the casualty: the pod set beside him and connected.
      { fromS: 35, kind: "aerial", target: "crew-3", offset: rescueSideOffset(7, 6, -1), lookAboveM: 0.2 },
    ],
    overlay: LIFE_SUPPORT,
  },
  {
    id: "H1",
    nameKey: "scene.h1",
    startS: 52,
    durationS: 22,
    segments: [
      { fromS: 0, kind: "orbit", target: "crew-2", radius: 12, height: 3, speed: 0.16, lookAboveM: 1.2 },
      { fromS: 11, kind: "aerial", target: "pit", offset: { x: 10, y: 9, z: 10 }, lookAboveM: -2 },
    ],
    overlay: HEALTH,
  },
  {
    id: "M1",
    nameKey: "scene.m1",
    startS: 20,
    durationS: 25,
    layer: "hydration",
    segments: [{ fromS: 0, kind: "orbit", target: "base", radius: 520, height: 420, speed: 0.03, lookAboveM: 0 }],
    overlay: HYDRATION,
  },
  {
    id: "M2",
    nameKey: "scene.m2",
    startS: 100,
    durationS: 25,
    layer: "optical",
    segments: [{ fromS: 0, kind: "orbit", target: "base", radius: 140, height: 40, speed: 0.05, lookAboveM: 6 }],
    overlay: STORM,
  },
  {
    id: "M3",
    nameKey: "scene.m3",
    startS: 20,
    durationS: 25,
    layer: "optical",
    segments: [{ fromS: 0, kind: "orbit", target: "rover-1", radius: 14, height: 4, speed: 0.18, lookAboveM: 1.2 }],
    overlay: VEINS,
  },
  {
    id: "ML1",
    nameKey: "scene.ml1",
    stormTau: STORM_TAU_FULL,
    startS: 20,
    durationS: 22,
    layer: "hydration",
    segments: [{ fromS: 0, kind: "orbit", target: "base", radius: 520, height: 420, speed: 0.03, lookAboveM: 0 }],
    overlay: ML_MODELS,
  },
  {
    id: "T1",
    nameKey: "scene.t1",
    startS: 58,
    durationS: 14,
    layer: "optical",
    segments: [
      // Satellite-style top view: base, then the pit, then both at once.
      { fromS: 0, kind: "aerial", target: "base", offset: { x: 0, y: 190, z: 2 }, lookAboveM: 0 },
      { fromS: 4.5, kind: "aerial", target: "rescue-site", offset: { x: 0, y: 190, z: 2 }, lookAboveM: 0 },
      { fromS: 9, kind: "aerial", target: ["base", "rescue-site"], offset: { x: 0, y: 1250, z: 2 }, lookAboveM: 0 },
    ],
    overlay: STORM_ALERT,
  },
  {
    id: "T2",
    nameKey: "scene.t2",
    pov: "1st",
    startS: 226,
    stormTau: STORM_TAU_FULL,
    durationS: 10,
    segments: [
      // Helmet view looking at rescue-1 only: the towing itself is filmed side-on in S6.
      { fromS: 0, kind: "aerial", target: "crew-2", offset: { x: 0, y: 1.6, z: 0 }, lookAt: "rescue-1", lookAboveM: 1.2 },
    ],
    overlay: STORM_HELMET,
  },
  {
    id: "E1",
    nameKey: "scene.e1",
    stormTau: STORM_TAU_FULL,
    startS: 0,
    durationS: 12,
    segments: [{ fromS: 0, kind: "aerial", target: "launch-site", offset: { x: 150, y: 25, z: -190 }, lookAboveM: 110 }],
    overlay: CLOSING,
  },
];

/**
 * Scenes of the explained video in play order (6 min 20 s total); older takes stay selectable one by one.
 * Left out of Play all because they repeat another take: `K1`/`F1` (capabilities shown in action), `W1` (repeats `A1`
 * graph and `U1` drone order), `O1` (map shown in `S2`), `R1` (rescue summary), `L0` (pod flow) and `M1`-`M3` (shown
 * together in `ML1`). `T2` keeps only the helmet view and plays before `S6`, which films the towing side-on.
 */
export const DECK_ORDER: readonly string[] = [
  // Act I: Hook, problem and world
  "C0", "P0", "S1", "S2",
  // Act II: Multi-agent AI, voice in helmet, and MAGI-style 3-model GUARDIAN safety
  "A1", "U1", "G1",
  // Act III: Live autonomous rescue in a dust storm
  "S3", "H1", "V1", "T1", "S4", "L1", "S5", "T2", "S6", "S7",
  // Act IV: Predictive RAG, custom ML models, and closing
  "Q1", "ML1", "E1",
];
