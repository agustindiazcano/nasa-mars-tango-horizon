import { MAP_CROP } from "../hud/cartography";
import { iconInner, iconSvg, speakerIcon } from "./icons";
import { EDGE_DRAW_S, overlaysActiveAt, tokenAt, typedText, vitalsAt, type DecisionItem, type GraphItem, type MapCallout, type OverlayItem } from "./overlays";

/** Extra input of the live map drawer: callouts of a map item and the time since the item appeared. */
export interface MapDrawExtra {
  callouts: readonly MapCallout[];
  t: number;
}
import "./overlay.css";

const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => ESC[c]);

/** Default icon of a graph box by its id, so scenes only name an icon when they want a different one. */
const NODE_ICON: Record<string, string> = {
  voice: "astronaut", exec: "voicewave", base: "base", health: "heart", eva: "route", weather: "storm", maint: "wrench",
  robots: "robot", guard: "shield", sim: "planet", act: "planet", plan: "route", ballistic: "cannon", fire: "cannon",
};

const NODE_H = 7.6;
const NODE_W = 30;
const SVG_NS = 'xmlns="http://www.w3.org/2000/svg"';

/** Anchor points of an arrow between two boxes: bottom to top when the target is below, otherwise side to side. */
function edgeEnds(a: GraphItem["nodes"][number], b: GraphItem["nodes"][number]): { x1: number; y1: number; x2: number; y2: number } {
  const aw = a.w ?? NODE_W;
  const bw = b.w ?? NODE_W;
  if (b.y - a.y >= NODE_H) return { x1: a.x, y1: a.y + NODE_H / 2, x2: b.x, y2: b.y - NODE_H / 2 };
  if (b.x >= a.x) return { x1: a.x + aw / 2, y1: a.y, x2: b.x - bw / 2, y2: b.y };
  return { x1: a.x - aw / 2, y1: a.y, x2: b.x + bw / 2, y2: b.y };
}

function graphSvg(item: GraphItem, uid: string): string {
  const byId = new Map(item.nodes.map((n) => [n.id, n]));
  let out = `<svg ${SVG_NS} viewBox="0 0 100 56" class="ov-graph-svg"><defs><marker id="${uid}-ah" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="2.4" markerHeight="2.4" orient="auto"><path d="M0,0 L6,3 L0,6 z" fill="currentColor"/></marker></defs>`;
  if (item.map && !item.map.live) {
    const m = item.map;
    out += `<g class="g-map"><rect x="${m.x}" y="${m.y}" width="${m.w}" height="${m.h}"/><text x="${m.x + 1.2}" y="${m.y + 2.6}" class="g-maplabel">${esc(m.label)}</text>`;
    for (const k of m.marks) {
      if (k.r) out += `<circle cx="${k.x}" cy="${k.y}" r="${k.r}" class="g-ring tone-${k.tone}"/>`;
      out += `<circle cx="${k.x}" cy="${k.y}" r="0.9" class="g-mark tone-${k.tone}"/><text x="${k.x + 1.5}" y="${k.y + 0.7}" class="g-marklabel">${esc(k.label)}</text>`;
    }
    out += "</g>";
  }
  item.edges.forEach((e, i) => {
    const a = byId.get(e.from);
    const b = byId.get(e.to);
    if (!a || !b) return;
    const { x1, y1, x2, y2 } = edgeEnds(a, b);
    out += `<g class="g-edge" data-i="${i}" style="opacity:0"><path d="M${x1},${y1} L${x2},${y2}" pathLength="1" marker-end="url(#${uid}-ah)"/><circle r="0.75" class="g-pulse" data-x1="${x1}" data-y1="${y1}" data-x2="${x2}" data-y2="${y2}"/>`;
    if (e.label) out += `<text x="${(x1 + x2) / 2 + 1.2}" y="${(y1 + y2) / 2 + 0.6}" class="g-elabel">${esc(e.label)}</text>`;
    out += "</g>";
  });
  item.nodes.forEach((n, i) => {
    const w = n.w ?? NODE_W;
    const ico = iconInner(n.icon ?? NODE_ICON[n.id]);
    const tx = ico ? n.x - w / 2 + 7.2 : n.x;
    out += `<g class="g-node tone-${n.tone}" data-i="${i}" style="opacity:0"><rect x="${n.x - w / 2}" y="${n.y - NODE_H / 2}" width="${w}" height="${NODE_H}"/>`;
    if (ico) out += `<svg x="${n.x - w / 2 + 0.9}" y="${n.y - 2.7}" width="5.4" height="5.4" viewBox="0 0 24 24" class="g-icon">${ico}</svg>`;
    out += `<text x="${tx}" y="${n.y - (n.detail ? 0.6 : -0.7)}" class="g-label${ico ? " g-left" : ""}">${esc(n.label)}</text>`;
    if (n.detail) out += `<text x="${tx}" y="${n.y + 2.1}" class="g-detail${ico ? " g-left" : ""}">${esc(n.detail)}</text>`;
    out += "</g>";
  });
  (item.map?.live ? [] : item.tokens ?? []).forEach((k, i) => {
    out += `<g class="g-token tone-${k.tone}" data-i="${i}" style="opacity:0"><circle r="1.5" class="g-tring"/><circle r="0.8"/><text y="-2.1" class="g-tlabel">${esc(k.label)}</text></g>`;
  });
  return out + "</svg>";
}

/** Chamfered octagonal box path for Evangelion MAGI-style voting blocks. */
function chamferPath(x: number, y: number, w: number, h: number, c = 10): string {
  return `M${x + c},${y} L${x + w - c},${y} L${x + w},${y + c} L${x + w},${y + h - c} L${x + w - c},${y + h} L${x + c},${y + h} L${x},${y + h - c} L${x},${y + c} Z`;
}

/** MAGI-inspired 3-model triangular consensus board with central ORCHESTRATOR and BACKUP readout. */
function magiSvg(item: DecisionItem): string {
  const m = item.magi;
  if (!m) return "";
  const boxes = [
    { x: 120, y: 20, w: 220, h: 78 }, // MODEL 1 (top)
    { x: 14, y: 230, w: 204, h: 82 }, // MODEL 2 (bottom-left)
    { x: 242, y: 230, w: 204, h: 82 }, // MODEL 3 (bottom-right)
  ] as const;
  const hub = { x: 118, y: 122, w: 224, h: 84 };
  let out = `<svg ${SVG_NS} viewBox="0 0 460 362" class="ov-magi-svg">`;
  // Outer triangle link lines connecting the three model cores
  out += `<polygon points="230,59 116,271 344,271" class="magi-tri-frame"/>`;
  // Double bus conduits between the central ORCHESTRATOR and each of the three models
  out += `<g class="magi-bus" data-magi-bus="0"><line x1="226" y1="122" x2="226" y2="98"/><line x1="234" y1="122" x2="234" y2="98"/></g>`;
  out += `<g class="magi-bus" data-magi-bus="1"><line x1="168" y1="206" x2="140" y2="230"/><line x1="178" y1="206" x2="150" y2="230"/></g>`;
  out += `<g class="magi-bus" data-magi-bus="2"><line x1="282" y1="206" x2="310" y2="230"/><line x1="292" y1="206" x2="320" y2="230"/></g>`;

  // Three outer model nodes
  m.nodes.forEach((n, idx) => {
    const b = boxes[idx];
    const cx = b.x + b.w / 2;
    out += `<g class="magi-node pending" data-magi-node="${idx}">`;
    out += `<path d="${chamferPath(b.x, b.y, b.w, b.h, 11)}" class="magi-box"/>`;
    out += `<text x="${cx}" y="${b.y + 18}" class="magi-slot">${esc(n.slot)}</text>`;
    out += `<text x="${cx}" y="${b.y + 39}" class="magi-model">${esc(n.model)}</text>`;
    out += `<text x="${cx}" y="${b.y + 55}" class="magi-role">${esc(n.role)}</text>`;
    out += `<rect x="${b.x + 14}" y="${b.y + b.h - 19}" width="${b.w - 28}" height="14" rx="2" class="magi-pill"/>`;
    out += `<text x="${cx}" y="${b.y + b.h - 9}" class="magi-state">CHECKING...</text>`;
    out += `</g>`;
  });

  // Central ORCHESTRATOR hub
  const hcx = hub.x + hub.w / 2;
  out += `<g class="magi-hub pending" data-magi-hub="1">`;
  out += `<path d="${chamferPath(hub.x, hub.y, hub.w, hub.h, 13)}" class="magi-hub-box"/>`;
  out += `<text x="${hcx}" y="${hub.y + 20}" class="magi-hub-kicker">ORCHESTRATOR</text>`;
  out += `<text x="${hcx}" y="${hub.y + 42}" class="magi-hub-title">${esc(m.orchestrator)}</text>`;
  out += `<rect x="${hub.x + 18}" y="${hub.y + 52}" width="${hub.w - 36}" height="20" rx="2" class="magi-hub-pill"/>`;
  out += `<text x="${hcx}" y="${hub.y + 66}" class="magi-hub-state">AWAITING 3-MODEL VOTE</text>`;
  out += `</g>`;

  // Backup strip at the bottom of the board
  out += `<g class="magi-backup">`;
  out += `<path d="${chamferPath(14, 326, 432, 28, 6)}" class="magi-backup-box"/>`;
  out += `<text x="230" y="344" class="magi-backup-text">${esc(m.backup)}</text>`;
  out += `</g>`;

  return out + "</svg>";
}

interface View {
  /** HUD element that carries the glow while a `glow` item is active. */
  glowEl?: Element | null;
  el: HTMLElement;
  item: OverlayItem;
  leaving: boolean;
}

/**
 * Standalone DOM layer (not part of the HUD) so overlays stay on screen when the HUD is hidden for a clean take.
 * `update` is called every frame with the scene's items and the scene-relative time; the same time always yields
 * the same picture.
 */
export class OverlayLayer {
  private root: HTMLElement;
  private views = new Map<string, View>();
  private voiceStack: HTMLElement;
  private mapDrawer: ((ctx: CanvasRenderingContext2D, extra?: MapDrawExtra) => void) | null = null;
  private forecastDrawer: ((ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => void) | null = null;
  private arcDrawer: ((ctx: CanvasRenderingContext2D, w: number, h: number) => void) | null = null;
  private lastMapDraw = new Map<string, number>();
  /** Live maps of graph slides: canvases attached to the root (a fixed-position child of an animated slide would be positioned inside it). */
  private liveMaps = new Map<string, HTMLCanvasElement>();
  private brand: HTMLImageElement;
  private subtitlesEnabled = true;

  constructor(parent: HTMLElement = document.body) {
    this.root = document.createElement("div");
    this.root.id = "demo-overlay";
    this.root.className = "demo-overlay";
    this.brand = document.createElement("img");
    this.brand.className = "ov-brand";
    this.brand.src = "/images/th-patch.png";
    this.brand.alt = "Tango Horizon";
    this.brand.style.display = "none";
    this.root.appendChild(this.brand);
    this.voiceStack = document.createElement("div");
    this.voiceStack.className = "ov-voice-stack";
    this.root.appendChild(this.voiceStack);
    parent.appendChild(this.root);
  }

  /** Supplies the drawing of `map` items (the HUD cartography with live symbols); called a few times per second. */
  setMapDrawer(fn: ((ctx: CanvasRenderingContext2D, extra?: MapDrawExtra) => void) | null): void {
    this.mapDrawer = fn;
  }

  /** Supplies the drawing of `arc` items (the side view of the pod launch); called every frame. */
  setArcDrawer(fn: ((ctx: CanvasRenderingContext2D, w: number, h: number) => void) | null): void {
    this.arcDrawer = fn;
  }

  /** Supplies the drawing of `forecast` items: seconds since the item started; called every frame. */
  setForecastDrawer(fn: ((ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => void) | null): void {
    this.forecastDrawer = fn;
  }

  /** Shows or hides the narration subtitle bar (`CC` toggle). */
  setSubtitlesEnabled(enabled: boolean): void {
    this.subtitlesEnabled = enabled;
    this.root.classList.toggle("no-subtitles", !enabled);
  }

  /** Toggles vertical 9:16 TikTok/Instagram Reel framing on the overlay root. */
  setReelMode(enabled: boolean): void {
    this.root.classList.toggle("reel-mode", enabled);
  }

  /** Shows the project logo in a corner while a take or presentation is running. */
  setBrand(visible: boolean): void {
    this.brand.style.display = visible ? "block" : "none";
  }

  /** Removes every overlay immediately (scene change or stop). */
  clear(): void {
    for (const v of this.views.values()) this.dispose(v);
    this.views.clear();
  }

  update(items: readonly OverlayItem[] | undefined, tRel: number): void {
    const active = items ? overlaysActiveAt(items, tRel) : [];
    const activeIds = new Set(active.map((i) => i.id));
    this.root.classList.toggle("has-graph", active.some((i) => i.kind === "graph"));
    this.root.classList.toggle("has-logos", active.some((i) => i.kind === "logos"));
    this.root.classList.toggle("has-subtitle", this.subtitlesEnabled && active.some((i) => i.kind === "subtitle"));
    for (const [id, v] of this.views) {
      if (activeIds.has(id) || v.leaving) continue;
      v.leaving = true;
      v.el.classList.add("out");
      v.glowEl?.classList.remove("th-glow");
      this.liveMaps.get(id)?.classList.add("out");
      window.setTimeout(() => {
        this.dispose(v);
        if (this.views.get(id) === v) this.views.delete(id);
      }, 450);
    }
    for (const item of active) {
      let v = this.views.get(item.id);
      if (!v || v.leaving) {
        if (v) this.dispose(v);
        v = { el: this.create(item), item, leaving: false };
        this.views.set(item.id, v);
      }
      this.refresh(v.el, item, tRel, v);
    }
  }

  private dispose(v: View): void {
    this.liveMaps.get(v.item.id)?.remove();
    this.liveMaps.delete(v.item.id);
    v.glowEl?.classList.remove("th-glow");
    v.el.remove();
  }

  /** Glow on the HUD element and a callout beside it, faded in and out over the item window. */
  private refreshGlow(v: View, item: Extract<OverlayItem, { kind: "glow" }>, tRel: number): void {
    const target = v.glowEl ?? document.querySelector(item.target);
    v.glowEl = target;
    const t = tRel - item.fromS;
    const dur = item.toS - item.fromS;
    const a = Math.max(0, Math.min(1, t / 0.35, (dur - t) / 0.35));
    const callout = v.el;
    if (!target) {
      callout.style.opacity = "0";
      return;
    }
    target.classList.toggle("th-glow", a > 0.02);
    (target as HTMLElement).style.setProperty("--glow-a", a.toFixed(2));
    const r = target.getBoundingClientRect();
    const w = callout.offsetWidth || 260;
    const h = callout.offsetHeight || 60;
    const room = { left: r.left, right: window.innerWidth - r.right };
    const side = item.side ?? (room.right > room.left ? "right" : "left");
    let x = 0;
    let y = 0;
    if (side === "right") { x = r.right + 18; y = r.top + Math.min(r.height / 2 - h / 2, 40); }
    else if (side === "left") { x = r.left - w - 18; y = r.top + Math.min(r.height / 2 - h / 2, 40); }
    else if (side === "above") { x = r.left + r.width / 2 - w / 2; y = r.top - h - 14; }
    else { x = r.left + r.width / 2 - w / 2; y = r.bottom + 14; }
    x = Math.max(8, Math.min(window.innerWidth - w - 8, x));
    y = Math.max(8, Math.min(window.innerHeight - h - 8, y));
    callout.style.left = `${x.toFixed(0)}px`;
    callout.style.top = `${y.toFixed(0)}px`;
    callout.style.opacity = a.toFixed(2);
  }

  private create(item: OverlayItem): HTMLElement {
    const el = document.createElement("div");
    el.className = `ov ov-${item.kind}`;
    el.dataset.id = item.id;
    switch (item.kind) {
      case "card": {
        el.classList.add(`side-${item.side}`);
        const stats = item.stats
          ? `<div class="ov-stats">${item.stats
              .map((s, n) => `<div class="ov-stat" style="animation-delay:${0.9 + n * 0.28}s">${iconSvg(s.icon, "ov-ico-stat")}<b>${esc(s.value)}</b><span>${esc(s.label)}</span></div>`)
              .join("")}</div>`
          : "";
        const bullets = item.bullets
          ? `<ul class="ov-bullets">${item.bullets.map((b, n) => `<li class="${item.bulletIcons?.[n] ? "has-ico" : ""}" style="animation-delay:${0.8 + n * 0.55}s">${iconSvg(item.bulletIcons?.[n], "ov-ico-b")}${esc(b)}</li>`).join("")}</ul>`
          : "";
        el.innerHTML =
          `<div class="ov-kicker">${esc(item.kicker)}</div><div class="ov-title">${iconSvg(item.icon, "ov-ico-title")}${esc(item.title)}</div>` +
          (item.subtitle ? `<div class="ov-sub">${esc(item.subtitle)}</div>` : "") +
          stats +
          bullets +
          (item.note ? `<div class="ov-note">${esc(item.note)}</div>` : "");
        this.root.appendChild(el);
        break;
      }
      case "flow":
        el.innerHTML =
          `<div class="ov-kicker">${esc(item.kicker)}</div><div class="ov-title">${esc(item.title)}</div><div class="ov-steps">` +
          item.steps
            .map((s, n) => `<div class="ov-step" style="animation-delay:${0.8 + n * 0.9}s">${iconSvg(s.icon, "ov-ico-stat")}<b>${esc(s.label)}</b><span>${esc(s.detail)}</span></div>`)
            .join('<i class="ov-arrow">&#9654;</i>') +
          "</div>";
        this.root.appendChild(el);
        break;
      case "voice":
        el.classList.add(`who-${item.who}`);
        el.innerHTML =
          `<div class="ov-who">${iconSvg(item.icon ?? speakerIcon(item.speaker, item.who), "ov-ico-who")}${item.who === "crew" ? '<span class="ov-wave"><i></i><i></i><i></i><i></i><i></i></span>' : ""}${esc(item.speaker)}</div>` +
          '<div class="ov-text"></div>';
        this.voiceStack.appendChild(el);
        break;
      case "coords":
        el.innerHTML = `<span class="ov-pin">&#9673;</span><b>${esc(item.label)}</b><span>${esc(item.lat)} &middot; ${esc(item.lon)}</span>`;
        this.root.appendChild(el);
        break;
      case "lower":
        if (item.level === "alert") el.classList.add("alert");
        el.innerHTML = `<b>${iconSvg(item.icon ?? (item.level === "alert" ? "alert" : undefined), "ov-ico-low")}${esc(item.title)}</b>${item.detail ? `<span>${esc(item.detail)}</span>` : ""}`;
        this.root.appendChild(el);
        break;
      case "decision":
        if (item.magi) el.classList.add("has-magi");
        el.innerHTML =
          `<div class="ov-dec-main"><div class="ov-kicker">${esc(item.kicker)}</div><div class="ov-title">${esc(item.title)}</div>` +
          `<div class="ov-order">&ldquo;${esc(item.order)}&rdquo;</div><div class="ov-stages"></div><div class="ov-verdict"></div></div>` +
          (item.magi ? `<div class="ov-magi-wrap"><div class="ov-magi-hdr">3-MODEL CONSENSUS MATRIX</div>${magiSvg(item)}</div>` : "");
        this.root.appendChild(el);
        break;
      case "subtitle":
        el.innerHTML = `<span class="ov-sub-text">${esc(item.text)}</span>`;
        this.root.appendChild(el);
        break;
      case "image":
        el.classList.add(item.place ?? "top-right");
        el.innerHTML = `<img src="${esc(item.src)}" alt="${esc(item.caption)}" /><div class="ov-cap">${esc(item.caption)}</div>`;
        this.root.appendChild(el);
        break;
      case "arc":
        el.innerHTML =
          `<div class="ov-kicker">${esc(item.kicker)}</div><div class="ov-title">${esc(item.title)}</div>` +
          `<canvas class="ov-arc-canvas" width="720" height="400"></canvas>` +
          (item.caption ? `<div class="ov-map-cap">${esc(item.caption)}</div>` : "");
        this.root.appendChild(el);
        break;
      case "forecast":
        el.innerHTML =
          `<div class="ov-kicker">${esc(item.kicker)}</div><div class="ov-title">${iconSvg("storm", "ov-ico-title")}${esc(item.title)}</div>` +
          `<canvas class="ov-forecast-canvas" width="760" height="400"></canvas>` +
          (item.caption ? `<div class="ov-map-cap">${esc(item.caption)}</div>` : "");
        this.root.appendChild(el);
        break;
      case "map":
        el.innerHTML =
          `<div class="ov-map-head"><span class="ov-kicker">${esc(item.kicker)}</span><span class="ov-title">${esc(item.title)}</span></div>` +
          `<canvas class="ov-map-canvas" width="${MAP_CROP.size}" height="${MAP_CROP.size}"></canvas>` +
          (item.caption ? `<div class="ov-map-cap">${esc(item.caption)}</div>` : "");
        this.root.appendChild(el);
        break;
      case "logos":
        el.innerHTML =
          `<div class="ov-logos-h">${esc(item.heading)}</div><div class="ov-logos-row">` +
          item.logos
            .map((l, n) => `<figure style="animation-delay:${0.6 + n * 0.25}s"><img src="${esc(l.src)}" alt="${esc(l.name)}" /><figcaption><b>${esc(l.name)}</b>${l.sub ? `<span>${esc(l.sub)}</span>` : ""}</figcaption></figure>`)
            .join("") +
          `</div>${item.footer ? `<div class="ov-logos-foot">${esc(item.footer)}</div>` : ""}`;
        this.root.appendChild(el);
        break;
      case "visor":
        el.innerHTML = `<div class="ov-visor-ring"></div>${item.label ? `<div class="ov-visor-label">${esc(item.label)}</div>` : ""}<div class="ov-visor-reticle"></div>`;
        this.root.insertBefore(el, this.root.firstChild);
        break;
      case "graph":
        const m = item.map;
        const live = "";
        if (m?.live) el.classList.add("has-live");
        el.innerHTML = `<div class="ov-kicker">${esc(item.kicker)}</div><div class="ov-title">${esc(item.title)}</div><div class="ov-graph-wrap">${graphSvg(item, `g-${item.id}`)}${live}</div>`;
        if (m?.live) {
          const cv = document.createElement("canvas");
          cv.className = "ov-graph-map";
          cv.width = MAP_CROP.size;
          cv.height = MAP_CROP.size;
          this.root.appendChild(cv);
          this.liveMaps.set(item.id, cv);
        }
        this.root.appendChild(el);
        break;
      case "grid":
        el.innerHTML =
          `<div class="ov-kicker">${esc(item.kicker)}</div><div class="ov-title">${esc(item.title)}</div><div class="ov-chips" style="${item.cols ? `grid-template-columns:repeat(${item.cols},1fr)` : ""}">` +
          item.chips
            .map((c, n) => `<div class="ov-chip" style="animation-delay:${0.6 + n * 0.45}s">${iconSvg(c.icon, "ov-ico-chip")}<b>${esc(c.label)}</b><span>${esc(c.detail)}</span></div>`)
            .join("") +
          "</div>";
        this.root.appendChild(el);
        break;
      case "glow": {
        el.innerHTML = `${iconSvg(item.icon, "ov-ico-glow")}<div class="ov-glow-text"><b>${esc(item.label)}</b>${item.detail ? `<span>${esc(item.detail)}</span>` : ""}</div>`;
        el.style.opacity = "0";
        this.root.appendChild(el);
        break;
      }
      case "vitals":
        el.innerHTML = `<div class="ov-vhdr">${esc(item.title)}</div><div class="ov-vrows"></div><div class="ov-vevents"></div>`;
        this.root.appendChild(el);
        break;
    }
    return el;
  }

  private refresh(el: HTMLElement, item: OverlayItem, tRel: number, v?: View): void {
    if (item.kind === "arc") {
      const cv = el.querySelector("canvas");
      const ctx = cv?.getContext("2d");
      if (cv && ctx && this.arcDrawer) this.arcDrawer(ctx, cv.width, cv.height);
    } else if (item.kind === "forecast") {
      const cv = el.querySelector("canvas");
      const ctx = cv?.getContext("2d");
      if (cv && ctx && this.forecastDrawer) this.forecastDrawer(ctx, cv.width, cv.height, tRel - item.fromS);
    } else if (item.kind === "map") {
      const last = this.lastMapDraw.get(item.id) ?? -1;
      const cv = el.querySelector("canvas");
      // Callouts pulse, so their map is redrawn more often than a plain live map.
      const every = item.callouts?.length ? 0.04 : 0.12;
      if (this.mapDrawer && cv && (last < 0 || tRel - last > every || tRel < last)) {
        const ctx = cv.getContext("2d");
        if (ctx) this.mapDrawer(ctx, item.callouts?.length ? { callouts: item.callouts, t: tRel - item.fromS } : undefined);
        this.lastMapDraw.set(item.id, tRel);
      }
    } else if (item.kind === "glow") {
      if (v) this.refreshGlow(v, item, tRel);
    } else if (item.kind === "voice") {
      const text = el.querySelector(".ov-text") as HTMLElement;
      const shown = typedText(item.text, tRel - item.fromS, item.who === "crew" ? 26 : 44);
      if (text.textContent !== shown) text.textContent = shown;
    } else if (item.kind === "graph") {
      this.refreshGraph(el, item, tRel - item.fromS);
      const cv = this.liveMaps.get(item.id);
      if (cv && this.mapDrawer) {
        const last = this.lastMapDraw.get(item.id) ?? -1;
        if (last < 0 || tRel - last > 0.12 || tRel < last) {
          const ctx = cv.getContext("2d");
          if (ctx) this.mapDrawer(ctx);
          this.lastMapDraw.set(item.id, tRel);
        }
      }
    } else if (item.kind === "decision") {
      const t = tRel - item.fromS;
      const rows = item.stages
        .filter((s) => t >= s.atS)
        .map((s) => {
          const votes = s.votes
            ? `<span class="ov-votes">${s.votes.map((v) => `<i class="${v.approve ? "yes" : "no"}">${esc(v.model)} ${v.approve ? "approve" : "reject"}</i>`).join("")}</span>`
            : "";
          const mark = s.result === "fail" ? "&#10005;" : "&#10003;";
          const cls = s.result === "fail" ? "fail" : s.votes?.some((v) => !v.approve) ? "warn" : "pass";
          return `<div class="ov-stage ${cls}"><span class="ov-mark">${mark}</span><span class="ov-sname">${esc(s.name)}</span><span class="ov-sdet">${esc(s.detail)}</span>${votes}</div>`;
        })
        .join("");
      const pending = item.stages.find((s) => t < s.atS);
      const html = rows + (pending ? `<div class="ov-stage run"><span class="ov-mark">&#8230;</span><span class="ov-sname">${esc(pending.name)}</span><span class="ov-sdet">checking</span></div>` : "");
      const stages = el.querySelector(".ov-stages") as HTMLElement;
      if (stages.dataset.key !== html) {
        stages.dataset.key = html;
        stages.innerHTML = html;
      }
      const verdict = el.querySelector(".ov-verdict") as HTMLElement;
      const vHtml = t >= item.verdict.atS ? `<div class="ov-stamp ${item.verdict.level}">${esc(item.verdict.text)}</div>` : "";
      if (verdict.dataset.key !== vHtml) {
        verdict.dataset.key = vHtml;
        verdict.innerHTML = vHtml;
      }
      if (item.magi) {
        item.magi.nodes.forEach((n, idx) => {
          const g = el.querySelector(`[data-magi-node="${idx}"]`);
          const bus = el.querySelector(`[data-magi-bus="${idx}"]`);
          if (!g) return;
          const resolved = t >= n.atS;
          const state = !resolved ? "pending" : n.approve ? "yes" : "no";
          g.setAttribute("class", `magi-node ${state}`);
          bus?.setAttribute("class", `magi-bus ${state}`);
          const stText = g.querySelector(".magi-state");
          if (stText) stText.textContent = !resolved ? "CHECKING..." : n.approve ? "APPROVED" : "REJECT · DISSENT";
        });
        const hub = el.querySelector("[data-magi-hub]");
        if (hub) {
          const done = t >= item.verdict.atS;
          const hubCls = !done ? "pending" : item.verdict.level;
          hub.setAttribute("class", `magi-hub ${hubCls}`);
          const st = hub.querySelector(".magi-hub-state");
          if (st) {
            st.textContent = !done
              ? "AWAITING 3-MODEL VOTE"
              : item.verdict.level === "allow"
                ? "UNANIMOUS · EXECUTE"
                : item.verdict.level === "ask"
                  ? "DISSENT · ASK HUMAN"
                  : "BLOCKED · DENY";
          }
        }
      }
    } else if (item.kind === "vitals") {
      const v = vitalsAt(item.keys, tRel);
      const row = (label: string, value: string, level: "ok" | "warn" | "crit"): string =>
        `<div class="ov-vrow ${level}"><span>${label}</span><b>${value}</b></div>`;
      const o2Level = v.o2Pct < 25 ? "crit" : v.o2Pct < 60 ? "warn" : "ok";
      const paLevel = v.pao2Kpa < 8 ? "crit" : v.pao2Kpa < 10 ? "warn" : "ok";
      const coLevel = v.co2Pa > 667 ? "crit" : v.co2Pa > 400 ? "warn" : "ok";
      (el.querySelector(".ov-vrows") as HTMLElement).innerHTML =
        row("Primary O2", `${v.o2Pct.toFixed(0)} %`, o2Level) +
        row("Alveolar pO2", `${v.pao2Kpa.toFixed(1)} kPa`, paLevel) +
        row("CO2 partial", `${v.co2Pa.toFixed(0)} Pa`, coLevel) +
        row("Battery", `${v.batteryWh.toFixed(0)} Wh`, "ok");
      const html = (item.events ?? [])
        .filter((e) => tRel >= e.atS)
        .map((e) => `<div class="ov-vevent">${esc(e.text)}</div>`)
        .join("");
      const evEl = el.querySelector(".ov-vevents") as HTMLElement;
      if (evEl.dataset.key !== html) {
        evEl.dataset.key = html;
        evEl.innerHTML = html;
      }
    }
  }

  /** Deterministic state of the graph at `t` seconds after it started: boxes, arrows, pulses and robot markers. */
  private refreshGraph(el: HTMLElement, item: GraphItem, t: number): void {
    const fade = (since: number): number => Math.max(0, Math.min(1, since / 0.45));
    el.querySelectorAll<SVGGElement>(".g-node").forEach((g) => {
      const n = item.nodes[Number(g.dataset.i)];
      g.style.opacity = String(fade(t - n.atS));
      g.classList.toggle("hot", t >= n.atS && t < n.atS + 2.2);
    });
    el.querySelectorAll<SVGGElement>(".g-edge").forEach((g) => {
      const e = item.edges[Number(g.dataset.i)];
      const p = Math.max(0, Math.min(1, (t - e.atS) / EDGE_DRAW_S));
      g.style.opacity = t >= e.atS ? "1" : "0";
      (g.querySelector("path") as SVGPathElement).style.strokeDashoffset = String(1 - p);
      const dot = g.querySelector(".g-pulse") as SVGCircleElement;
      const u = p < 1 ? p : ((t - e.atS - EDGE_DRAW_S) * 0.7) % 1;
      const x1 = Number(dot.dataset.x1);
      const y1 = Number(dot.dataset.y1);
      dot.setAttribute("cx", String(x1 + (Number(dot.dataset.x2) - x1) * u));
      dot.setAttribute("cy", String(y1 + (Number(dot.dataset.y2) - y1) * u));
    });
    el.querySelectorAll<SVGGElement>(".g-token").forEach((g) => {
      const k = item.tokens?.[Number(g.dataset.i)];
      if (!k) return;
      const pos = tokenAt(k.path, t);
      g.setAttribute("transform", `translate(${pos.x.toFixed(2)} ${pos.y.toFixed(2)})`);
      g.style.opacity = String(fade(t - k.path[0].atS));
    });
  }
}
