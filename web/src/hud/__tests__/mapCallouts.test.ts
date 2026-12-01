import { describe, expect, it } from "vitest";
import { calloutPhase, labelAnchor, pulseRing } from "../mapCallouts";
import { validateOverlays, type MapCallout } from "../../demo/overlays";

const c: MapCallout = { group: "crew", atS: 2, toS: 5, label: "CREW" };

describe("map callouts", () => {
  it("is hidden before its time, pulses while active and stays marked afterwards", () => {
    expect(calloutPhase(c, 1)).toBe("hidden");
    expect(calloutPhase(c, 3)).toBe("active");
    expect(calloutPhase(c, 6)).toBe("done");
  });

  it("pulse rings grow and fade", () => {
    const a = pulseRing(0, 0);
    const b = pulseRing(0.5, 0);
    expect(b.r).toBeGreaterThan(a.r);
    expect(b.alpha).toBeLessThan(a.alpha);
  });

  it("keeps the label box inside the canvas", () => {
    const p = labelAnchor([{ x: 720, y: 5 }], 732, 732, 300, 62);
    expect(p.x).toBeGreaterThanOrEqual(8);
    expect(p.x + 300).toBeLessThanOrEqual(724);
    expect(p.y).toBeGreaterThanOrEqual(8);
    expect(p.y + 62).toBeLessThanOrEqual(724);
  });

  it("rejects a callout that outlasts its map", () => {
    const problems = validateOverlays([{ id: "m", kind: "map", fromS: 0, toS: 4, kicker: "k", title: "t", callouts: [c] }], 10);
    expect(problems).toHaveLength(1);
  });
});
