import { describe, expect, it } from 'vitest';
import { continueWatchingFromHistory, parseHistoryResponse } from './history';

const baseAnime = (id: string, name: string) => ({
  _id: id,
  name,
  japaneseName: '',
  synopsis: '',
  releaseYear: '2024',
  studio: 'Studio',
  cover: '',
  image: '',
  onGoing: 0,
  genres: []
});

describe('parseHistoryResponse', () => {
  it('aplana grupos por fecha y calcula el progreso', () => {
    const response = {
      animes: [
        {
          date: '2026-01-02T00:00:00.000Z',
          animes: [{ ...baseAnime('a1', 'Uno'), episodeNumber: 3, totalEpisodes: 12 }]
        },
        {
          date: '2026-01-01T00:00:00.000Z',
          animes: [{ ...baseAnime('a2', 'Dos'), episode: 2, totalEpisodes: 10 }]
        }
      ]
    };

    const items = parseHistoryResponse(response);
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({ episodeNumber: 3, totalEpisodes: 12, percent: 25 });
    expect(items[1]).toMatchObject({ episodeNumber: 2, totalEpisodes: 10, percent: 20 });
  });

  it('ignora entradas sin forma de anime y respuestas inválidas', () => {
    expect(parseHistoryResponse(null)).toEqual([]);
    expect(parseHistoryResponse({ message: 'ok' })).toEqual([]);
    expect(
      parseHistoryResponse({
        animes: [{ date: '2026-01-01', animes: [{ foo: 'bar' }, null] }]
      })
    ).toEqual([]);
  });

  it('tolera un arreglo plano de animes', () => {
    const items = parseHistoryResponse([
      { date: '2026-01-01', animes: [{ ...baseAnime('a1', 'Uno'), watchedAt: 123 }] }
    ]);
    expect(items[0].watchedAt).toBe(123);
  });
});

describe('continueWatchingFromHistory', () => {
  it('deduplica por anime, conserva lo último visto y ordena por fecha', () => {
    const response = {
      animes: [
        {
          date: '2026-01-01T00:00:00.000Z',
          animes: [{ ...baseAnime('a1', 'Uno'), episodeNumber: 1 }]
        },
        {
          date: '2026-01-03T00:00:00.000Z',
          animes: [{ ...baseAnime('a2', 'Dos'), episodeNumber: 4 }]
        },
        {
          date: '2026-01-02T00:00:00.000Z',
          animes: [{ ...baseAnime('a1', 'Uno'), episodeNumber: 2 }]
        }
      ]
    };

    const items = continueWatchingFromHistory(response, 6);
    expect(items.map((item) => item.anime._id)).toEqual(['a2', 'a1']);
    expect(items[1].episodeNumber).toBe(2);
  });

  it('respeta el límite de la fila', () => {
    const groups = Array.from({ length: 8 }, (_, index) => ({
      date: new Date(2026, 0, index + 1).toISOString(),
      animes: [{ ...baseAnime(`a${index}`, `Anime ${index}`), episodeNumber: 1 }]
    }));
    expect(continueWatchingFromHistory({ animes: groups }, 6)).toHaveLength(6);
  });
});
