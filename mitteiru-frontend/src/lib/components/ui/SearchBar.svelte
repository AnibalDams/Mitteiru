<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { language, translations } from '$lib/i18n';

  let {
    placeholder = '',
    initialQuery = '',
    onsearch,
    shortcut = false,
    autofocus = false,
    class: className = ''
  }: {
    placeholder?: string;
    initialQuery?: string;
    onsearch?: (query: string) => void;
    shortcut?: boolean;
    autofocus?: boolean;
    class?: string;
  } = $props();

  // El valor inicial se sincroniza después con `initialQuery` mediante el efecto.
  // svelte-ignore state_referenced_locally
  let query = $state(initialQuery);
  let inputEl = $state<HTMLInputElement | null>(null);
  let currentLang = $derived($language);
  let defaultPlaceholder = $derived(translations.nav.search[currentLang]);
  let shortcutLabel = $state('Ctrl K');

  onMount(() => {
    if (/Mac|iPhone|iPad/i.test(navigator.platform)) shortcutLabel = '⌘ K';
  });

  // Mantiene el término cuando la URL cambia (p. ej. nueva búsqueda).
  $effect(() => {
    query = initialQuery;
  });

  $effect(() => {
    if (!autofocus) return;
    inputEl?.focus();
  });

  $effect(() => {
    if (!shortcut) return;

    function handleShortcut(event: KeyboardEvent) {
      if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        inputEl?.focus();
        inputEl?.select();
      }
    }

    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  });

  function submit() {
    const value = query.trim();
    if (!value) return;

    if (onsearch) {
      onsearch(value);
    } else {
      goto(`/search?q=${encodeURIComponent(value)}`);
    }
  }

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    submit();
  }
</script>

<form
  class="relative w-full transition-[width] duration-200 {className || 'max-w-xs'}"
  role="search"
  onsubmit={handleSubmit}
>
  <button
    type="submit"
    class="absolute left-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-ink-subtle transition-colors hover:text-ink"
    aria-label={translations.nav.searchTitle[currentLang]}
  >
    <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path
        stroke-linecap="round"
        stroke-linejoin="round"
        stroke-width="1.75"
        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
      />
    </svg>
  </button>

  <input
    bind:this={inputEl}
    type="search"
    bind:value={query}
    data-autofocus={autofocus ? '' : undefined}
    placeholder={placeholder || defaultPlaceholder}
    class="min-h-11 w-full rounded-[var(--radius-control)] border border-line bg-white/[0.04] py-2 pl-10 {shortcut
      ? 'pr-16'
      : 'pr-3'} text-base text-ink placeholder:text-ink-subtle transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40 sm:min-h-9 sm:text-sm [&::-webkit-search-cancel-button]:hidden"
    autocomplete="off"
  />

  {#if shortcut}
    <kbd
      class="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 items-center rounded border border-line bg-white/[0.04] px-1.5 py-0.5 font-mono text-[11px] font-medium text-ink-subtle tabular lg:flex"
      aria-hidden="true"
    >
      {shortcutLabel}
    </kbd>
  {/if}
</form>
