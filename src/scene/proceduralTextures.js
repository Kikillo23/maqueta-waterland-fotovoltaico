import * as THREE from "three";

export function createSolarPanelTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");

  // Marine anodized aluminum frame
  ctx.fillStyle = "#d5dde6";
  ctx.fillRect(0, 0, 512, 1024);

  // Deep monocrystalline silicon sheen
  const grad = ctx.createLinearGradient(0, 0, 512, 1024);
  grad.addColorStop(0, "#091d3a");
  grad.addColorStop(0.45, "#103160");
  grad.addColorStop(0.55, "#0d2952");
  grad.addColorStop(1, "#07162e");
  ctx.fillStyle = grad;
  ctx.fillRect(14, 14, 484, 996);

  const cols = 6;
  const rows = 12;
  const padX = 18;
  const padY = 18;
  const cellW = (512 - padX * 2) / cols;
  const cellH = (1024 - padY * 2) / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = padX + c * cellW;
      const y = padY + r * cellH;
      ctx.fillStyle = (r + c) % 2 === 0 ? "#0c2852" : "#0a2245";
      ctx.fillRect(x + 2, y + 2, cellW - 4, cellH - 4);

      // Diamond wafer corners
      ctx.fillStyle = "#cad7e6";
      ctx.fillRect(x, y, 4, 4);
      ctx.fillRect(x + cellW - 4, y, 4, 4);
      ctx.fillRect(x, y + cellH - 4, 4, 4);
      ctx.fillRect(x + cellW - 4, y + cellH - 4, 4, 4);

      // Fine silver busbars
      ctx.fillStyle = "rgba(215, 232, 248, 0.34)";
      ctx.fillRect(x + cellW * 0.2, y + 2, 1.3, cellH - 4);
      ctx.fillRect(x + cellW * 0.4, y + 2, 1.3, cellH - 4);
      ctx.fillRect(x + cellW * 0.6, y + 2, 1.3, cellH - 4);
      ctx.fillRect(x + cellW * 0.8, y + 2, 1.3, cellH - 4);
    }
  }

  // Center half-cut bus line
  ctx.fillStyle = "#bcc9d9";
  ctx.fillRect(14, 510, 484, 5);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createCorrugatedRoofTexture(baseColor = "#c85934", ridgeColor = "#8f381c") {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 512, 512);

  const ribs = 28;
  const ribW = 512 / ribs;
  for (let i = 0; i < ribs; i++) {
    const x = i * ribW;
    const g = ctx.createLinearGradient(x, 0, x + ribW, 0);
    g.addColorStop(0, ridgeColor);
    g.addColorStop(0.25, baseColor);
    g.addColorStop(0.52, "#ec8864");
    g.addColorStop(0.84, baseColor);
    g.addColorStop(1, ridgeColor);
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, ribW, 512);
  }

  // Sheet lap seams & subtle coastal weathering
  ctx.fillStyle = "rgba(0, 0, 0, 0.16)";
  ctx.fillRect(0, 170, 512, 3);
  ctx.fillRect(0, 340, 512, 3);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2.5);
  tex.anisotropy = 8;
  return tex;
}

export function createPaverTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#cfc3ad";
  ctx.fillRect(0, 0, 512, 512);

  // Subtle natural tropical stone pavers & sand grain
  const tile = 64;
  const tones = ["#d6cab5", "#cbbda6", "#dcd1bd", "#c7b89f", "#d2c5ae"];
  for (let y = 0; y < 512; y += tile) {
    for (let x = 0; x < 512; x += tile) {
      const idx = ((x / tile) * 3 + (y / tile) * 5) % tones.length;
      ctx.fillStyle = tones[idx];
      ctx.fillRect(x + 2, y + 2, tile - 4, tile - 4);
      ctx.strokeStyle = "rgba(110, 95, 76, 0.22)";
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, tile - 2, tile - 2);
    }
  }

  // Organic sandy speckles
  for (let i = 0; i < 1800; i++) {
    const px = (Math.sin(i * 19.13) * 0.5 + 0.5) * 512;
    const py = (Math.cos(i * 47.71) * 0.5 + 0.5) * 512;
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,250,240,0.16)" : "rgba(95,80,60,0.12)";
    ctx.fillRect(px, py, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 13);
  tex.anisotropy = 8;
  return tex;
}

export function createStuccoWallTexture(baseHex = "#eee5d6") {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Fine plaster grain
  for (let i = 0; i < 1400; i++) {
    const x = (Math.sin(i * 31.7) * 0.5 + 0.5) * 256;
    const y = (Math.cos(i * 17.3) * 0.5 + 0.5) * 256;
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.12)" : "rgba(120,105,85,0.08)";
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle lower coastal stone plinth band
  ctx.fillStyle = "rgba(125, 118, 108, 0.25)";
  ctx.fillRect(0, 212, 256, 44);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createPoolTileTexture(baseHex = "#1498ac", groutHex = "#0c6e7e") {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = groutHex;
  ctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

export function createStoneCavaTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#6c7a89";
  ctx.fillRect(0, 0, 256, 256);

  const tones = ["#8e9eab", "#7b8a99", "#9aaab8", "#657482", "#adbcc9"];
  for (let y = 8; y < 256; y += 28) {
    for (let x = 8; x < 256; x += 34) {
      ctx.fillStyle = tones[(x + y) % tones.length];
      ctx.beginPath();
      const ox = ((y / 28) % 2) * 14;
      ctx.roundRect(x + ox - 12, y - 4, 28, 22, 6);
      ctx.fill();
      ctx.strokeStyle = "#485461";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createBrickCavaTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#c9b8a8";
  ctx.fillRect(0, 0, 256, 256);

  const rows = 12;
  const cols = 6;
  const h = 256 / rows;
  const w = 256 / cols;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (w / 2);
    for (let c = -1; c <= cols; c++) {
      ctx.fillStyle = (r + c) % 3 === 0 ? "#8d4739" : "#9f5544";
      ctx.fillRect(c * w + offset + 2, r * h + 2, w - 4, h - 4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createWaterCausticTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#1698ad";
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 200; i++) {
    const x = (Math.sin(i * 12.9898) * 0.5 + 0.5) * 512;
    const y = (Math.cos(i * 78.233) * 0.5 + 0.5) * 512;
    const r = 12 + (i % 28);
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, "rgba(195, 252, 255, 0.34)");
    g.addColorStop(0.55, "rgba(56, 215, 232, 0.14)");
    g.addColorStop(1, "rgba(22, 152, 173, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.5, 2.5);
  return tex;
}

export function createSignTexture(line1, line2 = "", bg = "#f7e7b4", fg = "#12263a", accent = "#eab308") {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 160);

  ctx.strokeStyle = fg;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 144);

  // Warning lightning icon badge on left
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(64, 34);
  ctx.lineTo(106, 118);
  ctx.lineTo(22, 118);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = fg;
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.fillStyle = fg;
  ctx.font = "bold 34px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(line1, 126, line2 ? 72 : 94);

  if (line2) {
    ctx.font = "600 28px system-ui, sans-serif";
    ctx.fillText(line2, 126, 118);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
