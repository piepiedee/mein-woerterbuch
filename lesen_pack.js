/* =========================================================
   LESEN_PACK.JS — 1-in-10,000 WebGL 3D Booster Pack Engine
   3D Curved Foil Pouch | 1:1 Drag-to-Tear | Light Beams & FX
   ========================================================= */
(function () {
  "use strict";

  const TAU = Math.PI * 2;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  function rgba(hex, a) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r},${g},${b},${a})`;
  }

  function rrect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") ctx.roundRect(x, y, w, h, r);
    else ctx.rect(x, y, w, h);
  }

  function makeRng(seed) {
    let s = (seed | 0) ^ 0x57a2c3;
    return () => {
      s = (Math.imul(s, 1664525) + 1013904223) | 0;
      return (s >>> 0) / 4294967296;
    };
  }

  // Pack Themes matched to Mein Wörterbuch decks
  const PACK_STYLES = {
    mix: {
      title: "5-Min-Mix",
      badge: "⚡",
      sky: [["#1b523d", "#133b2c", "#0a2118"], ["#3da87b", "#f3d285", "#2f9bff"]],
      glow: [0.35, 0.95, 0.65],
      rays: ["#ffd970", "#5fe097", "#7ce6bc", "#ffffff"],
      medallion: ["#1e6248", "#0d3325", "#ffd970"],
    },
    A1: {
      title: "Niveau A1",
      badge: "🌱",
      sky: [["#1f3f66", "#142a4a", "#0a1530"], ["#3a8ad6", "#6a5ad6", "#7ad0e6"]],
      glow: [0.32, 0.65, 1.0],
      rays: ["#6cb4ff", "#93c5fd", "#ffe066", "#ffffff"],
      medallion: ["#1a67b8", "#0f2e59", "#ffffff"],
    },
    A2: {
      title: "Niveau A2",
      badge: "🌿",
      sky: [["#146068", "#0c3a42", "#062024"], ["#2fc28a", "#5ad0d0", "#e6c04a"]],
      glow: [0.25, 0.92, 0.78],
      rays: ["#5fe097", "#7ad0e6", "#ffd970", "#ffffff"],
      medallion: ["#1b7a46", "#0b3d22", "#ffe066"],
    },
    B1: {
      title: "Niveau B1",
      badge: "🌸",
      sky: [["#3a2458", "#24163e", "#120b22"], ["#b45ae6", "#f0b43a", "#7a3ac2"]],
      glow: [0.68, 0.42, 1.0],
      rays: ["#c9a3ff", "#ff8fb4", "#ffd970", "#ffffff"],
      medallion: ["#6d4c9c", "#351e59", "#ffd970"],
    },
    STAR: {
      title: "Merkliste",
      badge: "⭐",
      sky: [["#734b12", "#4a2e08", "#261603"], ["#f0a020", "#ffd060", "#ffe9a0"]],
      glow: [1.0, 0.72, 0.2],
      rays: ["#ffd970", "#ff9f0a", "#fff3c4", "#ffffff"],
      medallion: ["#a86c0d", "#543204", "#fff3c4"],
    },
    AGAIN: {
      title: "Noch mal",
      badge: "🔁",
      sky: [["#5c202c", "#38121a", "#1c080c"], ["#e05a6d", "#f09a4a", "#ff8fb4"]],
      glow: [1.0, 0.38, 0.48],
      rays: ["#ff7a85", "#ffb878", "#ffd970", "#ffffff"],
      medallion: ["#c23342", "#5e141c", "#ffe4c4"],
    },
    ALL: {
      title: "Wörterbuch",
      badge: "DE",
      sky: [["#2a2f74", "#1a1c52", "#0e1136"], ["#7b52d6", "#2f7fc0", "#c25aa6"]],
      glow: [0.42, 0.65, 1.0],
      rays: ["#6cb4ff", "#c9a3ff", "#ffd970", "#ffffff"],
      medallion: ["#221933", "#100b1c", "#f3d285"],
    },
  };

  function paintPackLabel(canvas, back, meta) {
    const ctx = canvas.getContext("2d");
    const s = canvas.width / 104;
    const style = PACK_STYLES[meta.themeKey] || PACK_STYLES.ALL;
    const r = makeRng(back ? 11 : 7);

    ctx.setTransform(s, 0, 0, s, 0, 0);
    const [base, neb] = style.sky;
    const g = ctx.createLinearGradient(0, 0, 42, 150);
    g.addColorStop(0, base[0]);
    g.addColorStop(0.55, base[1]);
    g.addColorStop(1, base[2]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 104, 150);

    const blobs = [
      [0.2, 0.22, 0.6, neb[0], 0.46],
      [0.85, 0.72, 0.62, neb[1], 0.4],
      [0.5, 0.45, 0.5, neb[2], 0.32],
    ];
    for (const [bx, by, br, bc, ba] of blobs) {
      const ng = ctx.createRadialGradient(bx * 104, by * 150, 0, bx * 104, by * 150, br * 104);
      ng.addColorStop(0, rgba(bc, ba));
      ng.addColorStop(1, rgba(bc, 0));
      ctx.fillStyle = ng;
      ctx.fillRect(0, 0, 104, 150);
    }

    for (let i = 0; i < 42; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.28 + r() * 0.65})`;
      ctx.beginPath();
      ctx.arc(r() * 104, r() * 150, r() > 0.9 ? 0.55 : 0.25, 0, TAU);
      ctx.fill();
    }

    ctx.fillStyle = "rgba(4,5,24,0.44)";
    ctx.fillRect(0, 0, 104, 13);
    ctx.fillRect(0, 137, 104, 13);
    for (let rx = 0; rx < 104; rx += 2) {
      ctx.fillStyle = rx % 4 === 0 ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.26)";
      ctx.fillRect(rx, 0, 1, 13);
      ctx.fillRect(rx, 137, 1, 13);
    }
    ctx.fillStyle = "rgba(225,232,255,0.75)";
    ctx.fillRect(0, 13, 104, 0.45);
    ctx.fillRect(0, 136.55, 104, 0.45);

    if (back) {
      ctx.strokeStyle = "rgba(255,255,255,0.6)";
      ctx.lineWidth = 0.4;
      ctx.strokeRect(8, 24, 88, 104);
      ctx.fillStyle = "#ffffff";
      ctx.font = "800 7px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Mein Wörterbuch", 52, 78);
      ctx.textAlign = "left";
      return;
    }

    // Center Medallion (or Atmospheric Halo behind 3D WebGL Earth for "ALL" Pack)
    const cx = 52, cy = 64, mRad = 24;
    if (meta.themeKey === "ALL") {
      const halo = ctx.createRadialGradient(cx, cy, mRad * 0.82, cx, cy, mRad * 1.38);
      halo.addColorStop(0, "rgba(120,190,255,0.65)");
      halo.addColorStop(1, "rgba(120,190,255,0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, mRad * 1.38, 0, TAU);
      ctx.fill();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
    } else {
      const [mTop, mBot, mInk] = style.medallion;
      ctx.save();
      ctx.shadowColor = "rgba(0,0,24,0.48)";
      ctx.shadowBlur = 5;
      ctx.shadowOffsetY = 2;
      const mg = ctx.createRadialGradient(cx - 7, cy - 7, 2, cx, cy, mRad);
      mg.addColorStop(0, mTop);
      mg.addColorStop(1, mBot);
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(cx, cy, mRad, 0, TAU);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = "rgba(255,255,255,0.88)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, mRad, 0, TAU);
      ctx.stroke();

      ctx.fillStyle = mInk;
      ctx.font = style.badge === "DE" ? "900 18px Segoe UI, sans-serif" : "18px Segoe UI Emoji, Apple Color Emoji, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(style.badge, cx, cy + 1);
    }

    // Title Pill
    const title = meta.title || style.title;
    ctx.font = "800 8px Segoe UI, sans-serif";
    let tw = ctx.measureText(title).width, fz = 8;
    while (tw > 82 && fz > 5) {
      fz -= 0.4;
      ctx.font = `800 ${fz}px Segoe UI, sans-serif`;
      tw = ctx.measureText(title).width;
    }
    ctx.fillStyle = "rgba(6,6,26,0.58)";
    rrect(ctx, 52 - tw / 2 - 6, 98, tw + 12, 15, 3.2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.fillText(title, 52, 105.6);

    // Card Count Badge
    const cntText = `${meta.count || 0} Karten`;
    ctx.font = "800 6.5px Segoe UI, sans-serif";
    const cw = ctx.measureText(cntText).width + 7;
    ctx.fillStyle = "#ffffff";
    rrect(ctx, 98 - cw, 17, cw, 11, 2.6);
    ctx.fill();
    ctx.fillStyle = "#1a1830";
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(cntText, 101.5 - cw, 24.8);

    // Mini Level / SRS Row
    const chips = [
      ["der", "#1d4590", "#eef6ff"],
      ["die", "#9b1c2c", "#fde9eb"],
      ["das", "#145a32", "#e2f5ea"],
    ];
    let rx = 25;
    ctx.font = "800 3.7px Segoe UI, sans-serif";
    for (const [lbl, bgCol, fgCol] of chips) {
      ctx.fillStyle = bgCol;
      rrect(ctx, rx, 120, 15, 5.5, 1.2);
      ctx.fill();
      ctx.fillStyle = fgCol;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(lbl, rx + 7.5, 122.9);
      rx += 18.5;
    }
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
  }

  // Exact WebGL Shaders from tmf-cards/art.js (Windows 11 ANGLE smoothstep-safe)
  const PACK_VS =
    "attribute vec3 aP;\n" +
    "uniform mat3 uM;\n" +
    "uniform float uTear, uPass, uFly, uAspect, uKappa, uScale, uYShift;\n" +
    "varying vec2 vUV;\n" +
    "varying float vSide, vTheta;\n" +
    "const float HH = 1.4423;\n" +
    "const float V0 = 0.118;\n" +
    "float pillow(vec2 uv) {\n" +
    "  float x = abs(uv.x * 2.0 - 1.0);\n" +
    "  float fu = pow(max(1.0 - x * x * x, 0.0), 0.7);\n" +
    "  float gv = smoothstep(0.085, 0.22, uv.y) * (1.0 - smoothstep(0.78, 0.915, uv.y));\n" +
    "  return 0.17 * fu * gv + 0.004;\n" +
    "}\n" +
    "void main() {\n" +
    "  vec2 uv = aP.xy;\n" +
    "  vec3 p = vec3(uv.x * 2.0 - 1.0, (1.0 - 2.0 * uv.y) * HH, aP.z * pillow(uv));\n" +
    "  float th = 0.0;\n" +
    "  if (uPass > 0.5) {\n" +
    "    float px = uTear * 2.0 - 1.0;\n" +
    "    float yl = (1.0 - 2.0 * V0) * HH;\n" +
    "    float d = max(0.0, px - p.x);\n" +
    "    float k = max(uKappa, 0.001);\n" +
    "    float h = p.y - yl;\n" +
    "    th = k * d;\n" +
    "    if (d > 0.0) {\n" +
    "      p.xy = vec2(px, yl) + vec2(-sin(th) / k, (1.0 - cos(th)) / k) + h * vec2(sin(th), cos(th));\n" +
    "      p.z += d * 0.24;\n" +
    "    }\n" +
    "    p.xy += uFly * vec2(1.4, 2.3);\n" +
    "    p.z += uFly * 0.9;\n" +
    "  }\n" +
    "  vTheta = th;\n" +
    "  vUV = uv;\n" +
    "  vSide = aP.z;\n" +
    "  vec3 q = uM * (p * uScale);\n" +
    "  q.y -= uYShift;\n" +
    "  float w = 9.0 - q.z;\n" +
    "  gl_Position = vec4(q.x * 5.25 / uAspect, q.y * 5.25, -q.z * 0.3, w);\n" +
    "}";

  const EARTH_LAND = [
    [[-168,66],[-156,71],[-140,70],[-125,70],[-110,68],[-95,72],[-82,73],[-78,68],[-64,60],[-55,52],[-66,45],[-70,42],[-75,36],[-81,31],[-80,25],[-84,30],[-90,29],[-97,26],[-97,20],[-91,18],[-87,21],[-87,15],[-83,10],[-78,8],[-86,11],[-92,14],[-97,16],[-105,20],[-110,24],[-117,33],[-123,38],[-124,46],[-130,55],[-140,60],[-152,59],[-162,55]],
    [[-55,60],[-44,60],[-22,70],[-20,78],[-35,83],[-58,82],[-70,77],[-55,70]],
    [[-78,8],[-72,12],[-62,10],[-52,5],[-50,0],[-35,-6],[-38,-14],[-41,-22],[-48,-27],[-54,-34],[-58,-38],[-65,-42],[-68,-52],[-72,-53],[-75,-46],[-72,-36],[-71,-20],[-76,-14],[-81,-5],[-80,1]],
    [[-17,21],[-10,30],[-6,35],[10,37],[20,32],[32,31],[35,28],[38,18],[43,12],[51,12],[48,4],[40,-3],[40,-15],[35,-22],[32,-28],[27,-34],[19,-35],[15,-28],[12,-17],[13,-8],[9,0],[9,4],[-4,5],[-10,5],[-16,12]],
    [[-9,37],[-9,43],[-1,44],[-4,48],[2,51],[8,54],[12,56],[5,60],[8,63],[15,69],[28,71],[40,67],[60,69],[70,73],[90,76],[105,78],[115,74],[140,73],[160,70],[180,69],[180,65],[162,58],[156,51],[142,54],[140,48],[132,43],[128,36],[122,31],[121,25],[115,22],[108,21],[109,12],[105,9],[99,8],[103,2],[98,10],[97,17],[92,22],[87,21],[80,15],[78,8],[73,16],[72,21],[66,25],[57,25],[52,28],[48,30],[59,22],[52,17],[45,13],[39,22],[35,28],[36,36],[27,37],[23,36],[19,42],[14,45],[12,42],[8,44],[3,43],[0,39],[-5,36]],
    [[114,-22],[122,-17],[130,-12],[136,-12],[142,-11],[146,-19],[153,-26],[151,-34],[146,-39],[140,-38],[135,-35],[129,-32],[123,-34],[115,-34]],
    [[130,32],[135,34],[140,36],[142,40],[145,44],[140,40],[133,34]],
    [[44,-16],[50,-15],[47,-25],[44,-23]],
  ];

  let earthCanvas = null;
  function paintEarth() {
    if (earthCanvas) return earthCanvas;
    const c = document.createElement("canvas");
    c.width = 512; c.height = 256;
    const ctx = c.getContext("2d");
    const X = (lon) => ((lon + 180) / 360) * 512;
    const Y = (lat) => ((90 - lat) / 180) * 256;
    const rng = makeRng(4543);
    let g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, "#0c3f8f"); g.addColorStop(0.3, "#0f58b8"); g.addColorStop(0.5, "#1668c9");
    g.addColorStop(0.7, "#0f58b8"); g.addColorStop(1, "#0c3f8f");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);

    const land = () => {
      ctx.beginPath();
      for (const poly of EARTH_LAND) {
        for (let i = 0; i < poly.length; i++) {
          if (i === 0) ctx.moveTo(X(poly[i][0]), Y(poly[i][1]));
          else ctx.lineTo(X(poly[i][0]), Y(poly[i][1]));
        }
        ctx.closePath();
      }
      ctx.rect(0, Y(-72), 512, 30);
    };
    ctx.save(); ctx.shadowColor = "#4fb3f0"; ctx.shadowBlur = 5; ctx.fillStyle = "#2f8fd8"; land(); ctx.fill(); ctx.restore();
    ctx.save(); land(); ctx.clip();
    g = ctx.createLinearGradient(0, 0, 0, 256);
    for (const [lat, col] of [[90,"#f4f8fb"],[74,"#e3ecec"],[64,"#4a8848"],[45,"#5f9650"],[30,"#c8b474"],[15,"#4f9648"],[0,"#2a7a3c"],[-15,"#4f9648"],[-28,"#c5ad72"],[-45,"#5c9450"],[-68,"#e9f0f2"],[-90,"#ffffff"]]) {
      g.addColorStop((90 - lat) / 180, col);
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = rng() < 0.5 ? "rgba(20,60,25,0.16)" : "rgba(240,230,170,0.14)";
      ctx.beginPath(); ctx.ellipse(rng() * 512, rng() * 256, 1 + rng() * 3, 1 + rng() * 2, rng() * 3, 0, TAU); ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = "#f6fafc"; ctx.fillRect(0, 0, 512, Y(82));
    for (let i = 0; i < 85; i++) {
      const lat = (rng() * 2 - 1) * 72;
      ctx.fillStyle = `rgba(255,255,255,${0.18 + rng() * 0.36})`;
      ctx.beginPath(); ctx.ellipse(rng() * 512, Y(lat), 8 + rng() * 24, 1.5 + rng() * 3.5, (rng() - 0.5) * 0.5, 0, TAU); ctx.fill();
    }
    return (earthCanvas = c);
  }

  const PACK_FS =
    "#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n" +
    "uniform sampler2D uTex, uTexB, uTexE;\n" +
    "uniform mat3 uM;\n" +
    "uniform float uTear, uPass, uTime, uAlpha, uSpin;\n" +
    "uniform vec3 uGlow;\n" +
    "varying vec2 vUV;\n" +
    "varying float vSide, vTheta;\n" +
    "const float HH = 1.4423;\n" +
    "const float V0 = 0.118;\n" +
    "float tri(float x) { return abs(fract(x) - 0.5) * 2.0; }\n" +
    "vec2 globe(vec2 uv) { return (vec2(uv.x * 2.0 - 1.0, (1.0 - 2.0 * uv.y) * HH) - vec2(0.0, 0.2)) / 0.46; }\n" +
    "float pillow(vec2 uv) {\n" +
    "  float x = abs(uv.x * 2.0 - 1.0);\n" +
    "  float fu = pow(max(1.0 - x * x * x, 0.0), 0.7);\n" +
    "  float gv = smoothstep(0.085, 0.22, uv.y) * (1.0 - smoothstep(0.78, 0.915, uv.y));\n" +
    "  return 0.17 * fu * gv + 0.004;\n" +
    "}\n" +
    "float height(vec2 uv, float side) {\n" +
    "  float h = pillow(uv);\n" +
    "  float inMid = smoothstep(0.085, 0.105, uv.y) * (1.0 - smoothstep(0.895, 0.915, uv.y));\n" +
    "  float seal = 1.0 - inMid;\n" +
    "  h += seal * 0.0095 * sin(uv.x * 265.0);\n" +
    "  float dS = min(abs(uv.y - 0.095), abs(uv.y - 0.905));\n" +
    "  h += inMid * 0.0026 * sin(uv.x * 58.0 + sin(uv.y * 9.0) * 1.6) * exp(-dS * 11.0);\n" +
    "  h += 0.0035 * sin(uv.x * 7.0 + uv.y * 5.0 + sin(uv.y * 11.0) * 2.0);\n" +
    "  if (side > 0.0 && uSpin > -500.0) { vec2 g = globe(uv); float r2 = dot(g, g); if (r2 < 1.0) h += 0.21 * sqrt(1.0 - r2); }\n" +
    "  return h;\n" +
    "}\n" +
    "void main() {\n" +
    "  vec2 uv = vUV;\n" +
    "  float zz = 0.013 * tri(uv.x * 28.0);\n" +
    "  if (uv.y < zz || uv.y > 1.0 - zz) discard;\n" +
    "  float jag = V0 + 0.008 * (tri(uv.x * 23.7) - 0.5) + 0.005 * (tri(uv.x * 61.3 + 0.3) - 0.5);\n" +
    "  bool strip = uv.y < jag;\n" +
    "  if (uPass < 0.5) { if (strip && uv.x < uTear) discard; }\n" +
    "  else { if (!strip || uv.x > uTear) discard; }\n" +
    "  float e = 0.002;\n" +
    "  float hx = (height(uv + vec2(e, 0.0), vSide) - height(uv - vec2(e, 0.0), vSide)) / (4.0 * e);\n" +
    "  float hy = -(height(uv + vec2(0.0, e), vSide) - height(uv - vec2(0.0, e), vSide)) / (4.0 * e * HH);\n" +
    "  vec3 N = normalize(vec3(-hx, -hy, 1.0));\n" +
    "  if (uPass > 0.5) { float c = cos(vTheta), s = sin(vTheta); N.xy = vec2(N.x * c + N.y * s, -N.x * s + N.y * c); }\n" +
    "  if (vSide < 0.0) N = -N;\n" +
    "  vec3 Nw = normalize(uM * N);\n" +
    "  bool inner = Nw.z < 0.0;\n" +
    "  if (inner) Nw = -Nw;\n" +
    "  vec3 alb = vSide > 0.0 ? texture2D(uTex, uv).rgb : texture2D(uTexB, vec2(1.0 - uv.x, uv.y)).rgb;\n" +
    "  vec3 L1 = normalize(vec3(-0.52, 0.72, 0.82));\n" +
    "  vec3 L2 = normalize(vec3(0.75, 0.15, 0.5));\n" +
    "  vec3 V = vec3(0.0, 0.0, 1.0);\n" +
    "  float diff = 0.48 + 0.52 * max(dot(Nw, L1), 0.0) + 0.12 * max(dot(Nw, L2), 0.0);\n" +
    "  float sp = pow(max(dot(Nw, normalize(L1 + V)), 0.0), 62.0) * 1.15 + pow(max(dot(Nw, normalize(L2 + V)), 0.0), 20.0) * 0.24;\n" +
    "  vec3 R = reflect(-V, Nw);\n" +
    "  float env = pow(0.5 + 0.5 * sin(R.y * 7.0 + R.x * 3.5 + 1.2), 7.0) * 0.28;\n" +
    "  float fres = pow(1.0 - Nw.z, 3.0);\n" +
    "  vec3 col = alb * diff + (sp + env) * vec3(1.0, 0.97, 0.92) + fres * vec3(0.62, 0.68, 1.0) * 0.36;\n" +
    "  if (vSide > 0.0 && uSpin > -500.0) {\n" +
    "    vec2 g = globe(uv); float r = length(g);\n" +
    "    if (r < 1.0) {\n" +
    "      vec3 n = vec3(g, sqrt(1.0 - r * r));\n" +
    "      vec3 t = vec3(n.x * 0.917 - n.y * 0.399, n.x * 0.399 + n.y * 0.917, n.z);\n" +
    "      float a = uSpin < -9.0 ? uTime * 0.22 + 1.9 : uSpin + 0.32 * sin(uTime * 0.35);\n" +
    "      vec3 q = vec3(t.x * cos(a) + t.z * sin(a), t.y, -t.x * sin(a) + t.z * cos(a));\n" +
    "      vec3 tex = texture2D(uTexE, vec2(atan(q.x, q.z) / 6.2832 + 0.5, 0.5 - asin(clamp(q.y, -1.0, 1.0)) / 3.1416)).rgb;\n" +
    "      vec3 Ns = normalize(uM * n); if (Ns.z < 0.0) Ns = -Ns;\n" +
    "      float day = smoothstep(-0.3, 0.55, dot(Ns, L1));\n" +
    "      float sea = step(tex.r * 1.45, tex.b) * step(tex.g, tex.b);\n" +
    "      vec3 ec = tex * (0.26 + 0.9 * day) + sea * pow(max(dot(Ns, normalize(L1 + V)), 0.0), 34.0) * 0.7 + pow(max(dot(Ns, normalize(L1 + V)), 0.0), 120.0) * 0.5;\n" +
    "      ec = mix(ec, vec3(0.5, 0.76, 1.0), pow(1.0 - Ns.z, 2.3) * 0.8);\n" +
    "      col = mix(col, ec, 1.0 - smoothstep(0.965, 1.0, r));\n" +
    "    }\n" +
    "  }\n" +
    "  if (inner) {\n" +
    "    float rib = 0.82 + 0.18 * sin(uv.x * 265.0);\n" +
    "    col = vec3(0.76, 0.72, 0.68) * rib * (0.35 + 0.5 * diff) + uGlow * 0.55 + sp * 0.35;\n" +
    "  }\n" +
    "  float edge = (1.0 - smoothstep(0.0, 0.006, abs(uv.y - jag))) * step(uv.x, uTear + 0.004);\n" +
    "  col = mix(col, vec3(0.98, 0.96, 1.0), edge * 0.9);\n" +
    "  gl_FragColor = vec4(col * uAlpha, uAlpha);\n" +
    "}";

  // Synthesized Foil-Tear & Burst SFX using WB's shared AudioContext
  let noiseBuf = null;
  let noiseBufCtx = null;
  let tearNodes = null;

  function getAudioCtx() {
    if (!window.WB || !window.WB.state.sfx) return null;
    const ctx = window.WB.ensureSfxContext(true);
    if (!ctx) return null;
    if (ctx.state !== "running") ctx.resume().catch(() => {});
    if (!noiseBuf || noiseBufCtx !== ctx) {
      const n = ctx.sampleRate * 2;
      noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate);
      noiseBufCtx = ctx;
      const nd = noiseBuf.getChannelData(0);
      for (let i = 0; i < n; i++) nd[i] = Math.random() * 2 - 1;
    }
    return ctx;
  }

  function sfxHiss(ctx, t, dur, vol, f0, f1, q = 1.1) {
    const src = ctx.createBufferSource();
    const flt = ctx.createBiquadFilter();
    const g = ctx.createGain();
    src.buffer = noiseBuf;
    flt.type = "bandpass";
    flt.Q.value = q;
    flt.frequency.setValueAtTime(f0, t);
    flt.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(ctx.destination);
    src.start(t, Math.random() * 1.2, dur + 0.05);
  }

  function tearAudioStart() {
    const ctx = getAudioCtx();
    if (!ctx || tearNodes) return;
    try {
      const src = ctx.createBufferSource();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      src.buffer = noiseBuf;
      src.loop = true;
      flt.type = "bandpass";
      flt.frequency.value = 1800;
      flt.Q.value = 1.2;
      g.gain.value = 0;
      src.connect(flt);
      flt.connect(g);
      g.connect(ctx.destination);
      src.start();
      tearNodes = { ctx, src, flt, g };
    } catch (_) {}
  }

  function tearAudioDrive(speed, prog) {
    if (!tearNodes) return;
    try {
      const { ctx, flt, g } = tearNodes;
      const t = ctx.currentTime;
      g.gain.cancelScheduledValues(t);
      g.gain.setTargetAtTime(Math.min(0.24, speed * 6.5), t, 0.015);
      g.gain.setTargetAtTime(0, t + 0.07, 0.05);
      flt.frequency.setTargetAtTime(1500 + prog * 2600, t, 0.03);
      if (speed > 0.004 && Math.random() < 0.5) {
        sfxHiss(ctx, t, 0.03, 0.055 + Math.random() * 0.06, 2600 + Math.random() * 3400, 3200, 3);
      }
    } catch (_) {}
  }

  function tearAudioStop() {
    if (!tearNodes) return;
    const { ctx, src, g } = tearNodes;
    tearNodes = null;
    try {
      g.gain.cancelScheduledValues(ctx.currentTime);
      g.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
      src.stop(ctx.currentTime + 0.25);
    } catch (_) {}
  }

  function playAutoTearSfx() {
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
      const t = ctx.currentTime + 0.01;
      sfxHiss(ctx, t, 0.65, 0.16, 1100, 3600, 1.1);
      for (let i = 0; i < 16; i++) {
        sfxHiss(ctx, t + Math.pow(i / 16, 0.85) * 0.62, 0.035, 0.07 + Math.random() * 0.07, 2400 + Math.random() * 3800, 3000, 3);
      }
    } catch (_) {}
  }

  function playBurstSfx() {
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
      const t = ctx.currentTime + 0.01;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(135, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.48);
      g.gain.setValueAtTime(0.001, t);
      g.gain.exponentialRampToValueAtTime(0.32, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.52);

      [587.33, 739.99, 880, 1174.66].forEach((freq, i) => {
        const bOsc = ctx.createOscillator();
        const bG = ctx.createGain();
        bOsc.type = "sine";
        bOsc.frequency.value = freq;
        bG.gain.setValueAtTime(0.0001, t + i * 0.045);
        bG.gain.exponentialRampToValueAtTime(0.055, t + i * 0.045 + 0.008);
        bG.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.045 + 0.65);
        bOsc.connect(bG);
        bG.connect(ctx.destination);
        bOsc.start(t + i * 0.045);
        bOsc.stop(t + i * 0.045 + 0.7);
      });
    } catch (_) {}
  }

  // Runtime State
  let els = null;
  let onOpenedCb = null;
  let currentMeta = { themeKey: "ALL", title: "Wörterbuch", count: 0 };

  const glState = {
    ok: false, gl: null, u: {}, count: 0, tex: [],
    face: 0, spin: 0.55, flyStart: 0, progress: 0,
    grip: false, opening: false, last: 0, raf: 0,
    glow: [0.42, 0.65, 1.0],
    rayColors: ["#6cb4ff", "#c9a3ff", "#ffd970", "#ffffff"],
  };

  let grip = null;
  let tearFrame = 0;
  let motes = [];
  let moteLast = 0;
  let moteBurst = 0;

  let particles = [];
  let rings = [];
  let fxRunning = false;
  let fxLast = 0;
  let fxRaf = 0;
  let fxDpr = 1;

  function queryEls() {
    if (els) return els;
    const stageEl = document.getElementById("lesenPackStage");
    if (!stageEl) return null;
    els = {
      stage: stageEl,
      ribbons: document.getElementById("lesenRibbons"),
      packWrap: document.getElementById("lesenPackWrap"),
      pack3d: document.getElementById("lesenPack3d"),
      pouch: document.getElementById("lesenPouch"),
      pileCount: document.getElementById("lesenPileCount"),
      skipBtn: document.getElementById("lesenPackSkipBtn"),
      dim: document.getElementById("lesenDim"),
      flash: document.getElementById("lesenFlash"),
      fx: document.getElementById("lesenFx"),
    };
    return els;
  }

  function paintLabelSquare(square, back, meta) {
    const label = document.createElement("canvas");
    label.width = Math.round(square.width * 0.8125);
    label.height = Math.round(square.width * 1.171875);
    paintPackLabel(label, back, meta);
    square.getContext("2d").drawImage(label, 0, 0, square.width, square.height);
  }

  function updatePackTextures(meta) {
    if (!glState.ok) {
      if (els && els.packWrap) {
        let fb = els.packWrap.querySelector(".pack-fallback");
        if (!fb) {
          fb = document.createElement("img");
          fb.className = "pack-fallback";
          fb.alt = "";
          els.pack3d.insertAdjacentElement("afterend", fb);
          els.pack3d.style.visibility = "hidden";
        }
        const c = document.createElement("canvas");
        c.width = 208; c.height = 300;
        paintPackLabel(c, false, meta);
        fb.src = c.toDataURL();
      }
      return;
    }
    const gl = glState.gl;
    for (let i = 0; i < 2; i++) {
      const c = document.createElement("canvas");
      c.width = c.height = 512;
      paintLabelSquare(c, i === 1, meta);
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, glState.tex[i]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
  }

  function initWebGL() {
    if (glState.ok || !els || !els.pack3d) return glState.ok;
    try {
      const gl = els.pack3d.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true });
      if (!gl) return false;
      const compile = (type, src) => {
        const sh = gl.createShader(type);
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
        return sh;
      };
      const prog = gl.createProgram();
      gl.attachShader(prog, compile(gl.VERTEX_SHADER, PACK_VS));
      gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, PACK_FS));
      gl.bindAttribLocation(prog, 0, "aP");
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      gl.useProgram(prog);

      const NU = 44, NV = 72, verts = [];
      for (const side of [1, -1]) {
        for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
          const u0 = i / NU, u1 = (i + 1) / NU, v0 = j / NV, v1 = (j + 1) / NV;
          verts.push(u0, v0, side, u1, v0, side, u1, v1, side, u0, v0, side, u1, v1, side, u0, v1, side);
        }
      }
      glState.count = verts.length / 3;
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

      for (const n of ["uM", "uTear", "uPass", "uFly", "uAspect", "uKappa", "uScale", "uYShift", "uTime", "uAlpha", "uGlow", "uTex", "uTexB", "uTexE", "uSpin"]) {
        glState.u[n] = gl.getUniformLocation(prog, n);
      }
      glState.tex = [gl.createTexture(), gl.createTexture(), gl.createTexture()];
      gl.uniform1i(glState.u.uTex, 0);
      gl.uniform1i(glState.u.uTexB, 1);
      gl.uniform1i(glState.u.uTexE, 2);

      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, glState.tex[2]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paintEarth());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(0, 0, 0, 0);

      glState.gl = gl;
      glState.ok = true;
      return true;
    } catch (_) {
      glState.ok = false;
      return false;
    }
  }

  function drawPack3d(now) {
    const gl = glState.gl, u = glState.u, c = els.pack3d;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr);
    if (w && h && (c.width !== w || c.height !== h)) { c.width = w; c.height = h; }
    if (!c.width || !c.height) return;

    const eco = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = now / 1000;
    const dt = Math.min(0.05, Math.max(0, (now - glState.last) / 1000));
    glState.last = now;

    const target = glState.grip || glState.progress > 0 || glState.opening ? 1 : 0;
    glState.face += (target - glState.face) * (eco ? 1 : 1 - Math.exp(-dt * 11));
    glState.spin *= eco ? 0 : Math.exp(-dt * 3.4);
    if (Math.abs(glState.spin) < 0.001) glState.spin = 0;

    const loose = 1 - glState.face;
    const yaw = (eco ? 0 : 0.44 * Math.sin(t * 0.85)) * loose - 6.2 * glState.spin * Math.abs(glState.spin);
    const pitch = (eco ? 0 : 0.09 * Math.sin(t * 0.6 + 1) - 0.05) * loose;
    const roll = -0.07 * loose;

    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cx = Math.cos(pitch), sx = Math.sin(pitch);
    const cz = Math.cos(roll), sz = Math.sin(roll);
    const m = [
      cy * cz + sy * sx * sz, cx * sz, -sy * cz + cy * sx * sz,
      -cy * sz + sy * sx * cz, cx * cz, sy * sz + cy * sx * cz,
      sy * cx, -sx, cy * cx,
    ];

    const fly = glState.flyStart ? Math.min(1, Math.pow((now - glState.flyStart) / 430, 1.4)) : 0;
    gl.viewport(0, 0, c.width, c.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix3fv(u.uM, false, m);
    gl.uniform1f(u.uAspect, c.width / c.height);
    gl.uniform1f(u.uTear, glState.progress);
    gl.uniform1f(u.uKappa, 0.55 + 1.25 * glState.progress);
    gl.uniform1f(u.uScale, 1 - 0.4 * Math.abs(glState.spin));
    gl.uniform1f(u.uYShift, 0.16);
    gl.uniform1f(u.uTime, t);
    gl.uniform1f(u.uSpin, currentMeta.themeKey === "ALL" ? -99.0 : -2000.0);

    const shine = Math.min(1, glState.progress * 3);
    gl.uniform3f(u.uGlow, glState.glow[0] * shine, glState.glow[1] * shine, glState.glow[2] * shine);
    gl.uniform1f(u.uPass, 0);
    gl.uniform1f(u.uFly, 0);
    gl.uniform1f(u.uAlpha, 1);
    gl.drawArrays(gl.TRIANGLES, 0, glState.count);

    if (glState.progress > 0 && fly < 1) {
      gl.uniform1f(u.uPass, 1);
      gl.uniform1f(u.uFly, fly);
      gl.uniform1f(u.uAlpha, 1 - fly);
      gl.drawArrays(gl.TRIANGLES, 0, glState.count);
    }
  }

  function drawMouthLight(now) {
    const c = els.ribbons, pouch = els.pouch;
    if (!c || !pouch) return;
    const ctx = c.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr);
    if (w && h && (c.width !== w || c.height !== h)) { c.width = w; c.height = h; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, c.clientWidth, c.clientHeight);

    const dt = Math.min(0.05, Math.max(0, (now - moteLast) / 1000));
    moteLast = now;
    if (glState.progress <= 0 && motes.length === 0) return;

    const box = c.getBoundingClientRect(), pr = pouch.getBoundingClientRect();
    if (!pr.width) return;
    const colors = glState.rayColors;
    const burst = glState.flyStart ? Math.min(1, (now - glState.flyStart) / 420) : 0;
    const eb = 1 - Math.pow(1 - burst, 3);
    const x0 = pr.x - box.x + pr.width * 0.04;
    const x1 = pr.x - box.x + pr.width * Math.max(0.1, glState.progress * 0.97);
    const y = pr.y - box.y + pr.height * 0.125;

    if (glState.progress > 0) {
      const shine = Math.min(1, glState.progress * 3) * (1 - burst * 0.45);
      const rays = 14, span = Math.max(14, x1 - x0);
      for (let i = 0; i < rays; i++) {
        const f = (i + 0.5) / rays, bx = x0 + span * f, color = colors[i % colors.length];
        const angle = -Math.PI / 2 + (f - 0.5) * (0.62 + eb * 1.45) + Math.sin(now * 0.0016 + i * 2.1) * 0.08;
        const length = pr.height * (0.68 + 0.95 * glState.progress) * (1 + 0.25 * Math.sin(now * 0.0034 + i * 1.7)) + eb * 440;
        const dx = Math.cos(angle), dy = Math.sin(angle);
        const near = (span / rays) * 0.68, far = near + length * (0.095 + eb * 0.065);
        const g = ctx.createLinearGradient(bx, y, bx + dx * length, y + dy * length);
        g.addColorStop(0, rgba(color, 0.78 * shine));
        g.addColorStop(0.4, rgba(color, 0.36 * shine));
        g.addColorStop(1, rgba(color, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(bx + dy * near, y - dx * near);
        ctx.lineTo(bx + dx * length + dy * far, y + dy * length - dx * far);
        ctx.lineTo(bx + dx * length - dy * far, y + dy * length + dx * far);
        ctx.lineTo(bx - dy * near, y + dx * near);
        ctx.closePath();
        ctx.fill();
      }
      let spawn = dt * (42 + 115 * glState.progress);
      if (glState.flyStart && moteBurst !== glState.flyStart) {
        moteBurst = glState.flyStart;
        spawn += 85;
      }
      for (let n = Math.floor(spawn) + (Math.random() < spawn % 1 ? 1 : 0); n > 0; n--) {
        const fast = Boolean(glState.flyStart);
        const a = -Math.PI / 2 + (Math.random() - 0.5) * (fast ? 2.1 : 1.05);
        const v = (fast ? 280 : 120) + Math.random() * (fast ? 560 : 240);
        motes.push({
          x: x0 + Math.random() * span, y,
          vx: Math.cos(a) * v, vy: Math.sin(a) * v,
          age: 0, life: 0.65 + Math.random() * 1.05,
          size: 1.3 + Math.random() * 3.4,
          color: colors[Math.floor(Math.random() * colors.length)],
          star: Math.random() < 0.32,
        });
      }
    }

    motes = motes.filter((m) => (m.age += dt) < m.life);
    if (motes.length > 140) motes.splice(0, motes.length - 140);
    for (const m of motes) {
      m.vx *= Math.exp(-1.6 * dt);
      m.vy = m.vy * Math.exp(-1.6 * dt) + 60 * dt;
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      const t = m.age / m.life;
      const alpha = t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85;
      const rad = m.size * (1.2 - 0.5 * t);
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.fillStyle = m.color;
      ctx.beginPath();
      if (m.star) {
        const k = rad * 2.2;
        ctx.moveTo(m.x, m.y - k); ctx.quadraticCurveTo(m.x, m.y, m.x + k, m.y);
        ctx.quadraticCurveTo(m.x, m.y, m.x, m.y + k); ctx.quadraticCurveTo(m.x, m.y, m.x - k, m.y);
        ctx.quadraticCurveTo(m.x, m.y, m.x, m.y - k);
      } else ctx.arc(m.x, m.y, rad, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function packFrame(now) {
    glState.raf = 0;
    if (!els || els.stage.classList.contains("hidden") || document.hidden) return;
    if (glState.ok) drawPack3d(now);
    drawMouthLight(now);
    glState.raf = requestAnimationFrame(packFrame);
  }

  function wakePack() {
    if (!glState.raf && els && !els.stage.classList.contains("hidden")) {
      glState.last = performance.now();
      moteLast = glState.last;
      glState.raf = requestAnimationFrame(packFrame);
    }
  }

  // Full-Screen Burst Particle Engine (#lesenFx)
  function sizeFx() {
    if (!els || !els.fx) return;
    fxDpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(window.innerWidth * fxDpr));
    const h = Math.max(1, Math.round(window.innerHeight * fxDpr));
    if (els.fx.width !== w || els.fx.height !== h) { els.fx.width = w; els.fx.height = h; }
  }

  function startFx() {
    if (!els || !els.fx || fxRunning) return;
    fxRunning = true;
    fxLast = performance.now();
    sizeFx();
    els.fx.hidden = false;
    fxRaf = requestAnimationFrame(fxLoop);
  }

  function emit(x, y, count, opts = {}) {
    if (document.hidden) return;
    const colors = opts.colors || ["#ffffff"];
    const angle = typeof opts.angle === "number" ? opts.angle : -Math.PI / 2;
    const spread = typeof opts.spread === "number" ? opts.spread : Math.PI;
    const speed = opts.speed || [80, 360], life = opts.life || [0.5, 1.1], size = opts.size || [1.5, 3.6];
    const gravity = typeof opts.gravity === "number" ? opts.gravity : 380;
    for (let i = 0; i < count; i++) {
      const a = angle + (Math.random() - 0.5) * spread;
      const v = speed[0] + Math.random() * (speed[1] - speed[0]);
      particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        age: -Math.random() * 0.06, life: life[0] + Math.random() * (life[1] - life[0]),
        size: size[0] + Math.random() * (size[1] - size[0]),
        gravity, drag: 2, color: colors[Math.floor(Math.random() * colors.length)],
        star: Math.random() < 0.28,
      });
    }
    if (particles.length > 320) particles.splice(0, particles.length - 320);
    startFx();
  }

  function ring(x, y, color, radius, span, delay) {
    rings.push({ x, y, color, radius, span, age: -(delay || 0) });
    startFx();
  }

  function fxLoop(now) {
    fxRaf = 0;
    if (!els || !els.fx) { fxRunning = false; return; }
    const ctx = els.fx.getContext("2d");
    const dt = Math.min(0.05, Math.max(0, (now - fxLast) / 1000));
    fxLast = now;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, els.fx.width, els.fx.height);
    ctx.setTransform(fxDpr, 0, 0, fxDpr, 0, 0);

    rings = rings.filter((r) => (r.age += dt) < r.span);
    for (const r of rings) {
      if (r.age < 0) continue;
      const p = r.age / r.span, e = 1 - Math.pow(1 - p, 4);
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = Math.pow(1 - p, 1.5) * 0.55;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius * e, 0, TAU);
      ctx.stroke();
    }

    particles = particles.filter((p) => (p.age += dt) < p.life);
    for (const p of particles) {
      if (p.age < 0) continue;
      const damp = Math.exp(-p.drag * dt);
      p.vx *= damp;
      p.vy = p.vy * damp + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const t2 = p.age / p.life;
      const fade = t2 < 0.15 ? t2 / 0.15 : Math.pow(1 - t2, 1.3);
      const rad = p.size * (1.15 - 0.45 * t2);
      ctx.globalAlpha = Math.min(1, fade);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      if (p.star) {
        const k = rad * 2.2;
        ctx.moveTo(p.x, p.y - k); ctx.quadraticCurveTo(p.x, p.y, p.x + k, p.y);
        ctx.quadraticCurveTo(p.x, p.y, p.x, p.y + k); ctx.quadraticCurveTo(p.x, p.y, p.x - k, p.y);
        ctx.quadraticCurveTo(p.x, p.y, p.x, p.y - k);
      } else ctx.arc(p.x, p.y, rad, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (particles.length || rings.length) fxRaf = requestAnimationFrame(fxLoop);
    else { fxRunning = false; els.fx.hidden = true; }
  }

  // 1:1 Drag-to-Tear & Auto-Rip Interaction
  function setTear(val) {
    glState.progress = clamp(val, 0, 1);
    if (els && els.packWrap) els.packWrap.classList.toggle("torn", glState.progress > 0);
    wakePack();
  }

  function tearPoint() {
    const r = els.pouch.getBoundingClientRect();
    return [r.left + r.width * glState.progress, r.top + r.height * 0.12];
  }

  function cancelTearFrame() {
    if (tearFrame) cancelAnimationFrame(tearFrame);
    tearFrame = 0;
  }

  function springBack() {
    cancelTearFrame();
    if (glState.progress === 0) { setTear(0); return; }
    const start = performance.now(), dist = glState.progress, freq = 16;
    function tick(now) {
      const time = Math.max(0, (now - start) / 1000);
      const left = dist * (1 + freq * time) * Math.exp(-freq * time);
      if (left < 0.002 || time > 0.55) { tearFrame = 0; setTear(0); return; }
      setTear(left);
      tearFrame = requestAnimationFrame(tick);
    }
    tearFrame = requestAnimationFrame(tick);
  }

  function clearGrip() {
    if (!grip) return;
    const id = grip.id;
    grip = null;
    tearAudioStop();
    if (els && els.packWrap) els.packWrap.classList.remove("gripped");
    glState.grip = false;
    try { if (els.pouch.hasPointerCapture(id)) els.pouch.releasePointerCapture(id); } catch (_) {}
  }

  function finishPack() {
    if (glState.opening) return;
    glState.opening = true;

    const r = els.pouch.getBoundingClientRect();
    const bx = r.left + r.width * 0.5, by = r.top + r.height * 0.13;
    if (els.dim) els.dim.style.opacity = "0.42";
    if (els.flash) {
      els.flash.className = "lesen-flash";
      void els.flash.offsetWidth;
      els.flash.classList.add("go");
    }
    ring(bx, by, glState.rayColors[0], 300, 1.3, 0);
    ring(bx, by, glState.rayColors[1], 280, 1.3, 0.18);
    emit(bx, by, 52, { colors: glState.rayColors, spread: 2.2, speed: [90, 400], life: [0.7, 1.5], size: [1.3, 3.4], gravity: -30 });
    playBurstSfx();
    if (window.WB) window.WB.haptic([18, 35, 18]);

    glState.flyStart = performance.now();
    wakePack();

    setTimeout(() => {
      const cb = onOpenedCb;
      hide();
      if (typeof cb === "function") cb();
    }, 440);
  }

  function animateAutoTear() {
    if (glState.opening) return;
    playAutoTearSfx();
    glState.opening = true;
    const from = glState.progress, started = performance.now();
    const duration = 680 * (1 - from);
    let sparkAt = 0;

    function step(now) {
      const lin = duration > 0 ? clamp((now - started) / duration, 0, 1) : 1;
      const ease = lin < 0.5 ? 2 * lin * lin : 1 - Math.pow(-2 * lin + 2, 2) / 2;
      setTear(from + (1 - from) * ease);
      if (now - sparkAt > 28) {
        sparkAt = now;
        const [tx, ty] = tearPoint();
        emit(tx, ty, 2, { colors: glState.rayColors, angle: -Math.PI / 2.4, spread: 1.9, speed: [50, 230], life: [0.3, 0.7], size: [0.8, 2.0] });
      }
      if (lin < 1) { tearFrame = requestAnimationFrame(step); return; }
      tearFrame = 0;
      glState.opening = false;
      finishPack();
    }
    tearFrame = requestAnimationFrame(step);
  }

  let boundEvents = false;
  function bindEvents() {
    if (boundEvents || !els || !els.pouch) return;
    boundEvents = true;

    els.pouch.addEventListener("pointerdown", (e) => {
      if (glState.opening || grip || e.button !== 0) return;
      cancelTearFrame();
      const rect = els.pouch.getBoundingClientRect();
      const relX = clamp((e.clientX - rect.left) / Math.max(1, rect.width), 0, 1);
      const relY = clamp((e.clientY - rect.top) / Math.max(1, rect.height), 0, 1);
      grip = {
        id: e.pointerId, x: e.clientX, y: e.clientY,
        rectLeft: rect.left, rectWidth: Math.max(120, rect.width),
        startRelX: relX, startRelY: relY, start: glState.progress,
        active: false, mode: null,
      };
      try { els.pouch.setPointerCapture(e.pointerId); } catch (_) {}
      els.packWrap.classList.add("gripped");
      if (relY < 0.28) glState.grip = true;
      wakePack();
    });

    els.pouch.addEventListener("pointermove", (e) => {
      if (!grip || grip.id !== e.pointerId || glState.opening) return;
      const dx = e.clientX - grip.x, dy = e.clientY - grip.y;
      if (!grip.active) {
        if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy) * 0.58) return;
        if (grip.startRelY < 0.28 && dx > 0) {
          grip.mode = "tear";
          grip.active = true;
          glState.grip = true;
          tearAudioStart();
        } else {
          grip.mode = "swipe";
          grip.active = true;
          glState.grip = false;
        }
      }
      if (grip.mode === "swipe") {
        const ang = clamp(dx * 0.04, -8, 8);
        els.packWrap.style.transform = `translate3d(${(dx * 0.42).toFixed(1)}px, 0, 0) rotate(${ang.toFixed(2)}deg)`;
        return;
      }
      const cursorFrac = (e.clientX - grip.rectLeft) / grip.rectWidth;
      const travelFrac = grip.start + dx / (grip.rectWidth * 0.85);
      const rawVal = grip.startRelX < 0.45 ? Math.max(travelFrac, cursorFrac) : travelFrac;
      const val = rawVal >= 0.96 ? 1 : clamp(rawVal, 0, 1);

      const delta = val - glState.progress;
      tearAudioDrive(Math.abs(delta), val);
      if (delta > 0.004) {
        const [tx, ty] = tearPoint();
        emit(tx, ty, delta > 0.03 ? 3 : 1, { colors: glState.rayColors, angle: -Math.PI / 2.4, spread: 1.9, speed: [45, 220], life: [0.3, 0.7], size: [0.8, 2.0] });
      }
      setTear(val);
      if (val >= 1) { clearGrip(); finishPack(); }
    });

    els.pouch.addEventListener("pointerup", (e) => {
      if (!grip || grip.id !== e.pointerId) return;
      const dx = e.clientX - grip.x;
      const mode = grip.mode;
      const wasTap = !grip.active && Math.hypot(dx, e.clientY - grip.y) < 10;
      clearGrip();
      els.packWrap.style.transform = "";
      if (mode === "swipe") {
        if (Math.abs(dx) > 42 && typeof onSwitchCb === "function") {
          onSwitchCb(dx < 0 ? 1 : -1);
        }
        return;
      }
      if (glState.progress >= 1) finishPack();
      else if (wasTap) animateAutoTear();
      else springBack();
    });

    els.pouch.addEventListener("pointercancel", () => {
      clearGrip();
      els.packWrap.style.transform = "";
      springBack();
    });

    if (els.skipBtn) {
      els.skipBtn.addEventListener("click", () => {
        if (window.WB) window.WB.playSfx("tap");
        const skipFn = onSkipCb;
        const openFn = onOpenedCb;
        hide();
        if (typeof skipFn === "function") skipFn();
        else if (typeof openFn === "function") openFn();
      });
    }

    window.addEventListener("resize", sizeFx);
  }

  let onSkipCb = null;
  let onSwitchCb = null;

  function updateMeta(meta, spinDir = 0) {
    if (!queryEls()) return;
    currentMeta = meta || currentMeta;
    const st = PACK_STYLES[currentMeta.themeKey] || PACK_STYLES.ALL;
    glState.glow = st.glow;
    glState.rayColors = st.rays;
    if (spinDir) glState.spin = 0.72 * spinDir;
    if (els.pileCount) els.pileCount.textContent = `×${currentMeta.count || 0}`;
    updatePackTextures(currentMeta);
    wakePack();
  }

  function show(meta, onOpened, onSkip, onSwitch) {
    if (!queryEls()) {
      if (typeof onOpened === "function") onOpened();
      return;
    }
    bindEvents();
    initWebGL();

    currentMeta = meta || { themeKey: "ALL", title: "Wörterbuch", count: 0 };
    const st = PACK_STYLES[currentMeta.themeKey] || PACK_STYLES.ALL;
    glState.glow = st.glow;
    glState.rayColors = st.rays;
    glState.progress = 0;
    glState.flyStart = 0;
    glState.opening = false;
    glState.grip = false;
    glState.spin = 0.65;
    motes = [];
    moteBurst = 0;
    onOpenedCb = onOpened || null;
    onSkipCb = onSkip || null;
    onSwitchCb = onSwitch || null;

    if (els.dim) els.dim.style.opacity = "0";
    if (els.pileCount) els.pileCount.textContent = `×${currentMeta.count || 0}`;
    if (els.packWrap) {
      els.packWrap.style.transform = "";
      els.packWrap.classList.remove("torn", "gripped");
    }
    updatePackTextures(currentMeta);

    els.stage.classList.remove("hidden");
    wakePack();
  }

  function hide() {
    clearGrip();
    cancelTearFrame();
    tearAudioStop();
    glState.opening = false;
    glState.progress = 0;
    glState.flyStart = 0;
    motes = [];
    moteBurst = 0;
    if (glState.raf) {
      cancelAnimationFrame(glState.raf);
      glState.raf = 0;
    }
    if (els) {
      if (els.dim) els.dim.style.opacity = "0";
      if (els.packWrap) els.packWrap.style.transform = "";
      if (els.ribbons) {
        const rCtx = els.ribbons.getContext("2d");
        if (rCtx) rCtx.clearRect(0, 0, els.ribbons.width, els.ribbons.height);
      }
      els.stage.classList.add("hidden");
    }
    onOpenedCb = null;
    onSkipCb = null;
    onSwitchCb = null;
  }

  function isVisible() {
    return Boolean(els && !els.stage.classList.contains("hidden"));
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      clearGrip();
      tearAudioStop();
      if (glState.raf) {
        cancelAnimationFrame(glState.raf);
        glState.raf = 0;
      }
    } else if (isVisible()) {
      wakePack();
    }
  });

  // Offscreen 3D Mini-Pack Baker for Recessed Pack Tray
  const miniBaker = { tried: false, ok: false, gl: null, canvas: null, u: {}, tex: [], count: 0 };
  const thumbCache = new Map();
  const MINI_POSES = [
    { yaw: 0.24, pitch: -0.05, roll: 0.055 },
    { yaw: -0.22, pitch: -0.04, roll: -0.06 },
    { yaw: 0.18, pitch: 0.04, roll: -0.05 },
    { yaw: -0.25, pitch: -0.06, roll: 0.06 },
    { yaw: 0.28, pitch: -0.03, roll: -0.045 },
    { yaw: -0.19, pitch: 0.03, roll: 0.05 },
  ];

  function initMiniBaker() {
    if (miniBaker.tried) return miniBaker.ok;
    miniBaker.tried = true;
    try {
      const c = document.createElement("canvas");
      c.width = 220; c.height = 296;
      const gl = c.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
      if (!gl) return false;
      const compile = (type, src) => {
        const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh); return sh;
      };
      const prog = gl.createProgram();
      gl.attachShader(prog, compile(gl.VERTEX_SHADER, PACK_VS));
      gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, PACK_FS));
      gl.bindAttribLocation(prog, 0, "aP");
      gl.linkProgram(prog); gl.useProgram(prog);

      const NU = 30, NV = 48, verts = [];
      for (const side of [1, -1]) {
        for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
          const u0 = i / NU, u1 = (i + 1) / NU, v0 = j / NV, v1 = (j + 1) / NV;
          verts.push(u0, v0, side, u1, v0, side, u1, v1, side, u0, v0, side, u1, v1, side, u0, v1, side);
        }
      }
      miniBaker.count = verts.length / 3;
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

      for (const n of ["uM", "uTear", "uPass", "uFly", "uAspect", "uKappa", "uScale", "uYShift", "uTime", "uAlpha", "uGlow", "uTex", "uTexB", "uTexE", "uSpin"]) {
        miniBaker.u[n] = gl.getUniformLocation(prog, n);
      }
      miniBaker.tex = [gl.createTexture(), gl.createTexture(), gl.createTexture()];
      gl.uniform1i(miniBaker.u.uTex, 0);
      gl.uniform1i(miniBaker.u.uTexB, 1);
      gl.uniform1i(miniBaker.u.uTexE, 2);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, miniBaker.tex[2]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paintEarth());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(0, 0, 0, 0);
      miniBaker.gl = gl; miniBaker.canvas = c; miniBaker.ok = true;
      return true;
    } catch (_) {
      miniBaker.ok = false;
      return false;
    }
  }

  function packThumb(themeKey, title, count, angleIdx = 0) {
    const poseIdx = Math.abs(angleIdx) % MINI_POSES.length;
    const cacheKey = `${themeKey}|${title}|${count}|${poseIdx}`;
    if (thumbCache.has(cacheKey)) return thumbCache.get(cacheKey);
    const meta = { themeKey, title, count };

    if (initMiniBaker() && miniBaker.ok) {
      try {
        const gl = miniBaker.gl, u = miniBaker.u;
        for (let i = 0; i < 2; i++) {
          const sq = document.createElement("canvas");
          sq.width = sq.height = 512;
          paintLabelSquare(sq, i === 1, meta);
          gl.activeTexture(gl.TEXTURE0 + i);
          gl.bindTexture(gl.TEXTURE_2D, miniBaker.tex[i]);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sq);
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        }
        const pose = MINI_POSES[poseIdx];
        const cy = Math.cos(pose.yaw), sy = Math.sin(pose.yaw);
        const cx = Math.cos(pose.pitch), sx = Math.sin(pose.pitch);
        const cz = Math.cos(pose.roll), sz = Math.sin(pose.roll);
        const m = [
          cy * cz + sy * sx * sz, cx * sz, -sy * cz + cy * sx * sz,
          -cy * sz + sy * sx * cz, cx * cz, sy * sz + cy * sx * cz,
          sy * cx, -sx, cy * cx,
        ];
        gl.viewport(0, 0, 220, 296);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.uniformMatrix3fv(u.uM, false, m);
        gl.uniform1f(u.uAspect, 220 / 296);
        gl.uniform1f(u.uTear, 0);
        gl.uniform1f(u.uKappa, 0.55);
        gl.uniform1f(u.uScale, 1.24);
        gl.uniform1f(u.uYShift, 0.0);
        gl.uniform1f(u.uTime, 1.5 + poseIdx * 1.1);
        gl.uniform1f(u.uSpin, themeKey === "ALL" ? -99.0 : -2000.0);
        gl.uniform3f(u.uGlow, 0, 0, 0);
        gl.uniform1f(u.uPass, 0);
        gl.uniform1f(u.uFly, 0);
        gl.uniform1f(u.uAlpha, 1);
        gl.drawArrays(gl.TRIANGLES, 0, miniBaker.count);
        const url = miniBaker.canvas.toDataURL("image/png");
        thumbCache.set(cacheKey, url);
        return url;
      } catch (_) {}
    }
    const c = document.createElement("canvas");
    c.width = 208; c.height = 300;
    paintPackLabel(c, false, meta);
    const url = c.toDataURL();
    thumbCache.set(cacheKey, url);
    return url;
  }

  window.LesenPack = { show, hide, updateMeta, packThumb, isVisible };
})();