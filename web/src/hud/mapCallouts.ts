import type { MapCallout, MapCalloutGroup } from "../demo/overlays";

/** Colour of each callout group (rings, leader lines and label border). */
export const CALLOUT_COLOR: Readonly<Record<MapCalloutGroup, string>> = {
  base: "#ffb800",
  crew: "#35e0ff",
  traverse: "#ff4d5e",
  rovers: "#8fd96b",
  drones: "#c084fc",
  rescue: "#ff8a3d",
  launch: "#f3ece3",
};

export interface Px {
  x: number;
  y: number;
}

/** Callouts on screen at `t`: the current ones pulse, the earlier ones stay as a quiet ring so the map fills up. */
export function calloutPhase(c: MapCallout, t: number): "hidden" | "active" | "done" {
  if (t < c.atS) return "hidden";
  return t < c.toS ? "active" : "done";
}

/** Radius and opacity of the expanding pulse ring `k` (0 or 1) at time `t`. */
export function pulseRing(t: number, k: number): { r: number; alpha: number } {
  const u = (t * 1.3 + k * 0.5) % 1;
  return { r: 16 + u * 38, alpha: 1 - u };
}

/**
 * Label box position near the group centre that covers none of its members (first free spot among the four diagonal
 * placements, farther out if needed), kept inside the canvas.
 */
export function labelAnchor(points: readonly Px[], w: number, h: number, boxW: number, boxH: number): Px {
  const cx = points.reduce((s, p) => s + p.x, 0) / Math.max(1, points.length);
  const cy = points.reduce((s, p) => s + p.y, 0) / Math.max(1, points.length);
  const clamp = (p: Px): Px => ({ x: Math.min(Math.max(8, p.x), w - boxW - 8), y: Math.min(Math.max(8, p.y), h - boxH - 8) });
  const covers = (b: Px) => points.some((p) => p.x > b.x - 22 && p.x < b.x + boxW + 22 && p.y > b.y - 22 && p.y < b.y + boxH + 22);
  let first: Px | null = null;
  for (const gap of [46, 90, 150]) {
    for (const [sx, sy] of [[1, -1], [-1, -1], [1, 1], [-1, 1]] as const) {
      const b = clamp({ x: sx > 0 ? cx + gap : cx - gap - boxW, y: sy < 0 ? cy - gap - boxH : cy + gap });
      first ??= b;
      if (!covers(b)) return b;
    }
  }
  return first!;
}

/**
 * Draws the callouts on the live map canvas: rings around every member of each group (pulsing while its callout is
 * active) and, for the active callout, a label box with a leader line to each member.
 */
export function drawMapCallouts(ctx: CanvasRenderingContext2D, callouts: readonly MapCallout[], t: number, pointsOf: (g: MapCalloutGroup) => Px[]): void {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.save();
  for (const c of callouts) {
    const phase = calloutPhase(c, t);
    if (phase === "hidden") continue;
    const pts = pointsOf(c.group);
    if (pts.length === 0) continue;
    const color = CALLOUT_COLOR[c.group];
    const fade = Math.min(1, (t - c.atS) / 0.35);
    for (const p of pts) {
      if (phase === "active") {
        for (const k of [0, 1]) {
          const ring = pulseRing(t, k);
          ctx.globalAlpha = ring.alpha * fade;
          ctx.strokeStyle = color;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(p.x, p.y, ring.r, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = phase === "active" ? fade : 0.75;
      ctx.strokeStyle = color;
      ctx.lineWidth = phase === "active" ? 5 : 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, phase === "active" ? 16 : 11, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (phase !== "active") continue;

    ctx.globalAlpha = fade;
    ctx.font = "700 31px Rajdhani, sans-serif";
    const titleW = ctx.measureText(c.label).width;
    ctx.font = "600 21px Rajdhani, sans-serif";
    const detailW = c.detail ? ctx.measureText(c.detail).width : 0;
    const boxW = Math.min(w - 16, Math.max(titleW, detailW) + 28);
    const boxH = c.detail ? 78 : 48;
    const a = labelAnchor(pts, w, h, boxW, boxH);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    for (const p of pts) {
      ctx.beginPath();
      ctx.moveTo(a.x + boxW / 2, a.y + boxH / 2);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(8, 12, 16, 0.88)";
    ctx.beginPath();
    ctx.roundRect(a.x, a.y, boxW, boxH, 8);
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillStyle = color;
    ctx.font = "700 31px Rajdhani, sans-serif";
    ctx.fillText(c.label, a.x + 14, a.y + 8);
    if (c.detail) {
      ctx.fillStyle = "#f3ece3";
      ctx.font = "600 21px Rajdhani, sans-serif";
      ctx.fillText(c.detail, a.x + 14, a.y + 46);
    }
  }
  ctx.restore();
}
