import type { AdaptivePalette } from "./people";

interface RGB {
  r: number;
  g: number;
  b: number;
}

function rgbToHex({ r, g, b }: RGB): string {
  const toHex = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function rgbToHsl({ r, g, b }: RGB): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }

  return { h: h * 360, s, l };
}

function hslToRgb(h: number, s: number, l: number): RGB {
  const hn = (((h % 360) + 360) % 360) / 360;
  if (s === 0) {
    const v = Math.round(l * 255);
    return { r: v, g: v, b: v };
  }
  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return {
    r: Math.round(hue2rgb(p, q, hn + 1 / 3) * 255),
    g: Math.round(hue2rgb(p, q, hn) * 255),
    b: Math.round(hue2rgb(p, q, hn - 1 / 3) * 255),
  };
}

/**
 * Extracts a museum-grade, high-contrast adaptive editorial palette from any
 * CORS-enabled image URL. Always preserves breathable alabaster lightness and
 * strong typographic contrast while subtly shifting the canvas tint, ambient
 * aura, and accent ink to harmonize with the photography.
 */
export async function extractAdaptivePalette(
  imageUrl: string,
  fallback: AdaptivePalette
): Promise<AdaptivePalette> {
  if (typeof window === "undefined") return fallback;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";

    const timeout = window.setTimeout(() => resolve(fallback), 3500);

    img.onload = () => {
      window.clearTimeout(timeout);
      try {
        const size = 40;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) {
          resolve(fallback);
          return;
        }

        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);

        // Bucket pixels by hue (12 buckets of 30 deg) weighted by chromaticity
        const buckets = Array.from({ length: 12 }, () => ({
          r: 0,
          g: 0,
          b: 0,
          weight: 0,
        }));

        let totalR = 0;
        let totalG = 0;
        let totalB = 0;
        let totalCount = 0;

        for (let i = 0; i < data.length; i += 4) {
          const a = data[i + 3];
          if (a < 180) continue;
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];

          totalR += r;
          totalG += g;
          totalB += b;
          totalCount++;

          const { h, s, l } = rgbToHsl({ r, g, b });
          // Skip extreme near-black or blown-out white when picking dominant hue
          if (l < 0.1 || l > 0.92) continue;

          const weight = 0.25 + s * 2.2 * (1 - Math.abs(l - 0.5) * 1.1);
          const idx = Math.floor(((h % 360) / 360) * 12) % 12;
          buckets[idx].r += r * weight;
          buckets[idx].g += g * weight;
          buckets[idx].b += b * weight;
          buckets[idx].weight += weight;
        }

        const sorted = buckets
          .filter((b) => b.weight > 0.5)
          .sort((a, b) => b.weight - a.weight);

        if (sorted.length === 0 || totalCount === 0) {
          resolve(fallback);
          return;
        }

        const primaryRgb: RGB = {
          r: sorted[0].r / sorted[0].weight,
          g: sorted[0].g / sorted[0].weight,
          b: sorted[0].b / sorted[0].weight,
        };

        const primaryHsl = rgbToHsl(primaryRgb);

        // Derive subtle editorial alabaster canvas (very light, gently tinted)
        const canvasRgb = hslToRgb(
          primaryHsl.h,
          Math.min(0.24, Math.max(0.08, primaryHsl.s * 0.35)),
          0.955
        );
        const surfaceRgb = hslToRgb(
          primaryHsl.h,
          Math.min(0.18, Math.max(0.05, primaryHsl.s * 0.25)),
          0.985
        );

        // Deep harmonized editorial ink
        const inkRgb = hslToRgb(primaryHsl.h, Math.min(0.14, primaryHsl.s * 0.25), 0.1);
        const mutedRgb = hslToRgb(
          primaryHsl.h,
          Math.min(0.12, primaryHsl.s * 0.25),
          0.42
        );

        // Rich, readable accent color (AA contrast against alabaster)
        const accentRgb = hslToRgb(
          primaryHsl.h,
          Math.min(0.48, Math.max(0.22, primaryHsl.s * 0.72)),
          0.38
        );

        // Soft ambient glow
        const auraRgb = hslToRgb(
          primaryHsl.h,
          Math.min(0.52, Math.max(0.2, primaryHsl.s * 0.7)),
          0.56
        );

        // 4 tasteful swatches for the adaptive palette bar
        const swatches: string[] = [
          rgbToHex(
            hslToRgb(
              primaryHsl.h,
              Math.min(0.45, Math.max(0.2, primaryHsl.s * 0.75)),
              0.48
            )
          ),
          rgbToHex(
            hslToRgb(
              sorted[1]
                ? rgbToHsl({
                    r: sorted[1].r / sorted[1].weight,
                    g: sorted[1].g / sorted[1].weight,
                    b: sorted[1].b / sorted[1].weight,
                  }).h
                : (primaryHsl.h + 24) % 360,
              Math.min(0.32, Math.max(0.14, primaryHsl.s * 0.55)),
              0.74
            )
          ),
          rgbToHex(
            hslToRgb(
              primaryHsl.h,
              Math.min(0.35, Math.max(0.15, primaryHsl.s * 0.5)),
              0.28
            )
          ),
          rgbToHex(
            hslToRgb(
              primaryHsl.h,
              Math.min(0.22, Math.max(0.08, primaryHsl.s * 0.35)),
              0.9
            )
          ),
        ];

        resolve({
          canvas: rgbToHex(canvasRgb),
          surface: rgbToHex(surfaceRgb),
          ink: rgbToHex(inkRgb),
          muted: rgbToHex(mutedRgb),
          accent: rgbToHex(accentRgb),
          accentSoft: `rgba(${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}, 0.11)`,
          aura: `rgba(${auraRgb.r}, ${auraRgb.g}, ${auraRgb.b}, 0.17)`,
          hairline: `rgba(${inkRgb.r}, ${inkRgb.g}, ${inkRgb.b}, 0.09)`,
          swatches,
        });
      } catch {
        resolve(fallback);
      }
    };

    img.onerror = () => {
      window.clearTimeout(timeout);
      resolve(fallback);
    };

    img.src = imageUrl;
  });
}
