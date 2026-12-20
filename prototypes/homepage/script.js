/* DevStash homepage prototype: nav, scroll reveal, pricing toggle and the "chaos" hero animation. */
(function () {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  // Lets the CSS hide .reveal elements only when this script is running to reveal them again.
  document.documentElement.classList.add("js");

  /* ------------------------------------------------------------------ */
  /* Footer year                                                         */
  /* ------------------------------------------------------------------ */

  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  /* ------------------------------------------------------------------ */
  /* Navbar: more opaque once the page scrolls                           */
  /* ------------------------------------------------------------------ */

  const nav = document.getElementById("nav");
  function updateNav() {
    if (nav) nav.classList.toggle("nav--scrolled", window.scrollY > 16);
  }
  window.addEventListener("scroll", updateNav, { passive: true });
  updateNav();

  /* ------------------------------------------------------------------ */
  /* Fade elements in as they scroll into view                           */
  /* ------------------------------------------------------------------ */

  const revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -40px 0px" },
    );
    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }

  /* ------------------------------------------------------------------ */
  /* Pricing: monthly / yearly toggle                                    */
  /* ------------------------------------------------------------------ */

  const billingSwitch = document.getElementById("billing-switch");
  const proPrice = document.getElementById("pro-price");
  const proPeriod = document.getElementById("pro-period");
  const proNote = document.getElementById("pro-note");
  const labelMonthly = document.getElementById("label-monthly");
  const labelYearly = document.getElementById("label-yearly");

  function setBilling(yearly) {
    if (!billingSwitch) return;
    billingSwitch.setAttribute("aria-checked", String(yearly));
    if (proPrice) proPrice.textContent = yearly ? "$72" : "$8";
    if (proPeriod) proPeriod.textContent = yearly ? "/year" : "/month";
    if (proNote) proNote.textContent = yearly ? "$6/month, billed yearly" : "Billed monthly";
    if (labelMonthly) labelMonthly.classList.toggle("is-active", !yearly);
    if (labelYearly) labelYearly.classList.toggle("is-active", yearly);
  }

  if (billingSwitch) {
    billingSwitch.addEventListener("click", () => {
      setBilling(billingSwitch.getAttribute("aria-checked") !== "true");
    });
    // Clicking either label flips to that period too.
    if (labelMonthly) labelMonthly.addEventListener("click", () => setBilling(false));
    if (labelYearly) labelYearly.addEventListener("click", () => setBilling(true));
    setBilling(false);
  }

  /* ------------------------------------------------------------------ */
  /* Hero: floating "chaos" icons                                        */
  /* ------------------------------------------------------------------ */

  const field = document.getElementById("chaos-field");
  if (!field) return;

  const iconEls = Array.from(field.querySelectorAll("[data-icon]"));
  const BASE_SPEED = 38; // px per second
  const MAX_SPEED = 260;
  const REPEL_RADIUS = 110;
  const REPEL_FORCE = 1400;

  let width = 0;
  let height = 0;
  let size = 52;
  let mouse = null;
  let running = false;
  let inView = true;
  let lastTime = 0;
  let frameId = 0;

  function measure() {
    width = field.clientWidth;
    height = field.clientHeight;
    size = iconEls.length ? iconEls[0].offsetWidth : 52;
  }

  function random(min, max) {
    return min + Math.random() * (max - min);
  }

  measure();

  // Start on a loose grid with jitter so the icons don't begin on top of each other.
  const cols = 4;
  const rows = Math.ceil(iconEls.length / cols);
  const icons = iconEls.map((el, i) => {
    const cellW = width / cols;
    const cellH = height / rows;
    const angle = random(0, Math.PI * 2);
    return {
      el,
      x: Math.min(width - size, (i % cols) * cellW + random(4, Math.max(4, cellW - size - 4))),
      y: Math.min(height - size, Math.floor(i / cols) * cellH + random(4, Math.max(4, cellH - size - 4))),
      vx: Math.cos(angle) * BASE_SPEED,
      vy: Math.sin(angle) * BASE_SPEED,
      phase: random(0, Math.PI * 2),
      spin: random(0.6, 1.2),
    };
  });

  function render(icon, time) {
    const rotate = reduceMotion.matches ? 0 : Math.sin(time * 0.0011 * icon.spin + icon.phase) * 12;
    const scale = reduceMotion.matches ? 1 : 1 + Math.sin(time * 0.0017 + icon.phase) * 0.06;
    icon.el.style.transform = `translate3d(${icon.x}px, ${icon.y}px, 0) rotate(${rotate}deg) scale(${scale})`;
  }

  function step(icon, dt) {
    // Push away from the cursor, stronger the closer it is.
    if (mouse) {
      const dx = icon.x + size / 2 - mouse.x;
      const dy = icon.y + size / 2 - mouse.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist < REPEL_RADIUS) {
        const strength = (1 - dist / REPEL_RADIUS) * REPEL_FORCE * dt;
        icon.vx += (dx / dist) * strength;
        icon.vy += (dy / dist) * strength;
      }
    }

    // Ease back towards the drifting speed after a push, and never run away.
    const speed = Math.hypot(icon.vx, icon.vy) || 1;
    const target = Math.min(MAX_SPEED, speed + (BASE_SPEED - speed) * Math.min(1, dt * 1.5));
    icon.vx = (icon.vx / speed) * target;
    icon.vy = (icon.vy / speed) * target;

    icon.x += icon.vx * dt;
    icon.y += icon.vy * dt;

    // Bounce off the walls.
    const maxX = Math.max(0, width - size);
    const maxY = Math.max(0, height - size);
    if (icon.x < 0) {
      icon.x = 0;
      icon.vx = Math.abs(icon.vx);
    } else if (icon.x > maxX) {
      icon.x = maxX;
      icon.vx = -Math.abs(icon.vx);
    }
    if (icon.y < 0) {
      icon.y = 0;
      icon.vy = Math.abs(icon.vy);
    } else if (icon.y > maxY) {
      icon.y = maxY;
      icon.vy = -Math.abs(icon.vy);
    }
  }

  function frame(time) {
    // Cap the step so a long pause (background tab) doesn't teleport the icons.
    const dt = Math.min(0.05, (time - lastTime) / 1000);
    lastTime = time;
    icons.forEach((icon) => {
      step(icon, dt);
      render(icon, time);
    });
    frameId = window.requestAnimationFrame(frame);
  }

  function start() {
    if (running || reduceMotion.matches || !inView) return;
    running = true;
    lastTime = performance.now();
    frameId = window.requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    window.cancelAnimationFrame(frameId);
  }

  function renderStill() {
    const now = performance.now();
    icons.forEach((icon) => render(icon, now));
  }

  field.addEventListener("pointermove", (event) => {
    const rect = field.getBoundingClientRect();
    mouse = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  });
  field.addEventListener("pointerleave", () => {
    mouse = null;
  });

  window.addEventListener("resize", () => {
    measure();
    icons.forEach((icon) => {
      icon.x = Math.min(icon.x, Math.max(0, width - size));
      icon.y = Math.min(icon.y, Math.max(0, height - size));
    });
    if (!running) renderStill();
  });

  // Only animate while the hero is on screen.
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      inView = entries[0].isIntersecting;
      if (inView) start();
      else stop();
    }).observe(field);
  }

  reduceMotion.addEventListener("change", () => {
    if (reduceMotion.matches) {
      stop();
      renderStill();
    } else {
      start();
    }
  });

  renderStill();
  start();
})();
