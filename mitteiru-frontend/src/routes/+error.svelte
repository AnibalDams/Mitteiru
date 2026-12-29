<script lang="ts">
  import { page } from '$app/state';

  let { error }: { error?: { message?: string } } = $props();

  let status = $derived(page.status);
  let title = $derived(
    status === 404 ? 'No encontramos esta página' : 'Algo se rompió en la señal'
  );
  let message = $derived(
    status === 404
      ? 'El anime, episodio o página que buscas no existe o cambió de lugar.'
      : error?.message || 'Ocurrió un error inesperado. Intenta de nuevo en unos segundos.'
  );
</script>

<svelte:head>
  <title>{status} - Mitteiru</title>
</svelte:head>

<div class="flex min-h-[70vh] items-center justify-center px-4 py-24">
  <div class="w-full max-w-md text-center animate-slide-up">
    <p class="font-mono text-sm text-ink-subtle tabular" aria-hidden="true">
      Error {status}
    </p>

    <h1 class="mt-3 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
      {title}
    </h1>

    <p class="mt-3 leading-relaxed text-ink-muted">
      {message}
    </p>

    <div class="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
      <a
        href="/"
        class="inline-flex min-h-11 w-full items-center justify-center rounded-[var(--radius-control)] bg-accent px-5 text-sm font-medium text-white transition-colors hover:bg-accent-hover sm:w-auto"
      >
        Volver al inicio
      </a>
      <a
        href="/directory"
        class="inline-flex min-h-11 w-full items-center justify-center rounded-[var(--radius-control)] border border-line bg-white/[0.04] px-5 text-sm font-medium text-ink transition-colors hover:bg-white/[0.08] sm:w-auto"
      >
        Explorar el directorio
      </a>
    </div>
  </div>
</div>
