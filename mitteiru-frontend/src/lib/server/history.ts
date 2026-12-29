import type { Anime } from '$lib/types';

export interface ContinueWatchingItem {
  anime: Anime;
  episodeNumber: number;
  totalEpisodes: number;
  percent: number;
  watchedAt: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isAnimeLike(value: unknown): value is Anime {
  return (
    isRecord(value) &&
    typeof value._id === 'string' &&
    typeof value.name === 'string'
  );
}

function toPositiveNumber(value: unknown, fallback: number): number {
  const parsed =
    typeof value === 'number'
      ? value
      : typeof value === 'string'
        ? Number.parseInt(value, 10)
        : Number.NaN;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function toTimestamp(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = new Date(value).getTime();
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
}

/**
 * Normaliza la respuesta de historial del backend a entradas planas.
 * El backend agrupa por fecha (`{ date, animes: [...] }`); se tolera también
 * un arreglo directo de animes.
 */
export function parseHistoryResponse(response: unknown): ContinueWatchingItem[] {
  let groups: unknown = response;
  if (isRecord(response)) {
    groups = response.animes ?? response.lists ?? response.history ?? [];
  }
  if (!Array.isArray(groups)) return [];

  const items: ContinueWatchingItem[] = [];

  for (const group of groups) {
    if (!isRecord(group)) continue;

    const groupDate = toTimestamp(group.date) || toTimestamp(group.watchedAt);
    const rawAnimes: unknown[] = Array.isArray(group.animes)
      ? group.animes
      : group.anime || isAnimeLike(group)
        ? [group]
        : [];

    for (const raw of rawAnimes) {
      if (!isRecord(raw)) continue;

      const animeSource = isRecord(raw.anime) ? raw.anime : raw;
      if (!isAnimeLike(animeSource)) continue;

      const episodeNumber = toPositiveNumber(
        raw.episodeNumber ?? raw.episode ?? raw.progressEpisode,
        1
      );
      const totalEpisodes = toPositiveNumber(
        raw.totalEpisodes ?? (isRecord(raw.anime) ? raw.anime.totalEpisodes : undefined),
        12
      );
      const watchedAt = toTimestamp(raw.watchedAt) || groupDate;

      items.push({
        anime: animeSource,
        episodeNumber,
        totalEpisodes,
        percent: Math.min(100, Math.max(1, Math.round((episodeNumber / totalEpisodes) * 100))),
        watchedAt
      });
    }
  }

  return items;
}

/** Deduplica por anime, conserva lo último visto y limita la fila. */
export function continueWatchingFromHistory(response: unknown, limit = 6): ContinueWatchingItem[] {
  const byAnime = new Map<string, ContinueWatchingItem>();

  for (const item of parseHistoryResponse(response)) {
    const existing = byAnime.get(item.anime._id);
    if (!existing || item.watchedAt > existing.watchedAt) {
      byAnime.set(item.anime._id, item);
    }
  }

  return [...byAnime.values()].sort((a, b) => b.watchedAt - a.watchedAt).slice(0, limit);
}
