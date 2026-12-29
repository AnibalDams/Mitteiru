import {
  mediaPalette,
  paletteFromPixels,
  type MediaPalette
} from '$lib/utils/mediaColor';

export interface CoverColorParams {
  seed: string;
  onError?: () => void;
}

const PALETTE_CACHE_PREFIX = 'mitteiru:cover-palette:v1:';
const NOCORS_PREFIX = 'mitteiru:cover-nocors:v1:';

function storageGet(key: string): string | null {
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function storageSet(key: string, value: string): void {
  try {
    window.sessionStorage.setItem(key, value);
  } catch {
    // Almacenamiento no disponible (modo privado/cuota): se opera sin caché.
  }
}

function isPalette(value: unknown): value is MediaPalette {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.hue === 'number' &&
    typeof record.background === 'string' &&
    typeof record.accent === 'string'
  );
}

function resolveUrl(url: string): URL | null {
  try {
    return new URL(url, window.location.href);
  } catch {
    return null;
  }
}

function isSameOrigin(url: string): boolean {
  const parsed = resolveUrl(url);
  return parsed !== null && parsed.origin === window.location.origin;
}

function hostOf(url: string): string | null {
  return resolveUrl(url)?.hostname ?? null;
}

function readCachedPalette(url: string): MediaPalette | null {
  const raw = storageGet(PALETTE_CACHE_PREFIX + url);
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return isPalette(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function cachePalette(url: string, palette: MediaPalette): void {
  storageSet(PALETTE_CACHE_PREFIX + url, JSON.stringify(palette));
}

function wasNoCorsHost(url: string): boolean {
  const host = hostOf(url);
  return host !== null && storageGet(NOCORS_PREFIX + host) === '1';
}

function rememberNoCorsHost(url: string): void {
  const host = hostOf(url);
  if (host !== null) storageSet(NOCORS_PREFIX + host, '1');
}

/**
 * Dibuja la portada en un lienzo mínimo y extrae su matiz dominante.
 * Si el host no permite CORS el lienzo queda contaminado y se devuelve null.
 */
function sampleImagePalette(image: HTMLImageElement): MediaPalette | null {
  if (!image.naturalWidth || !image.naturalHeight) return null;
  try {
    const size = 32;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) return null;
    context.drawImage(image, 0, 0, size, size);
    const { data } = context.getImageData(0, 0, size, size);
    return paletteFromPixels(data);
  } catch {
    return null;
  }
}

/**
 * Acción para imágenes de portada: deriva `--media-background` y
 * `--media-accent` del color real de la portada y los aplica al ancestro
 * `[data-media-scope]`.
 *
 * - Carga la imagen en modo CORS (`crossorigin="anonymous"`) para poder leer
 *   sus píxeles; si el host no lo permite, reintenta una vez sin CORS y usa la
 *   paleta determinista de respaldo sin romper la imagen.
 * - Cachea la paleta muestreada por URL y recuerda los hosts sin CORS en
 *   `sessionStorage` para no repetir el intento fallido.
 * - Nunca descarga recursos extra: muestrea la misma imagen ya visible.
 */
export function coverImage(node: HTMLImageElement, params: CoverColorParams) {
  let current: CoverColorParams = params;
  let retried = false;
  const scope =
    node.closest<HTMLElement>('[data-media-scope]') ?? node.parentElement;

  function applyPalette(palette: MediaPalette): void {
    if (!scope) return;
    scope.style.setProperty('--media-background', palette.background);
    scope.style.setProperty('--media-accent', palette.accent);
  }

  function sourceUrl(): string {
    return node.currentSrc || node.src || node.getAttribute('src') || '';
  }

  function retryWithoutCors(): boolean {
    if (retried) return false;
    retried = true;
    rememberNoCorsHost(sourceUrl());
    node.removeAttribute('crossorigin');
    const raw = node.getAttribute('src');
    if (raw) node.src = raw;
    return true;
  }

  function handleLoad(): void {
    const url = sourceUrl();
    if (!url) return;

    const cached = readCachedPalette(url);
    if (cached) {
      applyPalette(cached);
      return;
    }

    const readable = isSameOrigin(url) || node.crossOrigin === 'anonymous';
    if (readable) {
      const sampled = sampleImagePalette(node);
      if (sampled) {
        cachePalette(url, sampled);
        applyPalette(sampled);
        return;
      }
    }

    applyPalette(mediaPalette(current.seed || url));
  }

  function handleError(): void {
    if (
      !retried &&
      node.crossOrigin === 'anonymous' &&
      !isSameOrigin(node.src)
    ) {
      if (retryWithoutCors()) return;
    }

    if (!retried) {
      applyPalette(mediaPalette(current.seed || sourceUrl()));
    }
    current.onError?.();
  }

  node.addEventListener('load', handleLoad);
  node.addEventListener('error', handleError);

  // Si ya sabíamos que este host no envía CORS, evitamos el intento fallido.
  const initialRaw = node.getAttribute('src');
  if (
    initialRaw &&
    node.crossOrigin === 'anonymous' &&
    !isSameOrigin(initialRaw) &&
    wasNoCorsHost(initialRaw)
  ) {
    retried = true;
    node.removeAttribute('crossorigin');
    node.src = initialRaw;
  }

  if (node.complete && node.getAttribute('src')) {
    if (node.naturalWidth > 0) handleLoad();
    else handleError();
  }

  return {
    update(next: CoverColorParams): void {
      const seedChanged = next.seed !== current.seed;
      current = next;
      if (!seedChanged) return;

      retried = false;
      const raw = node.getAttribute('src');
      if (!raw) return;
      if (!wasNoCorsHost(raw) && node.getAttribute('crossorigin') === null) {
        node.setAttribute('crossorigin', 'anonymous');
        node.src = raw;
      }
    },
    destroy(): void {
      node.removeEventListener('load', handleLoad);
      node.removeEventListener('error', handleError);
    }
  };
}
