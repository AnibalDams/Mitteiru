import type { PageServerLoad } from './$types';
import type { Anime } from '$lib/types';
import { serverApi } from '$lib/server/api';

function uniqueSorted(values: (string | number | undefined | null)[], numericDesc = false): string[] {
  const set = new Set<string>();
  for (const value of values) {
    if (value === undefined || value === null) continue;
    const text = String(value).trim();
    if (text) set.add(text);
  }
  const list = Array.from(set);
  return numericDesc
    ? list.sort((a, b) => Number(b) - Number(a))
    : list.sort((a, b) => a.localeCompare(b, 'es'));
}

export const load: PageServerLoad = async ({ url }) => {
  const genre = url.searchParams.get('genre') || '';
  const studio = url.searchParams.get('studio') || '';
  const year = url.searchParams.get('year') || '';
  const status = url.searchParams.get('status') || '';
  const sort = url.searchParams.get('sort') || 'newest';
  const page = parseInt(url.searchParams.get('page') || '1', 10);

  const api = serverApi();

  const [animesRes, genresRes, allAnimesRes] = await Promise.all([
    api.getFilteredAnimes({ genre, studio, year, status, sort, page, limit: 15 }),
    api.getAllGenres(),
    api.getAllAnimes()
  ]);

  const genresData = Array.isArray(genresRes) ? genresRes : (genresRes as any)?.genres || [];
  const genres = genresData.map((g: any) => g.name).filter(Boolean);

  // Los filtros de año y estudio se alimentan del catálogo completo, no de la
  // página actual: si no, al filtrar solo quedarían los valores de esos 15 resultados.
  const allAnimes: Anime[] = Array.isArray(allAnimesRes)
    ? allAnimesRes
    : (allAnimesRes as { animes?: Anime[] })?.animes || [];

  const years = uniqueSorted(
    allAnimes.map((anime) => anime.releaseYear),
    true
  );
  const studios = uniqueSorted(allAnimes.map((anime) => anime.studio));

  return {
    animes: animesRes.animes || [],
    genres,
    years,
    studios,
    pagination: animesRes.pagination || {
      currentPage: page,
      totalPages: 1,
      totalItems: 0,
      itemsPerPage: 15,
      hasNextPage: false,
      hasPrevPage: false
    },
    filters: { genre, studio, year, status, sort }
  };
};
