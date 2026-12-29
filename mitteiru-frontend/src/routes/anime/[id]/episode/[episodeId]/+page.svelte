<script lang="ts">
  import { onMount } from 'svelte';
  import { fade } from 'svelte/transition';
  import { language, translations } from '$lib/i18n';
  import { api } from '$lib/api/client';
  import { env } from '$env/dynamic/public';
  import { invalidateAll, goto } from '$app/navigation';
  import Button from '$lib/components/ui/Button.svelte';
  import Badge from '$lib/components/ui/Badge.svelte';
  import Markdown from '$lib/components/ui/Markdown.svelte';
  import Modal from '$lib/components/ui/Modal.svelte';
  import Sheet from '$lib/components/ui/Sheet.svelte';
  import CommentSection from '$lib/components/comments/CommentSection.svelte';
  import VideoPlayer from '$lib/components/ui/VideoPlayer.svelte';
  import DashPlayer from '$lib/components/ui/DashPlayer.svelte';
  import type { Episode, Anime, SourceServer } from '$lib/types';

  let { data } = $props();
  let currentLang = $derived($language);

  let anime = $derived(data?.anime);
  let episodes = $derived(data?.episodes || []);
  let episode = $derived(data?.episode);
  let comments = $derived(data?.comments || []);
  let profileId = $derived(data?.profileId);
  let sourcesEnabled = $derived(data?.sourcesEnabled ?? false);

  // Player state
  let showEpisodeDetails = $state(false);
  let isEpisodesSheetOpen = $state(false);
  let currentEpisodeIndex = $derived(episodes.findIndex((ep: Episode) => String(ep._id) === String(episode?._id)));

  // Fuente externa: selector de servidores (si el episodio fue importado)
  let selectedServerIndex = $state(0);
  let fetchedServers = $state<SourceServer[]>([]);
  let servers = $derived<SourceServer[]>(
    fetchedServers.length > 0 ? fetchedServers : (episode?.servers ?? [])
  );
  let legacyPlayback = $derived(episode?.legacyPlayback === true);
  let playbackAllowed = $derived(sourcesEnabled || legacyPlayback);
  const configuredEmbedHosts = (env.PUBLIC_EMBED_HOSTS ?? '')
    .split(',')
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean);
  let allowedEmbedHosts = $derived(
    sourcesEnabled ? configuredEmbedHosts : ['jkanime.net']
  );
  let activeServer = $derived(servers[selectedServerIndex] ?? servers[0] ?? null);
  let activeSrc = $derived(
    playbackAllowed
      ? (activeServer?.url || episode?.link || '')
      : (episode?.external ? '' : (episode?.link || ''))
  );
  let isLinkServer = $derived(playbackAllowed && activeServer?.kind === 'link');
  let isDashServer = $derived(sourcesEnabled && activeServer?.kind === 'dash');
  let fallbackUrl = $derived(
    playbackAllowed
      ? (servers.find((server) => server.kind === 'link')?.url ??
          (episode?.link?.includes('/watch/') ? episode.link : undefined))
      : undefined
  );
  let activeExternal = $derived(
    playbackAllowed &&
      (activeServer
        ? activeServer.kind === 'embed' || activeServer.kind === 'unknown'
        : (episode?.external ?? legacyPlayback))
  );

  $effect(() => {
    const id = episode?._id;
    if (id) selectedServerIndex = 0;
  });

  // Profile info for comments
  let profileName = $derived(data?.profileName);
  let profileImage = $derived(data?.profileImage);

  const fallbackPoster = 'https://images.unsplash.com/photo-1578632767115-351597cf2477?q=80&w=600&auto=format&fit=crop';
  const fallbackHero = 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=80&w=2574&auto=format&fit=crop';

  onMount(async () => {
    // Add to history when episode page loads
    if (profileId && anime?._id && episode?.episodeNumber) {
      try {
        await api.addToHistory(profileId, anime._id, episode.episodeNumber);
      } catch (e) {
        console.error('Failed to add to history:', e);
      }
    }

    // Resolver servidores externos en el cliente (no bloquea el SSR).
    // AnimeOnsen firma URLs de playback por sesión; se refrescan en cada visita.
    const needsServerRefresh =
      !episode?.servers?.length ||
      episode?.sourceId === 'animeonsen';

    if (
      sourcesEnabled &&
      episode &&
      needsServerRefresh &&
      episode.sourceId &&
      episode.externalId &&
      episode.animeExternalId
    ) {
      try {
        const response = await api.getSourceServers(
          episode.sourceId,
          episode.animeExternalId,
          episode.externalId
        );
        fetchedServers = response.servers ?? [];
      } catch {
        // La fuente puede estar bloqueada/caída; se usa el link guardado.
      }
    }
  });

  function formatDate(timestamp: number): string {
    return new Date(timestamp).toLocaleDateString();
  }

  function getPrevEpisode(): Episode | undefined {
    if (currentEpisodeIndex > 0) return episodes[currentEpisodeIndex - 1];
    return undefined;
  }

  function getNextEpisode(): Episode | undefined {
    if (currentEpisodeIndex < episodes.length - 1) return episodes[currentEpisodeIndex + 1];
    return undefined;
  }

  function goToEpisode(ep: Episode) {
    if (!ep?._id) return;
    goto(`/anime/${anime?._id}/episode/${ep._id}`);
  }

  async function handleNextEpisode() {
    const nextEp = getNextEpisode();
    if (nextEp) goToEpisode(nextEp);
  }

  async function handlePrevEpisode() {
    const prevEp = getPrevEpisode();
    if (prevEp) goToEpisode(prevEp);
  }

  function openEpisodeDetails() {
    showEpisodeDetails = true;
  }

  function closeEpisodeDetails() {
    showEpisodeDetails = false;
  }
</script>

<svelte:head>
  <title>{episode?.name || `${translations.animePage.episode[currentLang]} ${episode?.episodeNumber}`} - {anime?.name} - Mitteiru</title>
</svelte:head>

{#if !anime || !episode}
  <div class="mx-auto max-w-7xl px-6 pb-20 pt-36 text-center">
    <h1 class="text-2xl font-semibold text-ink">{translations.animePage.episodeNotFound[currentLang]}</h1>
    <a href="/directory" class="mt-4 inline-block font-medium text-accent-ink transition-colors hover:text-ink">{translations.animePage.backToDirectory[currentLang]}</a>
  </div>
{:else}
  {#snippet episodeList()}
    <div class="space-y-2">
      {#each episodes as ep (ep._id)}
        <button
          type="button"
          onclick={() => {
            isEpisodesSheetOpen = false;
            goToEpisode(ep);
          }}
          class="flex w-full items-center gap-3 rounded-[var(--radius-card)] border p-2.5 text-left transition-colors {String(ep._id) === String(episode._id)
            ? 'border-accent/40 bg-accent-soft'
            : 'border-transparent bg-white/[0.02] hover:bg-white/[0.05]'}"
        >
          <div class="relative h-10 w-16 flex-shrink-0 overflow-hidden rounded-[var(--radius-control)] bg-surface-overlay">
            <img
              src={ep.thumbnail || fallbackPoster}
              alt={ep.name}
              class="h-full w-full object-cover"
            />
            <span class="absolute bottom-0 right-0 rounded-bl-lg bg-black/80 px-1 py-0.5 font-mono text-[11px] text-white tabular">
              {ep.episodeNumber}
            </span>
          </div>
          <div class="min-w-0 flex-1">
            <p class="truncate text-sm font-medium {String(ep._id) === String(episode._id) ? 'text-accent-ink' : 'text-ink'}">
              {ep.name || `${translations.animePage.episode[currentLang]} ${ep.episodeNumber}`}
            </p>
            <p class="mt-0.5 truncate text-xs text-ink-subtle tabular">
              Ep. {ep.episodeNumber}
            </p>
          </div>
          {#if String(ep._id) === String(episode._id)}
            <div class="h-2 w-2 rounded-full bg-accent-ink"></div>
          {/if}
        </button>
      {/each}
    </div>
  {/snippet}

  <div class="relative w-full min-h-screen bg-surface pb-20">
    <!-- Blurred Background Hero Banner -->
    <div class="absolute inset-0 w-full h-[50vh] min-h-[400px] overflow-hidden pointer-events-none">
      <img
        src={anime.image || anime.horizontalImage || anime.cover || fallbackHero}
        alt=""
        aria-hidden="true"
        class="h-full w-full object-cover opacity-20"
      />
      <div class="absolute inset-0 bg-gradient-to-t from-surface via-surface/85 to-transparent"></div>
      <div class="absolute inset-0 bg-gradient-to-r from-surface via-surface/60 to-transparent"></div>
    </div>

    <!-- Main Content -->
    <div class="relative z-20 mx-auto flex max-w-7xl flex-col gap-6 px-4 pt-16 sm:px-6 sm:pt-24 md:gap-8">
      
      <!-- Episode Header: tira de metadata debajo del player en todos los tamaños -->
      <div class="order-2 flex flex-col justify-between gap-4 md:flex-row md:items-center md:gap-6">
        <div class="flex-1">
          <div class="mb-3 flex flex-wrap items-center gap-2">
            <Badge
              variant={anime.onGoing ? 'releasing' : 'finished'}
              text={translations.directory[anime.onGoing ? 'releasing' : 'finished'][currentLang]}
            />
            <Badge text={`${translations.animePage.episode[currentLang]} ${episode.episodeNumber}`} />
            {#if playbackAllowed && episode.sourceId}
              <Badge text={`${translations.animePage.source[currentLang]}: ${episode.sourceId}`} />
            {/if}
            {#if anime.studio}
              <Badge text={anime.studio} />
            {/if}
          </div>
          
          <h1 class="mb-1 text-2xl font-semibold leading-tight tracking-tight text-ink sm:text-3xl md:text-4xl">
            {episode.name || `${translations.animePage.episode[currentLang]} ${episode.episodeNumber}`}
          </h1>

          <p class="text-sm text-ink-muted sm:text-base">
            {anime.name}
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2 sm:gap-3">
          <Button variant="secondary" size="lg" onclick={openEpisodeDetails}>
            <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {translations.animePage.details[currentLang]}
          </Button>

          <Button
            variant="secondary"
            size="lg"
            class="lg:hidden"
            onclick={() => (isEpisodesSheetOpen = true)}
          >
            <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M4 6h16M4 10h16M4 14h16M4 18h16" />
            </svg>
            {translations.animePage.openEpisodeList[currentLang]}
          </Button>
        </div>
      </div>

<!-- Video Player Section -->
      {#if !playbackAllowed && episode?.externalUnavailable}
        <div class="mb-4 rounded-[var(--radius-card)] border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
          {translations.animePage.externalUnavailable[currentLang]}
        </div>
      {/if}
      <section class="relative order-1">
        {#key activeSrc}
          <div in:fade={{ duration: 180 }}>
            {#if isDashServer}
              <DashPlayer
                src={activeSrc}
                title={episode.name || `${translations.animePage.episode[currentLang]} ${episode.episodeNumber}`}
                fallbackUrl={fallbackUrl}
              />
            {:else if isLinkServer}
              <div class="relative flex aspect-video w-full flex-col items-center justify-center gap-4 rounded-[var(--radius-panel)] border border-line bg-surface-raised p-6 text-center">
                <p class="text-lg font-medium text-ink">
                  {translations.animePage.playsOn[currentLang]} {episode?.sourceId ?? ''}
                </p>
                <p class="max-w-xl text-sm text-ink-muted">
                  {translations.animePage.linkServerHint[currentLang]}
                </p>
                <a
                  href={activeSrc}
                  target="_blank"
                  rel="noopener noreferrer"
                  class="inline-flex min-h-11 items-center justify-center rounded-[var(--radius-control)] bg-accent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
                >
                  {translations.animePage.openEpisodeAtSource[currentLang]}
                </a>
              </div>
            {:else}
              <VideoPlayer
                src={activeSrc}
                title={episode.name || `${translations.animePage.episode[currentLang]} ${episode.episodeNumber}`}
                poster={episode.thumbnail}
                external={activeExternal}
                allowExternal={playbackAllowed}
                allowedHosts={allowedEmbedHosts}
                onPrevEpisode={handlePrevEpisode}
                onNextEpisode={handleNextEpisode}
                hasPrev={!!getPrevEpisode()}
                hasNext={!!getNextEpisode()}
              />
            {/if}
          </div>
        {/key}

        {#if legacyPlayback && episode?.link}
          <div class="mt-3 text-sm">
            <a
              href={episode.link}
              target="_blank"
              rel="noopener noreferrer"
              class="text-accent-ink underline underline-offset-4 transition-colors hover:text-ink"
            >
              {translations.animePage.openIn[currentLang]} JKAnime
            </a>
          </div>
        {/if}

        {#if !isLinkServer && !isDashServer}
          <div
            class="mt-3 hidden flex-wrap items-center gap-x-4 gap-y-2 md:flex"
            aria-label={translations.animePage.shortcuts[currentLang]}
          >
            <span class="inline-flex items-center gap-1.5 text-xs text-ink-subtle">
              <kbd class="rounded border border-line bg-white/[0.04] px-1.5 py-0.5 font-mono text-[11px] leading-none text-ink-muted">{currentLang === 'es' ? 'Espacio' : 'Space'}</kbd>
              {translations.animePage.shortcutPlay[currentLang]}
            </span>
            <span class="inline-flex items-center gap-1.5 text-xs text-ink-subtle">
              <kbd class="rounded border border-line bg-white/[0.04] px-1.5 py-0.5 font-mono text-[11px] leading-none text-ink-muted">←</kbd>
              <kbd class="rounded border border-line bg-white/[0.04] px-1.5 py-0.5 font-mono text-[11px] leading-none text-ink-muted">→</kbd>
              {translations.animePage.shortcutSeek[currentLang]}
            </span>
            <span class="inline-flex items-center gap-1.5 text-xs text-ink-subtle">
              <kbd class="rounded border border-line bg-white/[0.04] px-1.5 py-0.5 font-mono text-[11px] leading-none text-ink-muted">M</kbd>
              {translations.animePage.shortcutMute[currentLang]}
            </span>
            <span class="inline-flex items-center gap-1.5 text-xs text-ink-subtle">
              <kbd class="rounded border border-line bg-white/[0.04] px-1.5 py-0.5 font-mono text-[11px] leading-none text-ink-muted">F</kbd>
              {translations.animePage.shortcutFullscreen[currentLang]}
            </span>
          </div>
        {/if}

        {#if servers.length > 0}
          <div class="mt-4 flex flex-wrap items-center gap-2">
            <span class="mr-1 text-sm text-ink-subtle">{translations.animePage.servers[currentLang]}</span>
            {#each servers as server, index (server.id)}
              <button
                type="button"
                onclick={() => (selectedServerIndex = index)}
                class="cursor-pointer rounded-[var(--radius-control)] border px-3 py-2 text-xs font-medium transition-colors {selectedServerIndex === index
                  ? 'border-accent bg-accent text-white'
                  : 'border-line bg-white/[0.03] text-ink-muted hover:bg-white/[0.06] hover:text-ink'}"
                title={server.url}
              >
                {server.name}
              </button>
            {/each}
            {#if activeSrc && !isLinkServer && !isDashServer}
              <a
                href={activeSrc}
                target="_blank"
                rel="noopener noreferrer"
                class="rounded-[var(--radius-control)] border border-line bg-white/[0.03] px-3 py-2 text-xs font-medium text-accent-ink transition-colors hover:bg-white/[0.06] hover:text-ink"
              >
                {translations.animePage.openInNewTab[currentLang]}
              </a>
            {/if}
          </div>
        {/if}

        <!-- Episode Navigation (below player) -->
        <div class="flex items-center justify-between mt-4 gap-4">
          <Button 
            variant="outline" 
            size="md"
            onclick={handlePrevEpisode}
            disabled={!getPrevEpisode()}
            class="min-w-0 flex-1"
          >
            <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M15 19l-7-7 7-7" />
            </svg>
            <span class="flex items-center gap-1">
              <span>{translations.directory.previous[currentLang]}</span>
              {#if getPrevEpisode()}
                <span class="hidden text-xs opacity-75 sm:inline">Ep. {getPrevEpisode()!.episodeNumber}</span>
              {/if}
            </span>
          </Button>

          <Button 
            variant="outline" 
            size="md"
            onclick={handleNextEpisode}
            disabled={!getNextEpisode()}
            class="min-w-0 flex-1"
          >
            <span class="flex w-full items-center justify-end gap-1">
              <span>{translations.directory.next[currentLang]}</span>
              {#if getNextEpisode()}
                <span class="hidden text-xs opacity-75 sm:inline">Ep. {getNextEpisode()!.episodeNumber}</span>
              {/if}
              <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M9 5l7 7-7 7" />
              </svg>
            </span>
          </Button>
        </div>
      </section>

      <hr class="order-3 border-line" />

      <!-- Episode Synopsis & Details -->
      <section class="order-4 grid gap-6 sm:gap-8 lg:grid-cols-3">
        <div class="lg:col-span-2">
          <div class="rounded-[var(--radius-card)] border border-line bg-surface-raised p-5 sm:p-6">
            <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 class="text-lg font-semibold text-ink">{translations.animePage.episodeSynopsis[currentLang]}</h2>
              <Button variant="ghost" size="sm" onclick={openEpisodeDetails}>
                {translations.animePage.viewFullDetails[currentLang]}
              </Button>
            </div>

            <Markdown content={episode.synopsis || translations.animePage.noEpisodeSynopsis[currentLang]} />
          </div>

          <!-- Comments Section -->
          <div class="mt-8">
            <CommentSection 
              episodeId={episode._id}
              profileId={profileId}
              profileName={profileName}
              profileImage={profileImage}
            />
          </div>
        </div>

        <!-- Episode List Sidebar (solo desktop) -->
        <aside class="hidden lg:col-span-1 lg:block">
          <div class="custom-scrollbar sticky top-24 max-h-[calc(100vh-8rem)] overflow-y-auto rounded-[var(--radius-card)] border border-line bg-surface-raised p-4">
            <h3 class="mb-4 text-base font-semibold text-ink">
              {translations.animePage.episodes[currentLang]} ({episodes.length})
            </h3>

            {@render episodeList()}
          </div>
        </aside>
      </section>
    </div>
  </div>

  <!-- Episode Details Modal -->
  <Modal isOpen={showEpisodeDetails} title={`${translations.animePage.episode[currentLang]} ${episode?.episodeNumber}: ${episode?.name}`} onclose={closeEpisodeDetails} size="lg">
    <div class="space-y-6">
      <div class="flex items-center gap-4">
        <div class="relative h-14 w-24 flex-shrink-0 overflow-hidden rounded-[var(--radius-control)] border border-line bg-surface-overlay">
          <img
            src={episode.thumbnail || fallbackPoster}
            alt={episode.name}
            class="w-full h-full object-cover"
          />
        </div>
        <div class="flex-1">
          <h4 class="text-lg font-medium text-ink">{episode.name || `${translations.animePage.episode[currentLang]} ${episode.episodeNumber}`}</h4>
          <p class="mt-1 text-sm text-ink-muted">{anime.name}</p>
          <div class="mt-2 flex items-center gap-3 text-sm text-ink-subtle">
            <span>{translations.animePage.episode[currentLang]} #{episode.episodeNumber}</span>
            <span>•</span>
            <span>{episodes.length} {translations.animePage.totalEpisodes[currentLang]}</span>
          </div>
        </div>
      </div>

      <div class="border-t border-line pt-4">
        <h5 class="mb-2 font-medium text-ink">{translations.animePage.fullSynopsis[currentLang]}</h5>
        <Markdown content={episode.synopsis || translations.animePage.noEpisodeSynopsis[currentLang]} />
      </div>

      {#if episode.link}
        <div class="border-t border-line pt-4">
          <h5 class="mb-2 font-medium text-ink">{translations.animePage.playbackLink[currentLang]}</h5>
          <p class="break-all text-sm text-ink-muted">{episode.link}</p>
        </div>
      {/if}
    </div>
  </Modal>

  <Sheet
    bind:open={isEpisodesSheetOpen}
    title={`${translations.animePage.episodes[currentLang]} (${episodes.length})`}
    onclose={() => (isEpisodesSheetOpen = false)}
  >
    {@render episodeList()}
  </Sheet>
{/if}