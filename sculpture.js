import { graphicsQuality } from "./graphics-quality.js";

// A closed tubular trefoil with a twisted, fluted cross-section. No 3D runtime.
const vertexSource = [
  "attribute vec3 position, normal;",
  "uniform mat3 rotation;",
  "uniform vec2 viewportScale;",
  "varying vec3 point, surfaceNormal;",
  "void main(){ point=rotation*position; surfaceNormal=rotation*normal;",
  "float perspective=7.8/(7.8-point.z);",
  "gl_Position=vec4(point.xy*perspective*viewportScale,-point.z/5.0,1.0); }",
].join("\n");

const fragmentSource = [
  "precision highp float; varying vec3 point, surfaceNormal; uniform float alloy;",
  "float band(float x,float middle,float width,float blur){return 1.0-smoothstep(width,width+blur,abs(x-middle));}",
  "void main(){vec3 n=normalize(surfaceNormal); vec3 viewDir=normalize(vec3(0.,0.,7.8)-point);",
  "vec3 r=reflect(-viewDir,n); float h=r.y+.12*r.x; float u=atan(r.x,r.z);",
  "vec3 base=vec3(.105,.103,.15)+vec3(.19,.18,.23)*smoothstep(-.55,.62,h);",
  "base+=vec3(.88,.9,1.)*band(h,.51,.115,.06)*(.60+.40*cos(u*1.6));",
  "base+=vec3(.76,.71,.96)*band(h,-.37,.055,.047)*(.55+.45*sin(u*1.9));",
  "base+=vec3(.71,.74,.85)*band(h,-.69,.035,.02);",
  "base+=vec3(.63,.62,.75)*band(r.x+.5*r.y,.64,.06,.085);",
  "base+=vec3(.19,.24,.34)*pow(max(0.,-r.z),4.);",
  "vec3 tint=mix(vec3(.8,.83,.94),vec3(.86,.95,1.),smoothstep(-.56,.80,r.x-.8*r.y));",
  "tint=mix(tint,vec3(1.,.72,.59),smoothstep(.59,.98,-r.x+.25*r.z)*.63);",
  "float fres=pow(1.-max(0.,dot(n,viewDir)),2.5);",
  "vec3 col=base*mix(vec3(1.),tint,clamp(.42+.40*sin(4.*r.z+point.y*1.4)+fres*.25,0.,.9));",
  "if(alloy>0.5 && alloy<1.5){col=base*mix(vec3(.85,.33,.15),vec3(1.,.82,.64),smoothstep(-.7,.7,r.x));}",
  "if(alloy>1.5){col=base*mix(vec3(.28,.29,.32),vec3(.58,.65,.76),smoothstep(-.6,.7,r.z));}",
  "col+=.22*fres*mix(vec3(.73,.65,.95),vec3(.89,.97,1.),max(n.y,0.));",
  "col*=.89+.11*n.y; gl_FragColor=vec4(pow(clamp(col,0.,1.),vec3(.86)),1.);}",
].join("\n");

const tau = Math.PI * 2;
const sub = (a, b) => a.map((v, i) => v - b[i]);
const norm = (a) => {
  const length = Math.hypot(...a);
  return a.map((x) => x / length);
};
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

function center(t) {
  const ring = 1.14 + 0.52 * Math.cos(3 * t);
  return [
    ring * Math.cos(2 * t),
    ring * Math.sin(2 * t),
    0.78 * Math.sin(3 * t),
  ];
}
function mesh(segments, sides) {
  const count = segments * sides;
  const vertices = new Float32Array(count * 6),
    indices = new Uint16Array(count * 6);
  const cos = [],
    sin = [];
  for (let j = 0; j < sides; j++) {
    cos.push(Math.cos((tau * j) / sides));
    sin.push(Math.sin((tau * j) / sides));
  }
  for (let i = 0; i < segments; i++) {
    const t = (tau * i) / segments,
      c = center(t),
      tangent = norm(sub(center(t + 0.001), center(t - 0.001)));
    const x = norm(cross(tangent, [0, 0, 1])),
      y = cross(tangent, x),
      twist = 1.5 * t + 0.42 * Math.sin(3 * t);
    for (let j = 0; j < sides; j++) {
      const v = (tau * j) / sides - twist,
        radius = 0.45 + 0.069 * Math.cos(4 * v) + 0.011 * Math.cos(12 * v);
      const offset = (i * sides + j) * 6;
      for (let k = 0; k < 3; k++)
        vertices[offset + k] = c[k] + radius * (x[k] * cos[j] + y[k] * sin[j]);
    }
  }
  for (let i = 0; i < segments; i++)
    for (let j = 0; j < sides; j++) {
      const a = i * sides + j,
        b = ((i + 1) % segments) * sides + j,
        d = i * sides + ((j + 1) % sides);
      const c = ((i + 1) % segments) * sides + ((j + 1) % sides);
      const prevI = ((i + segments - 1) % segments) * sides + j,
        prevJ = i * sides + ((j + sides - 1) % sides);
      const u0 = vertices[d * 6] - vertices[prevJ * 6],
        u1 = vertices[d * 6 + 1] - vertices[prevJ * 6 + 1],
        u2 = vertices[d * 6 + 2] - vertices[prevJ * 6 + 2];
      const v0 = vertices[b * 6] - vertices[prevI * 6],
        v1 = vertices[b * 6 + 1] - vertices[prevI * 6 + 1],
        v2 = vertices[b * 6 + 2] - vertices[prevI * 6 + 2];
      const nx = u1 * v2 - u2 * v1,
        ny = u2 * v0 - u0 * v2,
        nz = u0 * v1 - u1 * v0,
        length = Math.hypot(nx, ny, nz);
      vertices[a * 6 + 3] = nx / length;
      vertices[a * 6 + 4] = ny / length;
      vertices[a * 6 + 5] = nz / length;
      indices.set([a, b, c, a, c, d], a * 6);
    }
  return { vertices, indices };
}

export function mountSculpture(container, onUnavailable) {
  const canvas = container.querySelector("canvas");
  const turn = container.querySelector(".lab-turn");
  const spinControl = container.querySelector(".lab-spin");
  const swatches = [...container.querySelectorAll("button[data-alloy]")];
  if (
    !(canvas instanceof HTMLCanvasElement) ||
    !(turn instanceof HTMLInputElement) ||
    !(spinControl instanceof HTMLButtonElement)
  ) return null;
  let gl;
  try {
    gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: true,
      premultipliedAlpha: false,
      powerPreference: "low-power",
    });
  } catch {}
  if (!gl) return null;
  const program = gl.createProgram();
  if (!program) return null;
  const vert = gl.createShader(gl.VERTEX_SHADER);
  const frag = gl.createShader(gl.FRAGMENT_SHADER);
  if (!vert || !frag) {
    if (vert) gl.deleteShader(vert);
    if (frag) gl.deleteShader(frag);
    gl.deleteProgram(program);
    return null;
  }
  for (const [shader, source] of /** @type {[WebGLShader, string][]} */ ([
    [vert, vertexSource],
    [frag, fragmentSource],
  ])) {
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  gl.deleteShader(vert);
  gl.deleteShader(frag);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  const elementBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, elementBuffer);
  for (const [name, offset] of [
    ["position", 0],
    ["normal", 12],
  ]) {
    const location = gl.getAttribLocation(program, String(name));
    if (location < 0) continue;
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, 3, gl.FLOAT, false, 24, Number(offset));
  }
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0, 0, 0, 0);
  const rotation = gl.getUniformLocation(program, "rotation");
  const scale = gl.getUniformLocation(program, "viewportScale");
  const material = gl.getUniformLocation(program, "alloy");
  const controller = new AbortController();
  const options = { signal: controller.signal };
  /** @type {typeof graphicsQuality.current} */
  let settings = graphicsQuality.current;
  let count = 0;
  let active = false;
  let raf = 0;
  let lost = false;
  let alloy = 0;
  let drag = null;
  let inView = false;
  let spinning = true;
  let automaticAngle = 0;
  let lastFrame = 0;

  const canPaint = () =>
    active && inView && !document.hidden && settings.webgl && !lost;
  const canSpin = () =>
    canPaint() && settings.motion && spinning && !drag && document.activeElement !== turn;

  function upload() {
    const { vertices, indices } = mesh(settings.segments, settings.sides);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, elementBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    count = indices.length;
  }

  function paint() {
    if (!canPaint()) return;
    if (!count) upload();
    const cap = Math.min(window.devicePixelRatio || 1, settings.dpr);
    const w = Math.max(1, Math.round(canvas.clientWidth * cap));
    const h = Math.max(1, Math.round(canvas.clientHeight * cap));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
    gl.uniform2f(
      scale,
      (Math.min(w, h) / w) * 0.421,
      (Math.min(w, h) / h) * 0.421,
    );
    const x = -0.3;
    const y = 0.23 + turn.valueAsNumber * Math.PI / 180 + automaticAngle;
    const z = -0.38;
    const cx = Math.cos(x),
      sx = Math.sin(x);
    const cy = Math.cos(y),
      sy = Math.sin(y);
    const cz = Math.cos(z),
      sz = Math.sin(z);
    gl.uniformMatrix3fv(rotation, false, [
      cz * cy,
      sz * cy,
      -sy,
      cz * sy * sx - sz * cx,
      sz * sy * sx + cz * cx,
      cy * sx,
      cz * sy * cx + sz * sx,
      sz * sy * cx - cz * sx,
      cy * cx,
    ]);
    gl.uniform1f(material, alloy);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
    if (turn.hidden) {
      container.classList.add("lab-rendered");
      turn.hidden = false;
    }
  }

  function tick(time) {
    raf = 0;
    if (!canPaint()) return;
    if (!canSpin()) {
      lastFrame = 0;
      paint();
      return;
    }
    const interval = 1000 / settings.fps;
    const elapsed = lastFrame ? time - lastFrame : 0;
    if (!lastFrame || elapsed >= interval - 2) {
      automaticAngle = (automaticAngle + Math.min(elapsed, 60) * 0.00029) % (2 * Math.PI);
      lastFrame = time;
      paint();
      if (elapsed) graphicsQuality.reportFrame(elapsed, interval);
    }
    if (canSpin()) queuePaint();
  }

  function queuePaint() {
    if (!raf && canPaint()) raf = requestAnimationFrame(tick);
  }

  function restartLoop() {
    cancelAnimationFrame(raf);
    raf = 0;
    lastFrame = 0;
    queuePaint();
  }

  function wrapAngle(degrees) {
    return ((degrees + 180) % 360 + 360) % 360 - 180;
  }

  function startManualTurn() {
    const total = wrapAngle(turn.valueAsNumber + automaticAngle * 180 / Math.PI);
    turn.valueAsNumber = total;
    automaticAngle = (total - turn.valueAsNumber) * Math.PI / 180;
  }

  spinControl.hidden = !settings.motion;
  spinControl.addEventListener("click", () => {
    spinning = !spinning;
    spinControl.textContent = spinning ? "Остановить вращение" : "Запустить вращение";
    restartLoop();
  }, options);

  for (const swatch of swatches) {
    swatch.addEventListener(
      "click",
      () => {
        alloy = Number(swatch.getAttribute("data-alloy"));
        for (const item of swatches)
          item.setAttribute("aria-pressed", String(item === swatch));
        paint();
      },
      options,
    );
  }
  turn.addEventListener("input", queuePaint, options);
  turn.addEventListener("focus", () => {
    startManualTurn();
    restartLoop();
  }, options);
  turn.addEventListener("blur", restartLoop, options);
  canvas.addEventListener(
    "pointerdown",
    (event) => {
      if (!active || !settings.webgl || lost || !event.isPrimary || event.button > 0)
        return;
      startManualTurn();
      drag = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startAngle: turn.valueAsNumber,
        moved: false,
      };
      canvas.setPointerCapture(event.pointerId);
      restartLoop();
    },
    options,
  );
  canvas.addEventListener(
    "pointermove",
    (event) => {
      if (drag?.pointerId !== event.pointerId) return;
      const distance = event.clientX - drag.startX;
      if (!drag.moved && Math.abs(distance) < 5) return;
      drag.moved = true;
      turn.valueAsNumber = wrapAngle(drag.startAngle + distance * 0.75);
      queuePaint();
    },
    options,
  );
  canvas.addEventListener(
    "pointerup",
    (event) => {
      if (drag?.pointerId !== event.pointerId || drag.moved) return;
      const box = canvas.getBoundingClientRect();
      const direction = (event.clientX - box.left) / box.width - 0.5;
      if (Math.abs(direction) < 0.1) return;
      turn.valueAsNumber = wrapAngle(turn.valueAsNumber + 15 * Math.sign(direction));
      queuePaint();
    },
    options,
  );
  canvas.addEventListener("lostpointercapture", () => {
    drag = null;
    restartLoop();
  }, options);
  canvas.addEventListener(
    "webglcontextlost",
    () => {
      lost = true;
      restartLoop();
      turn.hidden = true;
      container.classList.remove("lab-rendered");
      onUnavailable();
    },
    options,
  );

  const resize = new ResizeObserver(paint);
  resize.observe(canvas);
  const visibility = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    restartLoop();
  });
  visibility.observe(canvas);

  return {
    get available() {
      return !lost;
    },
    /** @param {typeof graphicsQuality.current} next */
    setQuality(next) {
      if (settings === next) return;
      if (settings.segments !== next.segments || settings.sides !== next.sides)
        count = 0;
      settings = next;
      spinControl.hidden = !settings.motion;
      if (!settings.webgl) {
        turn.hidden = true;
        container.classList.remove("lab-rendered");
      }
      restartLoop();
    },
    setActive(next) {
      if (active === next) return;
      active = next;
      restartLoop();
    },
    dispose() {
      cancelAnimationFrame(raf);
      resize.disconnect();
      visibility.disconnect();
      controller.abort();
      gl.deleteBuffer(buffer);
      gl.deleteBuffer(elementBuffer);
      gl.deleteProgram(program);
      container.classList.remove("lab-rendered");
    },
  };
}
