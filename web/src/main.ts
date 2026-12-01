import { ASTRONAUT_START, BASE_ORIGIN, CREW4_START, fleetStartPos, LAUNCH_SITE_COORD, LAUNCHER_PRIMARY_COORD, READY_TERRAIN, RESCUE_SITE } from "@th/shared";
import { drawMapCallouts } from "./hud/mapCallouts";
import type { MapCalloutGroup } from "./demo/overlays";
import "./hud/hud.css";
import { createLoadingOverlay } from "./hud/loadingOverlay";
import { installHistoricalArchive } from "./hud/historicalArchive";
import { inject } from "@vercel/analytics";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { apiUrl } from "./api";
import { ASR_LOCALE, getLang, onLangChange, setLang, t, type Lang } from "@th/shared";
import { AIRCRAFT_GROUNDING_TAU, C, leakTimeline, planRoute, stepSuitTelemetry } from "@th/shared";
import type { ArmSkillId, LayerId, RouteDisplay } from "@th/shared";
import { createDemoDeck } from "./hud/demoDeck";
import { TacticalHud } from "./hud/hud";
import { CartographyRenderer, MAP_CROP, MAP_HEIGHT, MAP_WIDTH, type AgentRoute, type CartographyRoute } from "./hud/cartography";
import { ChatSessionManager, SessionStore } from "./data/sessionStore";
import { ScreenRelay } from "./remote/screenRelay";
import { MissionStore } from "./state";
import { VoiceController } from "./voice/voiceController";
import { AstronautProc } from "./world/astronautProc";
import { BaseProc } from "./world/baseProc";
import { CrewProc } from "./world/crewProc";
import { CINEMATIC_CAM_IDS, CinematicCams, type CinematicCamId } from "./world/cinematicCams";
import { FleetProc } from "./world/fleetProc";
import { LaunchSiteProc } from "./world/launchSiteProc";
import { PitProc } from "./world/pitProc";
import { podRunnerAt } from "./world/podPickup";
import {
  casualtyApproach,
  CREW2_RIM_POS,
  DRONE_STANDOFF_M,
  RescueScenario,
  rescueSurfaceOffsetAt,
  rescueEventTimeS,
  rescueTauAt,
  type RescueView,
} from "./world/rescueScenario";
import { formatCoordinates } from "./world/terrainValidation";
import { ScenePanel } from "./hud/scenePanel";
import { AgentChat } from "./hud/agentChat";
import { CannonFx } from "./demo/lifeSupportFx";
import { OverlayLayer } from "./demo/overlayLayer";
import { NarrationFeeder, buildNarration, type NarrationCtx } from "./world/rescueNarration";
import { models } from "./world/modelLibrary";
import { buildChartModel, fetchStormForecast, stormVerdict, type StormForecastData } from "./hud/stormForecast";
import { drawForecastAnimated } from "./demo/forecastChart";
import { SceneDirector } from "./world/sceneDirector";
import { U1_CREW4, U1_ORDERS, U1_ROCK_ID, U1_ROCK_ORDER_S, U1_ROVER2_GOAL, U1_ROVER2_ORDER_S, U1_ROVER2_WAIT, U1_TYPE_CPS, u1Drone, u1Gaze, u1PickLane, u1TypeS, u1Walker, laneOffset } from "./world/uiTourScript";
import { VehicleDust } from "./world/vehicleDust";
import { RescueLitter, litterTilt } from "./world/rescueLitter";
import { PodBallistics } from "./world/podBallistics";
import { RocksProc } from "./world/rocksProc";
import { DecorRobots } from "./world/decorRobots";
import { rescuePitRockOptions } from "./world/rockPlacement";
import { createSkyCraneToggle, SkyCraneProc } from "./world/skyCraneProc";
import { SkyDust } from "./world/skyDust";
import { TerrainProc } from "./world/terrainProc";

inject({ mode: import.meta.env.DEV ? "development" : "production" });

const canvas = document.getElementById("scene-canvas") as HTMLCanvasElement;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.35;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.1, 30000);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.34,
  0.52,
  0.82,
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

let reelModeActive = false;
function applyViewportSize(): void {
  const h = window.innerHeight;
  const w = reelModeActive ? Math.min(window.innerWidth, Math.round((h * 9) / 16)) : window.innerWidth;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
  bloomPass.resolution.set(w, h);
}
window.addEventListener("resize", applyViewportSize);

async function boot(): Promise<void> {
const store = new MissionStore();
const terrain = new TerrainProc(scene);
const loading = createLoadingOverlay();
terrain.mesh.visible = false;
terrain.markersGroup.visible = false;
let leaving = false;
const cancel = () => terrain.loader.cancel();
window.addEventListener("pagehide", () => { leaving = true; cancel(); loading.destroy(true); }, { once: true });
let loaded = false;
while (!loaded) {
  const cancelButton = document.createElement("button");
  cancelButton.textContent = "Cancel terrain download";
  cancelButton.onclick = cancel;
  loading.setAction(cancelButton, "cancel");
  loaded = await terrain.tryLoadRealDem("/data/terrain", message => {
    loading.setStatus(message);
    loading.setAction(cancelButton, "cancel");
  });
  if (leaving) return;
  if (!loaded) {
    loading.setStatus(
      terrain.loader.state === "cancelled"
        ? "Terrain download cancelled."
        : `Terrain unavailable: ${terrain.loadError}.`,
    );
    const retry = document.createElement("button");
    retry.textContent = "Retry terrain download";
    loading.setAction(retry, "retry");
    await new Promise<void>(resolve => retry.addEventListener("click", () => { retry.disabled = true; resolve(); }, { once: true }));
  }
}
store.terrain = { ...READY_TERRAIN };
loading.setAction(null);
loading.setStatus("Loading HiRISE orthoimage");
try { await terrain.loadOptical(); }
catch { store.pushAlert("warn", "Orthoimage unavailable; optical colors are a design approximation"); }
if (leaving) return;
loading.setStatus("Loading scientific rasters & MSL DAN stations");
const rasterStatus = await terrain.loadRealRasters("/data/terrain");
if (leaving) return;
if (!rasterStatus.rastersOk) {
  store.pushAlert("warn", "Scientific rasters unavailable; using DEM-derived fallback layers");
}
if (rasterStatus.danCount > 0) {
  store.pushAlert("info", `Loaded ${rasterStatus.danCount} in-scene MSL DAN hydration stations`);
}
store.pushAlert("info", `Terrain ready: ${READY_TERRAIN.version}. HiRISE 2048x2048 DEM verified; adaptive chunked LOD active.`);
terrain.mesh.visible = true;
terrain.markersGroup.visible = true;
loading.destroy();
installHistoricalArchive();

const skyDust = new SkyDust(scene);
const astronaut = new AstronautProc(terrain, camera, canvas);
scene.add(astronaut.group);

const baseProc = new BaseProc(scene, terrain);
const launchSite = new LaunchSiteProc(scene, terrain);
new PitProc(scene, terrain);
const crew = new CrewProc(scene, terrain);
const litter = new RescueLitter(scene);
const podLauncherOrigin = baseProc.launcherOrigins[0] ?? [LAUNCHER_PRIMARY_COORD.x, LAUNCHER_PRIMARY_COORD.z, 6];
const LIFE_SUPPORT_IMPACT_OFFSET_M = 32;
const podImpactPos = (() => {
  const [lx, lz] = podLauncherOrigin;
  const ux = lx - RESCUE_SITE.x;
  const uz = lz - RESCUE_SITE.z;
  const n = Math.hypot(ux, uz) || 1;
  return {
    x: RESCUE_SITE.x + (ux / n) * LIFE_SUPPORT_IMPACT_OFFSET_M,
    z: RESCUE_SITE.z + (uz / n) * LIFE_SUPPORT_IMPACT_OFFSET_M,
  };
})();
const rescueRocks = rescuePitRockOptions();
const podLandingExclusions = [
  { x: podImpactPos.x, z: podImpactPos.z, r: 16 },
  { x: (CREW2_RIM_POS.x + podImpactPos.x) * 0.5, z: (CREW2_RIM_POS.z + podImpactPos.z) * 0.5, r: 9 },
];
const rocks = new RocksProc(scene, terrain, {
  extraClusters: rescueRocks.clusters,
  extraExclusions: [...rescueRocks.exclusions, ...podLandingExclusions],
});
// Decorative ground robots (the team rover-new.glb at robot scale, procedurally weathered).
const decor = new DecorRobots(scene, terrain, {
  avoid: rocks.placements.filter((r) => r.tier !== "small").map((r) => ({ x: r.x, z: r.z, r: Math.max(r.sx, r.sz) })),
});
const skyCrane = new SkyCraneProc(scene, terrain);
createSkyCraneToggle(() => {
  skyCrane.setVisible(!skyCrane.visible);
  return skyCrane.visible;
});
const podBallistics = new PodBallistics(scene, terrain, podLauncherOrigin);
// The pod uses the single white rocket model (cut from model-1) instead of the procedural capsule.
void models.spawnSingleRocket(1.9).then((rocket) => {
  if (rocket) podBallistics.setPodModel(rocket);
});
const cannonFx = new CannonFx(scene);
const overlayLayer = new OverlayLayer();
/** The scripted life-support shot (scene `L1`) fires once per take, 4 s after the scene starts. */
let lifeSupportShot = false;
/** True while `crew-4` is driven by the storm scene `T2` (walks beside SALERNO to rescue-1). */
let crew4Scripted = false;
/** Scene `U1` (helmet UI tour): scripted walk of the player, natural-language UI voice demo, drone and rover orders. */
let u1Active = false;
let u1SavedLang: Lang = "en";
const u1Flags = { rock: false, rover2: false, uiStep: -1, stage: new Map<number, number>() };
/** Rocks (medium and large) that the scripted walk must stay out of, with a margin for the body and the camera. */
let u1Lane = 0;
const u1Avoid = rocks.placements.filter((r) => r.tier !== "small").map((r) => ({ x: r.x, z: r.z, r: Math.max(r.sx, r.sz) + 1.6 }));
const LIFE_SUPPORT_FIRE_S = 4;
/** Takes that start after the `L1` landing show the delivered pod beside the casualty. */
const POD_DELIVERED_AFTER_S = 118;
/** The casualty is dragged out of the pit from scenario 232 s; later takes no longer show the pod. */
const POD_DELIVERED_UNTIL_S = 240;
const CASUALTY_APPROACH = casualtyApproach();

/** Lays the delivered pod on the pit floor beside the casualty. */
function restDeliveredPod(): void {
  const r = CASUALTY_APPROACH.podRest;
  podBallistics.rest(r.x, terrain.heightAt(r.x, r.z) + rescueSurfaceOffsetAt(r.x, r.z), r.z, r.yaw);
}

/** Scene `L1`: SALERNO runs to the landed pod and stops beside it (no carry/drag; the scene cuts cleanly after approach). */
function updatePodRunner(sceneS: number): void {
  const tele = store.podTelemetry;
  if (!lifeSupportShot || (!podBallistics.profile() && !podBallistics.landed)) return;
  const st = podRunnerAt(sceneS, null, {
    start: CREW2_RIM_POS,
    pod: { x: tele.impactX, z: tele.impactZ },
    carry: [CASUALTY_APPROACH.rampTop, CASUALTY_APPROACH.beside],
  });
  const yOff = rescueSurfaceOffsetAt(st.x, st.z);
  crew.place("crew-2", st.x, st.z, st.yaw, st.pose, { yOffset: yOff, run: st.run });
}

function fireLifeSupportShot(): void {
  lifeSupportShot = true;
  const [lx, lz, ly] = podLauncherOrigin;
  const tx = podImpactPos.x;
  const tz = podImpactPos.z;
  // The pod only lands: nothing comes out of it (no opening animation).
  const tele = podBallistics.launch(tx, tz, store.env.pressure_pa, store.env.air_temp_k, store.env.wind_ms, store.env.wind_dir_rad);
  if (!tele) return;
  store.podTelemetry = tele;
  const dir = new THREE.Vector3(tx - lx, 0, tz - lz).normalize().multiplyScalar(Math.SQRT1_2);
  dir.y = Math.SQRT1_2;
  cannonFx.fire(new THREE.Vector3(lx, ly, lz).addScaledVector(dir, 3), dir);
}

/** Shows or hides every floating name tag (crew, robots, targets), e.g. for first-person takes that need a clear view. */
let worldLabelsVisible = true;
function setWorldLabels(visible: boolean): void {
  worldLabelsVisible = visible;
  scene.traverse((o) => {
    if (o.userData.isLabel) o.visible = visible;
  });
}

function resetDemoEffects(): void {
  lifeSupportShot = false;
  vehicleDust.reset();
  overlayLayer.clear();
  podBallistics.reset();
  cannonFx.reset();
}

const vehicleDust = new VehicleDust();
scene.add(vehicleDust.group);
const fleet = new FleetProc(scene, terrain, (ev, skill) => {
  if (ev === "core_acquired" || ev === "sample_acquired") {
    store.samples.push({
      id: `SMP-${store.samples.length + 1}`,
      label: `${skill} sample`,
      x: astronaut.pos.x,
      z: astronaut.pos.z,
      met_s: store.metS,
      mass_kg: 0.45,
      hydration_index: terrain.hydrationAt(astronaut.pos.x, astronaut.pos.z),
    });
    store.astronaut.load_kg += 0.45;
    store.lastDrillDepthCm = skill === "drill" ? 5.2 : store.lastDrillDepthCm;
    store.pushAlert("info", `ROVER-3: ${ev} (${store.samples.length} logged)`);
  } else if (ev === "tool_offered") {
    store.pushAlert("info", "ROVER-3: Tool offered at crew hand height (1.1 m)");
  } else if (ev === "photo_taken") {
    void captureAndInspectVision("rover-3", "Inspect wrist target and nearby geology");
  }
});

async function captureAndInspectVision(
  unitId: string,
  question: string,
): Promise<{ speech: string; injection: boolean }> {
  const normId = unitId === "helmet" ? "astronaut" : unitId;
  const dataUrl =
    normId === "astronaut"
      ? astronaut.captureHelmetCamera(renderer, scene)
      : fleet.captureRoverCamera(renderer, normId);
  store.activeVisionUnitId = normId;
  store.roverPreviewUrl = dataUrl;
  store.roverPreviewCaption = "Analyzing camera frame...";
  store.injectionBlockedBanner = false;
  hud.openRoverModal();

  try {
    const apiLang = ASR_LOCALE[getLang()];
    const res = await fetch(apiUrl("/api/agent/vision"), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        unit_id: normId,
        image: dataUrl,
        question,
        lang: apiLang,
      }),
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const out = (await res.json()) as { speech: string; injection: boolean };
    if (!out || typeof out.speech !== "string" || !out.speech.trim()) {
      throw new Error("Invalid vision response");
    }
    store.injectionBlockedBanner = Boolean(out.injection);
    store.roverPreviewCaption = out.speech;
    if (out.injection) {
      store.pushAlert("crit", `${t("agents.injection_blocked")} (${unitId})`, "GUARDIAN");
      store.setTrace(
        [
          { t: Date.now(), agent: `ROBOT.${unitId}`, kind: "tool", detail: { tool: "capture_image", unit_id: unitId } },
          {
            t: Date.now() + 2,
            agent: "GUARDIAN",
            kind: "verdict",
            detail: { type: "vision_sign_command", verdict: { decision: "deny", reason: "Prompt injection in camera frame", by: "judge" } },
          },
        ],
        ["BASE", `ROBOT.${unitId}`, "GUARDIAN"],
      );
    }
    store.notify();
    return out;
  } catch {
    const speech = t("voice.vision_offline");
    store.roverPreviewCaption = speech;
    store.pushAlert("warn", speech, normId === "astronaut" ? "SUIT.VISION" : `ROBOT.${normId}`);
    store.notify();
    return { speech, injection: false };
  }
}

const voice = new VoiceController(store, {
  onVisionRequest: captureAndInspectVision,
  slopeAt: (x, z) => terrain.slopeAt(x, z),
});
const sessionStore = new SessionStore();
const sessionManager = new ChatSessionManager(store, sessionStore, voice);
await sessionManager.restoreLastSession();

function planAndDrawRoute(toX: number, toZ: number, doseWeight = 0.4): RouteDisplay | null {
  const grid = terrain.buildRouteGrid();
  const start = terrain.worldToCell(astronaut.pos.x, astronaut.pos.z);
  const goal = terrain.worldToCell(toX, toZ);
  const res = planRoute(grid, start, goal, {
    bodyKg: store.astronaut.body_kg,
    loadKg: store.astronaut.load_kg,
    speed: 1.2,
    maxSlopeDeg: 28,
    doseWeight,
  });
  if (!res) return null;
  const points = res.path.map((idx) => terrain.cellToWorld(idx));
  terrain.setRoute(points);
  return {
    points,
    distanceM: res.distanceM,
    timeS: res.timeS,
    o2Kg: res.o2Kg,
    meanSvf: res.meanSvf,
    algorithm: "A* (8-dir energy + SVF)",
  };
}

let leakEscalated = false;

function sealSuitLeak(sourceLabel: string): void {
  if (store.leakDiameterM <= 0) return;
  store.leakDiameterM = 0;
  store.emergencyResponseActive = false;
  store.suit.suit_pressure_pa = C.suit_p_nominal.value;
  store.suit.o2_primary_kg = store.suit.o2_primary_cap_kg;
  store.suit.o2_reserve_kg = store.suit.o2_reserve_cap_kg;
  store.activeScenario = "none";
  store.pushAlert("info", `${t("alert.rescued")} (${sourceLabel})`);
  void voice.radio.say(t("alert.rescued"));
}

store.setHooks({
  onLayerChange: (layer: LayerId) => terrain.setLayer(layer),
  onShowRoute: (toX, toZ) => planAndDrawRoute(toX, toZ),
  onDispatch: (unitId, x, z, task) => {
    let plannedMsg = "";
    let arrivalCoords = { x: Math.round(x), z: Math.round(z) };
    const ok = fleet.dispatchTo(
      unitId,
      x,
      z,
      task,
      () => {
        if (task === "rescue" && store.leakDiameterM > 0) {
          sealSuitLeak(`${unitId} arrived`);
        } else {
          store.pushAlert("info", `${unitId}: arrived (${task}) at (${arrivalCoords.x}, ${arrivalCoords.z})`);
        }
      },
      {
        astronautPos: { x: astronaut.pos.x, z: astronaut.pos.z },
        drawRoute: !store.activeRoute,
        onPlanned: (info) => {
          arrivalCoords = { x: Math.round(info.x), z: Math.round(info.z) };
          const dist = Math.round(info.distanceM);
          const eta = Math.max(1, Math.round(info.etaS));
          plannedMsg = `${unitId}: dispatched (${task}) -> (${arrivalCoords.x}, ${arrivalCoords.z}), ${dist} m, ETA ${eta} s`;
        },
      },
    );
    if (ok && plannedMsg) {
      store.pushAlert("info", plannedMsg);
    }
  },
  onLaunchPod: (tx, tz, payload) => {
    if (store.leakDiameterM > 0) store.emergencyResponseActive = true;
    const dist = Math.hypot(tx - astronaut.pos.x, tz - astronaut.pos.z);
    if (dist < C.pod_keepout_m.value) {
      store.pushAlert("warn", `Pod aim shifted outside ${C.pod_keepout_m.value} m keep-out ring`);
      tx = astronaut.pos.x + C.pod_keepout_m.value + 4;
    }
    const tele = podBallistics.launch(
      tx,
      tz,
      store.env.pressure_pa,
      store.env.air_temp_k,
      store.env.wind_ms,
      store.env.wind_dir_rad,
      () => {
        store.pushAlert(
          "info",
          `8.0 kg Life-Support Pod (${payload}: 4.0 kg O2 COPV, 1.2 kg LiOH, 1.0 kg battery, 0.35 kg patch) landed (${tele?.impactSpeed.toFixed(1)} m/s)`,
        );
        if (store.leakDiameterM > 0) sealSuitLeak("8.0 kg Life-Support Pod delivered");
      },
    );
    if (tele) {
      store.podTelemetry = tele;
      store.pushAlert("info", `8.0 kg Pod launched: ETA ${tele.flightTimeS.toFixed(1)} s, drift ${tele.windDriftM.toFixed(1)} m`);
    }
  },
  onDeployBeacons: (beacons, mode) => {
    const pts =
      beacons.length > 0
        ? beacons
        : [
            { id: "BCN-1", x: Math.round(BASE_ORIGIN.x + (astronaut.pos.x - BASE_ORIGIN.x) * 0.75), z: Math.round(BASE_ORIGIN.z + (astronaut.pos.z - BASE_ORIGIN.z) * 0.75) },
            { id: "BCN-2", x: Math.round(BASE_ORIGIN.x + (astronaut.pos.x - BASE_ORIGIN.x) * 0.5), z: Math.round(BASE_ORIGIN.z + (astronaut.pos.z - BASE_ORIGIN.z) * 0.5) },
            { id: "BCN-3", x: Math.round(BASE_ORIGIN.x + (astronaut.pos.x - BASE_ORIGIN.x) * 0.25), z: Math.round(BASE_ORIGIN.z + (astronaut.pos.z - BASE_ORIGIN.z) * 0.25) },
            { id: "BCN-4", x: BASE_ORIGIN.x, z: BASE_ORIGIN.z },
          ];
    terrain.setBeacons(pts);
    terrain.setRoute([{ x: astronaut.pos.x, z: astronaut.pos.z }, ...pts.map((b) => ({ x: b.x, z: b.z }))]);
    store.pushAlert(
      "info",
      `${pts.length} solid-state 505/615 nm LED + 6.5 GHz UWB beacons (${(pts.length * 0.25).toFixed(2)} kg) deployed via ${mode}`,
      "EVA-PLANNER",
    );
  },
  onUnitAction: (unitId, action, args) => {
    const unit = fleet.get(unitId);
    if (!unit) return;
    const here = { x: unit.object.position.x, z: unit.object.position.z };
    const me = { x: astronaut.pos.x, z: astronaut.pos.z };
    const dir: Record<string, [number, number]> = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] };
    const nx = typeof args.x === "number" ? args.x : undefined;
    const nz = typeof args.z === "number" ? args.z : undefined;
    const target = nx !== undefined && nz !== undefined ? { x: nx, z: nz } : null;
    const standOff = () => {
      const d = Math.hypot(here.x - me.x, here.z - me.z) || 1;
      return { x: me.x + ((here.x - me.x) / d) * 5, z: me.z + ((here.z - me.z) / d) * 5 };
    };
    const note = (text: string) => store.pushAlert("info", `${unitId}: ${text}`);
    const go = (p: { x: number; z: number }, task: string, done?: string) => {
      let plannedMsg = "";
      fleet.dispatchTo(unitId, p.x, p.z, task, done ? () => note(done) : undefined, {
        astronautPos: me,
        drawRoute: !store.activeRoute,
        onPlanned: (info) => {
          if (info.distanceM > 1) {
            const dist = Math.round(info.distanceM);
            const eta = Math.max(1, Math.round(info.etaS));
            plannedMsg = `dispatched (${task}) -> (${Math.round(info.x)}, ${Math.round(info.z)}), ${dist} m, ETA ${eta} s`;
          }
        },
      });
      if (plannedMsg) note(plannedMsg);
    };
    switch (action) {
      case "takeoff":
        if (typeof args.altitude_m === "number") unit.targetAltitude = args.altitude_m;
        go(here, "takeoff");
        note(`airborne, climbing to ${args.altitude_m ?? 14} m`);
        break;
      case "land":
        go(here, "land");
        note("landing");
        break;
      case "photograph_area": {
        const d = dir[String(args.heading ?? "")] ?? [0, 0];
        go(target ?? { x: here.x + d[0] * 60, z: here.z + d[1] * 60 }, "photograph", "photo captured");
        break;
      }
      case "hover_overwatch":
        go(me, "overwatch", "overwatch on station above the astronaut");
        break;
      case "follow_astronaut":
        go(standOff(), "follow", "in position, 5 m from the astronaut");
        break;
      case "deliver_supplies":
        go(standOff(), "deliver", "supplies delivered at 5 m");
        break;
      case "return_to_base":
        go({ x: BASE_ORIGIN.x, z: BASE_ORIGIN.z }, "return", "back at base");
        break;
      case "survey_area":
        go(target ?? me, "survey", "survey complete");
        break;
      case "hold_position":
        go(here, "hold");
        note("holding position");
        break;
      case "relay_comms":
        go(target ?? me, "relay", "relay node online");
        break;
    }
  },
  onDispatchOverwatch: (unitId, x, z, altitudeM) => {
    const unit = fleet.get(unitId);
    if (!unit) return;
    unit.targetAltitude = altitudeM;
    fleet.dispatchTo(unitId, x, z, "overwatch", () => store.pushAlert("info", `${unitId}: on overwatch station at (${Math.round(x)}, ${Math.round(z)})`));
    store.pushAlert("info", `${unitId}: overwatch dispatched, ${Math.round(altitudeM)} m altitude, 25 m crew standoff`, "BASE");
  },
  onDeployRescueRobot: (unitId, x, z) => {
    fleet.setRescueBotStowed(false);
    fleet.dispatchTo(unitId, x, z, "rescue", () => store.pushAlert("info", `${unitId}: at the casualty position`));
    store.pushAlert("info", `${unitId}: deployed from rescue-1 toward (${Math.round(x)}, ${Math.round(z)})`, "BASE");
  },
  onArmSkill: (skill: ArmSkillId, targetId: string, item?: string) => {
    fleet.executeArmSkill(skill, targetId, astronaut.pos, astronaut.yaw, item);
  },
  onCaptureVision: (unitId: string, question?: string) => {
    const q =
      question ||
      (unitId === "astronaut"
        ? "Describe what the astronaut is seeing through the helmet visor camera"
        : `Describe what ${unitId} onboard camera sees`);
    void captureAndInspectVision(unitId, q).then((res) => {
      store.pushTranscript("base", res.speech, true, {
        route: unitId === "astronaut" ? ["SUIT.VISION"] : [`ROBOT.${unitId}`],
        lang: getLang(),
      });
      void voice.radio.say(res.speech);
    });
  },
  onStopAll: () => fleet.stopAll(),
});

const rescue = new RescueScenario({
  heightAt: (x, z) => terrain.heightAt(x, z),
  getCrew1: () => ({ x: astronaut.pos.x, z: astronaut.pos.z }),
  onEvent: (ev) => store.pushAlert(ev.level, ev.text, ev.source),
});
store.rescue = rescue;

// Scene director: recorded takes of the rescue (plan 22, section 3.1). It seeks the scenario, drives the camera
// and hands the clock to the normal simulation step by marking the rescue scenario as active.
/**
 * Operation map (scene `O1`): the HUD cartography with the live fleet and crew, plus the route that A* finds for
 * rescue-1 over the terrain slope grid, from the base to a point 30 m short of the pit rim.
 */
const opsMap = new CartographyRenderer(terrain);
opsMap.labelScale = 1.55;
// The map is drawn on a full-size canvas and only the map square (no sidebar) is copied into the slides.
const opsCanvas = document.createElement("canvas");
opsCanvas.width = MAP_WIDTH;
opsCanvas.height = MAP_HEIGHT;
let opsRoute: CartographyRoute | null | undefined;
function operationRoute(): CartographyRoute | null {
  if (opsRoute !== undefined) return opsRoute;
  opsRoute = null;
  const s = fleetStartPos("rescue-1");
  const dx = s.x - RESCUE_SITE.x;
  const dz = s.z - RESCUE_SITE.z;
  const n = Math.hypot(dx, dz) || 1;
  const goal = { x: RESCUE_SITE.x + (dx / n) * 30, z: RESCUE_SITE.z + (dz / n) * 30 };
  const res = planRoute(terrain.buildRouteGrid(), terrain.worldToCell(s.x, s.z), terrain.worldToCell(goal.x, goal.z), {
    bodyKg: 4500,
    loadKg: 0,
    speed: 5.5,
    maxSlopeDeg: 16,
    doseWeight: 0,
  });
  if (res) opsRoute = { algorithm: "A* (8-direction search, slope and energy cost)", points: res.path.map((idx) => terrain.cellToWorld(idx)) };
  return opsRoute;
}
/** Routes the agents chose for the rescue: rescue-1 by A*, the two drones straight at their 25 m standoff, the robot. */
let agentRouteList: AgentRoute[] | undefined;
function agentRoutes(): AgentRoute[] {
  if (agentRouteList) return agentRouteList;
  const list: AgentRoute[] = [];
  const main = operationRoute();
  const pit = RESCUE_SITE;
  const standoff = (from: { x: number; z: number }, m: number) => {
    const dx = from.x - pit.x;
    const dz = from.z - pit.z;
    const n = Math.hypot(dx, dz) || 1;
    return { x: pit.x + (dx / n) * m, z: pit.z + (dz / n) * m };
  };
  if (main) {
    list.push({ label: "rescue-1 · A*", color: "#0a6f86", points: main.points });
    const end = main.points[main.points.length - 1];
    list.push({ label: "rescue-bot-1 · to the pit", color: "#c2410c", points: [end, pit], dashed: true });
  }
  for (const [id, color] of [["drone-1", "#5b2a86"], ["drone-2", "#9333ea"]] as const) {
    const s = fleetStartPos(id);
    list.push({ label: `${id} · overwatch`, color, points: [s, standoff(s, 25)], dashed: true });
  }
  if (main) agentRouteList = list;
  return list;
}
/** Side view of the pod launch: terrain profile, full arc (dashed), flown part, canopy point, launcher and astronaut. */
overlayLayer.setArcDrawer((ctx, w, h) => {
  ctx.clearRect(0, 0, w, h);
  const prof = podBallistics.profile();
  const [lx, lz] = podLauncherOrigin;
  const gx = lx - RESCUE_SITE.x;
  const gz = lz - RESCUE_SITE.z;
  const gn = Math.hypot(gx, gz) || 1;
  const tx = RESCUE_SITE.x + (gx / gn) * LIFE_SUPPORT_IMPACT_OFFSET_M;
  const tz = RESCUE_SITE.z + (gz / gn) * LIFE_SUPPORT_IMPACT_OFFSET_M;
  const range = Math.hypot(tx - lx, tz - lz);
  const pts = prof?.points ?? [];
  const ux = (tx - lx) / (range || 1);
  const uz = (tz - lz) / (range || 1);
  const dist = (p: { x: number; z: number }) => (p.x - lx) * ux + (p.z - lz) * uz;
  const groundAtD = (d: number) => terrain.heightAt(lx + ux * d, lz + uz * d);
  const maxY = pts.length ? Math.max(...pts.map((p) => p.y)) : terrain.heightAt(lx, lz) + 120;
  let gMin = Infinity;
  for (let i = 0; i <= 40; i++) gMin = Math.min(gMin, groundAtD((range * i) / 40));
  const padL = 56;
  const padR = 40;
  const padT = 62;
  const padB = 56;
  const X = (d: number) => padL + (d / Math.max(1, range)) * (w - padL - padR);
  const Y = (y: number) => h - padB - ((y - gMin) / Math.max(1, maxY - gMin + 6)) * (h - padT - padB);
  const sky = ctx.createLinearGradient(0, padT, 0, h - padB);
  sky.addColorStop(0, "rgba(120, 200, 230, 0.05)");
  sky.addColorStop(1, "rgba(255, 179, 107, 0.1)");
  ctx.fillStyle = sky;
  ctx.fillRect(padL, padT, w - padL - padR, h - padT - padB);
  ctx.beginPath();
  ctx.moveTo(X(0), h - 4);
  for (let i = 0; i <= 80; i++) ctx.lineTo(X((range * i) / 80), Y(groundAtD((range * i) / 80)));
  ctx.lineTo(X(range), h - 4);
  ctx.closePath();
  ctx.fillStyle = "rgba(168, 98, 58, 0.85)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 210, 160, 0.9)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = "600 15px Rajdhani, sans-serif";
  ctx.textBaseline = "middle";
  const lY = Y(groundAtD(0));
  const aY = Y(groundAtD(range));
  ctx.fillStyle = "#ffb800";
  ctx.fillRect(X(0) - 7, lY - 14, 14, 14);
  ctx.textAlign = "left";
  ctx.fillText("LIFE SUPPORT LAUNCHER", X(0) - 4, lY + 22);
  ctx.textAlign = "right";
  ctx.fillStyle = "#8fd9d2";
  ctx.beginPath();
  ctx.arc(X(range), aY - 12, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(X(range) - 4, aY - 8, 8, 8);
  ctx.fillText("ASTRONAUT", X(range) + 8, aY + 22);
  const kx = X(Math.max(0, range - 15));
  ctx.strokeStyle = "rgba(255, 77, 94, 0.9)";
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(kx, aY - 70);
  ctx.lineTo(kx, aY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "rgba(255, 120, 130, 0.95)";
  ctx.textAlign = "right";
  ctx.fillText("15 m keep-out", kx - 6, aY - 60);
  ctx.textAlign = "left";
  ctx.fillStyle = "#f3ece3";
  ctx.font = "700 17px Rajdhani, sans-serif";
  if (!prof || pts.length < 2) {
    ctx.fillText(`Armed · 45° elevation · 90 m/s · target ${range.toFixed(0)} m away`, padL, 24);
    return;
  }
  ctx.strokeStyle = "rgba(143, 217, 210, 0.55)";
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(X(dist(p)), Y(p.y)) : ctx.lineTo(X(dist(p)), Y(p.y))));
  ctx.stroke();
  ctx.setLineDash([]);
  const flown = pts.filter((p) => p.t <= prof.elapsedS);
  if (flown.length > 1) {
    ctx.strokeStyle = "#ffb36b";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    flown.forEach((p, i) => (i === 0 ? ctx.moveTo(X(dist(p)), Y(p.y)) : ctx.lineTo(X(dist(p)), Y(p.y))));
    ctx.stroke();
  }
  const cur = flown[flown.length - 1] ?? pts[0];
  const cx = X(dist(cur));
  const cy = Y(cur.y);
  const top = pts.reduce((m, p) => (p.y > m.y ? p : m), pts[0]);
  ctx.fillStyle = "rgba(243, 236, 227, 0.95)";
  ctx.textAlign = "center";
  ctx.font = "600 15px Rajdhani, sans-serif";
  ctx.fillText(`apogee ${Math.round(top.y - groundAtD(0))} m`, X(dist(top)), Y(top.y) - 14);
  if (prof.deployedAtS !== null) {
    const dp = pts.find((p) => p.t >= (prof.deployedAtS as number)) ?? pts[pts.length - 1];
    ctx.strokeStyle = "rgba(255, 122, 47, 0.95)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(X(dist(dp)), Y(dp.y) - 6, 9, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = "rgba(255, 190, 150, 0.95)";
    ctx.fillText("parachute opens", X(dist(dp)), Y(dp.y) - 30);
  }
  const open = prof.deployedAtS !== null && prof.elapsedS >= prof.deployedAtS;
  const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, 16);
  glow.addColorStop(0, "rgba(255, 240, 200, 1)");
  glow.addColorStop(1, "rgba(255, 140, 60, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fill();
  if (open) {
    ctx.strokeStyle = "#ff7a2f";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy - 16, 13, Math.PI, 0);
    ctx.stroke();
  }
  ctx.textAlign = "left";
  ctx.fillStyle = "#f3ece3";
  ctx.font = "700 17px Rajdhani, sans-serif";
  const alt = Math.max(0, cur.y - groundAtD(Math.max(0, Math.min(range, dist(cur)))));
  ctx.fillText(`T+${prof.elapsedS.toFixed(0)} s of ${prof.flightTimeS.toFixed(0)} s   ·   altitude ${alt.toFixed(0)} m   ·   range ${dist(cur).toFixed(0)} m of ${range.toFixed(0)} m`, padL, 24);
});

let stormForecastData: StormForecastData | null = null;
void fetchStormForecast().then((d) => {
  stormForecastData = d;
});
overlayLayer.setForecastDrawer((ctx, w, h, t) => {
  if (!stormForecastData) {
    ctx.clearRect(0, 0, w, h);
    return;
  }
  const verdict = stormVerdict(stormForecastData, store.env.tau).verdict;
  drawForecastAnimated(ctx, w, h, buildChartModel(stormForecastData), verdict, t);
});

/** World points of a map callout group (the members that get a ring on the live map). */
function calloutWorldPoints(g: MapCalloutGroup): { x: number; z: number }[] {
  const units = (kinds: string[]) => store.fleet.filter((u) => kinds.includes(u.kind));
  switch (g) {
    case "base":
      return [BASE_ORIGIN];
    case "crew":
      return store.crew;
    case "traverse":
      return [RESCUE_SITE];
    case "rovers":
      return units(["rover_crew", "rover_science", "manipulator"]);
    case "drones":
      return units(["drone"]);
    case "rescue":
      return units(["rescue", "rescue_robot"]);
    case "launch":
      return [LAUNCH_SITE_COORD];
  }
}

overlayLayer.setMapDrawer((ctx, extra) => {
  const full = opsCanvas.getContext("2d");
  if (!full) return;
  opsMap.draw(full, { fleet: store.fleet, crew: store.crew, astronaut: store.astronaut }, null, agentRoutes());
  ctx.drawImage(opsCanvas, MAP_CROP.x, MAP_CROP.y, MAP_CROP.size, MAP_CROP.size, 0, 0, ctx.canvas.width, ctx.canvas.height);
  if (!extra) return;
  const k = ctx.canvas.width / MAP_CROP.size;
  drawMapCallouts(ctx, extra.callouts, extra.t, (g) =>
    calloutWorldPoints(g).map((p) => {
      const px = opsMap.projection.toPx(p.x, p.z);
      return { x: (px.x - MAP_CROP.x) * k, y: (px.y - MAP_CROP.y) * k };
    }),
  );
});

const sceneDirector = new SceneDirector(rescue, {
  onStart: (scene) => {
    resetDemoEffects();
    const isPodScene = scene.id === "L1" || scene.id === "R_L1";
    const isHelmetScene = scene.id === "U1" || scene.id === "R_U1";
    if (!isPodScene && scene.startS >= POD_DELIVERED_AFTER_S && scene.startS < POD_DELIVERED_UNTIL_S) restDeliveredPod();
    stormFloorTau = scene.stormTau ?? 0;
    if (scene.layer) store.setLayer(scene.layer);
    store.activeScenario = "rescue";
    store.env.storm_source = "Design dust storm (synthetic opacity curve, rescue scenario)";
    store.simScale = 1;
    // The life-support launch is sped up so the take stays short; every other take flies the pod in real time.
    podBallistics.timeScale = scene.id === "R_L1" ? 3.2 : scene.id === "L1" ? 2.2 : 1;
    // Floating name tags are hidden in first-person takes and behind the cover and closing slides.
    setWorldLabels(scene.pov !== "1st" && !scene.hideLabels && !scene.overlay?.some((o) => o.kind === "logos"));
    const wantPov = scene.pov ?? "3rd";
    if (store.povMode !== wantPov) {
      astronaut.setPovMode(wantPov);
      store.povMode = wantPov;
    }
    u1Flags.rock = u1Flags.rover2 = false;
    u1Flags.uiStep = -1;
    u1Flags.stage.clear();
    u1Lane = u1PickLane(u1Avoid);
    if (isHelmetScene) {
      u1SavedLang = getLang();
      setLang("en");
      store.setPanel("none");
      store.setHudVisible(true);
      store.baseProcessing = false;
      store.loadTranscriptLines([]);
      const w = U1_ROVER2_WAIT;
      fleet.placeUnit("rover-2", w.x, w.z, Math.PI);
    }
  },
});
// Scripted narration of the orchestrator agent (no model calls): values come from a probe copy of the scenario.
const agentChat = new AgentChat();
const narrationProbe = new RescueScenario({ heightAt: (x, z) => terrain.heightAt(x, z) });
const narrationCtx: NarrationCtx = {
  eventT: (id) => rescueEventTimeS(id),
  pos: (id, tS) => {
    narrationProbe.seekTo(tS);
    const p = narrationProbe.getEntityPosition(id);
    return p ? { x: p.x, z: p.z } : null;
  },
  tau: (tS) => rescueTauAt(tS),
  coords: (x, z) => {
    const ll = terrain.toLonLat(x, z);
    return formatCoordinates(ll.lat, ll.lon);
  },
  standoffM: DRONE_STANDOFF_M,
};
const narrationFeeder = new NarrationFeeder(buildNarration(narrationCtx, (k, p) => t(k, p)), agentChat);
onLangChange(() => narrationFeeder.setLines(buildNarration(narrationCtx, (k, p) => t(k, p))));
const scenePanel = new ScenePanel(sceneDirector, {
  setHudVisible: (v) => store.setHudVisible(v),
  setSubtitlesVisible: (v) => overlayLayer.setSubtitlesEnabled(v),
  setReelMode: (enabled) => {
    reelModeActive = enabled;
    document.body.classList.toggle("reel-mode", enabled);
    overlayLayer.setReelMode(enabled);
    applyViewportSize();
  },
  getCanvas: () => canvas,
});
// Links: ?present=1 opens the presentation panel, ?reel=1 turns on 9:16 vertical Reel mode, ?autoplay=1 starts playback.
{
  const qs = new URLSearchParams(location.search);
  const wantReel = qs.has("reel");
  if (wantReel) scenePanel.setReelMode(true);
  if (qs.has("present") || qs.has("autoplay") || wantReel) scenePanel.show();
  if (qs.has("autoplay")) setTimeout(() => void scenePanel.startPresentation(false, wantReel), 1500);
}

/** Scene `U1` / `R_U1`: moves the player, the second astronaut, the natural-language voice UI demo, the arm, the drone and the rover. */
function runHelmetTour(t: number, playing: boolean, isReel = false): void {
  u1Active = true;
  const w = u1Walker(isReel ? t * 1.4 : t, u1Avoid, u1Lane);
  const lo = laneOffset(u1Lane);
  astronaut.pos.set(w.x, terrain.heightAt(w.x, w.z), w.z);
  astronaut.yaw = w.yaw + Math.PI;
  crew.place("crew-4", U1_CREW4.x + lo.x, U1_CREW4.z + lo.z, Math.atan2(w.x - U1_CREW4.x - lo.x, w.z - U1_CREW4.z - lo.z), "idle");
  crew4Scripted = true;
  if (!playing) return;
  // Natural-language voice UI demo: hide HUD -> show HUD -> open Fleet section -> switch to Spanish -> back to English.
  // In Reel mode, desktop side panels are hidden by CSS so we jump straight to opening Fleet -> Spanish -> English & close.
  const uiStep = isReel
    ? t < 1.2 ? 0 : t < 4.2 ? 3 : t < 7.0 ? 4 : 5
    : t < 3.6 ? 0 : t < 5.6 ? 1 : t < 6.4 ? 2 : t < 8.0 ? 3 : t < 10.6 ? 4 : 5;
  if (uiStep !== u1Flags.uiStep) {
    u1Flags.uiStep = uiStep;
    if (uiStep === 0) {
      store.setHudVisible(true);
      store.setPanel("none");
      if (getLang() !== "en") setLang("en");
    } else if (uiStep === 1) {
      store.setHudVisible(false);
    } else if (uiStep === 2) {
      store.setHudVisible(true);
    } else if (uiStep === 3) {
      store.setHudVisible(true);
      store.setPanel("fleet");
    } else if (uiStep === 4) {
      setLang("es");
    } else if (uiStep === 5) {
      setLang("en");
      store.setPanel("none");
    }
  }
  const rockOrderS = isReel ? 7.4 : U1_ROCK_ORDER_S;
  if (t >= rockOrderS && !u1Flags.rock) {
    u1Flags.rock = true;
    fleet.liftOnSample(U1_ROCK_ID);
    fleet.executeArmSkill("sample", U1_ROCK_ID, astronaut.pos, astronaut.yaw);
  }
  if (isReel) return;
  if (t >= U1_ROVER2_ORDER_S && !u1Flags.rover2) {
    u1Flags.rover2 = true;
    fleet.dispatchTo("rover-2", U1_ROVER2_GOAL.x, U1_ROVER2_GOAL.z, "go_to");
  }
  runHelmetOrders(t);
  const drone = fleet.get("drone-1");
  if (drone) {
    const start = fleetStartPos("drone-1");
    const d = u1Drone(t, start, { x: w.x, z: w.z });
    fleet.placeUnit("drone-1", d.x, d.z, Math.atan2(w.x - d.x, w.z - d.z));
    drone.targetAltitude = d.altM;
    drone.manualGrounded = false;
  }
}

/**
 * The scripted orders as the live HUD shows them: the crew line types out in the transcript, the processing badge
 * lights, the agent trace is filled, and the answer arrives. Stage per order: 1 typing, 2 processing, 3 answered.
 */
function runHelmetOrders(t: number): void {
  U1_ORDERS.forEach((o, i) => {
    if (t < o.atS) return;
    const typed = Math.min(o.text.length, Math.floor((t - o.atS) * U1_TYPE_CPS));
    const stage = u1Flags.stage.get(i) ?? 0;
    const doneAt = o.atS + u1TypeS(o.text);
    if (stage === 0 || (stage === 1 && typed > 0)) {
      if (typed < o.text.length) {
        store.pushTranscript("you", o.text.slice(0, typed) || "…", false);
        u1Flags.stage.set(i, 1);
        return;
      }
    }
    if (t >= doneAt && stage < 2) {
      store.pushTranscript("you", o.text, true);
      store.baseProcessing = true;
      store.setTrace(
        o.trace.map((e, n) => ({ t: Math.round(store.metS) + n, agent: e.agent, kind: e.kind, detail: e.detail })),
        o.route,
      );
      u1Flags.stage.set(i, 2);
    }
    if (t >= doneAt + 1.8 && (u1Flags.stage.get(i) ?? 0) < 3) {
      store.baseProcessing = false;
      store.pushTranscript("base", o.answer, true, { route: o.route });
      u1Flags.stage.set(i, 3);
    }
  });
}

function endHelmetTour(): void {
  setWorldLabels(true);
  store.setPanel("none");
  if (getLang() !== u1SavedLang) setLang(u1SavedLang);
  u1Flags.uiStep = -1;
  store.baseProcessing = false;
  u1Active = false;
  fleet.stopAll();
  fleet.resetLiftedTarget();
  fleet.manipRunner.active = null;
  for (const id of ["rover-2", "rover-3"] as const) {
    const s = fleetStartPos(id);
    fleet.placeUnit(id, s.x, s.z);
  }
  astronaut.pos.set(ASTRONAUT_START.x, terrain.heightAt(ASTRONAUT_START.x, ASTRONAUT_START.z), ASTRONAUT_START.z);
}

/** Dust opacity floor of the running scene (0 = none) and the scripted tau that grounds the aircraft. */
let stormFloorTau = 0;
let scenarioTau = 0;

/** Applies the scripted rescue state to the fleet, crew, rescue robot and environment. */
function applyRescueView(v: RescueView): void {
  // A scene after the storm alert keeps a storm even when the scenario clock is before the onset. Aircraft grounding
  // follows the scripted tau only, so the drones of those scenes still fly.
  scenarioTau = v.tau;
  store.env.tau = Math.max(v.tau, stormFloorTau);
  store.env.wind_ms = Math.max(v.windMs, stormFloorTau > v.tau ? 5.2 + ((stormFloorTau - 0.48) / 5.52) * 21 : 0);
  store.env.sun_elev_deg = v.sunElevDeg;
  for (const id of ["rover-1", "rescue-1", "rescue-bot-1", "drone-1", "drone-2"] as const) {
    const u = v.units[id];
    fleet.placeUnit(id, u.x, u.z, u.yaw, { yOffset: u.yOffset, pitch: u.pitch });
  }
  for (const id of ["drone-1", "drone-2"] as const) {
    const drone = fleet.get(id);
    if (!drone) continue;
    drone.targetAltitude = v.droneAltM[id];
    drone.manualGrounded = v.dronesGrounded;
  }
  fleet.setRescueBotStowed(v.robot.stowed);
  fleet.setRescueRamp(v.rampOpen01);
  fleet.applyRescueBotPose(v.robot.pose);
  // The litter and the casualty lying on it follow the slope while the casualty is dragged.
  const c3 = v.crew["crew-3"];
  const tilt = v.litter.active ? litterTilt((x, z) => terrain.heightAt(x, z), c3.x, c3.z, c3.yaw) : { pitch: 0, roll: 0 };
  for (const id of ["crew-2", "crew-3"] as const) {
    // During the L1 pod pick-up, crew-2 is driven by `updatePodRunner` (placing it here too would restart its clip).
    if (id === "crew-2" && lifeSupportShot) continue;
    const c = v.crew[id];
    crew.place(id, c.x, c.z, c.yaw, c.pose, { yOffset: c.yOffset, visible: c.visible, ...(id === "crew-3" ? tilt : {}) });
  }
  litter.update(v.litter.active, { x: c3.x, y: terrain.heightAt(c3.x, c3.z) + c3.yOffset, z: c3.z, yaw: c3.yaw, ...tilt }, fleet.towPointWorld());
}

function startScenario(id: "storm" | "sep2017" | "leak" | "rescue"): void {
  if (id !== "rescue") rescue.reset();
  store.activeScenario = id;
  store.scenarioElapsedS = 0;
  store.env.data_category = "design";
  store.env.radiation_quantity = "absorbed_dose_silicon";
  if (id === "storm") {
    store.env.storm_source = "Design dust storm (synthetic opacity curve; REMS 2018 archive peak tau = 4.243)";
    store.pushAlert("warn", `Dust storm approaching: tau rising, drones grounding at tau >= ${AIRCRAFT_GROUNDING_TAU}`, "WEATHER-RAD");
  } else if (id === "sep2017") {
    store.env.rad_source = "Design radiation event (synthetic absorbed dose; RAD Sep 2017 archive peak = 25.89 uGy/h)";
    store.setLayer("radiation");
    // Find lowest SVF sheltered ridge spot within 300 m
    let bestX = astronaut.pos.x;
    let bestZ = astronaut.pos.z;
    let bestSvf = 1;
    for (let dx = -240; dx <= 240; dx += 24) {
      for (let dz = -240; dz <= 240; dz += 24) {
        if (Math.hypot(dx, dz) > 280) continue;
        const cx = astronaut.pos.x + dx;
        const cz = astronaut.pos.z + dz;
        const s = terrain.svfAt(cx, cz);
        if (s < bestSvf) {
          bestSvf = s;
          bestX = cx;
          bestZ = cz;
        }
      }
    }
    const route = planAndDrawRoute(bestX, bestZ, 2.5);
    if (route) store.activeRoute = route;
    store.pushAlert("crit", `Solar Particle Event! Sheltered SVF=${bestSvf.toFixed(2)} route plotted`, "WEATHER-RAD");
  } else if (id === "rescue") {
    store.env.storm_source = "Design dust storm (synthetic opacity curve, rescue scenario)";
    rescue.start();
  } else if (id === "leak") {
    leakEscalated = false;
    store.emergencyResponseActive = false;
    store.leakDiameterM = 0.0016;
    const tl = leakTimeline(store.suit.suit_pressure_pa, store.leakDiameterM);
    store.pushAlert("crit", t("alert.leak", { t: `${Math.round(tl.toCriticalS)} s` }), "SUIT.HEALTH");
  }
  store.notify();
}

const cinematic = new CinematicCams(camera);
function enterCinematic(id: number): void {
  if (!CINEMATIC_CAM_IDS.includes(id as CinematicCamId)) return;
  // Astronaut stays in 3rd person underneath (body visible, WASD active); the camera is overridden each frame.
  if (store.povMode !== "cinematic") astronaut.setPovMode("3rd");
  cinematic.begin(id as CinematicCamId);
  store.cinematicCam = id;
  store.povMode = "cinematic";
  store.notify();
}

const deck = createDemoDeck({
  voice: (txt) => void voice.handle(txt),
  scenario: startScenario,
  openProvenance: () => store.setPanel("provenance"),
  runVision: (unitId, q) => void captureAndInspectVision(unitId, q),
  enableFanTrend: () => {
    store.fanDegraded = true;
    store.notify();
  },
  reset: () => {
    voice.clearHistory();
    sessionManager.prepareResetSession();
    window.location.reload();
  },
});

const hud: TacticalHud = new TacticalHud(store, terrain, voice, deck, {
  togglePov: () => {
    store.povMode = astronaut.togglePov();
    store.notify();
  },
  toggleIso: () => {
    store.povMode = astronaut.toggleIso();
    store.notify();
  },
  setCinematic: (id) => enterCinematic(id),
  setLayer: (l) => store.setLayer(l),
  runManipSkill: (skill, tgt) => {
    void voice.handle(`Hands, ${skill} ${tgt}`);
  },
  captureRoverVision: (u, q) => void captureAndInspectVision(u, q),
  getQrCanvas: (): HTMLCanvasElement => hud.getQrCanvas(),
  getQrUrlEl: (): HTMLElement => hud.getQrUrlEl(),
  recenterRemote: () => relay.recenter(),
  setRemoteInvert: (ix, iy) => relay.setInvert(ix, iy),
  onToggleDeck: () => hud.toggleDeck(),
  startScenario,
  sessions: sessionManager,
});

const raycaster = new THREE.Raycaster();
function handleCanvasPick(normX: number, normY: number): void {
  const ndc = new THREE.Vector2(normX * 2 - 1, -(normY * 2 - 1));
  raycaster.setFromCamera(ndc, camera);
  const hits = raycaster.intersectObjects(baseProc.selectableMeshes, true);
  if (hits.length > 0) {
    let obj: THREE.Object3D | null = hits[0].object;
    while (obj && !obj.userData?.baseModuleId) obj = obj.parent;
    if (obj?.userData?.baseModuleId) {
      store.selectedBaseModuleId = String(obj.userData.baseModuleId);
      store.setPanel("base");
    }
  }
}

const relay = new ScreenRelay(hud.getQrCanvas(), hud.getQrUrlEl(), {
  onPtt: (on) => (on ? voice.pushStart() : voice.pushEnd()),
  onStatus: (connected) => {
    store.remoteConnected = connected;
    if (connected) hud.toggleQrModal(false);
    store.notify();
  },
  onCanvasClick: handleCanvasPick,
});
store.remoteRoom = relay.room;

// Pointer lock for 1st-person look when clicking on the 3D canvas directly
canvas.addEventListener("click", (e) => {
  void voice.radio.unlock();
  if (store.povMode === "1st" && document.pointerLockElement !== canvas) {
    canvas.requestPointerLock();
  } else if (!astronaut.consumeWasDragged()) {
    handleCanvasPick(e.clientX / window.innerWidth, e.clientY / window.innerHeight);
  }
});

let spaceHeld = false;
window.addEventListener("keydown", (e) => {
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
  if (e.code === "Tab") {
    e.preventDefault();
    store.povMode = astronaut.togglePov();
    store.notify();
  } else if (e.code === "KeyV") {
    store.povMode = astronaut.toggleIso();
    store.notify();
  } else if (e.code === "KeyH") {
    hud.toggleDeck();
  } else if (e.code === "KeyU") {
    store.setHudVisible(!store.hudVisible);
  } else if (e.code === "KeyM") {
    store.setPanel(store.panel === "menu" ? "none" : "menu");
  } else if (e.code === "Space" && !spaceHeld) {
    e.preventDefault();
    spaceHeld = true;
    voice.pushStart();
  } else if (e.shiftKey && /^Digit[1-5]$/.test(e.code)) {
    // Digit keys 1..0 belong to the demo deck, so cinematic cameras use Shift+1..5.
    enterCinematic(Number(e.code.replace("Digit", "")));
  } else if (/^Digit[0-9]$/.test(e.code)) {
    const key = e.code.replace("Digit", "");
    deck.find((d) => d.key === key)?.run();
  }
});

window.addEventListener("keyup", (e) => {
  if (e.code === "Space" && spaceHeld) {
    spaceHeld = false;
    voice.pushEnd();
  }
});

// 10 Hz fixed-step physics + 60 FPS WebGL2 loop
const SIM_DT = 0.1;
let acc = 0;
let lastTime = performance.now();
let hudTick = 0;

function stepSimulation(dt: number): void {
  store.metS += dt;
  store.env.ltst_hours = (store.env.ltst_hours + dt / 3600) % 24;

  // Scenario timelines
  if (store.activeScenario !== "none") {
    store.scenarioElapsedS += dt;
    if (store.activeScenario === "storm") {
      const u = Math.min(1, store.scenarioElapsedS / 60);
      const bell = Math.sin(u * Math.PI);
      store.env.tau = 0.48 + bell * 7.4;
      store.env.wind_ms = 5.2 + bell * 21.0;
      store.env.sun_elev_deg = 54 - bell * 18;
      if (u >= 1) {
        store.activeScenario = "none";
        store.env.storm_source = "Design clear atmosphere";
      }
    } else if (store.activeScenario === "sep2017") {
      const u = Math.min(1, store.scenarioElapsedS / 45);
      const flare = Math.sin(u * Math.PI);
      store.env.dose_rate_ugy_h = 9.8 + flare * 135;
      if (u >= 1) {
        store.activeScenario = "none";
        store.env.rad_source = "Design quiet absorbed dose";
      }
    } else if (store.activeScenario === "rescue") {
      rescue.step(dt);
      store.scenarioElapsedS = rescue.elapsedS;
      applyRescueView(rescue.view);
      if (!rescue.running && rescue.elapsedS >= rescue.durationS) {
        store.activeScenario = "none";
        store.env.storm_source = "Design clear atmosphere";
      }
    } else if (store.activeScenario === "leak") {
      if (!leakEscalated && store.scenarioElapsedS >= 2.0) {
        leakEscalated = true;
        void voice.handle(getLang() === "es" ? "Emergencia fuga en el traje" : "Emergency suit leak");
      }
    }
  } else {
    store.env.tau += (0.48 - store.env.tau) * dt * 0.5;
    store.env.wind_ms += (5.2 - store.env.wind_ms) * dt * 0.5;
    store.env.dose_rate_ugy_h += (9.8 - store.env.dose_rate_ugy_h) * dt * 0.5;
  }

  const { metabolicW, svf } = astronaut.computeBioMetrics(
    store.astronaut.body_kg,
    store.astronaut.load_kg,
    store.leakDiameterM > 0,
  );
  store.astronaut.x = astronaut.pos.x;
  store.astronaut.z = astronaut.pos.z;
  store.astronaut.yaw = astronaut.yaw;
  store.astronaut.speed = astronaut.speed;
  store.astronaut.gradePct = astronaut.gradePct;
  store.astronaut.svf = svf;

  store.suit = stepSuitTelemetry(
    store.suit,
    dt,
    metabolicW,
    store.leakDiameterM,
    store.env.dose_rate_ugy_h,
    svf,
    store.fanDegraded,
  );

  fleet.update(dt, store.activeScenario === "rescue" && stormFloorTau > 0 ? scenarioTau : store.env.tau);
  store.fleet = fleet.snapshots();
  crew.syncPlayer(astronaut.pos.x, astronaut.pos.z, astronaut.yaw, astronaut.speed, store.povMode !== "1st");
  astronaut.group.visible = !crew.playerModelReady;
  crew.update(dt);
  store.crew = rescue.getCrewSnapshots();

  podBallistics.updateKeepoutRing(astronaut.pos.x, astronaut.pos.z);

  if (store.earthDelayRemainingS > 0) {
    store.earthDelayRemainingS = Math.max(0, store.earthDelayRemainingS - dt);
  }
}

function animate(now: number): void {
  requestAnimationFrame(animate);
  const realDt = Math.min((now - lastTime) / 1000, 0.25);
  lastTime = now;

  acc += realDt * store.simScale;
  while (acc >= SIM_DT) {
    stepSimulation(SIM_DT);
    acc -= SIM_DT;
  }

  // The scenario advances in fixed 0.1 s steps; between steps the scripted motion is interpolated so units glide.
  if (store.activeScenario === "rescue" && rescue.running) {
    rescue.setFrameOffset(acc);
    applyRescueView(rescue.view);
  }

  astronaut.updateMovement(realDt);
  if (store.povMode === "cinematic") {
    cinematic.update(realDt, {
      timeS: now / 1000,
      heightAt: (x, z) => terrain.heightAt(x, z),
      units: store.fleet,
      astronaut: astronaut.pos,
    });
  }
  const isPodActive = sceneDirector.activeId === "L1" || sceneDirector.activeId === "R_L1";
  const podFireAt = sceneDirector.activeId === "R_L1" ? 2.5 : LIFE_SUPPORT_FIRE_S;
  if (!lifeSupportShot && isPodActive && sceneDirector.state === "playing" && sceneDirector.sceneTimeS >= podFireAt) {
    fireLifeSupportShot();
  }
  // Scene T2: a second astronaut (crew-4) walks beside SALERNO (crew-2) to rescue-1, 2.4 m to the side, in the storm.
  if (sceneDirector.activeId === "T2" && sceneDirector.state === "playing") {
    const r1 = rescue.getEntityPosition("rescue-1");
    const c2 = rescue.getEntityPosition("crew-2");
    if (r1 && c2) {
      const dx = r1.x - c2.x;
      const dz = r1.z - c2.z;
      const len = Math.max(1, Math.hypot(dx, dz));
      const x = c2.x - (dz / len) * 2.4 - (dx / len) * 1.2;
      const z = c2.z + (dx / len) * 2.4 - (dz / len) * 1.2;
      const walking = sceneDirector.sceneTimeS > 4 && len > 5;
      crew.place("crew-4", x, z, Math.atan2(dx, dz), walking ? "walk" : "idle");
      crew4Scripted = true;
    }
  } else if (crew4Scripted) {
    crew.place("crew-4", CREW4_START.x, CREW4_START.z, Math.PI * 0.75, "idle");
    crew4Scripted = false;
  }
  if (isPodActive && sceneDirector.state !== "idle") {
    updatePodRunner(sceneDirector.activeId === "R_L1" ? sceneDirector.sceneTimeS + 5.5 : sceneDirector.sceneTimeS);
  }
  if (sceneDirector.state === "idle" && !worldLabelsVisible) setWorldLabels(true);
  const isHelmetActive = sceneDirector.activeId === "U1" || sceneDirector.activeId === "R_U1";
  if (isHelmetActive && sceneDirector.state !== "idle") {
    runHelmetTour(sceneDirector.sceneTimeS, sceneDirector.state === "playing", sceneDirector.activeId === "R_U1");
  } else if (u1Active) {
    endHelmetTour();
  }
  cannonFx.update(realDt);
  // The pod advances every rendered frame (not in the 10 Hz step) so the camera that follows it glides.
  podBallistics.update(realDt * store.simScale, store.podTelemetry);
  podBallistics.tick(realDt);
  vehicleDust.update(realDt, [...fleet.units].map(([id, u]) => ({ id, flies: u.spec.flies, object: u.object })), (x, z) => terrain.heightAt(x, z));
  const shot = sceneDirector.update(realDt, {
    getPos: (id) => {
      if (id === "pod") return podBallistics.position() ?? rescue.getEntityPosition("pit");
      // Scene L1: the runner who fetches the pod, and the point where the pod comes down.
      if (id === "pod-runner") return crew.position("crew-2") ?? rescue.getEntityPosition("pit");
      if (id === "pod-target") {
        const tele = store.podTelemetry;
        return lifeSupportShot && tele ? new THREE.Vector3(tele.impactX, terrain.heightAt(tele.impactX, tele.impactZ), tele.impactZ) : rescue.getEntityPosition("pit");
      }
      if (isHelmetActive) {
        if (id === "u1-gaze") {
          const p = astronaut.pos;
          const gazeT = sceneDirector.activeId === "R_U1" ? (sceneDirector.sceneTimeS < 7.0 ? sceneDirector.sceneTimeS : 17.5) : sceneDirector.sceneTimeS;
          const g = u1Gaze(gazeT, { x: p.x, y: p.y, z: p.z }, (eid) => {
            const o = fleet.get(eid)?.object.position ?? (eid === "base" ? rescue.getEntityPosition("base") : eid === "crew-4" ? { x: U1_CREW4.x + laneOffset(u1Lane).x, y: terrain.heightAt(U1_CREW4.x + laneOffset(u1Lane).x, U1_CREW4.z + laneOffset(u1Lane).z), z: U1_CREW4.z + laneOffset(u1Lane).z } : null);
            return o ? { x: o.x, y: o.y, z: o.z } : null;
          });
          return new THREE.Vector3(g.x, g.y, g.z);
        }
      }
      // Fleet units: the camera follows the rendered unit (a drone at its flight altitude, a rover on its wheels),
      // not the scripted ground point of the scenario.
      const live = fleet.get(id);
      if (live) return live.object.position.clone();
      return rescue.getEntityPosition(id);
    },
    heightAt: (x, z) => terrain.heightAt(x, z),
  });
  if (shot) {
    camera.position.set(shot.pos.x, shot.pos.y, shot.pos.z);
    camera.lookAt(shot.target.x, shot.target.y, shot.target.z);
  }
  scenePanel.update();
  overlayLayer.setBrand(sceneDirector.state !== "idle");
  overlayLayer.update(sceneDirector.state === "idle" ? undefined : sceneDirector.active?.overlay, sceneDirector.sceneTimeS);
  narrationFeeder.sync(rescue.elapsedS, store.activeScenario === "rescue");
  agentChat.update(store.hudVisible);
  agentChat.setSuppressed(sceneDirector.state !== "idle" && (sceneDirector.active?.overlay?.length ?? 0) > 0);
  launchSite.update(now / 1000);
  decor.update(realDt);
  skyCrane.update(realDt, store.env.tau);

  skyDust.update(
    now / 1000,
    store.env.tau,
    store.env.wind_ms,
    store.env.wind_dir_rad,
    store.env.sun_elev_deg,
    astronaut.pos.x,
    astronaut.pos.y,
    astronaut.pos.z,
    scene,
  );

  terrain.updateLod(camera.position.x, camera.position.z);
  composer.render();

  hudTick += realDt;
  if (hudTick >= 0.2) {
    hudTick = 0;
    store.notify();
  }
}

requestAnimationFrame(animate);

}
void boot();
