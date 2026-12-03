import { graphicsQuality } from "./graphics-quality.js";

const vertex =
  "attribute vec2 p;varying vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}";
const fragment = [
  "precision mediump float;uniform sampler2D plate;uniform vec2 fit,focus,light;uniform float mixIn;varying vec2 uv;",
  "void main(){vec2 d=uv-light;float glow=exp(-dot(d,d)*10.);",
  "vec2 tex=uv*fit+focus+vec2(d.x,d.y*.55)*glow*mixIn*.065;",
  "vec3 rgb=texture2D(plate,tex).rgb;",
  "rgb+=rgb*glow*mixIn*.34+vec3(.10,.032,.008)*glow*mixIn*max(rgb.r-.045,0.);",
  "gl_FragColor=vec4(rgb,1.);}",
].join("");

export function mountHero(scene, image) {
  const canvas = document.createElement("canvas");
  canvas.className = "hero-live";
  const gl = canvas.getContext("webgl", {
    antialias: false,
    alpha: false,
    depth: false,
    powerPreference: "low-power",
  });
  if (!gl) return;
  const program = gl.createProgram();
  const shaders = [];
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const shader = gl.createShader(/** @type {number} */ (type));
    gl.shaderSource(shader, /** @type {string} */ (source));
    gl.compileShader(shader);
    shaders.push(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  for (const shader of shaders) gl.deleteShader(shader);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  const p = gl.getAttribLocation(program, "p");
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(p);
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  const fit = gl.getUniformLocation(program, "fit");
  const focus = gl.getUniformLocation(program, "focus");
  const light = gl.getUniformLocation(program, "light");
  const mixIn = gl.getUniformLocation(program, "mixIn");
  const picture = scene.querySelector("picture");
  picture.append(canvas);
  const hero = scene.closest(".offer");
  const wide = matchMedia(
    "(hover: hover) and (pointer: fine) and (min-width: 701px)",
  );
  let settings = graphicsQuality.current;
  let visible = true,
    lost = false,
    frame = 0,
    last = 0,
    uploaded = "";
  let x = 0.72,
    y = 0.54,
    nextX = x,
    nextY = y,
    energy = 0,
    targetEnergy = 0;
  function paint() {
    if (uploaded !== image.currentSrc) {
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        image,
      );
      uploaded = image.currentSrc;
    }
    const dpr = Math.min(settings.dpr, devicePixelRatio, 1.45);
    const width = Math.max(1, Math.round(canvas.clientWidth * dpr));
    const height = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
    const ratio = width / height / (image.naturalWidth / image.naturalHeight);
    const fitX = Math.min(ratio, 1),
      fitY = Math.min(1 / ratio, 1);
    gl.uniform2f(fit, fitX, fitY);
    gl.uniform2f(focus, (1 - fitX) * 0.5, (1 - fitY) * 0.5);
    gl.uniform2f(light, x, y);
    gl.uniform1f(mixIn, energy);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  const enabled = () =>
    visible &&
    !lost &&
    !document.hidden &&
    wide.matches &&
    settings.webgl &&
    image.naturalWidth > 0;
  function tick(time) {
    frame = 0;
    if (!enabled()) return;
    const expected = 1000 / settings.fps;
    if (last && time - last < expected - 2) {
      frame = requestAnimationFrame(tick);
      return;
    }
    if (last) graphicsQuality.reportFrame(time - last, expected);
    last = time;
    x += (nextX - x) * 0.18;
    y += (nextY - y) * 0.18;
    energy += (targetEnergy - energy) * 0.18;
    paint();
    if (
      Math.abs(nextX - x) +
        Math.abs(nextY - y) +
        Math.abs(targetEnergy - energy) >
      0.005
    )
      frame = requestAnimationFrame(tick);
    else last = 0;
  }
  function sync() {
    canvas.hidden = !enabled();
    cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
    if (!canvas.hidden) paint();
  }
  hero.addEventListener("pointermove", (event) => {
    if (
      !(event instanceof PointerEvent) ||
      event.pointerType !== "mouse" ||
      !enabled()
    )
      return;
    const rect = canvas.getBoundingClientRect();
    nextX = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    nextY = Math.max(0, Math.min(1, 1 - (event.clientY - rect.top) / rect.height));
    targetEnergy = 1;
    if (!frame) frame = requestAnimationFrame(tick);
  });
  hero.addEventListener("pointerleave", () => {
    targetEnergy = 0;
    if (enabled() && !frame) frame = requestAnimationFrame(tick);
  });
  const observer = new IntersectionObserver(([item]) => {
    visible = item.isIntersecting;
    sync();
  });
  observer.observe(hero);
  const resize = new ResizeObserver(sync);
  resize.observe(scene);
  image.addEventListener("load", sync);
  document.addEventListener("visibilitychange", sync);
  wide.addEventListener("change", sync);
  const unsubscribe = graphicsQuality.subscribe((next) => {
    settings = next;
    sync();
  });
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    lost = true;
    sync();
  });
  window.addEventListener("pagehide", (event) => {
    if (event.persisted) return;
    unsubscribe();
    observer.disconnect();
    resize.disconnect();
    cancelAnimationFrame(frame);
    gl.deleteTexture(texture);
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
  });
}
