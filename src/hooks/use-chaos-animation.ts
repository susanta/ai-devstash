"use client";

import { useEffect, type RefObject } from "react";
import {
  clampToBounds,
  createChaosBodies,
  getChaosTransform,
  getFrameStep,
  stepChaosBody,
  type ChaosBounds,
  type Point,
} from "@/lib/chaos-physics";

const FALLBACK_ICON_SIZE = 52;

/**
 * Animates the icons inside `fieldRef`: drift, wall bounce, rotate/scale pulse and cursor repel.
 * Runs only while the field is on screen, holds still under reduced motion, keeps icons in
 * bounds when the field resizes, and sets `data-ready` on the field once they're placed.
 */
export function useChaosAnimation(
  fieldRef: RefObject<HTMLElement | null>,
  iconRefs: RefObject<(HTMLElement | null)[]>,
) {
  useEffect(() => {
    const field = fieldRef.current;
    const icons = iconRefs.current.filter(
      (el): el is HTMLElement => el !== null,
    );
    if (!field || icons.length === 0) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const measure = (): ChaosBounds => ({
      width: field.clientWidth,
      height: field.clientHeight,
      size: icons[0].offsetWidth || FALLBACK_ICON_SIZE,
    });

    let bounds = measure();
    let bodies = createChaosBodies(icons.length, bounds);
    let pointer: Point | null = null;
    let inView = true;
    let running = false;
    let frameId = 0;
    let lastTime = 0;

    const render = (time: number, still: boolean) => {
      icons.forEach((icon, i) => {
        icon.style.transform = getChaosTransform(bodies[i], time, still);
      });
    };
    const renderStill = () => render(performance.now(), reduceMotion.matches);

    const frame = (time: number) => {
      const dt = getFrameStep(time - lastTime);
      lastTime = time;
      bodies = bodies.map((body) => stepChaosBody(body, dt, bounds, pointer));
      render(time, false);
      frameId = requestAnimationFrame(frame);
    };
    const start = () => {
      if (running || reduceMotion.matches || !inView) return;
      running = true;
      lastTime = performance.now();
      frameId = requestAnimationFrame(frame);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(frameId);
    };

    const onPointerMove = (event: PointerEvent) => {
      const rect = field.getBoundingClientRect();
      pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    };
    const onPointerLeave = () => {
      pointer = null;
    };
    const onMotionChange = () => {
      if (reduceMotion.matches) stop();
      renderStill();
      start();
    };

    const resizeObserver = new ResizeObserver(() => {
      // A hidden or collapsed field reports 0; clamping to that would pile every icon in a corner.
      if (field.clientWidth === 0 || field.clientHeight === 0) return;
      bounds = measure();
      bodies = bodies.map((body) => clampToBounds(body, bounds));
      if (!running) renderStill();
    });
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView) start();
      else stop();
    });

    field.addEventListener("pointermove", onPointerMove);
    field.addEventListener("pointerleave", onPointerLeave);
    reduceMotion.addEventListener("change", onMotionChange);
    resizeObserver.observe(field);
    visibilityObserver.observe(field);

    renderStill();
    field.dataset.ready = "true";
    start();

    return () => {
      stop();
      field.removeEventListener("pointermove", onPointerMove);
      field.removeEventListener("pointerleave", onPointerLeave);
      reduceMotion.removeEventListener("change", onMotionChange);
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
    };
  }, [fieldRef, iconRefs]);
}
