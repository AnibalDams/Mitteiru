<script lang="ts">
  import { goto } from '$app/navigation';
  import { language, translations } from '$lib/i18n';
  import AnimeCard from '$lib/components/anime/AnimeCard.svelte';
  import MediaRow from '$lib/components/anime/MediaRow.svelte';
  import Button from '$lib/components/ui/Button.svelte';

  let { data } = $props();
  let currentLang = $derived($language);

  let featured = $derived(data?.featuredAnime);
  let latest = $derived(data?.latestAnimes || []);
  let popular = $derived(data?.popularAnimes || []);
  let mostLiked = $derived(data?.mostLikedAnimes || []);
  let continueWatching = $derived(data?.continueWatching || []);
  let savedAnimeListsMap = $derived(data?.savedAnimeListsMap || {});

  let heroImage = $derived(featured?.image || featured?.horizontalImage || featured?.cover || '');
  let showAltTitle = $derived(
    Boolean(featured?.japaneseName) &&
      featured.japaneseName.trim().toLowerCase() !== (featured?.name || '').trim().toLowerCase()
  );

  const cardWidth =
    'w-[42vw] max-w-[180px] shrink-0 snap-start md:w-auto md:max-w-none';
</script>

<svelte:head>
  <title>Mitteiru</title>
</svelte:head>

<!-- Hero Section -->
<header class="relative flex min-h-[460px] w-full items-end overflow-hidden md:h-[78vh] md:max-h-[760px] md:min-h-[560px] md:items-center">
  {#if heroImage}
    <img
      src={heroImage}
      alt={featured?.name || ''}
      class="absolute inset-0 h-full w-full object-cover object-center opacity-80"
      fetchpriority="high"
    />
  {/if}

  <!-- Degradado neutro para legibilidad; sin él la mitad izquierda no se lee. -->
  <div class="absolute inset-0 bg-gradient-to-t from-surface via-surface/75 to-surface/25 md:bg-gradient-to-r md:from-surface md:via-surface/85 md:to-transparent"></div>
  <div class="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-surface to-transparent"></div>

  {#if featured}
    <div class="relative z-10 mx-auto w-full max-w-7xl px-4 pb-8 pt-24 sm:px-6 md:py-0">
      <div class="max-w-2xl">
        <p class="animate-slide-up mb-3 text-sm font-medium text-accent-ink">
          {translations.hero.featured[currentLang]}
        </p>

        <h1 class="animate-slide-up mb-2 line-clamp-2 break-words text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-5xl lg:text-6xl" style="animation-delay: 40ms">
          {featured.name}
        </h1>

        {#if showAltTitle}
          <p
            class="animate-slide-up mb-2 line-clamp-1 text-sm text-ink-muted sm:text-base"
            style="animation-delay: 70ms"
          >
            {featured.japaneseName}
          </p>
        {/if}

        <p
          class="animate-slide-up mb-4 flex flex-wrap items-center gap-x-2 font-mono text-xs text-ink-muted tabular sm:text-sm"
          style="animation-delay: 90ms"
        >
          {#if featured.releaseYear}<span>{featured.releaseYear}</span>{/if}
          {#if featured.studio}<span aria-hidden="true">·</span><span>{featured.studio}</span>{/if}
          <span aria-hidden="true">·</span>
          <span>{translations.directory[featured.onGoing ? 'releasing' : 'finished'][currentLang]}</span>
        </p>

        {#if featured.genres && featured.genres.length > 0}
          <p
            class="animate-slide-up mb-4 text-sm text-ink-muted"
            style="animation-delay: 110ms"
          >
            {featured.genres.slice(0, 3).join(' · ')}
          </p>
        {/if}

        {#if featured.synopsis}
          <p
            class="animate-slide-up mb-6 line-clamp-2 max-w-xl text-sm leading-relaxed text-ink-muted sm:line-clamp-3 sm:text-base"
            style="animation-delay: 130ms"
          >
            {featured.synopsis}
          </p>
        {/if}

        <div class="animate-slide-up flex flex-wrap items-center gap-3" style="animation-delay: 160ms">
          <Button
            variant="primary"
            size="lg"
            onclick={() => goto(`/anime/${featured._id}#episodes`)}
          >
            <svg class="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M8 5v14l11-7z" />
            </svg>
            {translations.hero.watchNow[currentLang]}
          </Button>

          <a
            href={`/anime/${featured._id}`}
            class="inline-flex min-h-11 items-center justify-center gap-2 rounded-[var(--radius-control)] border border-line-strong bg-white/[0.04] px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-white/[0.08] max-md:min-h-11"
          >
            <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {translations.hero.moreDetails[currentLang]}
          </a>
        </div>
      </div>
    </div>
  {/if}
</header>

<!-- Main Catalog Content -->
<div class="relative mx-auto max-w-7xl space-y-10 px-4 py-10 sm:space-y-14 sm:px-6 sm:py-14">
  {#if continueWatching.length > 0}
    <MediaRow
      title={translations.home.continueWatching[currentLang]}
      viewAllHref="/history"
      viewAllLabel={translations.home.viewAll[currentLang]}
    >
      {#each continueWatching as item, index (item.anime._id)}
        <AnimeCard
          anime={item.anime}
          {index}
          class={cardWidth}
          savedListName={savedAnimeListsMap[item.anime._id]}
          progress={{
            ep: item.episodeNumber,
            total: item.totalEpisodes,
            percent: item.percent
          }}
        />
      {/each}
    </MediaRow>
  {/if}

  {#if latest.length > 0}
    <MediaRow
      title={translations.home.latestReleases[currentLang]}
      viewAllHref="/directory"
      viewAllLabel={translations.home.viewAll[currentLang]}
    >
      {#each latest.slice(0, 6) as anime, index (anime._id)}
        <AnimeCard
          {anime}
          {index}
          class={cardWidth}
          savedListName={savedAnimeListsMap[anime._id]}
        />
      {/each}
    </MediaRow>
  {/if}

  {#if popular.length > 0}
    <MediaRow
      title={translations.home.mostPopular[currentLang]}
      viewAllHref="/directory"
      viewAllLabel={translations.home.viewAll[currentLang]}
      delay={80}
    >
      {#each popular.slice(0, 6) as anime, index (anime._id)}
        <AnimeCard
          {anime}
          {index}
          class={cardWidth}
          savedListName={savedAnimeListsMap[anime._id]}
        />
      {/each}
    </MediaRow>
  {/if}

  {#if mostLiked.length > 0}
    <MediaRow
      title={translations.home.mostLiked[currentLang]}
      viewAllHref="/directory"
      viewAllLabel={translations.home.viewAll[currentLang]}
      delay={160}
    >
      {#each mostLiked.slice(0, 6) as anime, index (anime._id)}
        <AnimeCard
          {anime}
          {index}
          class={cardWidth}
          savedListName={savedAnimeListsMap[anime._id]}
          likesCount={anime.likes}
        />
      {/each}
    </MediaRow>
  {/if}
</div>
