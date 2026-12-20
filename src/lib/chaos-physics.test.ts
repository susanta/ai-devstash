import { describe, expect, it } from "vitest";
import {
  CHAOS_BASE_SPEED,
  CHAOS_MAX_SPEED,
  CHAOS_MAX_STEP,
  clampToBounds,
  createChaosBodies,
  getChaosTransform,
  getFrameStep,
  stepChaosBody,
  type ChaosBody,
} from "@/lib/chaos-physics";

const BOUNDS = { width: 400, height: 300, size: 50 };

function body(overrides: Partial<ChaosBody> = {}): ChaosBody {
  return { x: 100, y: 100, vx: CHAOS_BASE_SPEED, vy: 0, phase: 0, spin: 1, ...overrides };
}

function speedOf(b: ChaosBody): number {
  return Math.hypot(b.vx, b.vy);
}

describe("createChaosBodies", () => {
  it("creates bodies inside the field moving at drift speed", () => {
    const bodies = createChaosBodies(8, BOUNDS);
    expect(bodies).toHaveLength(8);
    for (const b of bodies) {
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.x).toBeLessThanOrEqual(BOUNDS.width - BOUNDS.size);
      expect(b.y).toBeGreaterThanOrEqual(0);
      expect(b.y).toBeLessThanOrEqual(BOUNDS.height - BOUNDS.size);
      expect(speedOf(b)).toBeCloseTo(CHAOS_BASE_SPEED);
    }
  });

  it("spreads bodies over grid cells", () => {
    const bodies = createChaosBodies(8, BOUNDS, () => 0);
    expect(bodies[0].x).toBeLessThan(bodies[1].x);
    expect(bodies[0].y).toBeLessThan(bodies[4].y);
  });

  it("stays in bounds when the field is smaller than an icon", () => {
    const [b] = createChaosBodies(1, { width: 20, height: 20, size: 50 });
    expect(b.x).toBe(0);
    expect(b.y).toBe(0);
  });
});

describe("clampToBounds", () => {
  it("pulls a body back inside after the field shrinks", () => {
    const clamped = clampToBounds(body({ x: 390, y: -5 }), BOUNDS);
    expect(clamped.x).toBe(350);
    expect(clamped.y).toBe(0);
  });
});

describe("getFrameStep", () => {
  it("converts milliseconds to seconds", () => {
    expect(getFrameStep(16)).toBeCloseTo(0.016);
  });

  it("caps long pauses and ignores negative gaps", () => {
    expect(getFrameStep(5000)).toBe(CHAOS_MAX_STEP);
    expect(getFrameStep(-10)).toBe(0);
  });
});

describe("stepChaosBody", () => {
  it("drifts in its direction", () => {
    const next = stepChaosBody(body(), 0.05, BOUNDS, null);
    expect(next.x).toBeCloseTo(100 + CHAOS_BASE_SPEED * 0.05);
    expect(next.y).toBe(100);
  });

  it("bounces off the right wall", () => {
    const next = stepChaosBody(body({ x: 349 }), 0.05, BOUNDS, null);
    expect(next.x).toBe(350);
    expect(next.vx).toBeLessThan(0);
  });

  it("bounces off the top wall", () => {
    const next = stepChaosBody(body({ y: 0.5, vx: 0, vy: -CHAOS_BASE_SPEED }), 0.05, BOUNDS, null);
    expect(next.y).toBe(0);
    expect(next.vy).toBeGreaterThan(0);
  });

  it("is pushed away from a nearby pointer", () => {
    // Pointer just left of the icon's centre (125, 125).
    const next = stepChaosBody(body({ vx: 0, vy: CHAOS_BASE_SPEED }), 0.05, BOUNDS, { x: 110, y: 125 });
    expect(next.vx).toBeGreaterThan(0);
    expect(speedOf(next)).toBeGreaterThan(CHAOS_BASE_SPEED);
  });

  it("ignores a distant pointer", () => {
    const next = stepChaosBody(body(), 0.05, BOUNDS, { x: 390, y: 290 });
    expect(speedOf(next)).toBeCloseTo(CHAOS_BASE_SPEED);
  });

  it("eases back towards drift speed and never exceeds the max", () => {
    const fast = body({ vx: 1000 });
    const next = stepChaosBody(fast, 0.05, BOUNDS, null);
    expect(speedOf(next)).toBeLessThanOrEqual(CHAOS_MAX_SPEED);
    const slower = stepChaosBody(body({ vx: 200 }), 0.05, BOUNDS, null);
    expect(speedOf(slower)).toBeLessThan(200);
  });

  it("does not mutate the input", () => {
    const input = body();
    stepChaosBody(input, 0.05, BOUNDS, null);
    expect(input.x).toBe(100);
  });
});

describe("getChaosTransform", () => {
  it("only translates when still", () => {
    expect(getChaosTransform(body({ x: 10, y: 20 }), 1234, true)).toBe(
      "translate3d(10px, 20px, 0) rotate(0deg) scale(1)",
    );
  });

  it("adds rotation and scale when moving", () => {
    expect(getChaosTransform(body({ phase: Math.PI / 2 }), 0)).toBe(
      "translate3d(100px, 100px, 0) rotate(12deg) scale(1.06)",
    );
  });
});
