import { graphicsQuality } from "./graphics-quality.js";

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const desktop = matchMedia("(min-width: 761px)");
const menu = document.querySelector("#mobile-menu");
const toggle = document.querySelector(".nav-toggle");
if (menu instanceof HTMLDialogElement && toggle instanceof HTMLButtonElement) {
  const dialog = menu;
  let closing;
  function shut(target) {
    if (closing || !dialog.open) return;
    function finish() {
      dialog.close();
      closing = null;
      if (target instanceof HTMLElement) {
        target.setAttribute("tabindex", "-1");
        target.focus({ preventScroll: true });
        target.scrollIntoView();
      }
    }
    if (!graphicsQuality.current.motion || desktop.matches) finish();
    else {
      closing = dialog.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 160,
        easing: "ease-out",
      });
      closing.finished.then(finish, finish);
    }
  }
  menu.querySelector(".menu-close").addEventListener("click", () => shut(null));
  menu.addEventListener("cancel", (event) => {
    event.preventDefault();
    shut(null);
  });
  menu.addEventListener("close", () => {
    toggle.setAttribute("aria-expanded", "false");
    document.documentElement.classList.remove("menu-open");
  });
  toggle.addEventListener("click", () => {
    menu.showModal();
    toggle.setAttribute("aria-expanded", "true");
    document.documentElement.classList.add("menu-open");
  });
  for (const link of menu.querySelectorAll("a[href^='#']")) {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      const hash = link.getAttribute("href");
      const target = document.getElementById(hash.slice(1));
      if (location.hash !== hash) history.pushState(null, "", hash);
      shut(target);
    });
  }
  desktop.addEventListener("change", () => {
    if (desktop.matches) shut(null);
  });
}

const skills = [
  [
    "Макет на вашем материале",
    "Собираю первый экран с вашими текстами и фотографиями. По нему можно решить, подходит ли проекту выбранный стиль.",
  ],
  [
    "HTML, CSS и JavaScript",
    "Проверяю форму заявки, навигацию и скорость загрузки. Передаю код и показываю, как обновлять содержимое страниц.",
  ],
  [
    "WebGL и движение",
    "Для предмета, который важно рассмотреть со всех сторон, делаю интерактивную сцену. В этом этюде можно повернуть объект и сменить материал.",
  ],
];
const toolbox = /** @type {HTMLElement} */ (document.querySelector(".toolbox"));
const tabs = [...toolbox.querySelectorAll("button")];
tabs.forEach((tab, i) =>
  tab.addEventListener("click", () => {
    tabs.forEach((t) => t.setAttribute("aria-pressed", String(t === tab)));
    toolbox.querySelector("[data-tech-title]").textContent = skills[i][0];
    toolbox.querySelector("[data-tech-copy]").textContent = skills[i][1];
    if (graphicsQuality.current.motion) {
      const panel = toolbox.querySelector(".tech-panel");
      for (const motion of panel.getAnimations()) motion.cancel();
      panel.animate(
        [
          { opacity: 0.35, transform: "translateY(7px)" },
          { opacity: 1, transform: "none" },
        ],
        {
          duration: 330,
          easing: "cubic-bezier(.22,.7,.25,1)",
        },
      );
    }
  }),
);
if (!reducedMotion.matches && "IntersectionObserver" in window) {
  const reveals = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        reveals.unobserve(entry.target);
        if (!reducedMotion.matches) entry.target.classList.add("reveal-in");
      }
    },
    { threshold: 0.14 },
  );
  for (const section of document.querySelectorAll(".reveal, .brief-intro"))
    reveals.observe(section);
}

const lightSwitch = document.querySelector(".light-switch");
if (lightSwitch instanceof HTMLButtonElement) {
  lightSwitch.hidden = false;
  lightSwitch.addEventListener("click", () => {
    const warm = lightSwitch.getAttribute("aria-pressed") !== "true";
    lightSwitch.setAttribute("aria-pressed", String(warm));
    lightSwitch.closest(".offer").classList.toggle("warm-light", warm);
  });
}

const scene = document.querySelector(".hero-scene");
const image = scene?.querySelector("img");
if (scene instanceof HTMLElement && image instanceof HTMLImageElement) {
  const ready = () => {
    scene.classList.add("scene-ready");
    try {
      sessionStorage.setItem("forma-visited", "1");
    } catch {}
  };
  if (image.complete) ready();
  else {
    image.addEventListener("load", ready, { once: true });
    image.addEventListener("error", ready, { once: true });
  }
  const pointer = matchMedia(
    "(hover: hover) and (pointer: fine) and (min-width: 701px)",
  );
  let requested = false;
  const start = () => {
    if (
      requested ||
      !pointer.matches ||
      !graphicsQuality.current.webgl ||
      !image.naturalWidth
    )
      return;
    requested = true;
    import("./hero-graphics.js")
      .then(({ mountHero }) => mountHero(scene, image))
      .catch(() => {});
  };
  scene.closest(".offer").addEventListener("pointermove", start);
  scene.closest(".offer").addEventListener("focusin", start);
  image.addEventListener(
    "load",
    () => {
      if (scene.closest(".offer").matches(":hover")) start();
    },
    { once: true },
  );
}

const nav = [...document.querySelectorAll(".desk-links a")];
const sections = nav.map((a) =>
  document.getElementById(a.getAttribute("href").slice(1)),
);
const progress = document.querySelector(".page-progress");
if ("IntersectionObserver" in window) {
  const timeline = new IntersectionObserver(
    (entries) => {
      for (const item of entries) {
        if (!item.isIntersecting) continue;
        item.target.classList.add("step-visited");
        timeline.unobserve(item.target);
      }
    },
    { rootMargin: "0px 0px -34% 0px" },
  );
  for (const step of document.querySelectorAll(".steps li"))
    timeline.observe(step);
}
let scrollFrame = 0;
function updatePage() {
  scrollFrame = 0;
  if (!scrollY && !nav.some((link) => link.hasAttribute("aria-current")))
    return;
  let active = -1;
  for (const [i, section] of sections.entries())
    if (
      section &&
      section.getBoundingClientRect().top <= 150 &&
      section.getBoundingClientRect().bottom >= 150
    )
      active = i;
  for (const [i, link] of nav.entries()) {
    if (active === i) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
  if (progress instanceof HTMLElement)
    progress.style.setProperty(
      "--progress",
      String(
        scrollY /
          Math.max(1, document.documentElement.scrollHeight - innerHeight),
      ),
    );
}
function schedulePage() {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(updatePage);
}
window.addEventListener("scroll", schedulePage, { passive: true });
window.addEventListener("resize", schedulePage);
schedulePage();

const gallery = document.querySelector(".work-gallery");
if (gallery instanceof HTMLElement) {
  const selector = gallery.querySelector(".gallery-index");
  const buttons = Array.from(gallery.querySelectorAll("button.gallery-tab")).filter(button => button instanceof HTMLButtonElement);
  const panels = buttons.map(button => document.getElementById(button.getAttribute("aria-controls")));
  const compact = matchMedia("(max-width: 890px)");
  function choose(index) {
    buttons.forEach((button, i) => {
      button.setAttribute("aria-selected", String(i === index));
      button.setAttribute("tabindex", i === index ? "0" : "-1");
      panels[i].hidden = i !== index;
    });
  }
  function orient() {
    selector.setAttribute("aria-orientation", compact.matches ? "horizontal" : "vertical");
  }
  if (selector instanceof HTMLElement && buttons.length && panels.every(Boolean)) {
    buttons.forEach((button, i) => {
      panels[i].setAttribute("role", "tabpanel");
      panels[i].setAttribute("aria-labelledby", button.id);
      button.addEventListener("click", () => choose(i));
      button.addEventListener("keydown", (event) => {
        if (!(event instanceof KeyboardEvent)) return;
        const nextKey = compact.matches ? "ArrowRight" : "ArrowDown";
        const prevKey = compact.matches ? "ArrowLeft" : "ArrowUp";
        let target = i;
        if (event.key === nextKey) target = (i + 1) % buttons.length;
        else if (event.key === prevKey) target = (i + buttons.length - 1) % buttons.length;
        else if (event.key === "Home") target = 0;
        else if (event.key === "End") target = buttons.length - 1;
        else return;
        event.preventDefault();
        choose(target);
        if (buttons[target] instanceof HTMLElement) buttons[target].focus();
      });
    });
    choose(0);
    orient();
    compact.addEventListener("change", orient);
    selector.hidden = false;
    gallery.classList.add("gallery-on");
  }
}


const cursor = document.querySelector(".work-cursor");
if (cursor instanceof HTMLElement) {
  const pointer = matchMedia("(hover: hover) and (pointer: fine)");
  let move = 0;
  const hide = () => {
    cancelAnimationFrame(move);
    cursor.classList.remove("cursor-on");
  };
  for (const frame of document.querySelectorAll(".work-gallery-frame")) {
    frame.addEventListener("pointermove", (event) => {
      if (
        !(event instanceof PointerEvent) ||
        event.pointerType !== "mouse" ||
        !pointer.matches ||
        reducedMotion.matches ||
        !graphicsQuality.current.motion
      )
        return;
      cancelAnimationFrame(move);
      move = requestAnimationFrame(() => {
        cursor.style.transform =
          "translate3d(" + event.clientX + "px," + event.clientY + "px,0)";
        cursor.classList.add("cursor-on");
      });
    });
    frame.addEventListener("pointerleave", hide);
  }
  reducedMotion.addEventListener("change", hide);
  window.addEventListener("scroll", hide, { passive: true });
}
