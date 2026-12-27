/**
 * LandoHeroGL — v4 Real ChatGPT-Outpainted Safety Squat Bar + 3D Dark Brick -> Sky-Blue Brick Wall
 *               + Handwritten Chalk Graffiti + Liquid-Morphing Speech Bubble ("one more Baby" <-> "SPEED / i am speed")
 *               + Exact 3D Double-Line Glasses & Cap Wireframe Scan + Idle Auto-Zigzag Droplet
 */

const VERT_SRC = `
  attribute vec2 a_pos;
  varying vec2 v_uv;
  void main() {
    v_uv = a_pos * 0.5 + 0.5;
    gl_Position = vec4(a_pos, 0.0, 1.0);
  }
`;

const FRAG_SRC = `
  precision highp float;

  varying vec2 v_uv;

  uniform vec2 u_res;
  uniform float u_isMobile;
  uniform float u_time;
  uniform float u_scroll;
  uniform vec2 u_imgRes;
  uniform sampler2D u_ironTex;
  uniform sampler2D u_sailTex;
  uniform sampler2D u_wireTex;
  uniform sampler2D u_wallIronTex;
  uniform sampler2D u_wallSailTex;

  uniform vec4 u_blobs[24];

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
    float a = 0.5;
    for (int i = 0; i < 3; i++) {
      v += a * noise(p);
      p = p * 2.04 + vec2(13.7, 7.3);
      a *= 0.5;
    }
    return v;
  }

  // Lando-style delicate topographic contour circles
  float topoLines(vec2 fragPx) {
    vec2 p = fragPx / min(u_res.x, u_res.y) * 2.2;
    float n = fbm(p + vec2(u_time * 0.009, -u_time * 0.006));
    float levels = n * 8.8;
    float dist = abs(fract(levels - 0.5) - 0.5);
    return 1.0 - smoothstep(0.0, 0.017, dist);
  }

  // Procedural 3D bump-mapped brick wall
  vec3 brickRelief(vec2 fragPx) {
    float scale = mix(1.0, 0.72, u_isMobile);
    vec2 bSize = vec2(116.0, 44.0) * scale;
    vec2 st = fragPx / bSize;

    float row = floor(st.y);
    st.x += mod(row, 2.0) * 0.5;
    vec2 id = floor(st);
    vec2 f = fract(st);

    float edgeWobble = (noise(fragPx * 0.045) - 0.5) * 0.018;
    vec2 mf = f + vec2(edgeWobble, edgeWobble * 1.4);

    float mx = 0.036;
    float my = 0.095;

    float bx = smoothstep(0.0, mx, mf.x) * (1.0 - smoothstep(1.0 - mx, 1.0, mf.x));
    float by = smoothstep(0.0, my, mf.y) * (1.0 - smoothstep(1.0 - my, 1.0, mf.y));
    float brickFace = bx * by;

    float topBevel = smoothstep(my * 2.3, my * 0.7, mf.y) * brickFace;
    float botShadow = smoothstep(1.0 - my * 2.5, 1.0 - my * 0.6, mf.y) * brickFace;
    float leftBevel = smoothstep(mx * 2.2, mx * 0.7, mf.x) * brickFace;
    float rightShadow = smoothstep(1.0 - mx * 2.2, 1.0 - mx * 0.6, mf.x) * brickFace;

    float perBrick = (hash(id) - 0.5) * 0.065;
    float grain = (fbm(fragPx * 0.075) - 0.5) * 0.075;

    float shade = 1.0 + perBrick + grain + (topBevel * 0.055 + leftBevel * 0.03) - (botShadow * 0.085 + rightShadow * 0.05);
    return vec3(brickFace, shade, 1.0 - brickFace);
  }

  float smin(float a, float b, float k) {
    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
    return mix(b, a, h) - k * h * (1.0 - h);
  }

  float computeLiquidMask(vec2 fragPx) {
    float wobble = (fbm(fragPx * 0.016 + vec2(u_time * 0.85, -u_time * 0.55)) - 0.5) * 18.0;
    float minDist = 9999.0;
    for (int i = 0; i < 24; i++) {
      vec4 b = u_blobs[i];
      float r = b.z * b.w;
      if (b.w <= 0.08 || r <= 10.0) continue;
      float d = length(fragPx - b.xy) - r;
      minDist = smin(minDist, d, 20.0);
    }
    float edge = minDist + wobble;
    return 1.0 - smoothstep(-1.1, 1.1, edge);
  }

  void main() {
    vec2 fragPx = vec2(v_uv.x * u_res.x, (1.0 - v_uv.y) * u_res.y);
    vec2 screenUv = vec2(v_uv.x, 1.0 - v_uv.y);

    float isMobile = u_isMobile;
    float s = clamp(u_scroll, 0.0, 1.0);
    float sEase = s * s * (3.0 - 2.0 * s);

    // ---------------------------------------------------------
    // 1. 1708x1086 WIDE STUDIO PORTRAIT + REAL BARBELL + PERMANENT BLUEPRINT PLATE EXTENSIONS
    //    Desktop (isMobile = 0): 100% UNCHANGED!
    //    Mobile  (isMobile = 1): Large heroic true-aspect portrait filling phone width cleanly!
    // ---------------------------------------------------------
    float imgAspect = u_imgRes.x / u_imgRes.y;
    float startH = mix(u_res.y * 0.95, u_res.y * 0.68, isMobile);
    float startW = min(u_res.x * 0.98, startH * imgAspect);
    float fitH = min(startH, startW / imgAspect);
    float mobH = u_res.y * 0.68;
    vec2 startSize = mix(
      vec2(fitH * imgAspect, fitH),
      vec2(mobH * imgAspect, mobH),
      isMobile
    );
    float mobEndW = min(295.0, u_res.x * 0.78);
    vec2 endSize = mix(
      vec2(min(500.0, u_res.x * 0.35), min(325.0, u_res.y * 0.36)),
      vec2(mobEndW, mobEndW * 0.92),
      isMobile
    );

    vec2 boxSize = mix(startSize, endSize, sEase);

    vec2 startCenter = mix(
      vec2(u_res.x * 0.5, u_res.y - startSize.y * 0.5),
      vec2(u_res.x * 0.5, u_res.y - mobH * 0.48),
      isMobile
    );
    vec2 endCenter = vec2(u_res.x * 0.5, u_res.y * 0.50);
    vec2 boxCenter = mix(startCenter, endCenter, sEase);

    vec2 boxMin = boxCenter - boxSize * 0.5;
    vec2 boxMax = boxCenter + boxSize * 0.5;

    vec2 inMin = smoothstep(boxMin - 0.6, boxMin + 0.6, fragPx);
    vec2 inMax = 1.0 - smoothstep(boxMax - 0.6, boxMax + 0.6, fragPx);
    float inBox = inMin.x * inMin.y * inMax.x * inMax.y;

    // ---------------------------------------------------------
    // 2. LIQUID METABALL MASK
    // ---------------------------------------------------------
    float revealAllow = 1.0 - smoothstep(0.22, 0.55, sEase);
    float liquidMask = computeLiquidMask(fragPx) * revealAllow;

    // ---------------------------------------------------------
    // 3. 3D DARK TERRACOTTA BRICK WALL -> SKY-BLUE BRICK WALL ON HOVER
    // ---------------------------------------------------------
    vec3 brick = brickRelief(fragPx);
    float topo = topoLines(fragPx);

    vec2 normPos = (fragPx - vec2(u_res.x * 0.5, u_res.y * 0.42)) / max(u_res.x, u_res.y);
    float spotlight = 1.18 - dot(normPos, normPos) * 0.68;

    // Authentic dark terracotta red-brown brick wall
    vec3 darkBrickBase = vec3(0.32, 0.145, 0.112) * (brick.y * 1.06);
    vec3 darkMortar = vec3(0.11, 0.062, 0.055);
    vec3 darkRedWall = mix(darkMortar, darkBrickBase, brick.x) * spotlight;
    darkRedWall = mix(darkRedWall, vec3(0.48, 0.28, 0.24), topo * 0.44);

    // Vibrant sky-blue brick wall revealed inside the liquid blob
    vec3 blueBrickBase = vec3(0.36, 0.72, 0.98) * brick.y;
    vec3 blueMortar = vec3(0.18, 0.50, 0.80);
    vec3 blueWall = mix(blueMortar, blueBrickBase, brick.x) * (0.98 + (spotlight - 1.0) * 0.42);
    blueWall = mix(blueWall, vec3(0.75, 0.93, 1.0), topo * 0.65);

    vec3 outerBg = mix(darkRedWall, blueWall, liquidMask);
    float outerBgAlpha = 1.0 - smoothstep(0.05, 0.28, s);

    // ---------------------------------------------------------
    // 4. SAMPLE HANDWRITTEN WALL GRAFFITI & MORPHING SPEECH BUBBLE DIRECTLY ON BRICK WALL!
    //    ("one more Baby" on dark brick -> morphs pixel-by-pixel into "SPEED / i am speed" inside blue blob!)
    // ---------------------------------------------------------
    vec4 wallTextIron = texture2D(u_wallIronTex, screenUv);
    vec4 wallTextSail = texture2D(u_wallSailTex, screenUv);
    vec4 wallText = mix(wallTextIron, wallTextSail, liquidMask);
    float wallTextFade = 1.0 - smoothstep(0.02, 0.18, s);
    // Slight brick-mortar modulation so painted chalk letters hug the 3D bricks realistically!
    float brickMod = 0.78 + 0.22 * brick.x;
    outerBg = mix(outerBg, wallText.rgb * brickMod, wallText.a * wallTextFade);

    // ---------------------------------------------------------
    // 5. SAMPLE PIXEL-LOCKED 1448x1086 REAL CUTOUTS (IRON + SAIL + 3D GLASSES WIREFRAME)
    // ---------------------------------------------------------
    vec2 localUv = (fragPx - boxMin) / boxSize;

    // At landing (s = 0): full 0..1 of the 1708x1086 wide shot (including permanent hatched plate extensions!)
    // At shrunk card (s = 1): zoom smoothly onto Mark's face & eyes (x: 0.33..0.67, y: 0.05..0.53)
    float uvL = mix(0.0, 0.33, sEase);
    float uvW = mix(1.0, 0.34, sEase);
    float uvT = mix(0.0, 0.05, sEase);
    float uvH = mix(1.0, 0.48, sEase);

    vec2 texUv = vec2(uvL + localUv.x * uvW, uvT + localUv.y * uvH);

    // Maintain exact native aspect ratio at every scroll progress so Mark never stretches!
    float boxAspect = boxSize.x / boxSize.y;
    float uvAspect = (uvW * u_imgRes.x) / (uvH * u_imgRes.y);
    if (boxAspect > uvAspect) {
      float newW = uvW * (boxAspect / uvAspect);
      texUv.x = (uvL + uvW * 0.5) + (localUv.x - 0.5) * newW;
    } else {
      float newH = uvH * (uvAspect / boxAspect);
      texUv.y = (uvT + uvH * 0.38) + (localUv.y - 0.38) * newH;
    }

    float inTex = step(0.001, texUv.x) * step(texUv.x, 0.999) * step(0.001, texUv.y) * step(texUv.y, 0.999);
    vec2 cUv = clamp(texUv, 0.0, 1.0);

    vec4 ironRGBA = texture2D(u_ironTex, cUv) * inTex;
    vec4 sailRGBA = texture2D(u_sailTex, cUv) * inTex;
    vec4 wireRGBA = texture2D(u_wireTex, cUv) * inTex;

    // ---------------------------------------------------------
    // 6. REAL 3D STUDIO DROP SHADOW CAST BY MARK & REAL 20KG BARBELL ONTO THE BRICK WALL!
    // ---------------------------------------------------------
    vec2 shOff = vec2(-0.015, -0.022);
    float shA = 0.0;
    shA += texture2D(u_ironTex, clamp(cUv + shOff, 0.0, 1.0)).a * 0.30;
    shA += texture2D(u_ironTex, clamp(cUv + shOff + vec2(0.010, 0.007), 0.0, 1.0)).a * 0.20;
    shA += texture2D(u_ironTex, clamp(cUv + shOff + vec2(-0.010, 0.009), 0.0, 1.0)).a * 0.20;
    shA += texture2D(u_ironTex, clamp(cUv + shOff + vec2(0.004, -0.011), 0.0, 1.0)).a * 0.15;
    shA += texture2D(u_ironTex, clamp(cUv + shOff + vec2(-0.004, 0.015), 0.0, 1.0)).a * 0.15;
    float castShadow = shA * inBox * (1.0 - smoothstep(0.15, 0.45, sEase));
    outerBg *= (1.0 - castShadow * 0.48);

    // ---------------------------------------------------------
    // 7. BLEND IRON & SAIL CUTOUTS + MONOCHROME SCROLL GRADE
    // ---------------------------------------------------------
    float subjectAlpha = mix(ironRGBA.a, sailRGBA.a, liquidMask) * inBox;
    vec3 subjectCol = mix(ironRGBA.rgb, sailRGBA.rgb, liquidMask);
    if (ironRGBA.a < 0.15 && sailRGBA.a > 0.15) {
      subjectCol = sailRGBA.rgb;
    } else if (sailRGBA.a < 0.15 && ironRGBA.a > 0.15) {
      subjectCol = ironRGBA.rgb;
    }

    subjectCol = clamp((subjectCol - 0.5) * 1.04 + 0.5, 0.0, 1.0);

    float luma = dot(subjectCol, vec3(0.299, 0.587, 0.114));
    vec3 monoCol = vec3(luma * 0.90, luma * 0.93, luma * 0.97) * 0.82;
    float monoMix = smoothstep(0.22, 0.76, sEase);
    subjectCol = mix(subjectCol, monoCol, monoMix * 0.92);

    // ---------------------------------------------------------
    // 8. PERIODIC SHIMMERING CONTOURS: CAP -> EXACT REAL GLASSES -> REAL BUFF + TEXT + JACKET COLLAR
    // ---------------------------------------------------------
    float cycle = fract(u_time / 5.0);
    float scanPhase = clamp(cycle / 0.76, 0.0, 1.0);
    float scanEnvelope = sin(scanPhase * 3.14159265);
    float scanY = mix(0.05, 0.94, scanPhase);
    float band = exp(-pow((cUv.y - scanY) / 0.21, 2.0));
    float wireStrength = wireRGBA.a * inBox * (0.26 + 0.74 * band) * scanEnvelope * (1.0 - liquidMask) * (1.0 - smoothstep(0.04, 0.22, s));

    // ---------------------------------------------------------
    // 9. SHRUNK CARD INNER BACKDROP (SHARP 90° SQUARE CARD ON SCROLL)
    // ---------------------------------------------------------
    float cardFillAlpha = smoothstep(0.14, 0.52, sEase) * inBox;
    vec3 cardStudioBg = mix(vec3(0.32, 0.24, 0.23), vec3(0.24, 0.26, 0.30), smoothstep(0.22, 0.78, sEase));

    vec3 baseLayer = mix(outerBg, cardStudioBg, cardFillAlpha);
    float baseAlpha = max(outerBgAlpha, cardFillAlpha);

    vec3 composed = mix(baseLayer, subjectCol, subjectAlpha);
    composed = mix(composed, wireRGBA.rgb, wireStrength * 0.88);

    float outAlpha = max(baseAlpha, max(subjectAlpha, wireStrength * 0.88));
    gl_FragColor = vec4(composed * outAlpha, outAlpha);
  }
`;

export class LandoHeroGL {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ironSrc = options.ironSrc || './images/hero-iron.png';
    this.sailSrc = options.sailSrc || './images/hero-sail.png';
    this.wireSrc = options.wireSrc || './images/gear-wireframe.png';
    this.onReady = options.onReady || (() => {});
    this.onProgress = options.onProgress || (() => {});

    this.gl = canvas.getContext('webgl', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });

    this.width = 0;
    this.height = 0;
    this._hasSized = false;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.scrollProgress = 0;

    this.maxBlobs = 24;
    this.blobs = [];
    this.blobData = new Float32Array(this.maxBlobs * 4);

    this.pointer = {
      hasMoved: false,
      x: 0,
      y: 0,
      tx: 0,
      ty: 0,
      lastSpawnX: 0,
      lastSpawnY: 0,
      moving: false,
      lastMoveTime: 0,
    };

    this.touchState = {
      startX: 0,
      startY: 0,
      decided: false,
      lockRub: false,
    };

    // Idle automatic ZIGZAG droplet controller — follows Mark's exact drawn blue S-path!
    this.lastUserInteraction = performance.now() - 1200;
    this.idleDelayMs = 2000;
    this.zigzagActive = false;
    this.zigzagStart = 0;
    this.zigzagDuration = 2850;
    this.zigzagCooldownUntil = 0;
    this.zigzagLastX = null;
    this.zigzagLastY = null;
    this.idlePaused = Boolean(options.startIdlePaused);

    // Exact normalized waypoints traced directly from Mark's blue sketch (cap -> glasses -> buff -> chest -> right hand)
    this.zigzagWaypoints = [
      [0.41, 0.11], // Top-left of cap
      [0.57, 0.17], // Sweep right across cap crown
      [0.56, 0.27], // Curve down-right above right eye
      [0.39, 0.31], // Sweep left across both sunglasses lenses!
      [0.41, 0.41], // Dip left across mouth / upper buff
      [0.62, 0.51], // Sweep right across buff & neck cushion
      [0.42, 0.67], // Sweep left across upper chest
      [0.41, 0.80], // Dip lower-left chest
      [0.62, 0.91], // Final sweep right toward Mark's right hand!
    ];

    // Offscreen 2D canvases for handwritten wall quotes + morphing speech bubble
    this.wallIronCanvas = document.createElement('canvas');
    this.wallSailCanvas = document.createElement('canvas');
    this.wallIronTex = null;
    this.wallSailTex = null;

    this.ironImg = new Image();
    this.sailImg = new Image();
    this.wireImg = new Image();
    this.loaded = 0;
    this.imgW = 1448;
    this.imgH = 1086;

    this.startTime = performance.now();
    this.rafId = null;
    this.paused = false;

    this._initGL();
    this.resize();
    this._bindEvents();
    this._loadTextures();

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => this._renderWallTextTextures());
    }
  }

  _compile(type, src) {
    const gl = this.gl;
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.error('Shader compile error:', gl.getShaderInfoLog(sh));
    }
    return sh;
  }

  _initGL() {
    const gl = this.gl;
    if (!gl) return;

    const vs = this._compile(gl.VERTEX_SHADER, VERT_SRC);
    const fs = this._compile(gl.FRAGMENT_SHADER, FRAG_SRC);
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
    this.uIsMobile = gl.getUniformLocation(prog, 'u_isMobile');
    this.uTime = gl.getUniformLocation(prog, 'u_time');
    this.uScroll = gl.getUniformLocation(prog, 'u_scroll');
    this.uImgRes = gl.getUniformLocation(prog, 'u_imgRes');
    this.uIronTex = gl.getUniformLocation(prog, 'u_ironTex');
    this.uSailTex = gl.getUniformLocation(prog, 'u_sailTex');
    this.uWireTex = gl.getUniformLocation(prog, 'u_wireTex');
    this.uWallIronTex = gl.getUniformLocation(prog, 'u_wallIronTex');
    this.uWallSailTex = gl.getUniformLocation(prog, 'u_wallSailTex');
    this.uBlobs = gl.getUniformLocation(prog, 'u_blobs[0]');
  }

  _uploadTexture(source, unit, existingTex = null) {
    const gl = this.gl;
    const tex = existingTex || gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    return tex;
  }

  /**
   * Renders Mark's exact green-sketch handwritten wall chalk quotes + comic speech bubble
   * into two matched textures:
   *   - IRON (dark brick): "Yeah Buddy!", "Light / Weight!", bubble "one more / Baby"
   *   - SAIL (sky-blue brick): "Yeah Buddy!", "Light / Weight!", bubble "SPEED / i am speed"
   */
  _renderWallTextTextures() {
    if (!this.gl || !this.width || !this.height) return;

    const w = Math.round(this.width * this.dpr);
    const h = Math.round(this.height * this.dpr);
    const isMob = this.width < 768;

    const drawLayer = (cvs, isSail) => {
      cvs.width = w;
      cvs.height = h;
      const ctx = cvs.getContext('2d');
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      const W = this.width;
      const H = this.height;

      // Chalk-marker styling: warm chalk white on dark brick, crisp high-contrast ink/white on sky-blue brick
      const mainFill = isSail ? 'rgba(10, 26, 44, 0.82)' : 'rgba(248, 244, 236, 0.62)';
      const bubbleStroke = isSail ? 'rgba(10, 26, 44, 0.85)' : 'rgba(248, 244, 236, 0.78)';
      const bubbleFill = isSail ? 'rgba(255, 255, 255, 0.24)' : 'rgba(18, 8, 6, 0.26)';
      const bubbleText = isSail ? 'rgba(10, 24, 42, 0.96)' : 'rgba(252, 248, 242, 0.92)';

      // 1. TOP-LEFT HANDWRITTEN "Yeah Buddy!" (exact placement from Mark's green sketch!)
      ctx.save();
      const tlX = isMob ? W * 0.05 : W * 0.055;
      const tlY = isMob ? H * 0.145 : H * 0.175;
      const tlSize = isMob ? Math.min(28, Math.max(21, W * 0.068)) : Math.min(72, Math.max(40, W * 0.048));
      ctx.translate(tlX, tlY);
      ctx.rotate(-0.075);
      ctx.font = `700 ${tlSize}px "Permanent Marker", "Caveat", cursive`;
      ctx.fillStyle = mainFill;
      ctx.textBaseline = 'middle';
      ctx.fillText('Yeah Buddy!', 0, 0);
      ctx.restore();

      // 2. TOP-RIGHT HANDWRITTEN STACKED "Light" / "Weight!" (exact 2-line placement from Mark's green sketch!)
      ctx.save();
      const trX = isMob ? W * 0.95 : W * 0.935;
      const trY = isMob ? H * 0.14 : H * 0.17;
      const trSize = isMob ? Math.min(26, Math.max(20, W * 0.064)) : Math.min(68, Math.max(38, W * 0.046));
      ctx.translate(trX, trY);
      ctx.rotate(0.055);
      ctx.font = `700 ${trSize}px "Permanent Marker", "Caveat", cursive`;
      ctx.fillStyle = mainFill;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText('Light', -trSize * 0.25, 0);
      ctx.fillText('Weight!', 0, trSize * 1.05);
      ctx.restore();

      // 3. UNMISTAKABLE HAND-DRAWN COMIC SPEECH BALLOON COMING FROM MARK'S MOUTH ("one more Baby" <-> "SPEED / i am speed")!
      ctx.save();
      const bx = isMob ? W * 0.255 : W * 0.235;
      const by = isMob ? H * 0.285 : H * 0.305;
      const rx = isMob ? Math.min(82, W * 0.225) : Math.min(148, Math.max(106, W * 0.104));
      const ry = isMob ? 34 : Math.min(56, Math.max(42, H * 0.066));

      // Comic curved speech tail pointing directly toward Mark's cheek/mouth (NOT into his hair!)
      const tailStartAng = isMob ? 0.42 : 0.26;
      const tailEndAng = isMob ? 0.96 : 0.68;
      const tsX = bx + Math.cos(tailStartAng) * rx;
      const tsY = by + Math.sin(tailStartAng) * ry;
      const teX = bx + Math.cos(tailEndAng) * rx;
      const teY = by + Math.sin(tailEndAng) * ry;
      const tipX = isMob ? W * 0.375 : W * 0.395;
      const tipY = isMob ? H * 0.475 : H * 0.445;

      const traceBalloon = (ox = 0, oy = 0) => {
        ctx.beginPath();
        const steps = 44;
        for (let i = 0; i <= steps; i++) {
          const ang = tailEndAng + (i / steps) * (Math.PI * 2 - (tailEndAng - tailStartAng));
          const wob = 1.0 + Math.sin(ang * 3.0 + 0.7) * 0.025 + Math.cos(ang * 5.0) * 0.014;
          const px = bx + ox + Math.cos(ang) * rx * wob;
          const py = by + oy + Math.sin(ang) * ry * wob;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        // Gracefully curved comic-book speech tail bending right toward Mark's mouth!
        ctx.quadraticCurveTo(
          tsX + ox + (tipX - tsX) * 0.15,
          tsY + oy + (tipY - tsY) * 0.68,
          tipX + ox,
          tipY + oy
        );
        ctx.quadraticCurveTo(
          teX + ox + (tipX - teX) * 0.05,
          teY + oy + (tipY - teY) * 0.78,
          teX + ox,
          teY + oy
        );
        ctx.closePath();
      };

      // Bold comic offset shadow + crisp bright speech-bubble fill so it IMMEDIATELY reads as dialogue (not a box!)
      traceBalloon(4, 5);
      ctx.fillStyle = isSail ? 'rgba(6, 18, 34, 0.34)' : 'rgba(10, 4, 3, 0.52)';
      ctx.fill();

      traceBalloon(0, 0);
      ctx.fillStyle = isSail ? 'rgba(246, 252, 255, 0.94)' : 'rgba(248, 244, 236, 0.92)';
      ctx.fill();
      ctx.lineWidth = isMob ? 2.6 : 3.4;
      ctx.strokeStyle = isSail ? 'rgba(10, 26, 44, 0.92)' : 'rgba(20, 10, 8, 0.90)';
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.stroke();

      // Bubble text: bold dark comic ink on bright speech balloon -> ultra readable & unmistakable speech!
      const bw = rx * 2;
      const bh = ry * 2;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = isSail ? '#082038' : '#190c0a';

      if (!isSail) {
        const f1 = isMob ? 19 : Math.min(33, bw * 0.122);
        const f2 = isMob ? 15 : Math.min(24, bw * 0.092);
        ctx.font = `700 ${f1}px "Permanent Marker", "Caveat", cursive`;
        ctx.fillText('one more', bx, by - bh * 0.14);
        ctx.font = `700 ${f2}px "Permanent Marker", "Caveat", cursive`;
        ctx.fillText('Baby', bx, by + bh * 0.21);
      } else {
        const f1 = isMob ? 22 : Math.min(37, bw * 0.138);
        const f2 = isMob ? 14 : Math.min(22, bw * 0.085);
        ctx.font = `italic 700 ${f1}px "Permanent Marker", "Oswald", sans-serif`;
        ctx.fillText('SPEED', bx, by - bh * 0.15);
        ctx.font = `700 ${f2}px "Permanent Marker", "Caveat", cursive`;
        ctx.fillText('i am speed', bx, by + bh * 0.21);
      }
      ctx.restore();

      // 4. BOTTOM-RIGHT SUBTLE "LIGHT WEIGHT BABY!" (cleanly tucked into open brick wall below right 20kg plate!)
      if (!isMob) {
        ctx.save();
        ctx.translate(W * 0.965, H * 0.89);
        ctx.rotate(-0.04);
        const brSize = Math.min(32, Math.max(22, W * 0.022));
        ctx.font = `700 ${brSize}px "Permanent Marker", "Oswald", sans-serif`;
        ctx.fillStyle = isSail ? 'rgba(10, 26, 44, 0.65)' : 'rgba(248, 244, 236, 0.42)';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText('LIGHT WEIGHT', 0, -brSize * 0.56);
        ctx.fillText('BABY!', 0, brSize * 0.54);
        ctx.restore();
      }

      ctx.restore();
    };

    drawLayer(this.wallIronCanvas, false);
    drawLayer(this.wallSailCanvas, true);

    this.wallIronTex = this._uploadTexture(this.wallIronCanvas, 3, this.wallIronTex);
    this.wallSailTex = this._uploadTexture(this.wallSailCanvas, 4, this.wallSailTex);
    this.gl.uniform1i(this.uWallIronTex, 3);
    this.gl.uniform1i(this.uWallSailTex, 4);
  }

  _loadTextures() {
    let settled = false;
    const finishIfReady = () => {
      if (settled) return;
      if (this.loaded >= 3 && this.gl) {
        settled = true;
        this.imgW = this.ironImg.naturalWidth || 1448;
        this.imgH = this.ironImg.naturalHeight || 1086;
        this._uploadTexture(this.ironImg, 0);
        this._uploadTexture(this.sailImg, 1);
        this._uploadTexture(this.wireImg, 2);
        this.gl.uniform1i(this.uIronTex, 0);
        this.gl.uniform1i(this.uSailTex, 1);
        this.gl.uniform1i(this.uWireTex, 2);
        this.gl.uniform2f(this.uImgRes, this.imgW, this.imgH);
        this.resize();
        // Paint the first opaque frame immediately BEFORE firing onReady so preloader never reveals empty canvas!
        this._render(performance.now());
        this.onReady();
        this._loop();
      }
    };
    const done = () => {
      this.loaded += 1;
      this.onProgress(Math.min(1, this.loaded / 3));
      finishIfReady();
    };
    this.ironImg.onload = done;
    this.sailImg.onload = done;
    this.wireImg.onload = done;
    this.ironImg.onerror = done;
    this.sailImg.onerror = done;
    this.wireImg.onerror = done;
    this.ironImg.src = this.ironSrc;
    this.sailImg.src = this.sailSrc;
    this.wireImg.src = this.wireSrc;
  }

  setPaused(paused) {
    this.paused = Boolean(paused);
  }

  setIdlePaused(paused) {
    this.idlePaused = Boolean(paused);
  }

  resetIdleTimer() {
    const now = performance.now();
    this.lastUserInteraction = now - (this.idleDelayMs - 950);
    this.zigzagActive = false;
    this.zigzagCooldownUntil = now + 950;
    this.zigzagLastX = null;
    this.zigzagLastY = null;
  }

  resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(rect.width * nextDpr);
    const targetH = Math.round(rect.height * nextDpr);

    // After the canvas has been properly sized at least once, ignore tiny mobile address-bar height jitters (<150px)
    if (
      this._hasSized &&
      this.canvas.width === targetW &&
      rect.width < 768 &&
      Math.abs(rect.height - this.height) < 150
    ) {
      return;
    }
    if (this._hasSized && this.canvas.width === targetW && this.canvas.height === targetH) {
      return;
    }

    this.width = rect.width;
    this.height = rect.height;
    this.dpr = nextDpr;
    this.canvas.width = targetW;
    this.canvas.height = targetH;
    this._hasSized = true;
    if (this.gl) {
      this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      this._renderWallTextTextures();
    }
  }

  setScrollProgress(p) {
    this.scrollProgress = Math.max(0, Math.min(1, p));
  }

  _spawnBlob(x, y, vx = 0, vy = 0, scale = 1.0) {
    const isMob = this.width < 768;
    const baseR = (isMob ? 44 : 56) * scale;
    const speedBoost = Math.min(1.22, 1.0 + Math.hypot(vx, vy) * 0.008);

    this.blobs.push({
      x,
      y,
      vx: vx * 0.14,
      vy: vy * 0.14,
      r: baseR * speedBoost,
      age: 0,
      maxAge: 340 + Math.random() * 80,
    });

    if (this.blobs.length > this.maxBlobs) {
      this.blobs.shift();
    }
  }

  _spawnPath(x1, y1, x2, y2, scale = 1.0) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    const steps = Math.max(1, Math.min(7, Math.ceil(dist / 16)));
    for (let i = 1; i <= steps; i += 1) {
      const t = i / steps;
      this._spawnBlob(x1 + dx * t, y1 + dy * t, dx / steps, dy / steps, scale);
    }
  }

  _markUserActive(now) {
    this.lastUserInteraction = now;
    if (this.zigzagActive) {
      this.zigzagActive = false;
      this.zigzagLastX = null;
      this.zigzagLastY = null;
    }
  }

  _bindEvents() {
    const el = this.canvas;

    window.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' || this.scrollProgress > 0.35) return;
      const now = performance.now();
      const rect = el.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) {
        this.pointer.moving = false;
        return;
      }

      this._markUserActive(now);

      if (!this.pointer.hasMoved) {
        this.pointer.hasMoved = true;
        this.pointer.x = x;
        this.pointer.y = y;
        this.pointer.tx = x;
        this.pointer.ty = y;
        this.pointer.lastSpawnX = x;
        this.pointer.lastSpawnY = y;
        this._spawnBlob(x, y, 0, 0, 0.9);
      } else {
        this.pointer.tx = x;
        this.pointer.ty = y;
      }
      this.pointer.moving = true;
      this.pointer.lastMoveTime = now;
    });

    window.addEventListener('pointerleave', () => {
      this.pointer.moving = false;
    });

    el.addEventListener(
      'touchstart',
      (e) => {
        if (!e.touches.length || this.scrollProgress > 0.35) return;
        const now = performance.now();
        this._markUserActive(now);
        const t = e.touches[0];
        const rect = el.getBoundingClientRect();
        const x = t.clientX - rect.left;
        const y = t.clientY - rect.top;
        this.touchState = { startX: t.clientX, startY: t.clientY, decided: false, lockRub: false };
        this.pointer.hasMoved = true;
        this.pointer.moving = true;
        this.pointer.lastMoveTime = now;
        this.pointer.x = x;
        this.pointer.y = y;
        this.pointer.tx = x;
        this.pointer.ty = y;
        this.pointer.lastSpawnX = x;
        this.pointer.lastSpawnY = y;
        this._spawnBlob(x, y, 0, 0, 1.15);
      },
      { passive: true }
    );

    el.addEventListener(
      'touchmove',
      (e) => {
        if (!e.touches.length || this.scrollProgress > 0.35) return;
        const now = performance.now();
        this._markUserActive(now);
        const t = e.touches[0];
        const dx = t.clientX - this.touchState.startX;
        const dy = t.clientY - this.touchState.startY;
        if (!this.touchState.decided && Math.hypot(dx, dy) > 7) {
          this.touchState.decided = true;
          this.touchState.lockRub = window.scrollY < 45 && Math.abs(dx) > Math.abs(dy) * 0.65;
        }
        if (this.touchState.lockRub && e.cancelable) {
          e.preventDefault();
        }
        const rect = el.getBoundingClientRect();
        this.pointer.tx = t.clientX - rect.left;
        this.pointer.ty = t.clientY - rect.top;
        this.pointer.moving = true;
        this.pointer.lastMoveTime = now;
      },
      { passive: false }
    );

    const endTouch = () => {
      this.pointer.moving = false;
      this.touchState.lockRub = false;
      this.touchState.decided = false;
    };
    el.addEventListener('touchend', endTouch, { passive: true });
    el.addEventListener('touchcancel', endTouch, { passive: true });

    this._ro = new ResizeObserver(() => this.resize());
    this._ro.observe(el.parentElement);
  }

  _update(dt, now) {
    if (this.pointer.moving) {
      const lerp = 1 - Math.exp(-dt * 0.036);
      const nx = this.pointer.x + (this.pointer.tx - this.pointer.x) * lerp;
      const ny = this.pointer.y + (this.pointer.ty - this.pointer.y) * lerp;
      const dist = Math.hypot(nx - this.pointer.lastSpawnX, ny - this.pointer.lastSpawnY);

      if (dist > 6) {
        this._spawnPath(this.pointer.lastSpawnX, this.pointer.lastSpawnY, nx, ny, 1.0);
        this.pointer.lastSpawnX = nx;
        this.pointer.lastSpawnY = ny;
      }
      this.pointer.x = nx;
      this.pointer.y = ny;

      if (now - this.pointer.lastMoveTime > 70) {
        this.pointer.moving = false;
      }
    }

    // Idle automatic ZIGZAG droplet running smoothly top -> bottom
    const isIdle = !this.idlePaused && now - this.lastUserInteraction > this.idleDelayMs;
    if (isIdle && this.scrollProgress < 0.12) {
      if (!this.zigzagActive && now > this.zigzagCooldownUntil) {
        this.zigzagActive = true;
        this.zigzagStart = now;
        this.zigzagLastX = null;
        this.zigzagLastY = null;
      }

      if (this.zigzagActive) {
        const p = (now - this.zigzagStart) / this.zigzagDuration;
        if (p >= 1) {
          this.zigzagActive = false;
          this.zigzagCooldownUntil = now + 2200;
          this.zigzagLastX = null;
          this.zigzagLastY = null;
        } else {
          // Smooth Catmull-Rom spline interpolation strictly along Mark's exact drawn blue path!
          const pts = this.zigzagWaypoints;
          const segCount = pts.length - 1;
          const scaled = p * segCount;
          const seg = Math.min(segCount - 1, Math.floor(scaled));
          const t = scaled - seg;

          const p0 = pts[Math.max(0, seg - 1)];
          const p1 = pts[seg];
          const p2 = pts[Math.min(segCount, seg + 1)];
          const p3 = pts[Math.min(segCount, seg + 2)];

          const catmull = (v0, v1, v2, v3, u) => {
            const u2 = u * u;
            const u3 = u2 * u;
            return (
              0.5 *
              (2 * v1 +
                (-v0 + v2) * u +
                (2 * v0 - 5 * v1 + 4 * v2 - v3) * u2 +
                (-v0 + 3 * v1 - 3 * v2 + v3) * u3)
            );
          };

          const nx = catmull(p0[0], p1[0], p2[0], p3[0], t);
          const ny = catmull(p0[1], p1[1], p2[1], p3[1], t);

          const isMob = this.width < 768;
          // Map zigzag path accurately onto the balanced mobile portrait (cap -> glasses -> buff -> chest)
          const xNorm = isMob ? 0.5 + (nx - 0.5) * 1.55 : nx;
          const yNorm = isMob ? 0.24 + ny * 0.68 : ny;
          const x = this.width * xNorm;
          const y = this.height * yNorm;

          const endFade = Math.min(1, p * 7, (1 - p) * 7);
          const dropScale = 1.06 * (0.7 + 0.3 * endFade);

          if (this.zigzagLastX === null) {
            this._spawnBlob(x, y, 0, 2, dropScale);
          } else {
            const dist = Math.hypot(x - this.zigzagLastX, y - this.zigzagLastY);
            if (dist > 7) {
              this._spawnPath(this.zigzagLastX, this.zigzagLastY, x, y, dropScale);
            }
          }
          this.zigzagLastX = x;
          this.zigzagLastY = y;
        }
      }
    }

    for (let i = this.blobs.length - 1; i >= 0; i -= 1) {
      const b = this.blobs[i];
      b.age += dt;
      if (b.age >= b.maxAge) {
        this.blobs.splice(i, 1);
        continue;
      }
      b.x += b.vx;
      b.y += b.vy;
      b.vx *= 0.9;
      b.vy *= 0.9;
    }
  }

  _render(now) {
    const gl = this.gl;
    if (!gl) return;
    if (!this._hasSized || (this.canvas.width === 300 && this.canvas.height === 150)) {
      this.resize();
      if (!this._hasSized) return;
    }

    const dpr = this.dpr;
    this.blobData.fill(0);

    let idx = 0;
    for (let i = 0; i < this.blobs.length && idx < this.maxBlobs; i += 1) {
      const b = this.blobs[i];
      const life = b.age / b.maxAge;
      const strength = Math.pow(1.0 - life, 1.45);
      const off = idx * 4;
      this.blobData[off] = b.x * dpr;
      this.blobData[off + 1] = b.y * dpr;
      this.blobData[off + 2] = b.r * dpr;
      this.blobData[off + 3] = strength;
      idx += 1;
    }

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.uniform2f(this.uRes, this.canvas.width, this.canvas.height);
    gl.uniform1f(this.uIsMobile, this.width < 768 ? 1.0 : 0.0);
    gl.uniform1f(this.uTime, (now - this.startTime) * 0.001);
    gl.uniform1f(this.uScroll, this.scrollProgress);
    gl.uniform4fv(this.uBlobs, this.blobData);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  _loop() {
    let prev = performance.now();
    const tick = (now) => {
      const dt = Math.min(48, now - prev);
      prev = now;
      if (!this.paused && this.width > 0 && this.height > 0) {
        this._update(dt, now);
        this._render(now);
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  destroy() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    if (this._ro) this._ro.disconnect();
  }
}
