<script lang="ts">
  import { navigating, page } from '$app/state';
  import AnimeCard from '$lib/components/anime/AnimeCard.svelte';
  import AnimeGridSkeleton from '$lib/components/anime/AnimeGridSkeleton.svelte';
  import SearchBar from '$lib/components/ui/SearchBar.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import { language, translations } from '$lib/i18n';

  let { data } = $props();
  let currentLang = $derived($language);
  let query = $derived(data?.query || '');
  let results = $derived(data?.results || []);
  let savedAnimeListsMap = $derived(data?.savedAnimeListsMap || {});

  let pendingSearch = $derived(
    navigating.to?.url.pathname === page.url.pathname &&
      navigating.to?.url.search !== page.url.search
  );
  let showSkeleton = $state(false);

  $effect(() => {
    if (!pendingSearch) {
      showSkeleton = false;
      return;
    }

    const timer = setTimeout(() => {
      showSkeleton = true;
    }, 150);

    return () => clearTimeout(timer);
  });
</script>

<svelte:head>
  <title>{query ? `Búsqueda: ${query}` : 'Búsqueda'} - Mitteiru</title>
</svelte:head>

<div class="mx-auto max-w-7xl px-4 pb-16 pt-24 sm:px-6 sm:pt-28">
  <div class="mb-10">
    <h1 class="mb-3 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
      {translations.search.resultsFor[currentLang]} <span class="text-accent-ink">"{query}"</span>
    </h1>
    <p class="text-sm text-ink-muted tabular sm:text-base">
      {#if pendingSearch}
        {translations.search.searching[currentLang]}
      {:else if results.length === 1}
        {translations.search.resultsOne[currentLang]}
      {:else}
        {translations.search.resultsMany[currentLang]} {results.length} {translations.search.matches[currentLang]}
      {/if}
    </p>
  </div>

  <div class="mb-8 max-w-md">
    <SearchBar placeholder={translations.search.placeholder[currentLang]} initialQuery={query} />
  </div>

  {#if showSkeleton}
    <AnimeGridSkeleton count={10} />
  {:else if results.length > 0}
    <div class="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
      {#each results as anime, index (anime._id)}
        <AnimeCard
          {anime}
          {index}
          savedListName={savedAnimeListsMap[anime._id]}
        />
      {/each}
    </div>
  {:else}
    <EmptyState
      variant="search"
      title={translations.search.emptyTitle[currentLang]}
      description={translations.search.emptyDescription[currentLang]}
    >
      {#snippet action()}
        <a
          href="/directory"
          class="inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-control)] bg-accent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
        >
          {translations.search.browseAll[currentLang]}
        </a>
      {/snippet}
    </EmptyState>
  {/if}
</div>
