export function clamp(x, min, max) {
  return Math.min(Math.max(x, min), max);
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function hsvToRgb(h, s, v) {
  h = ((h % 360) + 360) % 360;
  s = clamp(s, 0, 100) / 100;
  v = clamp(v, 0, 100) / 100;

  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;

  let r, g, b;
  if (h < 60) {
    r = c;
    g = x;
    b = 0;
  } else if (h < 120) {
    r = x;
    g = c;
    b = 0;
  } else if (h < 180) {
    r = 0;
    g = c;
    b = x;
  } else if (h < 240) {
    r = 0;
    g = x;
    b = c;
  } else if (h < 300) {
    r = x;
    g = 0;
    b = c;
  } else {
    r = c;
    g = 0;
    b = x;
  }

  return {
    r: Math.round((r + m) * 255),
    g: Math.round((g + m) * 255),
    b: Math.round((b + m) * 255),
  };
}

export function rgbToHex({ r, g, b }) {
  const hex = (n) => n.toString(16).padStart(2, "0");
  return `#${hex(r)}${hex(g)}${hex(b)}`;
}

export function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

export function lerpHex(hexA, hexB, t) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return rgbToHex({
    r: Math.round(a.r + (b.r - a.r) * t),
    g: Math.round(a.g + (b.g - a.g) * t),
    b: Math.round(a.b + (b.b - a.b) * t),
  });
}

function hueLumaCoeff(h) {
  h = ((h % 360) + 360) % 360;
  const f = (h % 60) / 60;
  switch (Math.floor(h / 60)) {
    case 0: return 0.299 + 0.587 * f;
    case 1: return 0.299 * (1 - f) + 0.587;
    case 2: return 0.587 + 0.114 * f;
    case 3: return 0.587 * (1 - f) + 0.114;
    case 4: return 0.299 * f + 0.114;
    default: return 0.299 + 0.114 * (1 - f);
  }
}

export function computeTileColorNorm(normR, normC, sMax, baseColorA, hue = 0) {
  let t = Math.pow(normR, 1.35);

  const qt = Math.round(t * 10) / 10;
  t = t * 0.65 + qt * 0.35;

  const h = (((hue + (normC - 0.5) * 6) % 360) + 360) % 360;

  const vMax = Math.min(100, (0.299 / hueLumaCoeff(hue)) * 78);

  const sat = 10 + (sMax - 10) * t;
  const value = 100 + (vMax - 100) * t;

  const { r: rRaw, g: gRaw, b: bRaw } = hsvToRgb(h, sat, value);

  const gc = (c) => Math.round(Math.pow(c / 255, 1 / 2.2) * 255);

  const carry = hexToRgb(baseColorA);
  const carryW = Math.pow(1 - normR, 2) * 0.15;

  return rgbToHex({
    r: Math.round(gc(rRaw) * (1 - carryW) + carry.r * carryW),
    g: Math.round(gc(gRaw) * (1 - carryW) + carry.g * carryW),
    b: Math.round(gc(bRaw) * (1 - carryW) + carry.b * carryW),
  });
}
