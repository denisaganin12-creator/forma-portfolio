const slider = /** @type {HTMLInputElement} */ (
    document.getElementById("frequency")
  ),
  output = document.getElementById("hz"),
  button = /** @type {HTMLButtonElement} */ (document.getElementById("tone")),
  status = document.getElementById("tone-status");
const canvas = document.querySelector(".ph-wave");
const wave =
  canvas instanceof HTMLCanvasElement ? canvas.getContext("2d") : null;
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
let context, oscillator, gain;
let frame = 0;
let waveVisible = false;
/** @type {OscillatorType} */
let signal = "sine";

function drawWave(offset = 0) {
  if (!wave) return;
  const { width, height } = wave.canvas;
  const center = height / 2;
  wave.clearRect(0, 0, width, height);
  wave.strokeStyle = "#414631";
  wave.lineWidth = 1;
  wave.beginPath();
  for (let x = 0; x <= width; x += width / 12) {
    wave.moveTo(x, 0);
    wave.lineTo(x, height);
  }
  for (let y = height / 4; y < height; y += height / 4) {
    wave.moveTo(0, y);
    wave.lineTo(width, y);
  }
  wave.stroke();
  wave.strokeStyle = oscillator ? "#ddff54" : "#acbf69";
  wave.lineWidth = 3;
  wave.beginPath();
  const cycles = Number(slider.value) / 110;
  for (let x = 0; x <= width; x += 3) {
    const angle = (2 * Math.PI * cycles * x) / width + offset;
    const sine = Math.sin(angle);
    const sample = signal === "square" ? Math.sign(sine) :
      signal === "triangle" ? 2 * Math.asin(sine) / Math.PI : sine;
    const y = center + sample * center * 0.61;
    if (x === 0) wave.moveTo(x, y);
    else wave.lineTo(x, y);
  }
  wave.stroke();
}

function animate(time) {
  drawWave(time * -0.003);
  frame = requestAnimationFrame(animate);
}

function syncWave() {
  cancelAnimationFrame(frame);
  frame = 0;
  if (!waveVisible || document.hidden) return;
  drawWave();
  if (wave && oscillator && !reduce.matches)
    frame = requestAnimationFrame(animate);
}

drawWave();
if (wave && "IntersectionObserver" in window) {
  new IntersectionObserver(([entry]) => {
    waveVisible = entry.isIntersecting;
    syncWave();
  }).observe(canvas);
  reduce.addEventListener("change", syncWave);
}
function stop() {
  if (oscillator) {
    oscillator.stop();
    oscillator.disconnect();
    oscillator = null;
  }
  if (gain) {
    gain.disconnect();
    gain = null;
  }
  button.setAttribute("aria-pressed", "false");
  button.textContent = "Включить тон";
  syncWave();
}
button.addEventListener("click", async () => {
  if (oscillator) {
    stop();
    return;
  }
  button.disabled = true;
  try {
    context ??= new AudioContext();
    const audio = context;
    await audio.resume();
    if (document.hidden || context !== audio) return;
    oscillator = context.createOscillator();
    gain = context.createGain();
    gain.gain.value = 0;
    gain.gain.setTargetAtTime(0.018, audio.currentTime, 0.012);
    oscillator.type = signal;
    oscillator.frequency.value = Number(slider.value);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    button.textContent = "Остановить тон";
    button.setAttribute("aria-pressed", "true");
    status.textContent = "";
    syncWave();
  } catch {
    stop();
    status.textContent =
      "Не удалось включить звук. Проверьте разрешение браузера.";
  } finally {
    button.disabled = false;
  }
});
function updatePitch() {
  const min = Number(slider.min);
  const position = (Number(slider.value) - min) / (Number(slider.max) - min);
  slider.style.setProperty("--pitch", (100 * position) + "%");
  output.textContent = slider.value + " Гц";
  slider.setAttribute("aria-valuetext", output.textContent);
}
updatePitch();
slider.addEventListener("input", () => {
  updatePitch();
  if (oscillator)
    oscillator.frequency.setTargetAtTime(
      Number(slider.value),
      context.currentTime,
      0.015,
    );
  if (!frame) drawWave();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
  else syncWave();
});
window.addEventListener("pagehide", () => {
  stop();
  if (context) {
    context.close();
    context = null;
  }
});

const signals = document.querySelectorAll("[data-signal]");
for (const key of signals) {
  key.addEventListener("click", () => {
    const kind = key.getAttribute("data-signal");
    if (kind !== "sine" && kind !== "square" && kind !== "triangle") return;
    signal = kind;
    if (oscillator) oscillator.type = signal;
    for (const item of signals) item.setAttribute("aria-pressed", String(key === item));
    syncWave();
  });
}

const drawing = document.querySelector(".px-drawing");
const assemble = document.getElementById("assemble");
const keys = document.querySelectorAll("[data-part]");
const lines = document.querySelectorAll(".px-body span");
function joinParts(joined) {
  drawing.classList.toggle("unified", joined);
  assemble.setAttribute("aria-pressed", String(joined));
  assemble.textContent = joined ? "Разобрать чашку" : "Собрать чашку";
}
assemble.addEventListener("click", () => joinParts(!drawing.classList.contains("unified")));
keys.forEach((key, index) => {
  key.addEventListener("click", () => {
    joinParts(false);
    drawing.setAttribute("data-focus", String(index));
    keys.forEach((item, i) => item.setAttribute("aria-pressed", String(i === index)));
    lines.forEach((line, i) => line.toggleAttribute("hidden", i !== index));
  });
});
const reveal = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) return;
  drawing.classList.add("is-seen");
  reveal.disconnect();
}, { threshold: .25 });
reveal.observe(drawing);
