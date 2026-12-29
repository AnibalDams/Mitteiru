import type { PageServerLoad } from './$types';
import { serverApi } from '$lib/server/api';
import { continueWatchingFromHistory, type ContinueWatchingItem } from '$lib/server/history';

export const load: PageServerLoad = async ({ locals, parent }) => {
  const api = serverApi();

  const [{ profileId }, latestRes, randomRes, popularRes, mostLikedRes] = await Promise.all([
    parent(),
    api.getLatestAnimes(),
    api.getRandomAnime(),
    api.getPopularAnimes(),
    api.getMostLikedAnimes()
  ]);

  const latestAnimes = latestRes.animes || [];
  const featuredAnime = randomRes.animes || latestAnimes[0] || null;
  const popularAnimes = popularRes.animes || [];
  const mostLikedAnimes = mostLikedRes.animes || [];

  // Fila "Continuar viendo": solo con sesión y perfil activo. Un fallo de
  // historial no debe tumbar la home, así que se degrada a fila vacía.
  let continueWatching: ContinueWatchingItem[] = [];
  if (locals.token && profileId) {
    try {
      const historyRes = await serverApi(locals.token).getHistory(profileId);
      continueWatching = continueWatchingFromHistory(historyRes, 6);
    } catch {
      continueWatching = [];
    }
  }

  return {
    featuredAnime,
    latestAnimes,
    popularAnimes,
    mostLikedAnimes,
    continueWatching
  };
};
