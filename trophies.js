/* Кубки рангов — порт TitleTrophyArt.swift (Canvas → SVG).
   Холст 100×100 с полями 15 (как bleed в iOS), ось симметрии x = 50. */
(function () {
  "use strict";
  const TIERS = ["none", "bronze", "silver", "gold", "platinum", "diamond", "legend"];
  const rgb = (c) => `rgb(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)})`;
  const W = [1, 1, 1], K = [0, 0, 0];
  const MET = {
    bronze: { deep: [0.24, 0.10, 0.04], dark: [0.48, 0.23, 0.09], mid: [0.76, 0.43, 0.20], light: [0.95, 0.66, 0.38], shine: [1, 0.87, 0.68] },
    silver: { deep: [0.20, 0.22, 0.27], dark: [0.42, 0.46, 0.53], mid: [0.68, 0.72, 0.79], light: [0.90, 0.92, 0.97], shine: [1, 1, 1] },
    gold: { deep: [0.45, 0.22, 0.02], dark: [0.76, 0.44, 0.04], mid: [0.98, 0.70, 0.13], light: [1, 0.87, 0.40], shine: [1, 0.98, 0.82] },
    platinum: { deep: [0.08, 0.24, 0.29], dark: [0.26, 0.52, 0.58], mid: [0.60, 0.85, 0.87], light: [0.86, 0.99, 0.97], shine: [1, 1, 1] },
    diamondBase: { deep: [0.12, 0.12, 0.30], dark: [0.28, 0.30, 0.58], mid: [0.52, 0.58, 0.88], light: [0.80, 0.88, 1], shine: [1, 1, 1] },
    obsidian: { deep: [0.04, 0.02, 0.03], dark: [0.11, 0.06, 0.07], mid: [0.23, 0.12, 0.12], light: [0.50, 0.24, 0.16], shine: [1, 0.62, 0.26] },
    molten: { deep: [0.55, 0.10, 0.02], dark: [0.88, 0.28, 0.04], mid: [1, 0.55, 0.08], light: [1, 0.80, 0.28], shine: [1, 0.97, 0.80] },
  };
  const GLOW = { none: [1, 1, 1], bronze: [0.95, 0.58, 0.32], silver: [0.80, 0.86, 0.96], gold: [1, 0.76, 0.22], platinum: [0.55, 0.96, 0.94], diamond: [0.50, 0.66, 1], legend: [1, 0.45, 0.10] };
  const COLORS = {
    none: ["rgba(255,255,255,.62)", "rgba(255,255,255,.56)"],
    bronze: [[0.98, 0.74, 0.52], [0.88, 0.58, 0.38]], silver: [[0.96, 0.97, 1], [0.72, 0.76, 0.82]],
    gold: [[1, 0.90, 0.50], [0.98, 0.70, 0.22]], platinum: [[0.86, 1, 0.97], [0.50, 0.84, 0.86]],
    diamond: [[0.66, 0.92, 1], [0.70, 0.62, 1]], legend: [[1, 0.82, 0.30], [1, 0.58, 0.10], [1, 0.42, 0.36]],
  };
  const css = (c) => (typeof c === "string" ? c : rgb(c));
  const gradientCss = (tier) => `linear-gradient(135deg,${COLORS[tier].map(css).join(",")})`;
  const glowCss = (tier, a = 1) => { const c = GLOW[tier]; return `rgba(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)},${a})`; };

  // ---------- геометрия ----------
  const f = (v) => +(+v).toFixed(2);
  const dOf = (cmds) => cmds.map((c) => c[0] + (c.length > 1 ? " " + c.slice(1).map(f).join(" ") : "")).join(" ");
  const mir = (cmds) => cmds.map((c) => c.map((v, i) => (i === 0 ? v : i % 2 === 1 ? 100 - v : v)));
  const ell = (cx, cy, rx, ry) => `M ${f(cx - rx)} ${f(cy)} A ${f(rx)} ${f(ry)} 0 1 0 ${f(cx + rx)} ${f(cy)} A ${f(rx)} ${f(ry)} 0 1 0 ${f(cx - rx)} ${f(cy)} Z`;
  const rrect = (x, y, w, h, r) => `M ${f(x + r)} ${f(y)} H ${f(x + w - r)} A ${f(r)} ${f(r)} 0 0 1 ${f(x + w)} ${f(y + r)} V ${f(y + h - r)} A ${f(r)} ${f(r)} 0 0 1 ${f(x + w - r)} ${f(y + h)} H ${f(x + r)} A ${f(r)} ${f(r)} 0 0 1 ${f(x)} ${f(y + h - r)} V ${f(y + r)} A ${f(r)} ${f(r)} 0 0 1 ${f(x + r)} ${f(y)} Z`;
  function bbox(cmds) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, cx = 0, cy = 0;
    const add = (x, y) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); };
    cmds.forEach((c) => {
      if (c[0] === "M" || c[0] === "L") { cx = c[1]; cy = c[2]; add(cx, cy); }
      else if (c[0] === "C") { for (let i = 1; i <= 20; i++) { const t = i / 20, u = 1 - t; add(u * u * u * cx + 3 * u * u * t * c[1] + 3 * u * t * t * c[3] + t * t * t * c[5], u * u * u * cy + 3 * u * u * t * c[2] + 3 * u * t * t * c[4] + t * t * t * c[6]); } cx = c[5]; cy = c[6]; }
      else if (c[0] === "Q") { for (let i = 1; i <= 20; i++) { const t = i / 20, u = 1 - t; add(u * u * cx + 2 * u * t * c[1] + t * t * c[3], u * u * cy + 2 * u * t * c[2] + t * t * c[4]); } cx = c[3]; cy = c[4]; }
    });
    return { minX: x0, minY: y0, maxX: x1, maxY: y1 };
  }
  function sym(top, segs) {
    const cmds = [["M", 50, top]], ends = [[50, top]];
    segs.forEach((s) => { cmds.push(s); ends.push([s[s.length - 2], s[s.length - 1]]); });
    const last = ends[ends.length - 1];
    cmds.push(["L", 100 - last[0], last[1]]);
    for (let i = segs.length - 1; i >= 0; i--) {
      const to = ends[i], s = segs[i];
      if (s[0] === "L") cmds.push(["L", 100 - to[0], to[1]]);
      else cmds.push(["C", 100 - s[3], s[4], 100 - s[1], s[2], 100 - to[0], to[1]]);
    }
    cmds.push(["Z"]);
    return cmds;
  }
  function cup(o) {
    const c = Object.assign({}, o);
    c.bowl = dOf(sym(c.rimY, [["L", 50 + c.rimRX, c.rimY], ["C", c.c1[0], c.c1[1], c.c2[0], c.c2[1], c.be[0], c.be[1]]]));
    const neck = c.be[0] - 0.6;
    c.stem = dOf(sym(c.be[1] - 2, [
      ["L", neck, c.be[1] - 2],
      ["C", neck, c.be[1] + 2, c.waist[0], c.waist[1] - 3.5, c.waist[0], c.waist[1]],
      ["C", c.f1[0], c.f1[1], c.f2[0], c.f2[1], c.fe[0], c.fe[1]],
      ["L", c.fe[0], c.fe[1] + 1.4],
    ]));
    c.rim = { cx: 50, cy: c.rimY, rx: c.rimRX + 0.8, ry: c.rimRY };
    c.rimIn = { cx: 50, cy: c.rimY + c.rimRY * 0.10, rx: c.rimRX + 0.8 - 2, ry: c.rimRY * 0.74 };
    c.plinthD = c.plinths.map(([half, top, bottom]) => rrect(50 - half, top, half * 2, bottom - top, Math.min(2.2, (bottom - top) / 2.4)));
    c.bottom = c.plinths.length ? c.plinths[c.plinths.length - 1][2] : c.fe[1];
    return c;
  }
  const CUP = {
    bronze: cup({ rimY: 29, rimRX: 19.5, rimRY: 3.6, be: [54.6, 60], c1: [69.6, 46], c2: [63.5, 59], waist: [53, 67.5], fe: [63.5, 78.5], f1: [53, 73.5], f2: [60, 77.2], knob: null, plinths: [[18.5, 79.6, 89]] }),
    silver: cup({ rimY: 25, rimRX: 22, rimRY: 4, be: [55, 59.5], c1: [72.2, 44], c2: [65, 58.4], waist: [52.8, 67], fe: [64.5, 78.2], f1: [52.8, 73.4], f2: [60.6, 76.8], knob: [43.4, 61.4, 13.2, 4.8], plinths: [[20.5, 79.2, 82.6], [18.2, 82.6, 90]] }),
    gold: cup({ rimY: 21.5, rimRX: 24, rimRY: 4.4, be: [55.6, 59.6], c1: [74.6, 43], c2: [66.4, 58.4], waist: [53, 67.4], fe: [65.6, 78.4], f1: [53, 73.6], f2: [61.4, 77], knob: [42.6, 61.4, 14.8, 5.4], plinths: [[17.2, 79.4, 84.6], [22, 84.6, 91.4]] }),
    platinum: cup({ rimY: 16.5, rimRX: 18.6, rimRY: 3.5, be: [54, 60], c1: [68.6, 41], c2: [58.4, 55], waist: [52.4, 68.5], fe: [63.6, 79.6], f1: [52.4, 75], f2: [59.6, 78.2], knob: [43.6, 61.6, 12.8, 5], plinths: [[15.2, 80.6, 84.6], [20.4, 84.6, 91.4]] }),
    legend: cup({ rimY: 31, rimRX: 23, rimRY: 4.2, be: [55.6, 62.6], c1: [73.6, 49], c2: [66.2, 61.4], waist: [53, 69.4], fe: [65.6, 79.4], f1: [53, 75], f2: [61.4, 78], knob: [42.6, 64, 14.8, 5.2], plinths: [[17.2, 80.4, 85], [22, 85, 91.4]] }),
    stand: cup({ rimY: 60, rimRX: 9, rimRY: 2, be: [54, 67.5], c1: [59, 64], c2: [56, 67], waist: [52.6, 72], fe: [64, 79.8], f1: [52.6, 76.4], f2: [60, 78.6], knob: null, plinths: [[16, 80.8, 85], [21, 85, 91.4]] }),
  };
  const knobD = (k) => ell(k[0] + k[2] / 2, k[1] + k[3] / 2, k[2] / 2, k[3] / 2);
  const handle = (from, to, c1, c2, w) => { const r = [["M", ...from], ["C", ...c1, ...c2, ...to]]; const b1 = bbox(r), b2 = bbox(mir(r)); return { d: dOf(r) + " " + dOf(mir(r)), w, b: { minX: Math.min(b1.minX, b2.minX) - w / 2, maxX: Math.max(b1.maxX, b2.maxX) + w / 2 } }; };
  const HANDLE = {
    silver: handle([71.2, 29.5], [66.6, 48.5], [88.5, 27], [84.5, 47], 3.4),
    gold: handle([73.4, 26], [68.4, 48.6], [94, 22.5], [89, 47.5], 3.9),
    legend: handle([72.4, 35.5], [68, 52], [92.5, 32], [87.5, 51], 3.8),
  };
  const feather = (from, tip, back, c1, c2) => [["M", ...from], ["Q", ...c1, ...tip], ["Q", ...c2, ...back], ["Z"]];
  const WINGS = [
    feather([61, 22], [95, 8.5], [62, 34], [80, 10.5], [84, 25]),
    feather([61, 32], [91.5, 23.5], [60.5, 42.5], [78, 23], [80.5, 36.5]),
    feather([60, 41], [85.5, 38], [58.5, 49.5], [74, 34.5], [75, 46.5]),
  ];
  const poly = (pts) => "M " + pts.map((p) => `${f(p[0])} ${f(p[1])}`).join(" L ") + " Z";
  const GT = [[31.5, 14.5], [44, 14.5], [56, 14.5], [68.5, 14.5]];
  const GG = [[18.5, 29.5], [37, 29.5], [50, 29.5], [63, 29.5], [81.5, 29.5]];
  const CULET = [50, 68.5];
  const GEM = {
    outline: poly([GT[0], GT[3], GG[4], CULET, GG[0]]),
    crown: [[[GG[0], GT[0], GG[1]], 0.62], [[GT[0], GT[1], GG[1]], 0.95], [[GT[1], GG[1], GG[2]], 0.74], [[GT[1], GT[2], GG[2]], 1], [[GT[2], GG[2], GG[3]], 0.56], [[GT[2], GT[3], GG[3]], 0.8], [[GT[3], GG[3], GG[4]], 0.36]],
    pavilion: [[[GG[0], GG[1], CULET], 0.52], [[GG[1], GG[2], CULET], 0.86], [[GG[2], GG[3], CULET], 0.4], [[GG[3], GG[4], CULET], 0.2]],
  };
  const PRONG = [["M", 53.4, 68.5], ["L", 61.4, 54.5], ["L", 63.6, 56], ["L", 57.2, 69.5], ["Z"]];
  const PRONGS = dOf(PRONG) + " " + dOf(mir(PRONG));

  function flameCmds(layer, time) {
    const sw = (sp, ph, am) => (time === 0 ? 0 : Math.sin(time * sp + ph) * am);
    if (layer === 0) {
      const l = [35.5 + sw(3.1, 0.4, 1.3), 13 + sw(4.3, 1.1, 1.6)], c = [51 + sw(2.6, 2, 1.8), 2.5 + sw(3.7, 0.2, 1.6)], r = [65 + sw(3.4, 3.1, 1.2), 11 + sw(4.9, 2.2, 1.5)];
      return [["M", 29.5, 32], ["C", 25.5, 24, 35.5, 22, ...l], ["C", 37.5, 16.5, 39.5, 20.5, 43, 19.5], ["C", 44, 13, 52.5, 10, ...c], ["C", 51, 8.5, 56.5, 12.5, 58.5, 17.5], ["C", 60.5, 16.5, 64, 14.5, ...r], ["C", 66, 17.5, 75, 23.5, 70.5, 32], ["Z"]];
    }
    if (layer === 1) {
      const l = [39.5 + sw(3.6, 1.4, 1), 18.5 + sw(4.1, 0.3, 1.2)], c = [50.5 + sw(2.9, 0.9, 1.3), 9.5 + sw(4.5, 1.6, 1.4)], r = [61 + sw(3.2, 2.6, 1), 17 + sw(3.9, 0.7, 1.2)];
      return [["M", 34.5, 32], ["C", 32, 26, 39.5, 25, ...l], ["C", 40.8, 21, 43, 24.5, 45, 23.5], ["C", 46, 18.5, 51, 15, ...c], ["C", 50.8, 14.5, 54.5, 18, 56, 21.5], ["C", 57.5, 21, 60.3, 19.5, ...r], ["C", 62.5, 22.5, 68, 26, 65.5, 32], ["Z"]];
    }
    const tip = [50.5 + sw(3.3, 2.2, 1), 17.5 + sw(5.1, 0.8, 1.3)];
    return [["M", 40.5, 32], ["C", 39.5, 26, 50, 23.5, ...tip], ["C", 52, 23.5, 60.5, 26, 59.5, 32], ["Z"]];
  }

  // ---------- художник ----------
  let D, B, uid, n;
  const stopsXml = (stops) => { const k = stops.length; return stops.map((s, i) => `<stop offset="${f(s[2] != null ? s[2] : k > 1 ? i / (k - 1) : 0)}" stop-color="${rgb(s[0])}" stop-opacity="${f(s[1])}"/>`).join(""); };
  function lin(stops, x1, y1, x2, y2) {
    const id = uid + n++;
    D.push(`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}">${stopsXml(stops)}</linearGradient>`);
    return `url(#${id})`;
  }
  function rad(stops, cx, cy, r0, r1) {
    const id = uid + n++, a = r0 / r1, k = stops.length;
    const mapped = stops.map((s, i) => [s[0], s[1], a + (s[2] != null ? s[2] : k > 1 ? i / (k - 1) : 0) * (1 - a)]);
    D.push(`<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${f(cx)}" cy="${f(cy)}" r="${f(r1)}">${stopsXml(mapped)}</radialGradient>`);
    return `url(#${id})`;
  }
  function clip(inner) { const id = uid + n++; D.push(`<clipPath id="${id}">${inner}</clipPath>`); return `url(#${id})`; }
  function mask(inner) { const id = uid + n++; D.push(`<mask id="${id}" maskUnits="userSpaceOnUse" x="-15" y="-15" width="130" height="130">${inner}</mask>`); return `url(#${id})`; }
  const put = (s) => B.push(s);
  const fill = (d, paint, extra = "") => put(`<path d="${d}" fill="${paint}"${extra}/>`);
  const strokeD = (d, paint, w, extra = "") => put(`<path d="${d}" fill="none" stroke="${paint}" stroke-width="${f(w)}"${extra}/>`);
  const col = (c, a) => `rgba(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)},${f(a)})`;
  const rectClip = (top, h) => clip(`<rect x="-15" y="${f(top)}" width="130" height="${f(h)}"/>`);

  function metalStops(m, gloss) {
    const shine = gloss >= 1 ? m.shine : m.light;
    return [[m.dark, 1, 0], [m.mid, 1, 0.14], [m.light, 1, 0.30], [shine, 1, 0.40], [m.light, 1, 0.50], [m.mid, 1, 0.68], [m.dark, 1, 0.90], [m.mid, 1, 1]];
  }
  const fillMetal = (d, m, x0, x1, gloss = 1) => fill(d, lin(metalStops(m, gloss), x0, 0, x1, 0));
  function shade(d, m, top, bottom, strength = 0.5, strokeW) {
    const g = lin([[W, 0.14, 0], [W, 0, 0.3], [m.deep, 0, 0.45], [m.deep, strength, 1]], 50, top, 50, bottom);
    const c = rectClip(top, bottom - top);
    if (strokeW) put(`<g clip-path="${c}"><path d="${d}" fill="none" stroke="${g}" stroke-width="${strokeW}" stroke-linecap="round"/></g>`);
    else put(`<g clip-path="${c}"><path d="${d}" fill="${g}"/></g>`);
  }
  const outline = (d, m, w = 0.7) => strokeD(d, col(m.deep, 0.55), w, ` stroke-linejoin="round"`);
  function shadow(y, half) {
    fill(ell(50, y, half, 2.6), rad([[K, 0.42], [K, 0]], 50, y, 0, half));
  }
  function drawStand(c, m, trim) {
    shadow(c.bottom + 0.8, (c.plinths.length ? c.plinths[c.plinths.length - 1][0] : 20) + 5);
    for (let i = c.plinths.length - 1; i >= 0; i--) {
      const [half, top, bottom] = c.plinths[i], d = c.plinthD[i];
      const mat = (i === 0 ? trim : null) || m;
      fillMetal(d, mat, 50 - half, 50 + half);
      shade(d, mat, top, bottom, 0.55);
      outline(d, mat);
      strokeD(`M ${f(50 - half + 1.6)} ${f(top + 0.7)} L ${f(50 + half - 1.6)} ${f(top + 0.7)}`, col(mat.shine, 0.55), 0.7, ` stroke-linecap="round"`);
    }
    fillMetal(c.stem, m, 50 - (c.fe[0] - 50), c.fe[0]);
    shade(c.stem, m, c.be[1] - 2, c.fe[1] + 1.4, 0.35);
    outline(c.stem, m);
    if (c.knob) {
      const k = c.knob, d = knobD(k), mat = trim || m;
      fillMetal(d, mat, k[0], k[0] + k[2]);
      shade(d, mat, k[1], k[1] + k[3], 0.5);
      outline(d, mat);
    }
  }
  function drawBowl(c, m, gloss = 1) {
    const x0 = 50 - c.rimRX, x1 = 50 + c.rimRX;
    fillMetal(c.bowl, m, x0, x1, gloss);
    shade(c.bowl, m, c.rimY, c.be[1], 0.6);
    const cp = clip(`<path d="${c.bowl}"/>`);
    const depth = c.be[1] - c.rimY;
    const sh = lin([[m.deep, 0.5], [m.deep, 0]], 50, c.rimY + c.rimRY * 0.6, 50, c.rimY + c.rimRY * 2.4);
    const cres = dOf([["M", x0 + 3.6, c.rimY + c.rimRY + 3],
      ["C", x0 + 3.4, c.rimY + depth * 0.42, x0 + c.rimRX * 0.22, c.rimY + depth * 0.64, x0 + c.rimRX * 0.46, c.rimY + depth * 0.78],
      ["C", x0 + c.rimRX * 0.33, c.rimY + depth * 0.60, x0 + 6.6, c.rimY + depth * 0.40, x0 + 6.6, c.rimY + c.rimRY + 3], ["Z"]]);
    const bounce = dOf([["M", x1 - 2.6, c.rimY + c.rimRY + 4], ["C", x1 - 2.2, c.rimY + depth * 0.46, x1 - c.rimRX * 0.2, c.rimY + depth * 0.68, x1 - c.rimRX * 0.40, c.rimY + depth * 0.82]]);
    put(`<g clip-path="${cp}"><rect x="-15" y="${f(c.rimY)}" width="130" height="${f(c.rimRY * 2.4)}" fill="${sh}"/>
      <path d="${cres}" fill="${col(W, 0.62 * gloss)}"/><path d="${bounce}" fill="none" stroke="${col(m.shine, 0.32)}" stroke-width="1.1" stroke-linecap="round"/></g>`);
    outline(c.bowl, m);
  }
  const rimStops = (m) => [[m.mid, 1, 0], [m.shine, 1, 0.32], [m.light, 1, 0.6], [m.dark, 1, 1]];
  function drawRim(c, m, inside) {
    const r = c.rim, d = ell(r.cx, r.cy, r.rx, r.ry);
    fill(d, lin(rimStops(m), r.cx - r.rx, 0, r.cx + r.rx, 0));
    outline(d, m, 0.6);
    const ri = c.rimIn, dep = inside || m;
    fill(ell(ri.cx, ri.cy, ri.rx, ri.ry), lin([[dep.deep, 1], [dep.dark, 1]], 50, ri.cy - ri.ry, 50, ri.cy + ri.ry));
  }
  function drawRimFront(c, m) {
    const r = c.rim, ri = c.rimIn;
    put(`<g clip-path="${rectClip(c.rimY, c.rimRY + 2)}"><path fill-rule="evenodd" d="${ell(r.cx, r.cy, r.rx, r.ry)} ${ell(ri.cx, ri.cy, ri.rx, ri.ry)}" fill="${lin(rimStops(m), r.cx - r.rx, 0, r.cx + r.rx, 0)}"/></g>`);
  }
  function drawHandles(h, m, top, bottom) {
    strokeD(h.d, col(m.deep, 0.55), h.w + 1.0, ` stroke-linecap="round"`);
    const g = lin([[m.mid, 1, 0], [m.shine, 1, 0.10], [m.light, 1, 0.24], [m.mid, 1, 0.5], [m.light, 1, 0.80], [m.dark, 1, 1]], h.b.minX, 0, h.b.maxX, 0);
    strokeD(h.d, g, h.w, ` stroke-linecap="round"`);
    shade(h.d, m, top, bottom, 0.55, h.w);
  }
  function drawMedallion(cx, cy, r, m) {
    const d = ell(cx, cy, r, r);
    fill(d, lin([[m.deep, 0.78], [m.dark, 0.9]], cx - r, cy - r, cx + r, cy + r));
    strokeD(d, lin([[m.deep, 0.7], [m.shine, 0.85]], cx - r, cy - r, cx + r, cy + r), 0.9);
  }
  function starD(cx, cy, r, inner, dx = 0, dy = 0) {
    const pts = [];
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 === 0 ? r : inner; pts.push([cx + Math.cos(a) * rr + dx, cy + Math.sin(a) * rr + dy]); }
    return poly(pts);
  }
  function drawStar(cx, cy, r, m) {
    fill(starD(cx, cy, r, r * 0.46, 0.5, 0.9), col(m.deep, 0.55));
    const d = starD(cx, cy, r, r * 0.46);
    fill(d, lin([[m.shine, 1], [m.light, 1], [m.mid, 1]], cx - r, cy - r, cx + r, cy + r));
    strokeD(d, col(m.deep, 0.5), 0.5, ` stroke-linejoin="round"`);
  }
  function drawBand(c, y, m) {
    const cp = clip(`<path d="${c.bowl}"/>`);
    const arc = (dy) => `M ${f(50 - c.rimRX - 1)} ${f(y + dy)} Q 50 ${f(y + c.rimRY * 1.5 + dy)} ${f(50 + c.rimRX + 1)} ${f(y + dy)}`;
    put(`<g clip-path="${cp}"><path d="${arc(0)}" fill="none" stroke="${col(m.deep, 0.45)}" stroke-width="2.4"/><path d="${arc(-0.9)}" fill="none" stroke="${col(m.shine, 0.55)}" stroke-width="0.7"/></g>`);
  }
  function glintD(cx, cy, r) {
    const k = r * 0.16;
    return `M ${f(cx)} ${f(cy - r)} Q ${f(cx + k)} ${f(cy - k)} ${f(cx + r)} ${f(cy)} Q ${f(cx + k)} ${f(cy + k)} ${f(cx)} ${f(cy + r)} Q ${f(cx - k)} ${f(cy + k)} ${f(cx - r)} ${f(cy)} Q ${f(cx - k)} ${f(cy - k)} ${f(cx)} ${f(cy - r)} Z`;
  }
  function drawGlints(list, live) {
    list.forEach(([cx, cy, r, ph]) => {
      const anim = live ? `<animate attributeName="opacity" values="1;.45;1" dur="${f(2.86)}s" begin="${f(-ph * 0.9)}s" repeatCount="indefinite"/>` : "";
      put(`<g>${anim}<path d="${ell(cx, cy, r * 1.5, r * 1.5)}" fill="${rad([[W, 0.42], [W, 0]], cx, cy, 0, r * 1.5)}"/><path d="${glintD(cx, cy, r)}" fill="${col(W, 0.95)}"/></g>`);
    });
  }

  function drawBronze() { const c = CUP.bronze, m = MET.bronze; drawStand(c, m); drawBowl(c, m, 0.72); drawBand(c, 39.5, m); drawRim(c, m); }
  function drawSilver() { const c = CUP.silver, m = MET.silver; drawHandles(HANDLE.silver, m, 26, 52); drawStand(c, m); drawBowl(c, m); drawBand(c, 34.5, m); drawRim(c, m); }
  function drawGold() { const c = CUP.gold, m = MET.gold; drawHandles(HANDLE.gold, m, 22, 52); drawStand(c, m); drawBowl(c, m); drawMedallion(50, 40, 10.4, m); drawStar(50, 40, 7.4, m); drawRim(c, m); }
  function drawPlatinum(live) {
    const c = CUP.platinum, m = MET.platinum;
    fill(ell(50, 36, 42, 42), rad([[m.light, 0.30], [m.mid, 0.10], [m.mid, 0]], 50, 34, 4, 42));
    for (let i = WINGS.length - 1; i >= 0; i--) {
      [WINGS[i], mir(WINGS[i])].forEach((cmds) => {
        const b = bbox(cmds), d = dOf(cmds);
        fill(d, lin([[m.shine, 1, 0], [m.light, 1, 0.28], [m.mid, 1, 0.62], [m.dark, 1, 1]], 50, b.minY, 50, b.maxY + i * 1.5));
        outline(d, m, 0.6);
      });
    }
    drawStand(c, m); drawBowl(c, m);
    const gem = [[50, 28.5], [55.4, 36], [50, 44.5], [44.6, 36]];
    fill(poly(gem.map(([x, y]) => [x + 0.4, y + 0.8])), col(m.deep, 0.55));
    fill(poly(gem), lin([[W, 1], [[0.62, 0.98, 1], 1], [[0.20, 0.62, 0.74], 1]], 45, 29, 55, 44));
    fill(poly([[50, 28.5], [55.4, 36], [50, 36]]), col(W, 0.42));
    strokeD(poly(gem), col(m.deep, 0.6), 0.5, ` stroke-linejoin="round"`);
    drawRim(c, m);
    drawGlints([[33, 13, 3.6, 0], [72, 44, 2.4, 1.7]], live);
  }
  function drawDiamond(live) {
    const s = CUP.stand, m = MET.diamondBase;
    fill(ell(50, 40, 46, 46), rad([[[0.55, 0.80, 1], 0.34], [[0.55, 0.45, 1], 0.12], [[0.55, 0.45, 1], 0]], 50, 38, 6, 46));
    drawStand(s, m);
    fillMetal(s.bowl, m, 41, 59); outline(s.bowl, m);
    const ice = [0.86, 0.98, 1], sky = [0.36, 0.74, 1], deepBlue = [0.16, 0.26, 0.86], violet = [0.52, 0.34, 0.98];
    fill(GEM.outline, lin([[sky, 1], [deepBlue, 1], [violet, 1]], 24, 14, 74, 66));
    GEM.crown.forEach(([pts, l]) => fill(poly(pts), col(ice, 0.10 + 0.72 * l)));
    GEM.pavilion.forEach(([pts, l]) => fill(poly(pts), lin([[ice, 0.12 + 0.58 * l], [ice, 0.04 + 0.16 * l]], 50, 29.5, 50, 68.5)));
    strokeD(GEM.crown.concat(GEM.pavilion).map(([pts]) => poly(pts)).join(" "), col(W, 0.55), 0.45, ` stroke-linejoin="round"`);
    strokeD(GEM.outline, lin([[W, 1], [[0.70, 0.80, 1], 1]], 20, 14, 80, 68), 0.9, ` stroke-linejoin="round"`);
    strokeD("M 34 16.2 L 55 16.2", col(W, 0.9), 1, ` stroke-linecap="round"`);
    fillMetal(PRONGS, m, 36, 64); outline(PRONGS, m, 0.5);
    drawGlints([[31.5, 14.5, 5.2, 0], [73, 25, 3.2, 1.3], [43, 47, 2.6, 2.4], [84, 46, 2, 3.1]], live);
  }
  function drawLegend(live) {
    const c = CUP.legend, body = MET.obsidian, trim = MET.molten, breath = 0.6;
    const heat = `<path d="${ell(50, 30, 48, 48)}" fill="${rad([[[1, 0.55, 0.10], 0.36 + 0.12 * breath], [[1, 0.25, 0.05], 0.14], [[1, 0.25, 0.05], 0]], 50, 24, 4, 46)}">${live ? `<animate attributeName="opacity" values=".82;1;.82" dur="2.6s" repeatCount="indefinite"/>` : ""}</path>`;
    put(heat);
    drawHandles(HANDLE.legend, trim, 32, 56);
    drawStand(c, body, trim);
    drawBowl(c, body, 0.55);
    put(`<g clip-path="${clip(`<path d="${c.bowl}"/>`)}"><rect x="-15" y="${c.rimY}" width="130" height="22" fill="${lin([[[1, 0.5, 0.1], 0.5 + 0.15 * breath], [[1, 0.3, 0.05], 0]], 50, c.rimY, 50, c.rimY + 22)}"/></g>`);
    drawStar(50, 47.5, 7.6, trim);
    drawRim(c, trim, { deep: [0.75, 0.16, 0.02], dark: [1, 0.62, 0.10], mid: trim.mid, light: trim.light, shine: trim.shine });
    const grads = [
      lin([[[0.92, 0.10, 0.08], 1], [[1, 0.36, 0.06], 1], [[1, 0.62, 0.10], 1]], 50, 2, 50, 32),
      lin([[[1, 0.52, 0.08], 1], [[1, 0.80, 0.22], 1]], 50, 9, 50, 32),
      lin([[[1, 0.90, 0.45], 1], [[1, 0.99, 0.88], 1]], 50, 17, 50, 32),
    ];
    [0, 1, 2].forEach((layer) => {
      let anim = "";
      if (live) {
        const frames = [];
        for (let i = 0; i <= 36; i++) frames.push(dOf(flameCmds(layer, 0.0001 + i * (6 / 36))));
        frames[36] = frames[0];
        anim = `<animate attributeName="d" dur="6s" repeatCount="indefinite" values="${frames.join(";")}"/>`;
      }
      put(`<path d="${dOf(flameCmds(layer, 0))}" fill="${grads[layer]}">${anim}</path>`);
    });
    drawRimFront(c, trim);
  }

  // Силуэт (для закрытого ранга и маски блика)
  function parts(art) {
    const out = [];
    const add = (c) => { out.push({ d: c.bowl }); out.push({ d: ell(c.rim.cx, c.rim.cy, c.rim.rx, c.rim.ry) }); out.push({ d: c.stem }); if (c.knob) out.push({ d: knobD(c.knob) }); c.plinthD.forEach((d) => out.push({ d })); };
    if (art === "bronze") add(CUP.bronze);
    else if (art === "silver") { add(CUP.silver); out.push(HANDLE.silver); }
    else if (art === "gold") { add(CUP.gold); out.push(HANDLE.gold); }
    else if (art === "platinum") { add(CUP.platinum); WINGS.forEach((w) => { out.push({ d: dOf(w) }); out.push({ d: dOf(mir(w)) }); }); }
    else if (art === "diamond") { add(CUP.stand); out.push({ d: PRONGS }); out.push({ d: GEM.outline }); }
    else { add(CUP.legend); out.push(HANDLE.legend); out.push({ d: dOf(flameCmds(0, 0)) }); }
    return out;
  }
  const partEl = (p, color, extraW = 0) => (p.w
    ? `<path d="${p.d}" fill="none" stroke="${color}" stroke-width="${f(p.w + extraW)}" stroke-linecap="round" stroke-linejoin="round"/>`
    : extraW ? `<path d="${p.d}" fill="none" stroke="${color}" stroke-width="${f(extraW)}" stroke-linejoin="round"/>` : `<path d="${p.d}" fill="${color}"/>`);
  const silMask = (art) => mask(parts(art).map((p) => partEl(p, "#fff")).join(""));

  function drawLocked(art) {
    const tint = GLOW[art], ps = parts(art);
    const op = mask(`<rect x="-15" y="-15" width="130" height="130" fill="${lin([[W, 0.9], [W, 0.34]], 20, 5, 80, 95)}"/>`);
    put(`<g mask="${op}">${ps.map((p) => partEl(p, rgb(tint), 2.4)).join("")}</g>`);
    const sm = silMask(art);
    put(`<g mask="${sm}"><rect x="-15" y="-15" width="130" height="130" fill="${lin([[[0.30, 0.30, 0.33], 1], [[0.15, 0.15, 0.17], 1]], 50, 5, 50, 92)}"/>
      <rect x="-15" y="-15" width="130" height="130" fill="${lin([[tint, 0.24], [tint, 0]], 18, 8, 64, 62)}"/></g>`);
  }
  function drawShimmer(art) {
    const period = { bronze: 5.2, silver: 5.2, gold: 4.2, platinum: 3.2, diamond: 3.2, legend: 3.8 }[art];
    const sm = silMask(art), k = f(1.1 / period);
    const g = lin([[W, 0], [W, 0.5], [W, 0]], -14, 50, 6, 55);
    put(`<g mask="${sm}"><g><animateTransform attributeName="transform" type="translate" values="-40 0;140 0;140 0" keyTimes="0;${k};1" dur="${period}s" repeatCount="indefinite"/>
      <path d="M 0 -5 L 16 -5 L -14 105 L -30 105 Z" fill="${g}" style="mix-blend-mode:screen"/></g></g>`);
  }

  function build(art, locked, glow, live) {
    D = []; B = []; uid = "§"; n = 0;
    if (locked) drawLocked(art);
    else {
      if (glow) { const c = GLOW[art]; fill(ell(50, 48, 64, 64), rad([[c, 0.36], [c, 0.13], [c, 0]], 50, 48, 6, 64)); }
      ({ bronze: drawBronze, silver: drawSilver, gold: drawGold, platinum: drawPlatinum, diamond: drawDiamond, legend: drawLegend })[art](live);
      if (live) drawShimmer(art);
    }
    return `<svg viewBox="-15 -15 130 130" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>${D.join("")}</defs>${B.join("")}</svg>`;
  }
  const cache = {};
  let seq = 0;
  const LOCK_Y = { bronze: 0.45, silver: 0.42, gold: 0.405, platinum: 0.37, diamond: 0.37, legend: 0.47 };
  const LOCK = `<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 1.8a5.2 5.2 0 0 0-5.2 5.2v3H6a2 2 0 0 0-2 2v8.2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V12a2 2 0 0 0-2-2h-.8V7A5.2 5.2 0 0 0 12 1.8Zm-3.2 5.2a3.2 3.2 0 0 1 6.4 0v3H8.8Z"/></svg>`;
  const MUSCLE_ART = { gold: 1, platinum: 1, diamond: 1, legend: 1 };

  /** Кубок: tier — ключ ранга; opts: size, glow, locked, live (анимация), lock (замок), axis (своя картинка группы). */
  function html(tier, o = {}) {
    const size = o.size || 56;
    const art = !tier || tier === "none" ? "bronze" : tier;
    const locked = Boolean(o.locked) || !tier || tier === "none";
    const glow = o.glow !== false && !locked;
    const showLock = locked && o.lock !== false;
    const lock = showLock ? `<i class="tr-lock" style="top:${LOCK_Y[art] * 100}%;width:${Math.max(8, size * 0.17)}px;height:${Math.max(8, size * 0.17)}px">${LOCK}</i>` : "";
    if (o.axis && MUSCLE_ART[art]) {
      const url = `img/trophies/trophy_${o.axis}_${art}.webp`;
      if (locked) {
        return `<span class="trophy tr-asset locked" style="--s:${size}px;--m:url(${url});--t:${glowCss(art, 0.9)};--t2:${glowCss(art, 0.24)}"><i class="tr-o"></i><i class="tr-d"></i>${lock}</span>`;
      }
      return `<span class="trophy tr-asset${o.live ? " live" : ""}" style="--s:${size}px;--g:${glowCss(art, 0.30)}">${glow ? `<i class="tr-glow"></i>` : ""}<img src="${url}" alt="" draggable="false"></span>`;
    }
    const key = art + (locked ? "L" : "") + (glow ? "G" : "") + (o.live && !locked ? "A" : "");
    if (!cache[key]) cache[key] = build(art, locked, glow, o.live && !locked);
    const id = "tr" + (seq++).toString(36) + "_";
    return `<span class="trophy" style="--s:${size}px">${cache[key].replace(/§/g, id)}${lock}</span>`;
  }

  window.Trophy = { html, TIERS, gradientCss, glowCss, GLOW, COLORS, rgb, css, build };
})();
