<script lang="ts">
  import { goto } from '$app/navigation';
  import { imageError } from '$lib/actions/imageError';
  import { language, translations } from '$lib/i18n';
  import type { Episode } from '$lib/types';

  let currentLang = $derived($language);

  let {
    episode,
    animeId = '',
    layout = 'slides',
  }: {
    episode: Episode;
    animeId?: string;
    layout?: 'slides' | 'grid';
  } = $props();

  const fallbackThumbnail = 'https://images.unsplash.com/photo-1618336753974-aae8e04506aa?q=80&w=600&auto=format&fit=crop';

  let primaryImage = $derived(episode.thumbnail || fallbackThumbnail);
  let hasImageError = $state(false);
  let imgSrc = $derived(hasImageError ? fallbackThumbnail : primaryImage);

  $effect(() => {
    // Restablece el fallback cuando cambia el episodio o su miniatura.
    const src = primaryImage;
    if (src) hasImageError = false;
  });

  function handleError() {
    hasImageError = true;
  }

  function handleClick() {
    if (episode._id && animeId) {
      goto(`/anime/${animeId}/episode/${episode._id}`);
    }
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    handleClick();
  }
</script>

<div
  onclick={handleClick}
  class="group flex cursor-pointer flex-col {layout === 'grid'
    ? 'w-full min-w-0 h-full'
    : 'snap-start shrink-0 w-64 sm:w-72 md:w-80'}"
  role="button"
  tabindex="0"
  aria-label={`${translations.animePage.watchEpisode[currentLang]} ${episode.episodeNumber}: ${episode.name || ''}`}
  onkeydown={handleKeydown}
>
  <div class="relative w-full aspect-video rounded-[var(--radius-card)] overflow-hidden bg-surface-raised border border-line mb-2">
    <img
      src={imgSrc}
      alt={episode.name}
      use:imageError={handleError}
      class="w-full h-full object-cover"
      loading="lazy"
    />

    <!-- Play Overlay -->
    <div
      class="absolute inset-0 flex items-center justify-center bg-black/20 opacity-100 transition-opacity duration-200 md:bg-white/[0.03] md:opacity-0 md:group-hover:opacity-100"
    >
      <div class="flex h-11 w-11 items-center justify-center rounded-full bg-accent">
        <svg class="w-6 h-6 fill-white ml-0.5" viewBox="0 0 24 24">
          <path d="M8 5v14l11-7z" />
        </svg>
      </div>
    </div>

    <!-- Episode Number Pill -->
    <div class="absolute bottom-2 right-2 rounded bg-black/80 px-2 py-0.5 font-mono text-[11px] text-white tabular">
      {translations.animePage.episode[currentLang]} {episode.episodeNumber}
    </div>
  </div>

  <h3 class="truncate text-sm font-medium text-ink transition-colors group-hover:text-accent-ink">
    {episode.episodeNumber}. {episode.name || `${translations.animePage.episode[currentLang]} ${episode.episodeNumber}`}
  </h3>
  {#if episode.synopsis}
    <p class="mt-0.5 line-clamp-1 text-xs text-ink-muted">{episode.synopsis}</p>
  {/if}
</div>
