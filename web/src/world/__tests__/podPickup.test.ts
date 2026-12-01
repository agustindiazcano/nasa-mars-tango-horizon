import { describe, expect, it } from "vitest";
import { POD_PICKUP, podRunnerAt, type PodRunnerPlan } from "../podPickup";
import { casualtyApproach, CREW2_RIM_POS } from "../rescueScenario";

const plan: PodRunnerPlan = { start: { x: 0, z: 0 }, pod: { x: 30, z: 0 }, carry: [{ x: 10, z: 5 }, { x: 5, z: 5 }] };

describe("pod pick-up runner", () => {
  it("waits at the rim, then runs toward the pod", () => {
    const before = podRunnerAt(POD_PICKUP.runS - 1, null, plan);
    expect(before).toMatchObject({ x: 0, z: 0, pose: "idle", run: false });
    const running = podRunnerAt(POD_PICKUP.runS + 3, null, plan);
    expect(running.run).toBe(true);
    expect(running.x).toBeGreaterThan(0);
    expect(running.x).toBeLessThan(30);
  });

  it("does not pick the pod up before it lands", () => {
    const s = podRunnerAt(POD_PICKUP.pickS + 5, null, plan);
    expect(s.carrying).toBe(false);
    expect(s.pose).toBe("idle");
    expect(Math.hypot(s.x - 30, s.z)).toBeCloseTo(1.1, 3);
  });

  it("carries the pod along the path and sets it down beside the casualty", () => {
    const carrying = podRunnerAt(30, 19.5, plan);
    expect(carrying).toMatchObject({ carrying: true, pose: "walk", delivered: false });
    const set = podRunnerAt(POD_PICKUP.setS + 0.5, 19.5, plan);
    expect(set).toMatchObject({ x: 5, z: 5, carrying: false, delivered: true, connected: false });
    expect(podRunnerAt(POD_PICKUP.connectS + 0.1, 19.5, plan).connected).toBe(true);
  });

  it("is a pure function of time", () => {
    expect(podRunnerAt(27.3, 19.5, plan)).toEqual(podRunnerAt(27.3, 19.5, plan));
  });

  it("starts where the scenario leaves SALERNO and ends next to the casualty in the pit", () => {
    const a = casualtyApproach();
    expect(Math.hypot(a.beside.x - a.podRest.x, a.beside.z - a.podRest.z)).toBeLessThan(3);
    const s = podRunnerAt(0, null, { start: CREW2_RIM_POS, pod: { x: 0, z: 0 }, carry: [a.rampTop, a.beside] });
    expect(s.x).toBeCloseTo(CREW2_RIM_POS.x);
    expect(s.z).toBeCloseTo(CREW2_RIM_POS.z);
  });
});
