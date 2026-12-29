<script lang="ts">
  import { api } from '$lib/api/client';
  import Button from '$lib/components/ui/Button.svelte';
  import SourcesPanel from '$lib/components/admin/SourcesPanel.svelte';
  import { toastError, toastSuccess } from '$lib/stores/toast';

  let { data } = $props();
  let initialAnimes = $derived(data?.animes || []);
  let customAnimes = $state<any[]>([]);
  let animes = $derived([...customAnimes, ...initialAnimes]);

  let activeTab = $state<'anime' | 'episode' | 'sources'>('anime');
  let sourcesEnabled = $derived(data?.sourcesEnabled ?? false);
  let isSubmitting = $state(false);
  let statusMessage = $state<{ type: 'success' | 'error'; text: string } | null>(null);

  // New Anime Form State
  let animeName = $state('');
  let japaneseName = $state('');
  let synopsis = $state('');
  let releaseYear = $state(new Date().getFullYear().toString());
  let studio = $state('');
  let cover = $state('');
  let image = $state('');
  let horizontalImage = $state('');
  let onGoing = $state(1); // 1 = releasing, 0 = finished
  let genresInput = $state('Action, Drama, Slice of Life');

  // New Episode Form State
  let selectedAnimeId = $state('');
  let episodeNumber = $state(1);
  let episodeName = $state('');
  let episodeThumbnail = $state('');
  let episodeLink = $state('');
  let episodeSynopsis = $state('');

  async function handleCreateAnime() {
    if (!animeName.trim() || !synopsis.trim() || !cover.trim()) {
      statusMessage = { type: 'error', text: 'Por favor completa los campos obligatorios (Nombre, Sinopsis y Cover).' };
      return;
    }

    isSubmitting = true;
    statusMessage = null;

    const genresList = genresInput
      .split(',')
      .map((g) => g.trim())
      .filter((g) => g.length > 0);

    const res = await api.createAnime({
      name: animeName.trim(),
      japaneseName: japaneseName.trim(),
      synopsis: synopsis.trim(),
      releaseYear: releaseYear.trim(),
      studio: studio.trim() || 'Estudio',
      cover: cover.trim(),
      image: image.trim() || cover.trim(),
      horizontalImage: horizontalImage.trim() || image.trim() || cover.trim(),
      onGoing,
      genres: genresList
    });

    isSubmitting = false;

    if (
      res.message === 'The anime has been created successfully' ||
      res.message === 'The anime has been updated successfully'
    ) {
      statusMessage = { type: 'success', text: '¡Anime registrado correctamente en la plataforma!' };
      toastSuccess('Anime registrado', animeName.trim());
      const updated = await api.getAllAnimes();
      customAnimes = updated.animes || [];
      animeName = '';
      japaneseName = '';
      synopsis = '';
      cover = '';
      image = '';
      horizontalImage = '';
    } else {
      statusMessage = { type: 'error', text: res.error || res.message || 'Error al guardar el anime.' };
      toastError('No se pudo guardar el anime', res.error || res.message || undefined);
    }
  }

  async function handleCreateEpisode() {
    if (!selectedAnimeId || !episodeNumber || !episodeLink.trim()) {
      statusMessage = { type: 'error', text: 'Selecciona un anime, número de episodio y enlace de video.' };
      return;
    }

    isSubmitting = true;
    statusMessage = null;

    const res = await api.createEpisode(selectedAnimeId, {
      name: episodeName.trim() || `Episodio ${episodeNumber}`,
      episodeNumber: Number(episodeNumber),
      synopsis: episodeSynopsis.trim(),
      thumbnail: episodeThumbnail.trim() || 'https://images.unsplash.com/photo-1618336753974-aae8e04506aa?q=80&w=600&auto=format&fit=crop',
      link: episodeLink.trim()
    });

    isSubmitting = false;

    if (res.message === 'The episode was added to the anime') {
      statusMessage = { type: 'success', text: `¡Episodio ${episodeNumber} agregado exitosamente!` };
      toastSuccess('Episodio añadido', `Episodio ${episodeNumber}`);
      episodeName = '';
      episodeLink = '';
      episodeSynopsis = '';
      episodeThumbnail = '';
      episodeNumber += 1;
    } else {
      statusMessage = { type: 'error', text: res.error || res.message || 'Error al añadir el episodio.' };
      toastError('No se pudo añadir el episodio', res.error || res.message || undefined);
    }
  }
</script>

<svelte:head>
  <title>Panel de Administración - Mitteiru</title>
</svelte:head>

<div class="max-w-4xl mx-auto px-4 sm:px-6 pt-28 sm:pt-32 pb-20">
  <div class="mb-10 text-center sm:text-left">
    <h1 class="text-3xl sm:text-4xl font-semibold tracking-tight text-white mb-2">
      Panel de Administración
    </h1>
    <p class="text-ink-muted text-sm sm:text-base">
      Gestiona y agrega nuevo contenido a la plataforma Mitteiru.
    </p>
  </div>

  <!-- Tab Switcher -->
  <div class="flex flex-wrap items-center gap-2 mb-8 bg-surface-raised p-1.5 rounded-[var(--radius-panel)] border border-line w-fit">
    <button
      onclick={() => {
        activeTab = 'anime';
        statusMessage = null;
      }}
      type="button"
      class="inline-flex items-center gap-2 px-5 py-2.5 rounded-[var(--radius-control)] text-sm font-medium transition-colors cursor-pointer {activeTab === 'anime'
        ? 'bg-accent text-white'
        : 'text-ink-muted hover:text-white hover:bg-white/[0.05]'}"
    >
      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 4v16M17 4v16M3 8h18M3 16h18" />
      </svg>
      <span>Crear / Editar Anime</span>
    </button>
    <button
      onclick={() => {
        activeTab = 'episode';
        statusMessage = null;
      }}
      type="button"
      class="inline-flex items-center gap-2 px-5 py-2.5 rounded-[var(--radius-control)] text-sm font-medium transition-colors cursor-pointer {activeTab === 'episode'
        ? 'bg-accent text-white'
        : 'text-ink-muted hover:text-white hover:bg-white/[0.05]'}"
    >
      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      <span>Agregar Episodio</span>
    </button>
    {#if sourcesEnabled}
      <button
        onclick={() => {
          activeTab = 'sources';
          statusMessage = null;
        }}
        type="button"
        class="inline-flex items-center gap-2 px-5 py-2.5 rounded-[var(--radius-control)] text-sm font-medium transition-colors cursor-pointer {activeTab === 'sources'
          ? 'bg-accent text-white'
          : 'text-ink-muted hover:text-white hover:bg-white/[0.05]'}"
      >
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
        <span>Fuentes externas</span>
      </button>
    {/if}
  </div>

  <!-- Alert Notification -->
  {#if statusMessage}
    <div
      class="mb-6 p-4 rounded-[var(--radius-panel)] border font-medium text-sm transition-colors {statusMessage.type === 'success'
        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
        : 'bg-red-500/10 border-red-500/30 text-red-400'}"
    >
      {statusMessage.text}
    </div>
  {/if}

  <!-- TAB 1: NUEVO ANIME -->
  {#if activeTab === 'anime'}
    <form
      onsubmit={(e) => {
        e.preventDefault();
        handleCreateAnime();
      }}
      class="space-y-6 rounded-[var(--radius-panel)] border border-line bg-surface-raised p-6 shadow-panel sm:p-8"
    >
      <h2 class="text-xl font-medium text-white mb-4">Información General del Anime</h2>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div>
          <label for="anime-name" class="mb-2 block text-sm font-medium text-ink-muted">
            Nombre del Anime *
          </label>
          <input
            id="anime-name"
            type="text"
            required
            bind:value={animeName}
            placeholder="ej. Bocchi the Rock!"
            class="w-full rounded-[var(--radius-control)] border border-line bg-white/[0.03] px-3.5 py-2.5 text-ink placeholder:text-ink-subtle transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
          />
        </div>

        <div>
          <label for="anime-jp-name" class="mb-2 block text-sm font-medium text-ink-muted">
            Nombre en Japonés
          </label>
          <input
            id="anime-jp-name"
            type="text"
            bind:value={japaneseName}
            placeholder="ej. ぼっち・ざ・ろっく！"
            class="w-full rounded-[var(--radius-control)] border border-line bg-white/[0.03] px-3.5 py-2.5 text-ink placeholder:text-ink-subtle transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
          />
        </div>
      </div>

      <div>
        <label for="anime-synopsis" class="mb-2 block text-sm font-medium text-ink-muted">
          Sinopsis *
        </label>
        <textarea
          id="anime-synopsis"
          required
          bind:value={synopsis}
          rows="4"
          placeholder="Escribe el argumento o resumen del anime..."
          class="w-full rounded-[var(--radius-control)] border border-line bg-white/[0.03] px-3.5 py-2.5 text-ink placeholder:text-ink-subtle transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
        ></textarea>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div>
          <label for="anime-year" class="mb-2 block text-sm font-medium text-ink-muted">
            Año de Estreno
          </label>
          <input
            id="anime-year"
            type="text"
            bind:value={releaseYear}
            placeholder="ej. 2024"
            class="w-full rounded-[var(--radius-control)] border border-line bg-white/[0.03] px-3.5 py-2.5 text-ink placeholder:text-ink-subtle transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
          />
        </div>

        <div>
          <label for="anime-studio" class="mb-2 block text-sm font-medium text-ink-muted">
            Estudio de Animación
          </label>
          <input
            id="anime-studio"
            type="text"
            bind:value={studio}
            placeholder="ej. CloverWorks, MAPPA"
            class="w-full rounded-[var(--radius-control)] border border-line bg-white/[0.03] px-3.5 py-2.5 text-ink placeholder:text-ink-subtle transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
          />
        </div>

        <div>
          <label for="anime-ongoing" class="mb-2 block text-sm font-medium text-ink-muted">
            Estado de Emisión
          </label>
          <select
            id="anime-ongoing"
            bind:value={onGoing}
            class="w-full rounded-[var(--radius-control)] border border-line bg-white/[0.03] px-3.5 py-2.5 text-ink transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40 cursor-pointer"
          >
            <option value={1}>En emisión (Releasing)</option>
            <option value={0}>Finalizado (Finished)</option>
          </select>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div>
          <label for="anime-cover" class="mb-2 block text-sm font-medium text-ink-muted">
            URL Cover / Poster (Vertical 2:3) *
          </label>
          <input
            id="anime-cover"
            type="url"
            required
            bind:value={cover}
            placeholder="https://.../poster.jpg"
            class="w-full rounded-[var(--radius-control)] border border-line bg-white/[0.03] px-3.5 py-2.5 text-ink placeholder:text-ink-subtle transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
          />
        </div>

        <div>
          <label for="anime-image" class="mb-2 block text-sm font-medium text-ink-muted">
            URL Banner Horizontal (Background / Hero)
          </label>
          <input
            id="anime-image"
            type="url"
            bind:value={image}
            placeholder="https://.../banner.jpg"
            class="w-full rounded-[var(--radius-control)] border border-line bg-white/[0.03] px-3.5 py-2.5 text-ink placeholder:text-ink-subtle transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
          />
        </div>
      </div>

      <div>
        <label for="anime-genres" class="mb-2 block text-sm font-medium text-ink-muted">
          Géneros (separados por comas)
        </label>
        <input
          id="anime-genres"
          type="text"
          bind:value={genresInput}
          placeholder="Action, Drama, Slice of Life, Music"
          class="w-full rounded-[var(--radius-control)] border border-line bg-white/[0.03] px-3.5 py-2.5 text-ink placeholder:text-ink-subtle transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
        />
      </div>

      <Button variant="primary" type="submit" fullWidth loading={isSubmitting}>
        {isSubmitting ? 'Guardando Anime...' : 'Guardar Anime'}
      </Button>
    </form>
  {/if}

  <!-- TAB 2: NUEVO EPISODIO -->
  {#if activeTab === 'episode'}
    <form
      onsubmit={(e) => {
        e.preventDefault();
        handleCreateEpisode();
      }}
      class="space-y-6 rounded-[var(--radius-panel)] border border-line bg-surface-raised p-6 shadow-panel sm:p-8"
    >
      <h2 class="text-xl font-medium text-white mb-4">Agregar Episodio a un Anime</h2>

      <div>
        <label for="select-anime-id" class="mb-2 block text-sm font-medium text-ink-muted">
          Seleccionar Anime *
        </label>
        <select
          id="select-anime-id"
          required
          bind:value={selectedAnimeId}
          class="w-full rounded-[var(--radius-control)] border border-line bg-white/[0.03] px-3.5 py-2.5 text-ink transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40 cursor-pointer"
        >
          <option value="" disabled selected>-- Elige un anime de la lista --</option>
          {#each animes as a}
            <option value={a._id}>{a.name}</option>
          {/each}
        </select>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div>
          <label for="ep-number" class="mb-2 block text-sm font-medium text-ink-muted">
            Número de Episodio *
          </label>
          <input
            id="ep-number"
            type="number"
            min="1"
            required
            bind:value={episodeNumber}
            class="w-full rounded-[var(--radius-control)] border border-line bg-white/[0.03] px-3.5 py-2.5 text-ink placeholder:text-ink-subtle transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
          />
        </div>

        <div>
          <label for="ep-name" class="mb-2 block text-sm font-medium text-ink-muted">
            Título del Episodio
          </label>
          <input
            id="ep-name"
            type="text"
            bind:value={episodeName}
            placeholder="ej. 1. Lonely Rolling Loser"
            class="w-full rounded-[var(--radius-control)] border border-line bg-white/[0.03] px-3.5 py-2.5 text-ink placeholder:text-ink-subtle transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
          />
        </div>
      </div>

      <div>
        <label for="ep-link" class="mb-2 block text-sm font-medium text-ink-muted">
          Enlace del Video (MP4 / HLS / Embed URL) *
        </label>
        <input
          id="ep-link"
          type="text"
          required
          bind:value={episodeLink}
          placeholder="https://.../video.mp4"
          class="w-full rounded-[var(--radius-control)] border border-line bg-white/[0.03] px-3.5 py-2.5 text-ink placeholder:text-ink-subtle transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
        />
      </div>

      <div>
        <label for="ep-thumb" class="mb-2 block text-sm font-medium text-ink-muted">
          URL Thumbnail (Miniatura 16:9)
        </label>
        <input
          id="ep-thumb"
          type="url"
          bind:value={episodeThumbnail}
          placeholder="https://.../thumbnail.jpg"
          class="w-full rounded-[var(--radius-control)] border border-line bg-white/[0.03] px-3.5 py-2.5 text-ink placeholder:text-ink-subtle transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
        />
      </div>

      <div>
        <label for="ep-synopsis" class="mb-2 block text-sm font-medium text-ink-muted">
          Sinopsis / Descripción del Episodio
        </label>
        <textarea
          id="ep-synopsis"
          bind:value={episodeSynopsis}
          rows="3"
          placeholder="Resumen del capítulo..."
          class="w-full rounded-[var(--radius-control)] border border-line bg-white/[0.03] px-3.5 py-2.5 text-ink placeholder:text-ink-subtle transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
        ></textarea>
      </div>

      <Button variant="primary" type="submit" fullWidth loading={isSubmitting}>
        {isSubmitting ? 'Añadiendo Episodio...' : 'Añadir Episodio'}
      </Button>
    </form>
  {/if}

  <!-- TAB 3: FUENTES EXTERNAS (solo local) -->
  {#if activeTab === 'sources' && sourcesEnabled}
    <SourcesPanel />
  {/if}
</div>
