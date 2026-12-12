import { graphicsQuality } from "./graphics-quality.js";

// An elliptical section twisting along a bent periodic ring. The flutes are
// geometry, so highlights and the silhouette move together as the ring turns.
function cast() {
  const sections = 840, sides = 56;
  const points = new Float32Array(sections * sides * 3);
  const data = new Float32Array(sections * sides * 7);
  const triangles = new Uint16Array(sections * sides * 6);
  const index = (i, j) => ((i + sections) % sections) * sides + ((j + sides) % sides);
  const { sin, cos, PI } = Math;
  for (let i = 0; i < sections; i++) {
    const u = i / sections * 2 * PI;
    const roll = 1.5 * u + .18 * sin(3 * u) + .45;
    const radius = 1.1 + .2 * cos(3 * u - .6);
    const ridge = (1 - cos(u * 120)) / 2;
    for (let j = 0; j < sides; j++) {
      const v = (j / sides + i / sections * .5) * 2 * PI;
      const a = (.59 - .022 * ridge) * cos(v);
      const b = (.315 - .018 * ridge) * sin(v);
      const r = radius + a * cos(roll) + b * sin(roll);
      const n = index(i,j);
      points.set([r * cos(u), r * sin(u), .47 * sin(3*u) - a * sin(roll) + b * cos(roll)],3*n);
      data[7*n+6] = ridge;
    }
  }
  for (let i = 0; i < sections; i++) {
    for (let j = 0; j < sides; j++) {
      const n = index(i,j);
      const next = index(i+1,j), edge = index(i,j+1);
      triangles.set([n, next, edge, next, index(i+1,j+1), edge],6*n);
      const l = 3*index(i-1,j), r = 3*next;
      const d = 3*index(i,j-1), t = 3*edge;
      const x = points[r]-points[l], y = points[r+1]-points[l+1], z = points[r+2]-points[l+2];
      const a = points[t]-points[d], b = points[t+1]-points[d+1], c = points[t+2]-points[d+2];
      const nx = y*c-z*b, ny = z*a-x*c, nz = x*b-y*a;
      const length = Math.hypot(nx,ny,nz);
      data.set([points[3*n],points[3*n+1],points[3*n+2],nx/length,ny/length,nz/length],7*n);
    }
  }
  return { data, triangles };
}

const vertex = `
attribute vec3 point, normal;
attribute float flute;
uniform vec3 angle;
uniform vec2 fit;
varying vec3 position, direction;
varying float ridge;
mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
vec3 rotate(vec3 p){
  p.xy = turn(angle.z)*p.xy;
  p.yz = turn(angle.x)*p.yz;
  p.xz = turn(angle.y)*p.xz;
  p.xy = turn(.36)*p.xy;
  return p;
}
void main(){
  position = rotate(point);
  direction = rotate(normal);
  ridge = flute;
  gl_Position = vec4(position.xy*fit/(1.-.065*position.z), -.26*position.z, 1.);
}`;

const fragment = `
precision highp float;
varying vec3 position, direction;
varying float ridge;
float strip(float x, float w){return exp(-x*x/(w*w));}
void main(){
  vec3 n = normalize(direction);
  vec3 eye = normalize(vec3(0.,0.,10.) - position);
  vec3 r = reflect(-eye,n);
  float fresnel = pow(1.-abs(dot(n,eye)), 3.);
  float v = r.y+.31*r.x-.17*r.z+.1*position.x;
  float cool = strip(v-.54,.21) + strip(v+.52,.085)*.72
    + .88*strip(r.x+.82,.115)*smoothstep(-.2,.3,r.y);
  float key = strip(v-.39,.047) + strip(v+.47,.016)
    + .86*strip(r.x-.58-.24*r.y,.055);
  float warmth = smoothstep(-.9,.16, -n.y-.38*position.y+.3*r.x);
  float light = .45 + .55*smoothstep(-1.05,.7, position.z);
  float band = smoothstep(-.55,.6, .38-position.y+.36*position.x- .68*n.y);
  vec3 orange = vec3(1.,.255,.027);
  vec3 silver = vec3(.88,.925,1.);
  vec3 metal = mix(silver, orange, band);
  vec3 color = vec3(.041,.036,.032) + metal*(.06+.1*n.y +.17*warmth);
  color += metal*(cool*.9 + .44*fresnel);
  color += orange*.84*strip(v+.2,.19)*warmth;
  color += mix(vec3(1.),vec3(1.,.72,.38),band)*key*.94;
  color *= light*(1.-.47*ridge);
  color += .38*vec3(.95,.79,.68)*pow(fresnel,2.);
  gl_FragColor = vec4(color,1.);
}`;

export function mountHero(scene) {
  const canvas = document.createElement("canvas");
  canvas.className = "hero-live";
  const gl = canvas.getContext("webgl", {antialias:true, alpha:true, powerPreference:"low-power"});
  if (!gl) return;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader = gl.createShader(Number(type));
    gl.shaderSource(shader,String(source));
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);
  const mesh = cast();
  const buffer = gl.createBuffer(), indices = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,mesh.data,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh.triangles,gl.STATIC_DRAW);
  const attribute = (name, size, offset) => {
    const loc = gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc,size,gl.FLOAT,false,28,offset);
  };
  attribute("point",3,0);
  attribute("normal",3,12);
  attribute("flute",1,24);
  gl.enable(gl.DEPTH_TEST);
  const angle = gl.getUniformLocation(program,"angle"), fit = gl.getUniformLocation(program,"fit");
  const hero = scene.closest(".offer");
  const pause = hero.querySelector(".art-toggle");
  let settings = graphicsQuality.current;
  let frame = 0, visible = true, lost = false, paused = false;
  let time = 0, last = 0, px = 0, py = 0, tx = 0, ty = 0;
  scene.append(canvas);
  function resize() {
    const scale = Math.min(devicePixelRatio, settings.dpr, 1350/Math.max(scene.clientWidth,scene.clientHeight,1));
    const w = Math.max(1,Math.round(scene.clientWidth*scale)), h = Math.max(1,Math.round(scene.clientHeight*scale));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0,0,w,h);
      gl.uniform2f(fit,.51*Math.min(1,h/w),.51*Math.min(1,w/h));
    }
  }
  function render() {
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform3f(angle,.8 + .15*Math.sin(time*.44) + py, -.32 + .23*Math.sin(time*.57) + px, -.4 + time*.185);
    gl.drawElements(gl.TRIANGLES,mesh.triangles.length,gl.UNSIGNED_SHORT,0);
  }
  function tick(now) {
    frame = 0;
    const interval = 1000/Math.min(settings.fps,45);
    if (!last || now-last >= interval-2) {
      const elapsed = last ? now-last : 0;
      last = now;
      time += Math.min(64,elapsed)/1000;
      px += (tx-px)*.095;
      py += (ty-py)*.095;
      render();
    }
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = 0;
    const enabled = settings.webgl && settings.motion && !lost;
    canvas.hidden = !enabled;
    scene.classList.toggle("art-running",enabled);
    pause.hidden = !enabled;
    if (!enabled || !visible || document.hidden) return;
    resize();
    render();
    if (!paused) frame = requestAnimationFrame(tick);
  }
  pause.addEventListener("click",()=>{
    paused = !paused;
    pause.setAttribute("aria-label", paused ? "Включить вращение" : "Остановить вращение");
    pause.classList.toggle("stopped",paused);
    sync();
  });
  hero.addEventListener("pointermove",event=>{
    if (paused || !visible || event.pointerType === "touch") return;
    const box = hero.getBoundingClientRect();
    tx = (event.clientX / box.width - .55)*.65;
    ty = ((event.clientY-box.top) / box.height - .5)*.55;
  });
  hero.addEventListener("pointerleave",()=>{tx=ty=0;});
  const observer = new IntersectionObserver(([item])=>{visible=item.isIntersecting;sync();});
  observer.observe(scene);
  const sizes = new ResizeObserver(sync);
  sizes.observe(scene);
  document.addEventListener("visibilitychange",sync);
  canvas.addEventListener("webglcontextlost",()=>{lost=true;sync();});
  const off = graphicsQuality.subscribe(next=>{settings=next;sync();});
  window.addEventListener("pagehide", event=>{
    if (event.persisted) return;
    off();
    observer.disconnect();
    sizes.disconnect();
    cancelAnimationFrame(frame);
    gl.deleteBuffer(buffer);
    gl.deleteBuffer(indices);
    gl.deleteProgram(program);
  });
}
