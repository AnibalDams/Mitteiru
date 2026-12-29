<script lang="ts">
  import type { Anime } from '$lib/types';
  import ContextMenu from '$lib/components/ui/ContextMenu.svelte';
  import { coverImage } from '$lib/actions/coverColor';
  import { mediaStyle } from '$lib/utils/mediaColor';

  let {
    anime,
    index = 0,
    badgeText = '',
    badgeVariant = 'default',
    savedListName = '',
    likesCount = undefined,
    progress = undefined,
    showActions = false,
    onChangeList,
    onRemove,
    class: className = ''
  }: {
    anime: Anime;
    index?: number;
    badgeText?: string;
    badgeVariant?: 'watching' | 'completed' | 'finished' | 'releasing' | 'new' | 'default';
    savedListName?: string;
    likesCount?: number;
    progress?: { ep: number; total?: number; percent: number };
    showActions?: boolean;
    onChangeList?: () => void;
    onRemove?: () => void;
    class?: string;
  } = $props();

  const fallbackImage = 'https://images.unsplash.com/photo-1578632767115-351597cf2477?q=80&w=600&auto=format&fit=crop';

  // Prioriza el póster vertical.
  let primaryImage = $derived(anime.cover || anime.image || fallbackImage);
  let hasError = $state(false);

  $effect(() => {
    if (anime._id) {
      hasError = false;
    }
  });

  let displaySrc = $derived(hasError ? fallbackImage : primaryImage);
  let stagger = $derived(Math.min(Math.max(index, 0), 7));
  let accentStyle = $derived(mediaStyle(primaryImage || anime.name));

  function handleImageError() {
    hasError = true;
  }

  /**
   * Formato determinista (sin `toLocaleString`) para que SSR y cliente
   * rendericen exactamente el mismo texto.
   */
  function formatLikes(value: number): string {
    if (!Number.isFinite(value) || value < 0) return '0';
    if (value < 1000) return String(Math.round(value));

    if (value < 1_000_000) {
      const thousands = value / 1000;
      return `${thousands >= 10 ? Math.round(thousands) : Number(thousands.toFixed(1))}k`;
    }

    const millions = value / 1_000_000;
    return `${millions >= 10 ? Math.round(millions) : Number(millions.toFixed(1))}m`;
  }

  let likesLabel = $derived(
    likesCount === undefined ? '' : formatLikes(likesCount)
  );

  let badgeClasses = $derived(
    savedListName
      ? 'text-accent-ink border-accent/30'
      : badgeVariant === 'watching'
        ? 'text-emerald-300 border-emerald-500/25'
        : badgeVariant === 'completed'
          ? 'text-ink-muted border-line'
          : badgeVariant === 'new'
            ? 'bg-accent text-white border-transparent'
            : 'text-ink border-line'
  );
</script>

<div
  class="anime-card card-enter group relative aspect-[2/3] overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface-raised {className}"
  style={`${accentStyle} --stagger: ${stagger}`}
  data-media-scope
  data-anime-card
>
  <img
    src={displaySrc}
    alt={anime.name}
    crossorigin="anonymous"
    use:coverImage={{ seed: primaryImage || anime.name, onError: handleImageError }}
    class="h-full w-full object-cover"
    loading="lazy"
    decoding="async"
  />

  <!-- Legibilidad del título sobre cualquier portada -->
  <div class="pointer-events-none absolute inset-0 bg-gradient-to-t from-surface via-surface/55 to-transparent"></div>

  <!-- Un único enlace cubre la card: un solo tab-stop por anime -->
  <a
    href={`/anime/${anime._id}`}
    class="absolute inset-0 z-10 rounded-[var(--radius-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-ink"
    aria-label={`Ver ${anime.name}`}
  ></a>

  <!-- Insignia primaria (lista guardada o estado) -->
  {#if savedListName || badgeText}
    <div class="pointer-events-none absolute left-2 top-2 z-20">
      <span
        class="inline-flex items-center gap-1.5 rounded-full border bg-surface/85 px-2 py-0.5 text-[11px] font-medium {badgeClasses}"
      >
        {#if savedListName}
          <svg class="h-3 w-3 fill-current" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M17 3H7c-1.1 0-1.99.9-1.99 2L5 21l7-3 7 3V5c0-1.1-.9-2-2-2z" />
          </svg>
          <span>{savedListName}</span>
        {:else}
          {#if badgeVariant === 'watching'}
            <span class="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true"></span>
          {/if}
          {badgeText}
        {/if}
      </span>
    </div>
  {/if}

  <!-- Likes: solo cuando el dato existe -->
  {#if likesCount !== undefined && !showActions}
    <div class="pointer-events-none absolute right-2 top-2 z-20">
      <span
        class="inline-flex items-center gap-1 rounded-full border border-line bg-surface/85 px-2 py-0.5 text-[11px] font-medium text-ink-muted tabular"
        title={`${likesCount} me gusta`}
      >
        <svg
          class="anime-card-heart h-3 w-3 fill-current"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
        </svg>
        <span aria-hidden="true">{likesLabel}</span>
        <span class="sr-only">{likesCount} me gusta</span>
      </span>
    </div>
  {/if}

  <!-- Acciones de lista -->
  {#if showActions && (onChangeList || onRemove)}
    <div class="absolute right-2 top-2 z-30 opacity-100 transition-opacity duration-200 focus-within:opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100">
      <ContextMenu position="bottom-right">
        {#snippet trigger({ toggle, isOpen }: { open: () => void; close: () => void; toggle: () => void; isOpen: boolean })}
          <button
            onclick={toggle}
            type="button"
            class="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--radius-control)] border border-line bg-surface/90 transition-colors hover:bg-surface-overlay"
            aria-label="Más opciones"
            aria-expanded={isOpen}
          >
            <svg class="h-4 w-4 text-ink-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
            </svg>
          </button>
        {/snippet}

        {#snippet children()}
          {#if onChangeList}
            <button
              onclick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onChangeList();
              }}
              type="button"
              class="flex w-full cursor-pointer items-center gap-2 px-4 py-2.5 text-left text-sm text-ink-muted transition-colors hover:bg-white/[0.06] hover:text-ink"
              role="menuitem"
            >
              <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
              </svg>
              <span>Cambiar de lista</span>
            </button>
          {/if}
          {#if onRemove}
            <button
              onclick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onRemove();
              }}
              type="button"
              class="flex w-full cursor-pointer items-center gap-2 border-t border-line px-4 py-2.5 text-left text-sm text-red-400 transition-colors hover:bg-red-500/10 hover:text-red-300"
              role="menuitem"
            >
              <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              <span>Eliminar</span>
            </button>
          {/if}
        {/snippet}
      </ContextMenu>
    </div>
  {/if}

  <!-- Metadatos y título -->
  <div class="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col justify-end p-3">
    <p class="mb-1 truncate font-mono text-[11px] text-ink-subtle tabular">
      {anime.releaseYear || '—'} · {anime.studio || anime.genres?.[0] || 'Anime'}
    </p>

    <h3 class="line-clamp-2 text-[13px] font-medium leading-snug text-ink sm:text-sm">
      {anime.name}
    </h3>

    {#if progress}
      <div class="mt-2">
        <div class="mb-1 flex items-center justify-between text-[11px] font-medium text-ink-muted tabular">
          <span>Ep {progress.ep} {progress.total ? `/ ${progress.total}` : ''}</span>
          <span>{progress.percent}%</span>
        </div>
        <div class="h-1 w-full overflow-hidden rounded-full bg-white/15">
          <div
            class="h-full rounded-full transition-[width] duration-300"
            style={`width: ${progress.percent}%; background: var(--media-accent)`}
          ></div>
        </div>
      </div>
    {/if}
  </div>
</div>
