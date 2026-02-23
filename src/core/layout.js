const TWO_PI = Math.PI * 2;

function pointInPoly(px, py, verts) {
  let inside = false;
  for (let i = 0, j = verts.length - 1; i < verts.length; j = i++) {
    const xi = verts[i].x,
      yi = verts[i].y;
    const xj = verts[j].x,
      yj = verts[j].y;
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function regularPolyVerts(cx, cy, radius, sides, startAngle) {
  const verts = [];
  for (let k = 0; k < sides; k++) {
    const a = startAngle + (k * TWO_PI) / sides;
    verts.push({
      x: cx + Math.cos(a) * radius,
      y: cy + Math.sin(a) * radius,
    });
  }
  return verts;
}

export function generateLayout(sides, rows, tileSize) {
  if (sides === 3) return triangularLayout(rows, tileSize);
  if (sides === 4) return squareLayout(rows, tileSize);
  return polygonLayout(sides, rows, tileSize);
}

function triangularLayout(rows, tileSize) {
  const SQRT3_2 = Math.sqrt(3) / 2;
  const tileH = tileSize * SQRT3_2;
  const halfW = tileSize / 2;
  const gridHeight = rows * tileH;
  const maxRowWidth = (2 * rows - 1) * halfW;

  const positions = [];
  for (let r = 0; r < rows; r++) {
    const colCount = 2 * r + 1;
    const rowWidth = colCount * halfW;

    for (let c = 0; c < colCount; c++) {
      const isUp = c % 2 === 0;
      const cx = -rowWidth / 2 + (c + 0.5) * halfW;
      const cy =
        -gridHeight / 2 +
        r * tileH +
        (isUp ? tileH * (2 / 3) : tileH * (1 / 3));

      const normR = rows > 1 ? r / (rows - 1) : 0;
      const normC = r === 0 ? 0 : c / (2 * r);

      positions.push({
        index: positions.length,
        cx,
        cy,
        normR,
        normC,
        isUp,
      });
    }
  }

  const pad = tileSize * 0.4;
  const topY = -gridHeight / 2 - pad;
  const botY = gridHeight / 2 + pad * 0.5;
  const halfBase = maxRowWidth / 2 + pad;
  const containerVerts = [
    { x: 0, y: topY },
    { x: halfBase, y: botY },
    { x: -halfBase, y: botY },
  ];

  return {
    positions,
    tileCount: positions.length,
    containerVerts,
    containerRadius: gridHeight / 2 + pad,
    canvasSize: Math.max(
      Math.ceil(maxRowWidth + 80),
      Math.ceil(gridHeight + 80),
      400,
    ),
  };
}

function squareLayout(rows, tileSize) {
  const spacing = tileSize * 0.92;
  const gridSide = (rows - 1) * spacing;

  const positions = [];
  for (let gy = 0; gy < rows; gy++) {
    for (let gx = 0; gx < rows; gx++) {
      const cx = -gridSide / 2 + gx * spacing;
      const cy = -gridSide / 2 + gy * spacing;
      const normR = rows > 1 ? gy / (rows - 1) : 0;
      const normC = rows > 1 ? gx / (rows - 1) : 0;

      positions.push({
        index: positions.length,
        cx,
        cy,
        normR,
        normC,
        isUp: true,
      });
    }
  }

  const containerPad = spacing * 0.55;
  const containerHalf = gridSide / 2 + containerPad;
  const containerVerts = [
    { x: -containerHalf, y: -containerHalf },
    { x: containerHalf, y: -containerHalf },
    { x: containerHalf, y: containerHalf },
    { x: -containerHalf, y: containerHalf },
  ];

  const canvasSize = Math.max(Math.ceil(containerHalf * 2 + 60), 400);

  return {
    positions,
    tileCount: positions.length,
    containerVerts,
    containerRadius: containerHalf,
    canvasSize,
  };
}

function polygonLayout(sides, rows, tileSize) {
  const spacing = tileSize * 0.92;

  const polyAreaUnit = (sides / 2) * Math.sin(TWO_PI / sides);
  const targetArea = rows * rows * spacing * spacing;
  const R = Math.sqrt(targetArea / polyAreaUnit);

  const startAngle =
    sides % 2 === 0 ? -Math.PI / 2 + Math.PI / sides : -Math.PI / 2;

  const inset = spacing * 0.45;
  const innerR = R - inset;
  const innerVerts = regularPolyVerts(0, 0, innerR, sides, startAngle);

  const gridRange = Math.ceil(R / spacing) + 1;
  const candidates = [];

  for (let gy = -gridRange; gy <= gridRange; gy++) {
    for (let gx = -gridRange; gx <= gridRange; gx++) {
      const cx = gx * spacing;
      const cy = gy * spacing;
      if (pointInPoly(cx, cy, innerVerts)) {
        candidates.push({ cx, cy, gy, gx });
      }
    }
  }

  let gyMin = Infinity, gyMax = -Infinity, gxMin = Infinity, gxMax = -Infinity;
  for (const p of candidates) {
    if (p.gy < gyMin) gyMin = p.gy;
    if (p.gy > gyMax) gyMax = p.gy;
    if (p.gx < gxMin) gxMin = p.gx;
    if (p.gx > gxMax) gxMax = p.gx;
  }
  const gyRange = (gyMax - gyMin) || 1;
  const gxRange = (gxMax - gxMin) || 1;

  candidates.sort((a, b) => a.gy - b.gy || a.gx - b.gx);

  const positions = candidates.map((p, i) => ({
    index: i,
    cx: p.cx,
    cy: p.cy,
    normR: (p.gy - gyMin) / gyRange,
    normC: (p.gx - gxMin) / gxRange,
    isUp: true,
  }));

  const containerVerts = regularPolyVerts(0, 0, R, sides, startAngle);
  const canvasSize = Math.max(Math.ceil(R * 2 + 80), 400);

  return {
    positions,
    tileCount: positions.length,
    containerVerts,
    containerRadius: R,
    canvasSize,
  };
}
