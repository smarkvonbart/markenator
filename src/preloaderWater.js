/**
 * PreloaderWaterGL — Fullscreen WebGL Water Surface Break-Through Transition
 *
 * Renders an opaque obsidian void during loading (0 -> 0.68), then zooms a
 * living rippling translucent water surface toward the camera (0.68 -> 1.0 + dive)
 * revealing Mark's interactive Hero shimmering underneath, before the camera
 * breaks cleanly through the water meniscus with caustic rings & spray!
 */

const VERT = `
  attribute vec2 a_pos;
  varying vec2 v_uv;
  void main() {
    v_uv = a_pos * 0.5 + 0.5;
    gl_Position = vec4(a_pos, 0.0, 1.0);
  }
`;

const FRAG = `
  precision highp float;

  varying vec2 v_uv;
  uniform vec2 u_res;
  uniform float u_time;
  uniform float u_load;   // 0.0 -> 1.0 uniform loading progress
  uniform float u_dive;   // 0.0 -> 1.0 camera approaching & breaking through water layer

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.52;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.02 + vec2(9.2, 4.7);
      a *= 0.5;
    }
    return v;
  }

  // Animated organic ocean surface heightfield (layered wave octaves)
  float waterHeight(vec2 p, float t) {
    float w1 = fbm(p * 1.45 + vec2(t * 0.28, -t * 0.22));
    float w2 = fbm(p * 3.10 + vec2(-t * 0.42, t * 0.34) + w1 * 1.35);
    float swell = sin(p.x * 2.4 + t * 0.9) * cos(p.y * 2.1 - t * 0.75) * 0.12;
    return w1 * 0.55 + w2 * 0.45 + swell;
  }

  void main() {
    float aspect = u_res.x / max(u_res.y, 1.0);
    vec2 centered = (v_uv - 0.5) * vec2(aspect, 1.0);
    float dist = length(centered);

    // Continuous camera zoom toward the water surface from start -> break-through!
    float zoomScale = mix(1.55, 0.42, u_load * 0.42 + u_dive * 0.58);
    vec2 wp = centered * zoomScale * 2.6;

    // Surface normal via finite differences for crisp specular glints & realistic water depth
    float eps = 0.032;
    float hC = waterHeight(wp, u_time);
    float hX = waterHeight(wp + vec2(eps, 0.0), u_time);
    float hY = waterHeight(wp + vec2(0.0, eps), u_time);
    vec3 N = normalize(vec3((hC - hX) * 5.2, (hC - hY) * 5.2, 1.0));

    // Dual underwater/surface lighting on wave crests
    vec3 L1 = normalize(vec3(0.35, 0.65, 0.85));
    vec3 L2 = normalize(vec3(-0.55, -0.35, 0.75));
    vec3 V = normalize(vec3(-centered * 0.35, 1.0));

    float spec1 = pow(max(dot(N, normalize(L1 + V)), 0.0), 42.0);
    float spec2 = pow(max(dot(N, normalize(L2 + V)), 0.0), 22.0);
    float fresnel = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.6);

    // Caustic bright web along wave ridges
    float caustic = smoothstep(0.56, 0.84, hC) * 0.7 + pow(max(0.0, 1.0 - abs(hC - 0.54) * 7.5), 2.5);

    // Phase visibility:
    // 0.00 -> 0.58: deep obsidian void, water barely hints at depth
    // 0.58 -> 1.00: water layer clearly emerges as camera approaches it!
    // dive 0.00 -> 0.48: translucent rippling water over Mark's Hero (visible underneath!)
    // dive 0.42 -> 1.00: camera breaks THROUGH the water membrane!
    float waterReveal = smoothstep(0.52, 0.96, u_load);
    float divePhase = smoothstep(0.0, 0.42, u_dive);
    float breakPhase = smoothstep(0.34, 1.0, u_dive);

    // Base obsidian color -> deep translucent Atlantic ocean water
    vec3 voidCol = vec3(0.016, 0.027, 0.051); // #04070d
    vec3 deepWater = vec3(0.022, 0.078, 0.135);
    vec3 shallowTeal = vec3(0.11, 0.38, 0.58);

    vec3 waterCol = mix(deepWater, shallowTeal, clamp(hC * 0.85 + fresnel * 0.55, 0.0, 1.0));
    waterCol += vec3(0.42, 0.82, 1.0) * caustic * (0.28 + divePhase * 0.38);
    waterCol += vec3(0.86, 0.96, 1.0) * spec1 * (0.65 + divePhase * 0.45);
    waterCol += vec3(0.28, 0.72, 0.98) * spec2 * 0.35;

    // Concentric surface impact ripple as the camera touches & penetrates the water plane
    float touchP = smoothstep(0.08, 0.95, u_dive);
    float rippleWave = sin(dist * 24.0 - touchP * 18.0 + hC * 4.5);
    float rippleRing = exp(-pow((dist - touchP * 0.95) * 4.2, 2.0));
    waterCol += vec3(0.55, 0.88, 1.0) * max(0.0, rippleWave) * rippleRing * 0.42 * divePhase;

    // Mix void -> shimmering ocean layer
    vec3 col = mix(voidCol, waterCol, waterReveal * 0.82 + divePhase * 0.18);

    // Organic wavy meniscus portal opening as camera passes THROUGH the water!
    float waveDistort = (hC - 0.5) * 0.24 + sin(atan(centered.y, centered.x) * 6.0 + u_time * 3.0) * 0.025;
    float breakRadius = breakPhase * (aspect * 0.95 + 0.55);
    float dFromEdge = (dist + waveDistort) - breakRadius;

    // Luminous white-cyan refracted water rim right on the breaking surface edge!
    float meniscusRim = exp(-pow(dFromEdge * 12.5, 2.0)) * smoothstep(0.02, 0.16, breakPhase) * (1.0 - smoothstep(0.82, 1.0, breakPhase));
    float innerMist = exp(-pow((dFromEdge + 0.08) * 6.0, 2.0)) * smoothstep(0.05, 0.25, breakPhase) * (1.0 - smoothstep(0.75, 1.0, breakPhase));

    col += vec3(0.76, 0.95, 1.0) * meniscusRim * 1.15;
    col += vec3(0.28, 0.76, 1.0) * innerMist * 0.45;

    // Fine water droplets / spray glinting around the breaking rim
    float sprayNoise = pow(noise(centered * 34.0 / max(0.35, 1.0 - breakPhase * 0.55) + vec2(0.0, u_time * 2.5)), 7.0);
    col += vec3(0.88, 0.97, 1.0) * sprayNoise * (meniscusRim + innerMist) * 2.6;

    // ALPHA CHOREOGRAPHY:
    // 1. During load 0.00 -> 0.72: 100% solid opaque (#04070d) -> ZERO flash of anything underneath!
    // 2. Load 0.72 -> 1.00: gently turns translucent (1.0 -> 0.74) so Hero starts faintly shimmering UNDER the water!
    // 3. Dive 0.00 -> 0.45: water clarifies further (0.74 -> 0.46) with strong ripples — clearly seeing Mark under the water!
    // 4. Break 0.34 -> 1.00: center opens cleanly to alpha 0.0 as camera passes through the water layer!
    float baseAlpha = 1.0;
    baseAlpha = mix(baseAlpha, 0.76, smoothstep(0.72, 1.0, u_load));
    baseAlpha = mix(baseAlpha, 0.46, divePhase);

    // Water membrane mask: 0 inside the broken portal, 1 outside
    float membraneMask = smoothstep(-0.11, 0.11, dFromEdge);
    float finalAlpha = baseAlpha * membraneMask + meniscusRim * 0.78 + innerMist * 0.28;

    // Guaranteed smooth fade-out to zero at the very end of the dive
    finalAlpha *= (1.0 - smoothstep(0.86, 1.0, u_dive));
    finalAlpha = clamp(finalAlpha, 0.0, 1.0);

    gl_FragColor = vec4(col, finalAlpha);
  }
`;

export class PreloaderWaterGL {
  constructor(canvas) {
    this.canvas = canvas;
    this.gl =
      canvas?.getContext('webgl', {
        alpha: true,
        premultipliedAlpha: false,
        antialias: true,
        powerPreference: 'high-performance',
      }) || null;

    this.destroyed = false;
    this.startTime = performance.now();

    if (!this.gl) return;
    this._init();
    this.resize();
    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);
  }

  _compile(type, src) {
    const gl = this.gl;
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.error('PreloaderWaterGL shader error:', gl.getShaderInfoLog(sh));
    }
    return sh;
  }

  _init() {
    const gl = this.gl;
    const vs = this._compile(gl.VERTEX_SHADER, VERT);
    const fs = this._compile(gl.FRAGMENT_SHADER, FRAG);
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.useProgram(prog);
    this.program = prog;

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
    const loc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    this.uRes = gl.getUniformLocation(prog, 'u_res');
    this.uTime = gl.getUniformLocation(prog, 'u_time');
    this.uLoad = gl.getUniformLocation(prog, 'u_load');
    this.uDive = gl.getUniformLocation(prog, 'u_dive');

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  }

  resize() {
    if (!this.gl || this.destroyed) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.canvas.width = Math.max(2, Math.round(w * dpr));
    this.canvas.height = Math.max(2, Math.round(h * dpr));
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }

  render(loadNorm, diveNorm) {
    if (!this.gl || this.destroyed) return;
    const gl = this.gl;
    const t = (performance.now() - this.startTime) * 0.001;

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.program);
    gl.uniform2f(this.uRes, this.canvas.width, this.canvas.height);
    gl.uniform1f(this.uTime, t);
    gl.uniform1f(this.uLoad, loadNorm);
    gl.uniform1f(this.uDive, diveNorm);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    if (this._onResize) window.removeEventListener('resize', this._onResize);
    if (this.gl) {
      const ext = this.gl.getExtension('WEBGL_lose_context');
      if (ext) ext.loseContext();
      this.gl = null;
    }
  }
}
