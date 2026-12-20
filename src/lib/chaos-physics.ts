/** Physics for the homepage hero's floating "chaos" icons: drift, wall bounce and cursor repel. */

export interface ChaosBody {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Offset into the rotation/scale wave so the icons don't pulse in step. */
  phase: number;
  /** Rotation speed multiplier. */
  spin: number;
}

export interface ChaosBounds {
  width: number;
  height: number;
  /** Icon size; bodies are positioned by their top-left corner. */
  size: number;
}

export interface Point {
  x: number;
  y: number;
}

export const CHAOS_BASE_SPEED = 38; // px per second
export const CHAOS_MAX_SPEED = 260;
export const CHAOS_REPEL_RADIUS = 110;
export const CHAOS_REPEL_FORCE = 1400;
/** Longest step in seconds, so a pause (background tab) doesn't teleport the icons. */
export const CHAOS_MAX_STEP = 0.05;

const GRID_COLUMNS = 4;
const GRID_PADDING = 4;

type Random = () => number;

function between(random: Random, min: number, max: number): number {
  return min + random() * (max - min);
}

/** Bodies on a loose grid with jitter so they don't start on top of each other. */
export function createChaosBodies(
  count: number,
  bounds: ChaosBounds,
  random: Random = Math.random,
): ChaosBody[] {
  const { width, height, size } = bounds;
  const rows = Math.max(1, Math.ceil(count / GRID_COLUMNS));
  const cellW = width / GRID_COLUMNS;
  const cellH = height / rows;

  return Array.from({ length: count }, (_, i) => {
    const angle = between(random, 0, Math.PI * 2);
    const jitterX = between(
      random,
      GRID_PADDING,
      Math.max(GRID_PADDING, cellW - size - GRID_PADDING),
    );
    const jitterY = between(
      random,
      GRID_PADDING,
      Math.max(GRID_PADDING, cellH - size - GRID_PADDING),
    );
    return clampToBounds(
      {
        x: (i % GRID_COLUMNS) * cellW + jitterX,
        y: Math.floor(i / GRID_COLUMNS) * cellH + jitterY,
        vx: Math.cos(angle) * CHAOS_BASE_SPEED,
        vy: Math.sin(angle) * CHAOS_BASE_SPEED,
        phase: between(random, 0, Math.PI * 2),
        spin: between(random, 0.6, 1.2),
      },
      bounds,
    );
  });
}

/** Keeps a body inside the field, e.g. after the field shrinks. */
export function clampToBounds(body: ChaosBody, bounds: ChaosBounds): ChaosBody {
  const maxX = Math.max(0, bounds.width - bounds.size);
  const maxY = Math.max(0, bounds.height - bounds.size);
  return {
    ...body,
    x: Math.min(Math.max(body.x, 0), maxX),
    y: Math.min(Math.max(body.y, 0), maxY),
  };
}

/** Seconds to advance for a frame, capped at `CHAOS_MAX_STEP`. */
export function getFrameStep(elapsedMs: number): number {
  return Math.min(CHAOS_MAX_STEP, Math.max(0, elapsedMs) / 1000);
}

function repel(
  body: ChaosBody,
  dt: number,
  size: number,
  pointer: Point | null,
): Pick<ChaosBody, "vx" | "vy"> {
  if (!pointer) return body;
  const dx = body.x + size / 2 - pointer.x;
  const dy = body.y + size / 2 - pointer.y;
  const dist = Math.hypot(dx, dy) || 1;
  if (dist >= CHAOS_REPEL_RADIUS) return body;
  const strength = (1 - dist / CHAOS_REPEL_RADIUS) * CHAOS_REPEL_FORCE * dt;
  return {
    vx: body.vx + (dx / dist) * strength,
    vy: body.vy + (dy / dist) * strength,
  };
}

function bounce(
  position: number,
  velocity: number,
  max: number,
): [number, number] {
  if (position < 0) return [0, Math.abs(velocity)];
  if (position > max) return [max, -Math.abs(velocity)];
  return [position, velocity];
}

/** Advances a body by `dt` seconds: pushed from the pointer, eased back to drift speed, bounced off walls. */
export function stepChaosBody(
  body: ChaosBody,
  dt: number,
  bounds: ChaosBounds,
  pointer: Point | null,
): ChaosBody {
  const pushed = repel(body, dt, bounds.size, pointer);

  const speed = Math.hypot(pushed.vx, pushed.vy) || 1;
  const target = Math.min(
    CHAOS_MAX_SPEED,
    speed + (CHAOS_BASE_SPEED - speed) * Math.min(1, dt * 1.5),
  );
  const vx = (pushed.vx / speed) * target;
  const vy = (pushed.vy / speed) * target;

  const [x, nextVx] = bounce(
    body.x + vx * dt,
    vx,
    Math.max(0, bounds.width - bounds.size),
  );
  const [y, nextVy] = bounce(
    body.y + vy * dt,
    vy,
    Math.max(0, bounds.height - bounds.size),
  );

  return { ...body, x, y, vx: nextVx, vy: nextVy };
}

/** CSS transform for a body at `timeMs`: position plus a gentle rotation (±12°) and scale (±6%) wave. */
export function getChaosTransform(
  body: ChaosBody,
  timeMs: number,
  still = false,
): string {
  const rotate = still
    ? 0
    : Math.sin(timeMs * 0.0011 * body.spin + body.phase) * 12;
  const scale = still ? 1 : 1 + Math.sin(timeMs * 0.0017 + body.phase) * 0.06;
  return `translate3d(${body.x}px, ${body.y}px, 0) rotate(${rotate}deg) scale(${scale})`;
}
