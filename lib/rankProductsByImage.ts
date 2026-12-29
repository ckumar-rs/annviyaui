import type { Product } from '@/services/productService';
import { type DominantColor, colorDistanceHex } from '@/lib/analyzeSearchImage';

export type ImageSearchMatch = {
  query: string;
  matchedColorName?: string;
  topProductIds: string[];
  confidence: 'high' | 'medium' | 'low';
};

/**
 * Rank catalog items by how close their DB colorHex swatches are to the photo palette.
 */
export function rankProductsByImage(
  products: Product[],
  colors: DominantColor[],
  queryHints: string[]
): ImageSearchMatch {
  const primary = colors[0];
  if (!primary) {
    return {
      query: queryHints[0] || '',
      topProductIds: [],
      confidence: 'low',
    };
  }

  type Scored = { id: string; score: number; colorName?: string; category?: string; name: string };
  const scored: Scored[] = [];

  for (const p of products) {
    let best = Infinity;
    let bestColorName: string | undefined;
    const hexMap = p.colorHex || {};
    const entries = Object.entries(hexMap);

    if (entries.length > 0) {
      for (const [colorName, hex] of entries) {
        for (const c of colors.slice(0, 3)) {
          const d = colorDistanceHex(hex, c.hex);
          const weighted = d / Math.max(c.weight, 0.05);
          if (weighted < best) {
            best = weighted;
            bestColorName = colorName;
          }
        }
      }
    } else if (p.colors?.length) {
      for (const colorName of p.colors) {
        const lower = colorName.toLowerCase();
        const nameHit = colors.some(
          (c) => lower.includes(c.name) || c.name.includes(lower)
        );
        if (nameHit && best > 80) {
          best = 80;
          bestColorName = colorName;
        }
      }
    }

    if (best < 220) {
      scored.push({
        id: p.id,
        score: best,
        colorName: bestColorName,
        category: p.category,
        name: p.name,
      });
    }
  }

  scored.sort((a, b) => a.score - b.score);
  const top = scored.slice(0, 8);
  const bestHit = top[0];

  let query = queryHints[0] || primary.name;
  if (bestHit?.colorName) {
    query = bestHit.colorName;
  } else if (bestHit?.category && queryHints[0]) {
    query = `${queryHints[0]} ${bestHit.category}`.trim();
  }

  // Prefer a product-word when confidence is high (e.g. "Black" + towel category)
  if (bestHit && bestHit.score < 55 && bestHit.category) {
    const catWord = bestHit.category.split(/[&/]/)[0]?.trim().split(/\s+/)[0];
    if (catWord && catWord.length > 2) {
      query = `${bestHit.colorName || queryHints[0] || primary.name} ${catWord}`.trim();
    }
  }

  const confidence: ImageSearchMatch['confidence'] =
    bestHit && bestHit.score < 45 ? 'high' : bestHit && bestHit.score < 90 ? 'medium' : 'low';

  return {
    query,
    matchedColorName: bestHit?.colorName,
    topProductIds: top.map((t) => t.id),
    confidence,
  };
}
