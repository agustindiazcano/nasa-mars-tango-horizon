/**
 * Scripted pick-up of the life-support pod in scene `L1`: SALERNO (`crew-2`) runs from the pit rim to the landing
 * point, picks the pod up, carries it down the pit ramp and sets it beside the casualty, who is connected to it.
 * Pure function of the scene time, so a take can be replayed with the same result.
 */

export interface XZ {
  x: number;
  z: number;
}

/** Fixed schedule (scene seconds): the overlay captions and vitals of `L1` are keyed to it. */
export const POD_PICKUP = {
  /** SALERNO starts running toward the predicted landing point while the pod is still in the air. */
  runS: 9,
  /** Earliest pick-up; it waits for the touchdown if the pod lands later. */
  pickS: 20.6,
  /** Time spent lifting the pod. */
  liftS: 1.4,
  /** The pod is set down beside the casualty. */
  setS: 39,
  /** Suit hoses connected to the pod. */
  connectS: 41,
} as const;

const RUN_MIN_MS = 2.2;
const RUN_MAX_MS = 4.4;
/** Stop this far from the pod centre to pick it up. */
const REACH_M = 1.1;

export interface PodRunnerPlan {
  start: XZ;
  pod: XZ;
  /** Carry path after the pick-up: ramp top, then the point beside the casualty. */
  carry: XZ[];
}

export interface PodRunnerState {
  x: number;
  z: number;
  yaw: number;
  pose: "idle" | "walk";
  run: boolean;
  /** The pod is in the runner's arms. */
  carrying: boolean;
  /** The pod rests beside the casualty. */
  delivered: boolean;
  /** Suit hoses connected. */
  connected: boolean;
}

const yawOf = (dx: number, dz: number) => Math.atan2(dx, dz);
const dist = (a: XZ, b: XZ) => Math.hypot(b.x - a.x, b.z - a.z);

/** Point at `d` metres along a polyline, and the heading of the leg it is on. */
function along(path: XZ[], d: number): { p: XZ; yaw: number } {
  let left = Math.max(0, d);
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1];
    const b = path[i];
    const len = dist(a, b);
    if (left <= len || i === path.length - 1) {
      const u = len > 0 ? Math.min(1, left / len) : 1;
      return { p: { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u }, yaw: yawOf(b.x - a.x, b.z - a.z) };
    }
    left -= len;
  }
  return { p: path[path.length - 1], yaw: 0 };
}

const pathLength = (path: XZ[]) => path.slice(1).reduce((s, p, i) => s + dist(path[i], p), 0);

/**
 * State of the runner at scene time `t`. `landS` is the scene time of the touchdown (null while the pod flies).
 * The run speed is chosen so the runner reaches the pod at the pick-up time, within a believable running range.
 */
export function podRunnerAt(t: number, landS: number | null, plan: PodRunnerPlan): PodRunnerState {
  const toPod = dist(plan.start, plan.pod);
  const stop = toPod > REACH_M ? { x: plan.pod.x + ((plan.start.x - plan.pod.x) / toPod) * REACH_M, z: plan.pod.z + ((plan.start.z - plan.pod.z) / toPod) * REACH_M } : plan.start;
  const runLen = dist(plan.start, stop);
  const runSpeed = Math.min(RUN_MAX_MS, Math.max(RUN_MIN_MS, runLen / (POD_PICKUP.pickS - POD_PICKUP.runS)));
  const arriveS = POD_PICKUP.runS + runLen / runSpeed;
  const faceStart = yawOf(plan.pod.x - plan.start.x, plan.pod.z - plan.start.z);
  const idle = (p: XZ, yaw: number, extra: Partial<PodRunnerState> = {}): PodRunnerState => ({
    x: p.x, z: p.z, yaw, pose: "idle", run: false, carrying: false, delivered: false, connected: false, ...extra,
  });

  if (t < POD_PICKUP.runS) return idle(plan.start, faceStart);
  if (t < arriveS) {
    const u = (t - POD_PICKUP.runS) / (arriveS - POD_PICKUP.runS);
    return { ...idle({ x: plan.start.x + (stop.x - plan.start.x) * u, z: plan.start.z + (stop.z - plan.start.z) * u }, faceStart), pose: "walk", run: true };
  }
  const pickS = Math.max(POD_PICKUP.pickS, arriveS, (landS ?? Infinity) + 0.5);
  if (!Number.isFinite(pickS) || t < pickS + POD_PICKUP.liftS) {
    return idle(stop, yawOf(plan.pod.x - stop.x, plan.pod.z - stop.z), { carrying: Number.isFinite(pickS) && t >= pickS + POD_PICKUP.liftS * 0.6 });
  }
  const path = [stop, ...plan.carry];
  const total = pathLength(path);
  const walkFrom = pickS + POD_PICKUP.liftS;
  const walkTo = Math.max(walkFrom + 1, POD_PICKUP.setS);
  if (t < walkTo) {
    const { p, yaw } = along(path, (total * (t - walkFrom)) / (walkTo - walkFrom));
    return { ...idle(p, yaw), pose: "walk", carrying: true };
  }
  const end = path[path.length - 1];
  const lastYaw = along(path, total).yaw;
  return idle(end, lastYaw, { delivered: true, connected: t >= Math.max(POD_PICKUP.connectS, walkTo + 1.5) });
}
