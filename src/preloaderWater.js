/**
 * PreloaderWaterGL — Vertical Falling Waterfall Curtain + Strong Camera Push-In
 *                    + Physical Camera Penetration Through the Water Sheet!
 *
 * 1. Water flows strictly straight DOWNWARD (silky vertical streams, rivulets,
 *    glistening droplets & fine caustic threads — true architectural waterfall).
 * 2. Camera zooms DRAMATICALLY closer to the falling water sheet (zoom 2.4 -> 0.18),
 *    so streams grow thick, tactile & hyper-close right in front of the lens.
 * 3. As the camera approaches right up against the waterfall, the falling water
 *    turns crystal-translucent so Mark's interactive Hero shimmers behind it.
 * 4. On 100%, the camera visibly pierces straight THROUGH the falling water sheet:
 *    wet refractive liquid rim, trailing vertical water streaks sliding down the
 *    camera lens, and radial spray clearing cleanly into Mark's Hero!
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
  uniform float u_load;   // 0.0 -> 1.0 uniform smooth loading progress
  uniform float u_dive;   // 0.0 -> 1.0 camera pushing right up to & through the waterfall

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

  float fbm3(vec2 p) {
    float v = 0.0;
    float a = 0.54;
    for (int i = 0; i < 3; i++) {
      v += a * noise(p);
      p = p * vec2(1.95, 2.05) + vec2(7.3, 11.1);
      a *= 0.48;
    }
    return v;
  }

  // Strictly vertical downward-flowing waterfall heightfield (y + t*speed => moves TOP -> BOTTOM!)
  float waterfallField(vec2 p, float t, float closeDetail) {
    // Gentle liquid sway in X while strictly falling straight DOWN
    float sway = (noise(vec2(p.x * 2.2, p.y * 0.8 + t * 0.85)) - 0.5) * 0.09;
    float x = p.x + sway;

    // Layer 1: Broad glossy falling curtain sheets
    float sheet1 = fbm3(vec2(x * 4.2, p.y * 0.52 + t * 1.15));
    // Layer 2: Crisp vertical rivulets & fast falling ribbons
    float streams = fbm3(vec2(x * 11.5, p.y * 0.95 + t * 2.25) + vec2(sheet1 * 0.35, 0.0));
    // Layer 3: Hyper-fine close-up sparkling vertical water threads (revealed as camera gets right up to the water!)
    float threads = noise(vec2(x * 28.0, p.y * 1.9 + t * 3.55));
    float sparkle = pow(noise(vec2(x * 42.0, p.y * 4.8 + t * 4.6)), 3.2);

    return sheet1 * 0.42 + streams * 0.40 + threads * (0.14 + closeDetail * 0.14) + sparkle * (0.08 + closeDetail * 0.18);
  }

  void main() {
    float aspect = u_res.x / max(u_res.y, 1.0);
    vec2 centered = (v_uv - 0.5) * vec2(aspect, 1.0);
    float dist = length(centered);

    // STRONG, CONTINUOUS CAMERA ZOOM toward the vertical waterfall wall!
    // Starts far back (2.55) -> approaches right up against the falling water (0.62) -> punches right through (0.18)!
    float approachZoom = mix(2.55, 0.62, pow(u_load, 1.12));
    float finalZoom = mix(approachZoom, 0.18, pow(u_dive, 0.88));
    vec2 wp = centered * finalZoom;

    float closeDetail = smoothstep(0.35, 1.0, u_load) * 0.65 + u_dive * 0.35;

    // Surface normal of the vertical waterfall for wet specular reflections & caustic streaks
    float epsX = 0.016;
    float epsY = 0.032;
    float hC = waterfallField(wp, u_time, closeDetail);
    float hX = waterfallField(wp + vec2(epsX, 0.0), u_time, closeDetail);
    float hY = waterfallField(wp + vec2(0.0, epsY), u_time, closeDetail);
    vec3 N = normalize(vec3((hC - hX) * 7.8, (hC - hY) * 3.8, 1.0));

    // Rim lighting catching the curved vertical falling streams
    vec3 L1 = normalize(vec3(0.28, 0.72, 0.85));
    vec3 L2 = normalize(vec3(-0.55, 0.35, 0.78));
    vec3 V = normalize(vec3(-centered * 0.42, 1.0));

    float spec1 = pow(max(dot(N, normalize(L1 + V)), 0.0), 36.0);
    float spec2 = pow(max(dot(N, normalize(L2 + V)), 0.0), 18.0);
    float fresnel = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.2);

    // Glistening vertical stream highlights (bright silky ribbons flowing straight down)
    float verticalRibbon = smoothstep(0.46, 0.80, hC);
    float brightStreak = pow(smoothstep(0.56, 0.90, hC), 1.75);
    float fineDroplets = pow(noise(vec2(wp.x * 36.0, wp.y * 5.2 + u_time * 4.4)), 4.0);

    // Deep obsidian cavern -> vivid shimmering vertical waterfall curtain!
    float waterPresence = smoothstep(0.05, 0.72, u_load);
    float closePhase = smoothstep(0.0, 0.44, u_dive);
    float breakPhase = smoothstep(0.40, 1.0, u_dive);

    vec3 darkAbyss = vec3(0.015, 0.026, 0.048); // #04070d
    vec3 wetDeep = vec3(0.025, 0.095, 0.165);
    vec3 wetCyan = vec3(0.14, 0.48, 0.74);

    vec3 waterfallCol = mix(wetDeep, wetCyan, clamp(verticalRibbon * 0.85 + fresnel * 0.48, 0.0, 1.0));
    waterfallCol += vec3(0.54, 0.88, 1.0) * brightStreak * (0.62 + closeDetail * 0.55);
    waterfallCol += vec3(0.92, 0.98, 1.0) * spec1 * (0.85 + closePhase * 0.65);
    waterfallCol += vec3(0.36, 0.78, 1.0) * spec2 * 0.44;
    waterfallCol += vec3(0.84, 0.96, 1.0) * fineDroplets * (0.35 + closePhase * 0.75);

    // Subtle darker architectural side framing so center streams gleam richly
    float sideVignette = smoothstep(aspect * 0.92, 0.16, abs(centered.x));
    waterfallCol *= mix(0.68, 1.12, sideVignette);

    vec3 col = mix(darkAbyss, waterfallCol, 0.34 + waterPresence * 0.66);

    // =========================================================================
    // PHYSICAL CAMERA PASS-THROUGH THE WATERFALL CURTAIN (u_dive: 0.40 -> 1.0)!
    // =========================================================================
    float verticalBreakWobble = (hC - 0.5) * 0.28 + (noise(vec2(centered.x * 18.0, centered.y * 2.4 + u_time * 4.2)) - 0.5) * 0.12;
    float shapedDist = length(centered * vec2(1.02, 0.88));
    // Exact corner-calibrated radius so the wet opening visibly sweeps across the WHOLE screen from 0.40 -> 0.96!
    float screenCornerR = length(vec2(aspect * 0.5, 0.5));
    float breachRadius = pow(breakPhase, 1.22) * (screenCornerR * 1.28);
    float dFromCurtain = (shapedDist + verticalBreakWobble) - breachRadius;

    // Thick luminous wet refracted water-wall right where the camera slices through the falling sheet!
    float wetWallRim = exp(-pow(dFromCurtain * 9.5, 2.0)) * smoothstep(0.01, 0.12, breakPhase) * (1.0 - smoothstep(0.84, 1.0, breakPhase));
    float mistGlow = exp(-pow((dFromCurtain + 0.09) * 4.2, 2.0)) * smoothstep(0.03, 0.22, breakPhase) * (1.0 - smoothstep(0.78, 1.0, breakPhase));

    // Close-up wet lens streaks sliding DOWN the glass right as camera emerges behind the waterfall!
    float lensStreakField = noise(vec2(v_uv.x * 36.0, v_uv.y * 3.0 + u_time * 4.4));
    float lensDrops = smoothstep(0.70, 0.90, lensStreakField) * smoothstep(0.14, 0.48, breakPhase) * (1.0 - smoothstep(0.72, 0.99, breakPhase));
    float radialSpray = pow(noise(centered * 32.0 / max(0.32, 1.0 - breakPhase * 0.55) + vec2(0.0, u_time * 3.6)), 5.5);

    col += vec3(0.82, 0.97, 1.0) * wetWallRim * 1.45;
    col += vec3(0.34, 0.82, 1.0) * mistGlow * 0.58;
    col += vec3(0.90, 0.98, 1.0) * radialSpray * (wetWallRim + mistGlow) * 3.0;
    col += vec3(0.76, 0.94, 1.0) * lensDrops * 0.65;

    // =========================================================================
    // ALPHA CHOREOGRAPHY:
    // 0.00 -> 0.54: 100% solid opaque waterfall (ZERO video flash!)
    // 0.54 -> 1.00: turns crystal-translucent (1.0 -> 0.72) so Hero shimmers behind the falling water!
    // dive 0.00 -> 0.44: right up in-your-face against the vivid falling water (0.72 -> 0.58)
    // dive 0.40 -> 1.00: camera slices PHYSICALLY THROUGH the falling curtain -> center opens to alpha 0.0
    //                    with huge glowing wet rim & vertical lens streaks clearing cleanly into Hero!
    // =========================================================================
    float baseAlpha = 1.0;
    baseAlpha = mix(baseAlpha, 0.74, smoothstep(0.54, 1.0, u_load));
    baseAlpha = mix(baseAlpha, 0.58, closePhase);

    float streamDensity = mix(0.82, 1.22, verticalRibbon);
    float curtainAlpha = clamp(baseAlpha * streamDensity, 0.0, 1.0);

    float curtainMask = smoothstep(-0.12, 0.12, dFromCurtain);
    float finalAlpha = curtainAlpha * curtainMask + wetWallRim * 0.90 + mistGlow * 0.36 + lensDrops * 0.38;

    finalAlpha *= (1.0 - smoothstep(0.90, 1.0, u_dive));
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
