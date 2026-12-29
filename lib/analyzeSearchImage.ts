export type DominantColor = {
  r: number;
  g: number;
  b: number;
  hex: string;
  weight: number;
  name: string;
};

export type ImageSearchAnalysis = {
  colors: DominantColor[];
  queryHints: string[];
  previewDataUrl: string;
};

const NAMED: Array<{ name: string; r: number; g: number; b: number }> = [
  { name: 'black', r: 20, g: 20, b: 20 },
  { name: 'white', r: 245, g: 245, b: 245 },
  { name: 'grey', r: 140, g: 140, b: 140 },
  { name: 'silver', r: 192, g: 192, b: 192 },
  { name: 'red', r: 200, g: 40, b: 40 },
  { name: 'maroon', r: 128, g: 0, b: 32 },
  { name: 'orange', r: 230, g: 120, b: 40 },
  { name: 'gold', r: 200, g: 160, b: 50 },
  { name: 'yellow', r: 230, g: 200, b: 50 },
  { name: 'green', r: 40, g: 150, b: 70 },
  { name: 'teal', r: 15, g: 118, b: 110 },
  { name: 'blue', r: 40, g: 90, b: 200 },
  { name: 'navy', r: 20, g: 40, b: 90 },
  { name: 'purple', r: 120, g: 50, b: 160 },
  { name: 'pink', r: 230, g: 120, b: 160 },
  { name: 'brown', r: 120, g: 75, b: 40 },
  { name: 'beige', r: 210, g: 190, b: 160 },
  { name: 'cream', r: 245, g: 240, b: 220 },
];

function dist(a: { r: number; g: number; b: number }, b: { r: number; g: number; b: number }) {
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

export function nearestColorName(r: number, g: number, b: number): string {
  let best = NAMED[0];
  let bestD = Infinity;
  for (const c of NAMED) {
    const d = dist({ r, g, b }, c);
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  }
  return best.name;
}

function toHex(r: number, g: number, b: number) {
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not read that image.'));
    img.src = src;
  });
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Could not read that image.'));
    };
    reader.onerror = () => reject(new Error('Could not read that image.'));
    reader.readAsDataURL(file);
  });
}

/** Sample pixels → top weighted colors (client-side visual understanding). */
export async function analyzeSearchImage(file: File): Promise<ImageSearchAnalysis> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a photo (JPEG, PNG, or WebP).');
  }
  if (file.size > 8 * 1024 * 1024) {
    throw new Error('Image is too large (max 8MB).');
  }

  const previewDataUrl = await fileToDataUrl(file);
  const img = await loadImage(previewDataUrl);
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Image analysis unavailable in this browser.');

  ctx.drawImage(img, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);

  // Quantize to 4-bit buckets to cluster
  const buckets = new Map<string, { r: number; g: number; b: number; n: number }>();
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a < 200) continue;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    // Skip near-white backgrounds often present in product photos
    if (r > 245 && g > 245 && b > 245) continue;
    const key = `${r >> 4}-${g >> 4}-${b >> 4}`;
    const cur = buckets.get(key);
    if (cur) {
      cur.r += r;
      cur.g += g;
      cur.b += b;
      cur.n += 1;
    } else {
      buckets.set(key, { r, g, b, n: 1 });
    }
  }

  const total = [...buckets.values()].reduce((s, v) => s + v.n, 0) || 1;
  const colors = [...buckets.values()]
    .map((v) => {
      const r = Math.round(v.r / v.n);
      const g = Math.round(v.g / v.n);
      const b = Math.round(v.b / v.n);
      return {
        r,
        g,
        b,
        hex: toHex(r, g, b),
        weight: v.n / total,
        name: nearestColorName(r, g, b),
      };
    })
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 4);

  const topNames = [...new Set(colors.filter((c) => c.weight > 0.08).map((c) => c.name))];
  const queryHints = topNames.slice(0, 2);

  return { colors, queryHints, previewDataUrl };
}

export function colorDistanceHex(a: string, b: string): number {
  const pa = parseHex(a);
  const pb = parseHex(b);
  if (!pa || !pb) return 999;
  return dist(pa, pb);
}

function parseHex(hex: string): { r: number; g: number; b: number } | null {
  const h = hex.replace('#', '').trim();
  if (h.length === 3) {
    return {
      r: parseInt(h[0] + h[0], 16),
      g: parseInt(h[1] + h[1], 16),
      b: parseInt(h[2] + h[2], 16),
    };
  }
  if (h.length !== 6) return null;
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  };
}
