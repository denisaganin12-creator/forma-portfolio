import { graphicsQuality } from "./graphics-quality.js";

const lab = document.querySelector(".playground");
if (lab instanceof HTMLElement) {
  const metal = lab.querySelector("[data-lab-panel=metal]");
  const particles = lab.querySelector("[data-lab-panel=particles]");
  const metalStatus = lab.querySelector("[data-metal-status]");
  const particleStatus = lab.querySelector("[data-particle-status]");
  const qualityMenu = /** @type {HTMLDetailsElement} */ (
    lab.querySelector(".lab-quality")
  );
  const qualityTrigger = qualityMenu.querySelector("summary");
  const qualityValue = qualityMenu.querySelector("[data-quality-value]");
  const qualityOptions = /** @type {NodeListOf<HTMLInputElement>} */ (
    qualityMenu.querySelectorAll("input")
  );
  const qualityStatus = lab.querySelector("#lab-quality-status");
  const tabs = [...lab.querySelectorAll("[data-experiment]")];
  const canvas = /** @type {HTMLCanvasElement} */ (
    particles.querySelector("canvas")
  );
  const slider = /** @type {HTMLInputElement} */ (
    particles.querySelector("input")
  );
  const pause = particles.querySelector("[data-lab-pause]");
  let current = graphicsQuality.current;
  let active = "metal",
    pattern = "orbit",
    paused = false,
    okay = true;
  let visible = false,
    metalFailed = false,
    mounting = false;
  let sculpture,
    ctx,
    raf = 0,
    last = 0,
    phase = 0,
    cursorX = 0,
    cursorY = 0;
  const palette = ["#f8eadd", "#ac9b91", "#ff8469"];
  const labels = Object.fromEntries(
    Array.from(qualityOptions, (option) => [option.value, option.getAttribute("aria-label")]),
  );
  function render() {
    if (!ctx || !visible || document.hidden || active !== "particles") return;
    const dpr = Math.min(devicePixelRatio, current.dpr);
    const width = Math.max(1, Math.round(canvas.clientWidth * dpr));
    const height = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    ctx.clearRect(0, 0, width, height);
    const amplitude = Number(slider.value) / 100;
    const size = Math.min(width, height);
    for (let layer = 0; layer < palette.length; layer++) {
      ctx.fillStyle = palette[layer];
      ctx.globalAlpha = 0.91 - layer * 0.14;
      ctx.beginPath();
      for (let i = layer; i < current.particles; i += palette.length) {
        const u = i / current.particles;
        const t = 2 * Math.PI * u;
        const strand = (i % 19) / 18 - 0.5;
        let x, y;
        if (pattern === "orbit") {
          const ring = 0.72 + 0.17 * Math.cos(3 * t + phase) + strand * 0.22;
          x = ring * Math.sin(2 * t + phase * 0.35);
          y = ring * Math.cos(3 * t + phase * 0.32) * (0.6 + amplitude * 0.33);
        } else {
          x = 2 * u - 1;
          y =
            Math.sin(t * 2.9 + strand * 2 + phase) * (0.14 + amplitude * 0.62) +
            strand * 0.4;
        }
        const local = 1 - Math.min(1, Math.hypot(x - cursorX, y - cursorY));
        const px = width / 2 + x * size * 0.49 + local * cursorX * size * 0.044;
        const py =
          height / 2 + y * size * 0.49 + local * cursorY * size * 0.044;
        const r = dpr * (1.15 + layer * 0.22);
        ctx.rect(px, py, r, r);
      }
      ctx.fill();
    }
  }
  function tick(time) {
    raf = 0;
    if (
      !visible ||
      document.hidden ||
      active !== "particles" ||
      paused ||
      !current.motion
    )
      return;
    const interval = 1000 / current.fps;
    const elapsed = last ? time - last : 0;
    if (!last || elapsed >= interval - 2) {
      phase += Math.min(elapsed, 60) * 0.00062;
      last = time;
      render();
      if (elapsed) graphicsQuality.reportFrame(elapsed, interval);
    }
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function refresh() {
    cancelAnimationFrame(raf);
    raf = last = 0;
    const canRun = visible && !document.hidden;
    const metalActive = canRun && active === "metal" && current.webgl;
    if (metalActive && !sculpture && !metalFailed && !mounting) {
      mounting = true;
      import("./sculpture.js")
        .then(({ mountSculpture }) => {
          if (!okay) return;
          sculpture = mountSculpture(metal);
          metalFailed = !sculpture;
        })
        .catch(() => {
          metalFailed = true;
        })
        .finally(() => {
          mounting = false;
          if (okay) refresh();
        });
    }
    sculpture?.setQuality(current);
    sculpture?.setActive(metalActive);
    metalStatus.toggleAttribute("hidden", current.webgl && !metalFailed);
    metalStatus.textContent = metalFailed
      ? "WebGL недоступен. Можно посмотреть форму и переключиться на частицы."
      : "Сейчас показана статичная форма. Для вращения выберите сбалансированное качество или выше.";
    for (const button of metal.querySelectorAll("button"))
      button.disabled = !current.webgl || metalFailed;
    if (!canRun || active !== "particles") return;
    ctx ||= canvas.getContext("2d");
    if (!ctx) {
      particleStatus.removeAttribute("hidden");
      particleStatus.textContent = "Графика недоступна в этом браузере.";
      return;
    }
    render();
    if (!paused && current.motion) raf = requestAnimationFrame(tick);
  }
  for (const control of lab.querySelectorAll("[data-lab-controls]"))
    control.removeAttribute("hidden");
  for (const option of qualityOptions) {
    option.addEventListener("change", () => {
      if (!option.checked) return;
      graphicsQuality.select(
        /** @type {Parameters<typeof graphicsQuality.select>[0]} */ (
          option.value
        ),
      );
    });
  }
  qualityMenu.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && qualityMenu.open) {
      event.stopPropagation();
      qualityMenu.open = false;
      qualityTrigger.focus();
    }
  });
  function closeOnOutside(event) {
    if (
      qualityMenu.open &&
      event.target instanceof Node &&
      !qualityMenu.contains(event.target)
    )
      qualityMenu.open = false;
  }
  document.addEventListener("pointerdown", closeOnOutside);
  qualityMenu.addEventListener("focusout", (event) => {
    if (
      event.relatedTarget instanceof Node &&
      !qualityMenu.contains(event.relatedTarget)
    )
      qualityMenu.open = false;
  });
  for (const tab of tabs)
    tab.addEventListener("click", () => {
      active = tab.getAttribute("data-experiment");
      for (const item of tabs)
        item.setAttribute("aria-pressed", String(item === tab));
      metal.toggleAttribute("hidden", active !== "metal");
      particles.toggleAttribute("hidden", active !== "particles");
      refresh();
    });
  for (const button of particles.querySelectorAll("[data-pattern]"))
    button.addEventListener("click", () => {
      pattern = button.getAttribute("data-pattern");
      for (const item of particles.querySelectorAll("[data-pattern]"))
        item.setAttribute("aria-pressed", String(item === button));
      render();
    });
  slider.addEventListener("input", render);
  pause.addEventListener("click", () => {
    paused = !paused;
    pause.setAttribute("aria-pressed", String(paused));
    refresh();
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!current.motion || event.pointerType !== "mouse") return;
    const box = canvas.getBoundingClientRect();
    cursorX = (2 * (event.clientX - box.left)) / box.width - 1;
    cursorY = (2 * (event.clientY - box.top)) / box.height - 1;
    if (paused) render();
  });
  const observer = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      refresh();
    },
    { threshold: 0.02 },
  );
  observer.observe(lab.querySelector(".lab-machine"));
  const resize = new ResizeObserver(render);
  resize.observe(canvas);
  const unsubscribe = graphicsQuality.subscribe((settings) => {
    current = settings;
    const chosen = graphicsQuality.mode;
    qualityValue.textContent =
      chosen === "reduced" ? "Меньше движения" : labels[chosen];
    for (const option of qualityOptions)
      option.checked = option.value === chosen;
    qualityStatus.textContent = "Активное качество · " + labels[current.level];
    pause.toggleAttribute("hidden", !current.motion);
    refresh();
  });
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("pagehide", (event) => {
    if (event.persisted) return;
    okay = false;
    unsubscribe();
    observer.disconnect();
    resize.disconnect();
    document.removeEventListener("visibilitychange", refresh);
    document.removeEventListener("pointerdown", closeOnOutside);
    cancelAnimationFrame(raf);
    sculpture?.dispose();
  });
}
