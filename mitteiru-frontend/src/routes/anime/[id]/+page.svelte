<script lang="ts">
  import { onDestroy } from 'svelte';
  import { language, translations } from '$lib/i18n';
  import { api } from '$lib/api/client';
  import { invalidateAll, goto } from '$app/navigation';
  import EpisodeCard from '$lib/components/anime/EpisodeCard.svelte';
  import Button from '$lib/components/ui/Button.svelte';
  import Modal from '$lib/components/ui/Modal.svelte';
  import Badge from '$lib/components/ui/Badge.svelte';
  import Markdown from '$lib/components/ui/Markdown.svelte';
  import { toastError, toastInfo, toastSuccess } from '$lib/stores/toast';
  import { mediaStyle } from '$lib/utils/mediaColor';
  import { coverImage } from '$lib/actions/coverColor';

  let { data } = $props();
  let currentLang = $derived($language);

  let anime = $derived(data?.anime);
  let showAltTitle = $derived.by(() => {
    const alt = anime?.japaneseName?.trim().toLowerCase();
    const name = (anime?.name || '').trim().toLowerCase();
    return Boolean(alt) && alt !== name;
  });
  let episodes = $derived(data?.episodes || []);
  let reviews = $derived(data?.reviews || []);
  let userLists = $derived(data?.userLists || []);
  let initialSavedListIds = $derived(data?.savedInListIds || []);
  let activeSavedListIds = $state<string[]>([]);
  
  $effect(() => {
    activeSavedListIds = [...initialSavedListIds];
  });

  let profileId = $derived(data?.profileId);
  let sourcesEnabled = $derived(data?.sourcesEnabled ?? false);
  // El modal de listas solo está operativo con sesión y perfil; si falta alguno,
  // la página muestra un acceso a /login o /selectprofile en su lugar.
  let canManageLists = $derived(Boolean(data?.user && profileId));
  // Destino del placeholder: vuelve a este anime al terminar login o selección de perfil.
  let saveListCtaHref = $derived.by(() => {
    const target = `/anime/${anime?._id ?? ''}`;
    const base = data?.user ? '/selectprofile' : '/login';
    return `${base}?next=${encodeURIComponent(target)}`;
  });

  let isListModalOpen = $state(false);
  let episodeViewMode = $state<'slides' | 'grid'>('slides');
  let isLiked = $state(false);
  let isAddingList = $state(false);
  let likePulse = $state(false);

  // New list in modal form
  let isCreatingListInline = $state(false);
  let inlineListName = $state('');

  // Carrusel de episodios (modo diapositivas)
  const DRAG_THRESHOLD = 6;

  let carouselEl = $state<HTMLDivElement | null>(null);
  let canScrollPrev = $state(false);
  let canScrollNext = $state(false);
  let isDragging = $state(false);
  let dragActive = false;
  let dragStartX = 0;
  let dragStartScrollLeft = 0;
  let suppressClick = false;

  function updateCarouselState() {
    const el = carouselEl;
    if (!el) {
      canScrollPrev = false;
      canScrollNext = false;
      return;
    }
    const maxScroll = el.scrollWidth - el.clientWidth;
    canScrollPrev = el.scrollLeft > 2;
    canScrollNext = el.scrollLeft < maxScroll - 2;
  }

  function scrollCarousel(direction: -1 | 1) {
    const el = carouselEl;
    if (!el) return;
    const step = Math.max(el.clientWidth * 0.8, 280);
    el.scrollBy({ left: direction * step, behavior: 'smooth' });
  }

  function handleDragStart(event: PointerEvent) {
    if (event.pointerType === 'touch' || event.button !== 0) return;
    const el = carouselEl;
    if (!el) return;

    dragActive = true;
    isDragging = false;
    dragStartX = event.clientX;
    dragStartScrollLeft = el.scrollLeft;

    window.addEventListener('pointermove', handleDragMove);
    window.addEventListener('pointerup', handleDragEnd);
    window.addEventListener('pointercancel', handleDragEnd);
  }

  function handleDragMove(event: PointerEvent) {
    if (!dragActive) return;
    const el = carouselEl;
    if (!el) return;

    const delta = event.clientX - dragStartX;
    if (!isDragging && Math.abs(delta) < DRAG_THRESHOLD) return;

    if (!isDragging) {
      isDragging = true;
      // Evita que el snap obligatorio pelee con el arrastre manual.
      el.style.scrollSnapType = 'none';
    }

    event.preventDefault();
    el.scrollLeft = dragStartScrollLeft - delta;
    updateCarouselState();
  }

  function handleDragEnd() {
    if (!dragActive) return;
    dragActive = false;
    window.removeEventListener('pointermove', handleDragMove);
    window.removeEventListener('pointerup', handleDragEnd);
    window.removeEventListener('pointercancel', handleDragEnd);

    if (isDragging) {
      const el = carouselEl;
      if (el) el.style.scrollSnapType = '';
      // El clic que sigue al pointerup no debe navegar tras arrastrar.
      suppressClick = true;
      window.setTimeout(() => {
        suppressClick = false;
      }, 60);
    }
    isDragging = false;
  }

  function handleCarouselClick(event: MouseEvent) {
    if (!suppressClick) return;
    event.preventDefault();
    event.stopPropagation();
    suppressClick = false;
  }

  $effect(() => {
    if (episodeViewMode !== 'slides') return;
    const el = carouselEl;
    void episodes.length;
    if (!el) return;

    updateCarouselState();
    const observer = new ResizeObserver(updateCarouselState);
    observer.observe(el);
    window.addEventListener('resize', updateCarouselState);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateCarouselState);
    };
  });

  onDestroy(() => {
    if (dragActive) handleDragEnd();
  });

  const fallbackPoster = 'https://images.unsplash.com/photo-1578632767115-351597cf2477?q=80&w=600&auto=format&fit=crop';
  const fallbackHero = 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=80&w=2574&auto=format&fit=crop';

  function stripMarkdown(text: string): string {
    return (text || '')
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/^[#]+\s+/gm, '')
      .replace(/^[>*\-+]\s+/gm, '')
      .replace(/^>\s?/gm, '')
      .replace(/^(\d+)\.\s+/gm, '$1. ')
      .replace(/(\*\*|__|\*|_|~~|`)/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function reviewExcerpt(review: any, maxLength = 160): string {
    const plain = stripMarkdown(review.review || '');
    if (plain.length <= maxLength) return plain;
    return plain.slice(0, maxLength).trimEnd() + '…';
  }

  function goToWriteReview() {
    if (!anime?._id) return;
    goto(`/anime/${anime._id}/review/new`);
  }

  function goToReview(review: any) {
    if (!anime?._id || !review?._id) return;
    goto(`/anime/${anime._id}/review/${review._id}`);
  }

  // Compute active list names for display on button
  let savedListNames = $derived.by(() => {
    return userLists
      .filter((l) => activeSavedListIds.includes(String(l._id)))
      .map((l) => l.name);
  });

  async function handleToggleList(listId: string) {
    if (!anime?._id || !profileId) {
      toastInfo(
        translations.animePage.pickProfile[currentLang],
        translations.animePage.saveListNeedsProfile[currentLang]
      );
      return;
    }

    const listName = userLists.find(
      (list) => String(list._id) === String(listId)
    )?.name;
    const isCurrentlySaved = activeSavedListIds.includes(String(listId));

    isAddingList = true;
    const res = isCurrentlySaved
      ? await api.removeAnimeFromList(listId, anime._id)
      : await api.addAnimeToList(anime._id, listId);
    isAddingList = false;

    if (res.error || (res.status ?? 200) >= 400) {
      toastError(
        translations.feedback.listUpdateError[currentLang],
        res.error || res.message || undefined
      );
      return;
    }

    if (isCurrentlySaved) {
      activeSavedListIds = activeSavedListIds.filter((id) => id !== String(listId));
      toastSuccess(translations.feedback.removedFromList[currentLang], listName);
    } else {
      activeSavedListIds = [...activeSavedListIds, String(listId)];
      toastSuccess(translations.feedback.savedToList[currentLang], listName);
    }

    await invalidateAll();
  }

  async function handleInlineCreateList() {
    if (!inlineListName.trim() || !profileId) return;

    const name = inlineListName.trim();
    const res = await api.createList(profileId, name);

    if (res.message === 'Success') {
      const updatedLists = await api.getLists(profileId);
      data.userLists = updatedLists.lists || [];
      const created = (updatedLists.lists || []).find((l: any) => l.name === name);

      if (created && anime?._id) {
        const added = await api.addAnimeToList(anime._id, created._id);
        if (!added.error && (added.status ?? 200) < 400) {
          activeSavedListIds = [...activeSavedListIds, String(created._id)];
        }
      }

      inlineListName = '';
      isCreatingListInline = false;
      toastSuccess(translations.feedback.listCreated[currentLang], name);
      await invalidateAll();
    } else {
      toastError(
        translations.feedback.listCreateError[currentLang],
        res.error || res.message || undefined
      );
    }
  }

  function handleWatchNow() {
    const firstEpisode = episodes[0];
    if (firstEpisode?._id && anime?._id) {
      goto(`/anime/${anime._id}/episode/${firstEpisode._id}`);
      return;
    }

    document
      .getElementById('episodes')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function handleLike() {
    if (!profileId || !anime?._id) {
      toastInfo(
        translations.animePage.pickProfile[currentLang],
        translations.animePage.likeNeedsProfile[currentLang]
      );
      return;
    }

    const wasLiked = isLiked;
    isLiked = !isLiked;
    likePulse = true;

    const res = await api.likeAnime(anime._id, profileId);

    if (res.error || (res.status ?? 200) >= 400) {
      isLiked = wasLiked;
      toastError(
        translations.feedback.favoriteError[currentLang],
        res.error || res.message || undefined
      );
      return;
    }

    toastSuccess(
      isLiked
        ? translations.feedback.favoriteAdded[currentLang]
        : translations.feedback.favoriteRemoved[currentLang]
    );
  }
</script>

<svelte:head>
  <title>{anime?.name || 'Anime'} - Mitteiru</title>
</svelte:head>

{#if !anime}
  <div class="mx-auto max-w-7xl px-6 pb-20 pt-36 text-center">
    <h1 class="text-2xl font-semibold text-ink">{translations.animePage.animeNotFound[currentLang]}</h1>
    <a href="/directory" class="mt-4 inline-block font-medium text-accent-ink transition-colors hover:text-ink">{translations.animePage.backToDirectory[currentLang]}</a>
  </div>
{:else}
  <div class="relative w-full pb-28 md:pb-20" data-media-scope style={mediaStyle(anime.image || anime.cover || anime.name)}>
    <!-- Banner cinematográfico teñido por la portada (regla AniList) -->
    <div class="pointer-events-none absolute inset-x-0 top-0 h-[340px] w-full overflow-hidden md:h-[400px]">
      <img
        src={anime.image || anime.horizontalImage || anime.cover || fallbackHero}
        alt=""
        aria-hidden="true"
        class="h-full w-full object-cover opacity-30"
      />
      <div
        class="absolute inset-0"
        style="background: linear-gradient(to top, var(--color-surface) 0%, color-mix(in srgb, var(--media-background) 72%, transparent) 55%, transparent 100%)"
      ></div>
      <div class="absolute inset-0 bg-gradient-to-r from-surface via-surface/55 to-transparent"></div>
    </div>

    <!-- Main Detail Container -->
    <div class="detail-grid relative z-20 mx-auto max-w-7xl px-4 pt-20 sm:px-6 sm:pt-32 md:pt-64">
      <!-- Poster -->
      <div class="detail-poster flex flex-col gap-4">
        <img
          src={anime.cover || anime.image || fallbackPoster}
          alt={anime.name}
          crossorigin="anonymous"
          use:coverImage={{ seed: anime.cover || anime.image || anime.name }}
          class="aspect-[2/3] w-full rounded-[var(--radius-card)] border object-cover shadow-card md:rounded-[var(--radius-panel)]"
          style="border-color: color-mix(in srgb, var(--media-accent) 38%, transparent)"
        />

        <!-- Guardar en lista: solo desktop; en móvil hay barra de acciones -->
        <div class="hidden md:block">
          {#if canManageLists}
            <Button
              variant="primary"
              fullWidth
              onclick={() => (isListModalOpen = true)}
            >
              <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
              </svg>
              {#if savedListNames.length > 0}
                En lista: {savedListNames[0]}
              {:else}
                {translations.animePage.selectList[currentLang]}
              {/if}
            </Button>
          {:else}
            <a
              href={saveListCtaHref}
              class="flex w-full items-center gap-3 rounded-[var(--radius-card)] border border-line bg-white/[0.03] px-4 py-3 text-left transition-colors hover:border-line-strong hover:bg-white/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-ink"
            >
              <svg class="h-5 w-5 shrink-0 text-ink-subtle" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
              </svg>
              <span class="min-w-0 leading-tight">
                <span class="block text-sm font-medium text-ink">
                  {data?.user
                    ? translations.animePage.saveListCtaProfile[currentLang]
                    : translations.animePage.saveListCtaLogin[currentLang]}
                </span>
                <span class="mt-0.5 block text-xs text-ink-muted">
                  {translations.animePage.saveListCtaHint[currentLang]}
                </span>
              </span>
            </a>
          {/if}
        </div>
      </div>

      <!-- Header: badges, título y géneros -->
      <div class="detail-head min-w-0 md:pt-4">
        <div class="mb-3 flex flex-wrap items-center gap-2 text-xs font-semibold sm:gap-3">
          <Badge
            variant={anime.onGoing ? 'releasing' : 'finished'}
            text={translations.directory[anime.onGoing ? 'releasing' : 'finished'][currentLang]}
          />
          <Badge text={`${translations.animePage.episodes[currentLang]}: ${episodes.length}`} />
          {#if anime.studio}
            <span class="max-md:hidden"><Badge text={anime.studio} /></span>
          {/if}
          {#if anime.releaseYear}
            <Badge text={anime.releaseYear} />
          {/if}
          {#if sourcesEnabled && anime.sourceId}
            <span class="max-md:hidden"><Badge text={`${translations.animePage.source[currentLang]}: ${anime.sourceId}`} /></span>
          {/if}
        </div>

        <h1 class="mb-1 text-2xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl md:text-5xl">
          {anime.name}
        </h1>
        {#if showAltTitle}
          <p class="mb-4 text-sm text-ink-muted sm:mb-6 sm:text-base">
            {anime.japaneseName}
          </p>
        {/if}

        <!-- Genres -->
        {#if anime.genres && anime.genres.length > 0}
          <div class="flex flex-wrap gap-1.5 sm:gap-2">
            {#each anime.genres as genre}
              <span
                class="rounded-md border px-2.5 py-1 text-xs sm:text-sm"
                style="border-color: color-mix(in srgb, var(--media-accent) 32%, transparent); background: color-mix(in srgb, var(--media-accent) 10%, transparent); color: color-mix(in srgb, var(--media-accent) 72%, white)"
              >
                {genre}
              </span>
            {/each}
          </div>
        {/if}
      </div>

      <!-- Synopsis y acciones -->
      <div class="detail-body min-w-0 md:flex md:flex-col">
        <div class="mb-6 max-w-3xl text-sm sm:mb-8 sm:text-base">
          <Markdown content={anime.synopsis || translations.animePage.noSynopsis[currentLang]} />
        </div>

        <!-- Like: en desktop; en móvil vive en la barra sticky -->
        <div class="mt-auto hidden items-center gap-4 md:flex">
          <button
            onclick={handleLike}
            type="button"
            class="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border transition-colors {isLiked
              ? 'border-rose-500/30 bg-rose-500/15 text-rose-300'
              : 'border-line bg-white/[0.04] text-ink-subtle hover:border-rose-500/30 hover:text-rose-300'}"
            aria-label={translations.animePage.addFavorite[currentLang]}
            aria-pressed={isLiked}
          >
            <svg
              class="h-6 w-6 fill-current {likePulse ? 'animate-heart-pop' : ''}"
              viewBox="0 0 24 24"
              onanimationend={() => (likePulse = false)}
            >
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
          </button>
          <span class="text-sm text-ink-muted">
            {isLiked ? translations.animePage.inFavorites[currentLang] : translations.animePage.addFavorite[currentLang]}
          </span>
        </div>
      </div>
    </div>

    <!-- Barra de acciones fija en móvil -->
    <div class="fixed inset-x-0 bottom-[calc(var(--mobile-tabbar-height)+env(safe-area-inset-bottom,0px))] z-40 border-t border-line bg-surface/95 px-3 py-2 backdrop-blur-md md:hidden">
      <div class="mx-auto flex max-w-lg items-center gap-2">
        <button
          type="button"
          onclick={handleWatchNow}
          class="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-[var(--radius-control)] bg-accent px-4 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
        >
          <svg class="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M8 5v14l11-7z" />
          </svg>
          {translations.animePage.watchNow[currentLang]}
        </button>

        {#if canManageLists}
          <button
            type="button"
            onclick={() => (isListModalOpen = true)}
            class="flex min-h-11 items-center justify-center gap-1.5 rounded-[var(--radius-control)] border border-line bg-white/[0.04] px-3 text-xs font-medium text-ink transition-colors hover:bg-white/[0.08]"
          >
            <svg class="h-4 w-4 text-ink-subtle" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
            </svg>
            {savedListNames.length > 0
              ? translations.animePage.saved[currentLang]
              : translations.animePage.save[currentLang]}
          </button>
        {:else}
          <a
            href={saveListCtaHref}
            class="flex min-h-11 items-center justify-center gap-1.5 rounded-[var(--radius-control)] border border-line bg-white/[0.04] px-3 text-xs font-medium text-ink transition-colors hover:bg-white/[0.08]"
          >
            <svg class="h-4 w-4 text-ink-subtle" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
            </svg>
            {translations.animePage.save[currentLang]}
          </a>
        {/if}

        <button
          type="button"
          onclick={handleLike}
          class="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-control)] border transition-colors {isLiked
            ? 'border-rose-500/30 bg-rose-500/15 text-rose-300'
            : 'border-line bg-white/[0.04] text-ink-muted hover:text-rose-300'}"
          aria-label={translations.animePage.favorite[currentLang]}
          aria-pressed={isLiked}
        >
          <svg class="h-5 w-5 fill-current {likePulse ? 'animate-heart-pop' : ''}" viewBox="0 0 24 24" onanimationend={() => (likePulse = false)}>
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
          </svg>
        </button>
      </div>
    </div>

    <hr class="mx-auto my-8 max-w-7xl border-line sm:my-12" />

    <!-- Episodes Section -->
    <section id="episodes" class="relative z-20 mx-auto mb-10 max-w-7xl scroll-mt-20 px-4 sm:mb-16 sm:scroll-mt-24 sm:px-6">
      <div class="mb-5 flex flex-wrap items-center justify-between gap-3 sm:mb-6">
        <div class="flex flex-wrap items-center gap-3 sm:gap-4">
          <h2 class="text-lg font-semibold text-ink sm:text-xl">
            {translations.animePage.episodes[currentLang]} ({episodes.length})
          </h2>
          <!-- Toggle View Buttons -->
          <div class="flex items-center rounded-[var(--radius-control)] border border-line bg-surface-raised p-0.5 text-xs font-medium">
            <button
              onclick={() => (episodeViewMode = 'slides')}
              type="button"
              class="rounded-[var(--radius-control)] px-3 py-1.5 transition-colors cursor-pointer {episodeViewMode === 'slides' ? 'bg-white/[0.08] text-ink' : 'text-ink-muted hover:text-ink'}"
            >
              {translations.animePage.slides[currentLang]}
            </button>
            <button
              onclick={() => (episodeViewMode = 'grid')}
              type="button"
              class="rounded-[var(--radius-control)] px-3 py-1.5 transition-colors cursor-pointer {episodeViewMode === 'grid' ? 'bg-white/[0.08] text-ink' : 'text-ink-muted hover:text-ink'}"
            >
              {translations.animePage.grid[currentLang]}
            </button>
          </div>
        </div>

        {#if episodeViewMode === 'slides' && episodes.length > 0 && (canScrollPrev || canScrollNext)}
          <div class="hidden items-center gap-2 md:flex">
            <button
              type="button"
              onclick={() => scrollCarousel(-1)}
              disabled={!canScrollPrev}
              aria-label={translations.animePage.previousEpisode[currentLang]}
              class="flex h-9 w-9 cursor-pointer items-center justify-center rounded-[var(--radius-control)] border border-line bg-white/[0.03] text-ink-muted transition-colors hover:bg-white/[0.08] hover:text-ink disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-white/[0.03] disabled:hover:text-ink-muted"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <button
              type="button"
              onclick={() => scrollCarousel(1)}
              disabled={!canScrollNext}
              aria-label={translations.animePage.nextEpisode[currentLang]}
              class="flex h-9 w-9 cursor-pointer items-center justify-center rounded-[var(--radius-control)] border border-line bg-white/[0.03] text-ink-muted transition-colors hover:bg-white/[0.08] hover:text-ink disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-white/[0.03] disabled:hover:text-ink-muted"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        {/if}
      </div>

      {#if episodes.length > 0}
        {#if episodeViewMode === 'slides'}
          <!-- Horizontal Scroll Container -->
          <div
            bind:this={carouselEl}
            role="group"
            aria-label={translations.animePage.carouselLabel[currentLang]}
            class="flex overflow-x-auto gap-5 no-scrollbar pb-4 snap-x snap-mandatory cursor-grab {isDragging
              ? 'select-none cursor-grabbing'
              : ''}"
            onscroll={updateCarouselState}
            onclickcapture={handleCarouselClick}
            onpointerdown={handleDragStart}
            ondragstart={(event) => event.preventDefault()}
          >
            {#each episodes as episode}
              <EpisodeCard {episode} animeId={anime._id} layout="slides" />
            {/each}
          </div>
        {:else}
          <!-- Grid Container -->
          <div class="grid grid-cols-2 items-stretch gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
            {#each episodes as episode}
              <EpisodeCard {episode} animeId={anime._id} layout="grid" />
            {/each}
          </div>
        {/if}
      {:else}
        <div class="rounded-[var(--radius-card)] border border-line bg-surface-raised p-8 text-center text-ink-muted">
          {translations.animePage.noEpisodes[currentLang]}
        </div>
      {/if}
    </section>

    <!-- Reviews Section -->
    <section class="max-w-7xl mx-auto px-4 sm:px-6 relative z-20">
      <div class="mb-5 flex flex-wrap items-center justify-between gap-3 sm:mb-6">
        <h2 class="text-lg font-semibold text-ink sm:text-xl">
          {translations.animePage.reviews[currentLang]} ({reviews.length})
        </h2>
        {#if profileId}
        <Button variant="secondary" size="sm" onclick={goToWriteReview}>
          + {translations.animePage.addReview[currentLang]}
        </Button>
        {/if}
      </div>

      {#if reviews.length > 0}
        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          {#each reviews as review}
            <div
              role="button"
              tabindex="0"
              onclick={() => goToReview(review)}
              onkeydown={(e) => e.key === 'Enter' && goToReview(review)}
              class="group cursor-pointer rounded-[var(--radius-card)] border border-line bg-surface-raised p-4 transition-colors hover:border-line-strong sm:p-5"
            >
              <div class="flex items-start gap-4">
                <img
                  src={review.profileImage || 'https://i.pravatar.cc/150?img=32'}
                  alt={review.profileName}
                  class="h-10 w-10 shrink-0 rounded-full border border-line object-cover"
                />
                <div class="flex-1 min-w-0">
                  <h4 class="line-clamp-2 text-base font-medium leading-snug text-ink">
                    {review.title}
                  </h4>
                  <div class="flex items-center gap-2 mt-1 mb-3">
                    <span class="truncate text-sm font-medium text-accent-ink">{review.profileName || 'Usuario'}</span>
                    <span class="shrink-0 text-xs text-ink-subtle tabular">{new Date(review.createdAt).toLocaleDateString()}</span>
                  </div>
                  <p class="line-clamp-3 text-sm leading-relaxed text-ink-muted">
                    {reviewExcerpt(review)}
                  </p>
                  <span class="mt-4 inline-flex items-center gap-1 text-xs font-medium text-accent-ink transition-colors group-hover:text-ink">
                    {translations.animePage.readFullReview[currentLang]}
                    <svg class="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M9 5l7 7-7 7" />
                    </svg>
                  </span>
                </div>
              </div>
            </div>
          {/each}
        </div>
      {:else}
        <div class="rounded-[var(--radius-card)] border border-line bg-surface-raised p-8 text-center text-ink-muted">
          {translations.animePage.noReviews[currentLang]}
        </div>
      {/if}
    </section>
  </div>

  <!-- MODAL: Manage Anime Lists -->
  {#if canManageLists}
  <Modal isOpen={isListModalOpen} title={translations.animePage.saveToList[currentLang]} onclose={() => (isListModalOpen = false)}>
    <div class="mt-2 space-y-4">
      <p class="text-sm text-ink-muted">
        {translations.animePage.saveToListHint[currentLang]} <strong class="font-medium text-ink">{anime.name}</strong>.
      </p>

      <div class="space-y-3 max-h-[50vh] overflow-y-auto custom-scrollbar pr-1">
        {#if userLists.length > 0}
          {#each userLists as list (list._id)}
            {@const isSaved = activeSavedListIds.includes(String(list._id))}
            <div
              class="flex items-center justify-between gap-3 rounded-[var(--radius-card)] border p-3.5 transition-colors {isSaved
                ? 'border-accent/40 bg-accent-soft text-ink'
                : 'border-line bg-white/[0.02] text-ink-muted hover:bg-white/[0.04]'}"
            >
              <div class="flex items-center gap-2">
                <span class="text-sm font-medium">{list.name}</span>
                {#if isSaved}
                  <span class="rounded-full bg-accent px-2 py-0.5 text-[11px] font-medium text-white">
                    {translations.animePage.savedHere[currentLang]}
                  </span>
                {/if}
              </div>

              <Button
                variant={isSaved ? 'danger' : 'primary'}
                size="sm"
                disabled={isAddingList}
                onclick={() => handleToggleList(list._id)}
              >
                {isSaved ? translations.animePage.remove[currentLang] : `+ ${translations.animePage.add[currentLang]}`}
              </Button>
            </div>
          {/each}
        {:else}
          <p class="py-4 text-center text-sm text-ink-muted">{translations.animePage.noListsYet[currentLang]}</p>
        {/if}
      </div>

      <!-- Inline Create List Form -->
      {#if isCreatingListInline}
        <div class="space-y-3 border-t border-line pt-4">
          <input
            type="text"
            bind:value={inlineListName}
            placeholder={translations.animePage.newListNamePlaceholder[currentLang]}
            class="w-full rounded-[var(--radius-control)] border border-line bg-white/[0.03] px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
          />
          <div class="flex gap-2">
            <Button variant="secondary" size="sm" fullWidth onclick={() => (isCreatingListInline = false)}>
              {translations.animePage.cancel[currentLang]}
            </Button>
            <Button variant="primary" size="sm" fullWidth disabled={!inlineListName.trim()} onclick={handleInlineCreateList}>
              {translations.animePage.createAndSave[currentLang]}
            </Button>
          </div>
        </div>
      {:else}
        <button
          onclick={() => (isCreatingListInline = true)}
          type="button"
          class="w-full cursor-pointer rounded-[var(--radius-control)] border border-line bg-white/[0.02] py-2.5 text-center text-xs font-medium text-accent-ink transition-colors hover:bg-white/[0.05] hover:text-ink"
        >
          + {translations.animePage.createNewList[currentLang]}
        </button>
      {/if}
    </div>
  </Modal>
  {/if}
{/if}

<style>
  /*
   * Móvil: póster y metadatos comparten la primera fila y la sinopsis ocupa
   * el ancho completo debajo. Desktop: póster a la izquierda y contenido a la
   * derecha, como antes.
   */
  .detail-grid {
    display: grid;
    grid-template-columns: 6.75rem minmax(0, 1fr);
    grid-template-areas:
      'poster head'
      'body body';
    column-gap: 1rem;
    row-gap: 0.75rem;
    align-items: start;
  }

  .detail-poster {
    grid-area: poster;
  }

  .detail-head {
    grid-area: head;
  }

  .detail-body {
    grid-area: body;
  }

  @media (min-width: 768px) {
    .detail-grid {
      grid-template-columns: 18rem minmax(0, 1fr);
      grid-template-areas:
        'poster head'
        'poster body';
      column-gap: 2.5rem;
      row-gap: 0;
    }

    .detail-body {
      padding-top: 0.5rem;
    }
  }
</style>
