/**
 * Color de acento derivado de la portada de cada anime (regla AniList).
 *
 * No se decodifica la imagen en el servidor: un hash FNV-1a determinista de la
 * URL de portada (o del título como respaldo) produce un matiz estable por
 * anime. La luminosidad se fija para que el acento sea legible sobre el canvas
 * oscuro y para que el fondo teñido no compita con el arte.
 */
export interface MediaPalette {
  hue: number;
  background: string;
  accent: string;
}

const FALLBACK_SEED = 'mitteiru';

function hashString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function mediaPalette(seed: string | null | undefined): MediaPalette {
  const normalized = (seed || '').trim() || FALLBACK_SEED;
  const hue = hashString(normalized) % 360;
  return {
    hue,
    background: `hsl(${hue} 38% 13%)`,
    accent: `hsl(${hue} 68% 68%)`
  };
}

/** Devuelve las custom properties CSS listas para un atributo `style`. */
export function mediaStyle(seed: string | null | undefined): string {
  const palette = mediaPalette(seed);
  return `--media-background: ${palette.background}; --media-accent: ${palette.accent};`;
}

function rgbToHue(r: number, g: number, b: number): number {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  if (delta === 0) return 0;

  let hue: number;
  if (max === r) {
    hue = ((g - b) / delta) % 6;
  } else if (max === g) {
    hue = (b - r) / delta + 2;
  } else {
    hue = (r - g) / delta + 4;
  }
  return (hue * 60 + 360) % 360;
}

const HUE_BUCKETS = 12;

/**
 * Extrae una paleta legible a partir de píxeles RGBA (ImageData).
 *
 * Los píxeles transparentes, casi negros, casi blancos y grises no votan:
 * el matiz dominante se elige ponderando saturación y luminosidad media.
 * La luminosidad de salida queda fijada (fondo 13%, acento 68%) para que el
 * resultado sea legible sobre el canvas oscuro sin importar la portada.
 * Devuelve `null` si la imagen no aporta matiz (p. ej. una portada en grises).
 */
export function paletteFromPixels(
  data: Uint8ClampedArray | readonly number[]
): MediaPalette | null {
  const buckets = Array.from({ length: HUE_BUCKETS }, () => ({
    weight: 0,
    r: 0,
    g: 0,
    b: 0
  }));
  let sampled = 0;

  for (let index = 0; index + 3 < data.length; index += 4) {
    const alpha = data[index + 3];
    if (alpha < 128) continue;

    const r = data[index];
    const g = data[index + 1];
    const b = data[index + 2];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const lightness = (max + min) / 510;

    const delta = max - min;
    const saturation = max === 0 ? 0 : delta / max;
    // Fondo blanco/negro y grises no definen un matiz de marca.
    if (max < 16 || min > 244 || saturation < 0.08) continue;

    const hue = rgbToHue(r, g, b);
    const bucketIndex = Math.min(
      HUE_BUCKETS - 1,
      Math.floor(hue / (360 / HUE_BUCKETS))
    );
    const weight = (0.35 + saturation * 0.65) * (1 - Math.abs(lightness - 0.5) * 1.1);
    const bucket = buckets[bucketIndex];
    bucket.weight += weight;
    bucket.r += r * weight;
    bucket.g += g * weight;
    bucket.b += b * weight;
    sampled += 1;
  }

  if (sampled === 0) return null;

  let top = buckets[0];
  for (const bucket of buckets) {
    if (bucket.weight > top.weight) top = bucket;
  }
  if (top.weight <= 0) return null;

  const hue = Math.round(rgbToHue(top.r / top.weight, top.g / top.weight, top.b / top.weight));
  return {
    hue,
    background: `hsl(${hue} 38% 13%)`,
    accent: `hsl(${hue} 68% 68%)`
  };
}

