<script lang="ts">
  import { tick } from 'svelte';
  import { afterNavigate } from '$app/navigation';
  import { language, languages, translations, type Language } from '$lib/i18n';

  let open = $state(false);
  let rootEl = $state<HTMLDivElement | null>(null);
  let triggerEl = $state<HTMLButtonElement | null>(null);
  let menuEl = $state<HTMLDivElement | null>(null);

  let currentLang = $derived($language);
  let currentShort = $derived(
    languages.find((option) => option.code === currentLang)?.short ?? 'ES'
  );

  function openMenu() {
    open = true;
    tick().then(() => {
      const selected = menuEl?.querySelector<HTMLElement>('[aria-selected="true"]');
      const first = menuEl?.querySelector<HTMLElement>('[role="option"]');
      (selected ?? first)?.focus();
    });
  }

  function closeMenu(restoreFocus = true) {
    open = false;
    if (restoreFocus) triggerEl?.focus();
  }

  function toggleMenu() {
    if (open) {
      closeMenu();
    } else {
      openMenu();
    }
  }

  function selectLanguage(code: Language) {
    language.set(code);
    closeMenu();
  }

  function handleKeydown(event: KeyboardEvent) {
    if (!open) {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        openMenu();
      }
      return;
    }

    const options = Array.from(
      menuEl?.querySelectorAll<HTMLElement>('[role="option"]') ?? []
    );
    const activeIndex = options.indexOf(document.activeElement as HTMLElement);

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        options[(activeIndex + 1) % options.length]?.focus();
        break;
      case 'ArrowUp':
        event.preventDefault();
        options[(activeIndex - 1 + options.length) % options.length]?.focus();
        break;
      case 'Home':
        event.preventDefault();
        options[0]?.focus();
        break;
      case 'End':
        event.preventDefault();
        options[options.length - 1]?.focus();
        break;
      case 'Escape':
        event.preventDefault();
        closeMenu();
        break;
      case 'Tab':
        // Deja que el navegador mueva el foco con naturalidad.
        closeMenu(false);
        break;
    }
  }

  // El menú no debe sobrevivir a un cambio de ruta.
  afterNavigate(() => {
    if (open) closeMenu(false);
  });

  $effect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent) {
      if (!rootEl?.contains(event.target as Node)) {
        closeMenu(false);
      }
    }

    document.addEventListener('pointerdown', handlePointerDown, true);
    return () => document.removeEventListener('pointerdown', handlePointerDown, true);
  });
</script>

<div class="relative ml-2" bind:this={rootEl}>
  <button
    bind:this={triggerEl}
    type="button"
    onclick={toggleMenu}
    onkeydown={handleKeydown}
    aria-haspopup="listbox"
    aria-expanded={open}
    aria-label={translations.nav.changeLanguage[currentLang]}
    class="flex items-center gap-1.5 rounded-[var(--radius-control)] border border-line bg-white/[0.04] px-3 py-1.5 text-xs text-ink-muted transition-colors hover:bg-white/[0.08] hover:text-ink {open
      ? 'border-accent/40 text-ink'
      : ''}"
  >
    <svg class="h-3.5 w-3.5 text-ink-subtle" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path
        stroke-linecap="round"
        stroke-linejoin="round"
        stroke-width="1.75"
        d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129"
      />
    </svg>

    <span class="uppercase">{currentShort}</span>

    <svg
      class="h-3 w-3 text-ink-subtle transition-transform duration-200 {open ? 'rotate-180' : ''}"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M19 9l-7 7-7-7" />
    </svg>
  </button>

  {#if open}
    <!-- El padding superior es un área de puente: evita que el hueco entre
         el trigger y el menú cuente como "fuera de la navbar". -->
    <div class="absolute left-0 top-full z-50 w-44 pt-2">
      <div
        bind:this={menuEl}
        role="listbox"
        tabindex="-1"
        aria-label={translations.nav.language[currentLang]}
        onkeydown={handleKeydown}
        class="origin-top-left animate-scale-in overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface-overlay p-1 shadow-panel"
      >
        {#each languages as option (option.code)}
          <button
            type="button"
            role="option"
            aria-selected={option.code === currentLang}
            onclick={() => selectLanguage(option.code)}
            class="flex w-full items-center justify-between gap-2 rounded-[var(--radius-control)] px-3 py-2 text-left text-sm transition-colors {option.code ===
            currentLang
              ? 'bg-accent-soft text-ink'
              : 'text-ink-muted hover:bg-white/[0.06] hover:text-ink'}"
          >
            <span class="flex items-center gap-2.5">
              <span
                class="inline-flex h-6 min-w-8 items-center justify-center rounded-md border border-line bg-white/[0.04] px-1.5 text-[11px] font-medium uppercase tracking-wide text-ink-subtle"
              >
                {option.short}
              </span>
              <span class="font-medium">{option.label}</span>
            </span>

            {#if option.code === currentLang}
              <svg class="h-4 w-4 shrink-0 text-accent-ink" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M5 13l4 4L19 7" />
              </svg>
            {/if}
          </button>
        {/each}
      </div>
    </div>
  {/if}
</div>
