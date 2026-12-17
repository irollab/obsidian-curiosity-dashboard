// Adapted from csuyincs-creator/fluidglass-ui, Apache-2.0 (see LICENSE.txt).
// Obsidian: isolated module, no demo UI/global storage, per-view lifecycle.
// The vertex and fragment shader sources below are unchanged.
const PRESETS = {
  cyan: { a: '#00e7d2', b: '#3cc8ff', c: '#075f68' },
  original: { a: '#ff3aa7', b: '#ff8050', c: '#a443ff' },
  klein: { a: '#3158ff', b: '#ff6531', c: '#20252e' },
  chrome: { a: '#eef2f3', b: '#6c7780', c: '#11171d' }
};
const DEFAULT_CARD_VARIANTS = [
  { speed: .92, intensity: 1.02, pointer: .82, surface: .08, seed: 1.7 },
  { speed: .84, intensity: 1.08, pointer: .80, surface: .08, seed: 4.9 },
  { speed: .76, intensity: .98, pointer: .72, surface: .08, seed: 8.4 },
  { speed: .88, intensity: 1.05, pointer: .86, surface: .08, seed: 12.1 }
];
const clamp = (n, a, b) => { n = Number(n); return Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : a; };
const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function hexToRgb(hex) {
  const value = parseInt(hex.slice(1), 16);
  return [((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}
function mixRgb(from, to, t) {
  const a = hexToRgb(from), b = hexToRgb(to);
  return `rgb(${a.map((v, i) => Math.round((v + (b[i] - v) * t) * 255)).join(',')})`;
}
function materialTokens(surface) {
  const s = clamp(surface, 0, 1);
  const light = smoothstep(.25, .46, s);
  return {
    surface: s.toFixed(3),
    shade: (.48 * Math.pow(1 - s, 1.45)).toFixed(3),
    shadeMid: (.3456 * Math.pow(1 - s, 1.45)).toFixed(3),
    shadeSoft: (.1536 * Math.pow(1 - s, 1.45)).toFixed(3),
    topGlow: (.035 * (1 - s)).toFixed(3),
    bottomShade: (.10 * (1 - s)).toFixed(3),
    text: mixRgb('#f3fffb', '#16201d', light),
    title: mixRgb('#d8eee8', '#2b3632', light),
    muted: mixRgb('#8fa9a2', '#59635f', light),
    eyebrow: mixRgb('#82a69d', '#66716c', light),
    change: mixRgb('#819b94', '#59645f', light),
    edge: (.10 + .22 * s).toFixed(3),
    light
  };
}
function qualityProfile(requested) {
  const query = new URLSearchParams(location.search).get('fluid');
  if (query === 'fallback') return { name: 'fallback', fps: 0, dpr: 1 };
  if (query === 'eco') requested = 'eco';
  if (requested === 'fallback') return { name: 'fallback', fps: 0, dpr: 1 };
  if (requested === 'high') return { name: 'high', fps: 60, dpr: Math.min(devicePixelRatio || 1, 1.8) };
  if (requested === 'balanced') return { name: 'balanced', fps: 45, dpr: Math.min(devicePixelRatio || 1, 1.35) };
  if (requested === 'eco') return { name: 'eco', fps: 24, dpr: Math.min(devicePixelRatio || 1, 1) };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saveData = navigator.connection && navigator.connection.saveData;
  const lowCpu = (navigator.hardwareConcurrency || 8) <= 4;
  const lowMemory = (navigator.deviceMemory || 8) <= 4;
  if (reduced || saveData || lowCpu || lowMemory) return { name: 'eco', fps: reduced ? 15 : 24, dpr: Math.min(devicePixelRatio || 1, 1) };
  return { name: 'balanced', fps: 45, dpr: Math.min(devicePixelRatio || 1, 1.35) };
}

export const VERTEX_SHADER = `    attribute vec2 a_position;
    varying vec2 v_uv;
    void main(){
      v_uv=a_position*.5+.5;
      gl_Position=vec4(a_position,0.0,1.0);
    }
\x20\x20
`;
export const FRAGMENT_SHADER = `    precision highp float;
    varying vec2 v_uv;
    uniform vec2 u_resolution;
    uniform vec2 u_mouse;
    uniform vec2 u_mouseVelocity;
    uniform float u_mouseMix;
    uniform float u_time;
    uniform float u_speed;
    uniform float u_intensity;
    uniform float u_pointer;
    uniform float u_seed;
    uniform float u_surfaceOpacity;
    uniform vec3 u_colorA;
    uniform vec3 u_colorB;
    uniform vec3 u_colorC;

    float hash(vec2 p){
      p=fract(p*vec2(123.34,456.21));
      p+=dot(p,p+45.32);
      return fract(p.x*p.y);
    }
    float noise(vec2 p){
      vec2 i=floor(p),f=fract(p);
      f=f*f*(3.0-2.0*f);
      return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);
    }
    float fbm(vec2 p){
      float value=0.0;
      float amp=.53;
      mat2 rot=mat2(.80,-.60,.60,.80);
      for(int i=0;i<5;i++){
        value+=amp*noise(p);
        p=rot*p*2.02+vec2(17.13,9.27);
        amp*=.49;
      }
      return value;
    }
    float softBlob(vec2 p,vec2 center,float radius,float softness){
      return 1.0-smoothstep(radius-softness,radius+softness,length(p-center));
    }
    void main(){
      vec2 uv=v_uv;
      float aspect=u_resolution.x/max(1.0,u_resolution.y);
      vec2 p=(uv-.5)*vec2(aspect,1.0);
      vec2 mouse=(u_mouse-.5)*vec2(aspect,1.0);
      vec2 delta=p-mouse;
      float dist=length(delta);
      float mouseField=exp(-dist*dist*7.2)*u_mouseMix*u_pointer;
      vec2 normal=delta/max(dist,.035);
      vec2 tangent=vec2(-normal.y,normal.x);
      p+=normal*mouseField*.115+tangent*mouseField*(u_mouseVelocity.x-u_mouseVelocity.y)*.045;

      float t=u_time*u_speed;
      vec2 seedVec=vec2(u_seed*1.713,u_seed*.937);
      float w1=fbm(p*1.22+seedVec+vec2(t*.075,-t*.052));
      float w2=fbm(p*1.54-seedVec*.37+vec2(-t*.057,t*.064)+w1*.82);
      vec2 q=p+(vec2(w1,w2)-.5)*(.58*u_intensity);
      float broad=fbm(q*1.12+vec2(t*.041,-t*.033));
      float detail=fbm(q*2.18+vec2(-t*.083,t*.057)+broad*.95);
      float ribbon=.5+.5*sin(q.x*3.15+q.y*.76+detail*5.0+t*.25+u_seed);
      float colorMix=smoothstep(.16,.88,broad*.61+ribbon*.39);
      vec3 fluid=mix(u_colorA,u_colorB,colorMix);
      float shadow=smoothstep(.43,.84,detail*.69+(.5+.5*sin(q.y*4.2-q.x*.8-t*.17))*.31);
      fluid=mix(fluid,u_colorC,shadow*.74);

      float plume1=softBlob(p,vec2(aspect*.23+.12*sin(t*.08+u_seed),.16*cos(t*.11+u_seed)),.52,.38);
      float plume2=softBlob(p,vec2(aspect*.39+.10*cos(t*.07-u_seed),-.24+.11*sin(t*.09)),.43,.34);
      float haze=clamp(plume1*.72+plume2*.58,0.0,1.0);
      float reveal=smoothstep(.055,.735,uv.x+(.5-broad)*.27+.070*sin(uv.y*4.0+t*.12));
      reveal*=mix(.70,1.0,haze);
      reveal=clamp(reveal*u_intensity,0.0,1.0);

      float spec=pow(clamp(1.0-abs(detail-.52)*2.0,0.0,1.0),5.0)*reveal;
      float caustic=pow(clamp(.52+.48*sin((q.x-q.y)*5.2+detail*7.0-t*.18),0.0,1.0),7.0)*reveal;
      vec3 cyanGlow=mix(fluid,vec3(.34,1.0,.90),spec*.18+caustic*.09);
      cyanGlow*=.78+.25*haze;
      cyanGlow=mix(cyanGlow,cyanGlow*.70,u_surfaceOpacity*.34);
      float filament=smoothstep(.48,.86,detail)*reveal;
      float density=clamp(reveal*(.36+.48*haze)+filament*.22+mouseField*.28,0.0,1.0);
      float alpha=clamp(.035*haze+density*(.24+.50*u_intensity)+spec*.08+u_surfaceOpacity*density*.14,0.0,.92);
      float edgeFade=smoothstep(1.08,.70,length((uv-.5)*vec2(1.0,.92)));
      alpha*=edgeFade;
      cyanGlow=pow(max(cyanGlow,0.0),vec3(.94));
      gl_FragColor=vec4(cyanGlow,alpha);
    }
\x20\x20
`;

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader) || 'Shader compile failed';
    gl.deleteShader(shader);
    throw new Error(message);
  }
  return shader;
}
function buildProgram(gl) {
  const program = gl.createProgram();
  const vertex = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || 'Program link failed');
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  return program;
}

let liveContexts = 0;
const MAX_CONTEXTS = 8;

class FluidGlassRenderer {
  constructor(element, config, index, manager) {
    this.element = element;
    this.key = config.key;
    this.index = index;
    this.manager = manager;
    this.layer = element.querySelector('.fg-card');
    this.canvas = this.layer.querySelector('.fg-fluid-canvas');
    this.config = config;
    this.gl = null;
    this.program = null;
    this.buffer = null;
    this.uniforms = {};
    this.active = false;
    this.failed = false;
    this.lastFrame = 0;
    this.mouse = [.76, .46];
    this.mouseTarget = [.76, .46];
    this.mouseVelocity = [0, 0];
    this.mouseMix = 0;
    this.pointerInside = false;
    this.controller = new AbortController();
    this.bindPointer();
    const capture = { capture: true, signal: this.controller.signal };
    this.layer.addEventListener('webglcontextlost', event => {
      if (event.target !== this.canvas || !this.gl) return;
      event.preventDefault();
      this.fallback('WebGL context lost');
    }, capture);
    this.layer.addEventListener('webglcontextrestored', event => {
      if (event.target !== this.canvas) return;
      this.failed = false;
      if (this.active && !this.gl) this.init();
      manager.schedule();
    }, capture);
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(element);
    this.intersectionObserver = new IntersectionObserver(([entry]) => {
      if (!entry || this.controller.signal.aborted) return;
      this.active = entry.isIntersecting;
      if (this.active && !this.failed && !this.gl) this.init();
      if (!this.active) {
        this.destroyGl();
        if (this.fallbackReason === 'WebGL context budget reached') this.failed = false;
      }
      manager.schedule();
    }, { rootMargin: '80px' });
    this.intersectionObserver.observe(element);
    this.applyCssPalette();
  }
  bindPointer() {
    const signal = this.controller.signal;
    let last = [0, 0], lastT = 0;
    const update = (event) => {
      if (!this.manager.interaction) return;
      const rect = this.element.getBoundingClientRect();
      const x = clamp((event.clientX - rect.left) / Math.max(rect.width, 1), 0, 1);
      const y = clamp(1 - (event.clientY - rect.top) / Math.max(rect.height, 1), 0, 1);
      const now = performance.now(), dt = Math.max(8, now - lastT || 16);
      this.mouseTarget = [x, y];
      this.mouseVelocity = [clamp((x - last[0]) / (dt / 16.67), -.12, .12), clamp((y - last[1]) / (dt / 16.67), -.12, .12)];
      last = [x, y];
      lastT = now;
      this.mouseMix = 1;
    };
    this.element.addEventListener('pointerenter', (event) => { this.pointerInside = true; update(event); }, { signal, passive: true });
    this.element.addEventListener('pointermove', update, { signal, passive: true });
    this.element.addEventListener('pointerleave', () => { this.pointerInside = false; this.mouseTarget = [.76, .46]; }, { signal, passive: true });
    this.element.addEventListener('pointerdown', (event) => { this.mouseMix = 1.2; update(event); }, { signal, passive: true });
  }
  init() {
    const profile = this.manager.profile;
    if (profile.name === 'fallback') return this.fallback('CSS fallback mode');
    if (liveContexts >= MAX_CONTEXTS) return this.fallback('WebGL context budget reached');
    try {
      const gl = this.canvas.getContext('webgl', {
        alpha: true,
        antialias: false,
        depth: false,
        stencil: false,
        premultipliedAlpha: false,
        preserveDrawingBuffer: false,
        powerPreference: profile.name === 'eco' ? 'low-power' : 'high-performance'
      });
      if (!gl) throw new Error('WebGL context unavailable');
      this.gl = gl;
      liveContexts++;
      gl.clearColor(0, 0, 0, 0);
      this.program = buildProgram(gl);
      gl.useProgram(this.program);
      const buffer = gl.createBuffer();
      this.buffer = buffer;
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]), gl.STATIC_DRAW);
      const pos = gl.getAttribLocation(this.program, 'a_position');
      gl.enableVertexAttribArray(pos);
      gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
      ['u_resolution','u_mouse','u_mouseVelocity','u_mouseMix','u_time','u_speed','u_intensity','u_pointer','u_seed','u_surfaceOpacity','u_colorA','u_colorB','u_colorC'].forEach((name) => { this.uniforms[name] = gl.getUniformLocation(this.program, name); });
      this.failed = false;
      this.layer.classList.remove('is-fallback');
      this.resize();
      return true;
    } catch (error) {
      console.warn(`[FluidGlass:${this.key}]`, error);
      this.fallback(error.message);
      return false;
    }
  }
  fallback(reason) { this.failed = true; this.destroyGl(); this.layer.classList.add('is-fallback'); this.fallbackReason = reason; return false; }
  destroyGl() {
    const gl = this.gl;
    if (gl) {
      try { if (this.program) gl.deleteProgram(this.program); } catch (_) {}
      try { if (this.buffer) gl.deleteBuffer(this.buffer); } catch (_) {}
      if (!gl.isContextLost()) {
        // A deliberately lost context cannot be acquired again on the same canvas.
        // Swap the backing canvas before releasing it, including during tab changes.
        if (!this.controller.signal.aborted) {
          const next = this.canvas.cloneNode(false);
          this.canvas.replaceWith(next);
          this.canvas = next;
          this.layer.classList.add('is-fallback');
        }
        try { gl.getExtension('WEBGL_lose_context')?.loseContext(); } catch (_) {}
      }
      liveContexts = Math.max(0, liveContexts - 1);
    }
    this.gl = null; this.program = null; this.buffer = null;
  }
  destroy() { this.resizeObserver.disconnect(); this.intersectionObserver.disconnect(); this.controller.abort(); this.destroyGl(); }
  setConfig(config) { this.config = config; this.applyCssPalette(); }
  applyCssPalette() {
    const t = materialTokens(this.config.surface);
    const style = this.element.style;
    style.setProperty('--fluid-a', this.config.a);
    style.setProperty('--fluid-b', this.config.b);
    style.setProperty('--fluid-c', this.config.c);
    style.setProperty('--surface-opacity', t.surface);
    style.setProperty('--content-shade', t.shade);
    style.setProperty('--content-shade-mid', t.shadeMid);
    style.setProperty('--content-shade-soft', t.shadeSoft);
    style.setProperty('--top-glow', t.topGlow);
    style.setProperty('--bottom-shade', t.bottomShade);
    style.setProperty('--stat-text', t.text);
    style.setProperty('--stat-title', t.title);
    style.setProperty('--stat-muted', t.muted);
    style.setProperty('--stat-eyebrow', t.eyebrow);
    style.setProperty('--stat-change', t.change);
    style.setProperty('--edge-highlight', t.edge);
    this.element.dataset.surfaceTone = t.light > .5 ? 'light' : 'dark';
  }
  resize() {
    if (!this.gl) return;
    // Keep very tall expanded templates within the device texture budget.
    const dpr = Math.min(this.manager.profile.dpr, 2048 / Math.max(1, this.element.clientWidth, this.element.clientHeight));
    const width = Math.max(2, Math.round(this.element.clientWidth * dpr));
    const height = Math.max(2, Math.round(this.element.clientHeight * dpr));
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
      this.gl.viewport(0, 0, width, height);
    }
  }
  render(now) {
    if (!this.gl || !this.active || this.element.ownerDocument.hidden) return false;
    const interval = 1000 / this.manager.profile.fps;
    if (now - this.lastFrame < interval) return false;
    this.lastFrame = now;
    const reduced = this.manager.reduced.matches;
    this.mouse[0] += (this.mouseTarget[0] - this.mouse[0]) * .105;
    this.mouse[1] += (this.mouseTarget[1] - this.mouse[1]) * .105;
    this.mouseVelocity[0] *= .90;
    this.mouseVelocity[1] *= .90;
    this.mouseMix += ((this.pointerInside && this.manager.interaction ? 1 : 0) - this.mouseMix) * .075;
    if (!this.pointerInside) this.mouseMix *= .945;
    const gl = this.gl, c = this.config;
    gl.useProgram(this.program);
    gl.uniform2f(this.uniforms.u_resolution, this.canvas.width, this.canvas.height);
    gl.uniform2f(this.uniforms.u_mouse, this.mouse[0], this.mouse[1]);
    gl.uniform2f(this.uniforms.u_mouseVelocity, this.mouseVelocity[0], this.mouseVelocity[1]);
    gl.uniform1f(this.uniforms.u_mouseMix, this.manager.interaction ? clamp(this.mouseMix, 0, 1.2) : 0);
    gl.uniform1f(this.uniforms.u_time, (now * .001) + (this.index * 3.73));
    gl.uniform1f(this.uniforms.u_speed, reduced ? Math.min(c.speed, .08) : c.speed);
    gl.uniform1f(this.uniforms.u_intensity, c.intensity);
    gl.uniform1f(this.uniforms.u_pointer, c.pointer);
    gl.uniform1f(this.uniforms.u_seed, c.seed);
    gl.uniform1f(this.uniforms.u_surfaceOpacity, c.surface);
    gl.uniform3fv(this.uniforms.u_colorA, hexToRgb(c.a));
    gl.uniform3fv(this.uniforms.u_colorB, hexToRgb(c.b));
    gl.uniform3fv(this.uniforms.u_colorC, hexToRgb(c.c));
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    return true;
  }
}

// Dashboard adapters. Keep documents, preferences and DOM lifetime local to a view.
const targets = [
  '.curiosity-queue-stats button',
  '.curiosity-queue-grid[data-view="cards"] .curiosity-queue-card',
  '.curiosity-orbit-card', '.curiosity-schedule', '.curiosity-week-stat',
  '.curiosity-metric-tile', '.curiosity-project-card', '.curiosity-workflow-card',
  '.studio-brief', '.curiosity-mission-grid', '.curiosity-theme-sample',
].join(',');

const accents = {
  jade: { a: '#2ce1ad', b: '#00afcf', c: '#06443a' },
  amber: { a: '#ffaa32', b: '#f44336', c: '#611624' },
  violet: { a: '#817bff', b: '#c141f5', c: '#372465' },
  silver: PRESETS.chrome,
};
const original = [PRESETS.cyan, PRESETS.original, PRESETS.klein, PRESETS.chrome];

// Echo the pine, sunset and distant ridges of the paper cover.
const paper = [
  { a: '#81ad99', b: '#c6b891', c: '#225858' },
  { a: '#ed7845', b: '#ffb560', c: '#892e20' },
  { a: '#91aec6', b: '#92a69b', c: '#314c62' },
  { a: '#d9b678', b: '#e19854', c: '#765539' },
  { a: '#b8b9a1', b: '#acc3b8', c: '#3a4b44' },
];

function configFor(shell, index) {
  const variant = DEFAULT_CARD_VARIANTS[index % DEFAULT_CARD_VARIANTS.length];
  const series = shell.dataset.palette === 'paper' ? paper : original;
  const palette = accents[shell.dataset.palette] || series[index % series.length];
  const surface = clamp(shell.dataset.glassOpacity ?? 8, 0, 100) / 100;
  return { ...variant, ...palette, key: String(index), surface };
}

function addLayer(host) {
  const doc = host.ownerDocument;
  const layer = doc.createElement('div');
  layer.className = 'fg-card is-fallback';
  layer.setAttribute('aria-hidden', 'true');
  for (const name of ['fg-fluid-canvas', 'fg-noise', 'fg-fluid-fallback']) {
    const child = doc.createElement(name === 'fg-fluid-canvas' ? 'canvas' : 'div');
    child.className = name;
    layer.append(child);
  }
  host.classList.add('studio-glass');
  host.prepend(layer);
}

export function mountFluidGlass(shell) {
  const doc = shell.ownerDocument;
  const win = doc?.defaultView;
  if (!win?.MutationObserver) return () => {};
  const reduced = win.matchMedia('(prefers-reduced-motion: reduce)');
  const cards = new Map();
  let frame = 0;
  let disposed = false;
  const manager = {
    reduced,
    interaction: true,
    profile: qualityProfile('auto'),
    schedule() {
      if (disposed || frame || doc.hidden || reduced.matches) return;
      if ([...cards.values()].some(card => card.active && card.gl)) {
        frame = win.requestAnimationFrame(draw);
      }
    },
  };
  function draw(now) {
    frame = 0;
    if (disposed || doc.hidden) return;
    if (reduced.matches) {
      motion();
      return;
    }
    for (const card of cards.values()) card.render(now);
    manager.schedule();
  }
  function sync() {
    for (const [node, card] of cards) {
      if (!shell.contains(node) || !node.contains(card.layer)) {
        card.destroy();
        cards.delete(node);
      }
    }
    let next = 0;
    shell.querySelectorAll(targets).forEach(node => {
      const index = node.matches('.curiosity-theme-sample') ? 0
        : node.matches('.studio-brief') ? Number(node.dataset.tone) : next++;
      const config = configFor(shell, index);
      const existing = cards.get(node);
      if (existing) {
        if (existing.config.surface !== config.surface || existing.config.a !== config.a ||
            existing.config.seed !== config.seed) existing.setConfig(config);
        return;
      }
      addLayer(node);
      const card = new FluidGlassRenderer(node, config, index, manager);
      cards.set(node, card);
    });
  }
  function motion() {
    manager.profile = qualityProfile(reduced.matches ? 'fallback' : 'auto');
    for (const card of cards.values()) {
      if (reduced.matches) card.fallback('Reduced motion');
      else {
        card.failed = false;
        if (card.active && !card.gl) card.init();
      }
    }
    manager.schedule();
  }
  const changes = new win.MutationObserver(sync);
  sync();
  motion();
  changes.observe(shell, { childList: true, subtree: true, attributes: true,
    attributeFilter: ['data-palette', 'data-glass-opacity', 'data-view'] });
  reduced.addEventListener('change', motion);
  doc.addEventListener('visibilitychange', manager.schedule);
  return () => {
    disposed = true;
    changes.disconnect();
    win.cancelAnimationFrame(frame);
    reduced.removeEventListener('change', motion);
    doc.removeEventListener('visibilitychange', manager.schedule);
    for (const card of cards.values()) card.destroy();
    cards.clear();
  };
}
