<script lang="ts">
  import { language, translations } from '$lib/i18n';
  import { navigating, page } from '$app/state';
  import { isActivePath, isPendingPath, primaryNav } from '$lib/nav';
  import SearchBar from '../ui/SearchBar.svelte';
  import LanguageSelector from './LanguageSelector.svelte';

  let {
    user = null,
    currentProfile = null,
    autoHide = false,
    onOpenSearch,
    onOpenAccount
  }: {
    user?: { username?: string } | null;
    currentProfile?: { name?: string; photo?: string } | null;
    autoHide?: boolean;
    onOpenSearch: () => void;
    onOpenAccount: () => void;
  } = $props();

  const REVEAL_DELAY = 300;

  let isDropdownOpen = $state(false);
  let currentLang = $derived($language);

  function isActive(href: string): boolean {
    return isActivePath(page.url.pathname, href);
  }

  function isPending(href: string): boolean {
    return isPendingPath(navigating.to?.url.pathname, href);
  }

  // Auto-hide state: hidden on autoHide pages until the user scrolls or hovers.
  // The initial value mirrors `autoHide` so SSR matches the first paint; every
  // later change of route is handled reactively by the effect below.
  // svelte-ignore state_referenced_locally
  let isHidden = $state(autoHide);
  let isHoverRevealed = $state(false);
  let revealTimer: ReturnType<typeof setTimeout> | undefined;
  let navEl: HTMLElement | null = $state(null);
  let dropdownEl: HTMLElement | null = $state(null);
  let avatarButtonEl: HTMLButtonElement | null = $state(null);

  const effectivelyHidden = $derived(isHidden && !isHoverRevealed);

  function handleAvatarClick(e: MouseEvent) {
    e.stopPropagation();

    // En móvil no existe el desplegable: se abre la hoja de cuenta táctil.
    if (window.matchMedia('(max-width: 767px)').matches) {
      onOpenAccount();
      return;
    }

    isDropdownOpen = !isDropdownOpen;
  }

  function closeDropdown(restoreFocus = false) {
    if (!isDropdownOpen) return;
    isDropdownOpen = false;
    if (restoreFocus) avatarButtonEl?.focus();
  }

  function handleOutsideClick(e: MouseEvent) {
    if (dropdownEl?.contains(e.target as Node)) return;
    closeDropdown();
  }

  function handleWindowKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') closeDropdown(true);
  }

  function clearRevealTimer() {
    if (revealTimer !== undefined) {
      clearTimeout(revealTimer);
      revealTimer = undefined;
    }
  }

  function handleHotzoneEnter(e: PointerEvent) {
    if (e.pointerType !== 'mouse' || !isHidden || isHoverRevealed) return;
    if (revealTimer !== undefined) return;

    revealTimer = setTimeout(() => {
      revealTimer = undefined;
      isHoverRevealed = true;
    }, REVEAL_DELAY);
  }

  function handleHotzoneLeave() {
    clearRevealTimer();
  }

  function hideHoverReveal() {
    clearRevealTimer();
    isHoverRevealed = false;
  }

  function handleNavLeave(e: PointerEvent) {
    if (e.pointerType !== 'mouse') return;
    hideHoverReveal();
  }

  // Keyboard users should never tab into an invisible navbar
  function handleNavFocusIn() {
    if (isHidden) isHoverRevealed = true;
  }

  function handleNavFocusOut(e: FocusEvent) {
    const next = e.relatedTarget as Node | null;
    if (next && (e.currentTarget as Node).contains(next)) return;
    if (isHidden) isHoverRevealed = false;
  }

  // The layout persists across client-side navigation, so the scroll listener
  // must be re-bound on every route change and the state re-evaluated.
  $effect(() => {
    const pathname = page.url.pathname;

    clearRevealTimer();
    isHoverRevealed = false;
    isDropdownOpen = false;

    if (!autoHide) {
      isHidden = false;
      return;
    }

    function handleScroll() {
      const currentScrollY = window.scrollY;

      // Show navbar when scrolled down 100px, hide when at top (within 50px)
      if (currentScrollY > 100) {
        isHidden = false;
      } else if (currentScrollY < 50) {
        isHidden = true;
      }
    }

    handleScroll(); // Initial check
    // SvelteKit restores scroll after the DOM update, so re-check next frame too
    const frame = requestAnimationFrame(handleScroll);

    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', handleScroll);
    };
  });

  // A fast pointer jump can leave the revealed navbar without a pointerleave
  // event, so also close it as soon as the pointer moves below it.
  $effect(() => {
    if (!isHoverRevealed) return;

    function handlePointerMove(e: PointerEvent) {
      if (e.pointerType !== 'mouse' || !navEl) return;

      // La navbar y sus desplegables pueden extenderse por debajo de los 80px
      // de la barra: mientras el puntero siga dentro, no hay que ocultarla.
      if (navEl.contains(e.target as Node)) return;

      if (e.clientY > navEl.offsetHeight) hideHoverReveal();
    }

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', handlePointerMove);
  });
</script>

<svelte:window onclick={handleOutsideClick} onkeydown={handleWindowKeydown} />

{#if isHidden}
  <div
    class="fixed top-0 left-0 right-0 z-40 hidden h-6 md:block"
    aria-hidden="true"
    onpointerenter={handleHotzoneEnter}
    onpointerleave={handleHotzoneLeave}
  ></div>
{/if}

<nav
  bind:this={navEl}
  data-site-navbar
  class="fixed top-0 left-0 right-0 z-50 border-b border-line bg-surface/90 backdrop-blur-md transition-[translate,opacity] duration-300 {effectivelyHidden ? '-translate-y-full opacity-0' : 'translate-y-0 opacity-100'}"
  onpointerleave={handleNavLeave}
  onfocusin={handleNavFocusIn}
  onfocusout={handleNavFocusOut}
>
  <div class="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 md:h-16 lg:px-8">

    <div class="flex min-w-0 items-center gap-3 lg:gap-6">
      <a href="/" class="flex min-w-0 shrink-0 items-center gap-2 rounded-[var(--radius-control)]">
        <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-accent text-white">
          <svg class="h-4.5 w-4.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"/>
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
          </svg>
        </span>
        <span class="text-lg font-semibold tracking-tight text-ink sm:text-xl">Mitteiru</span>
      </a>

      <div class="hidden md:flex items-center gap-1 text-sm font-medium">
        {#each primaryNav as link (link.href)}
          <a
            href={link.href}
            aria-current={isActive(link.href) ? 'page' : undefined}
            data-pending={isPending(link.href) ? 'true' : undefined}
            class="relative rounded-[var(--radius-control)] px-3 py-2 transition-colors {isActive(link.href)
              ? 'bg-white/[0.07] text-ink'
              : 'text-ink-muted hover:bg-white/[0.04] hover:text-ink'}"
          >
            {link.label[currentLang]}
            {#if isPending(link.href)}
              <span
                class="motion-essential absolute -bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-accent-ink animate-pulse"
                aria-hidden="true"
              ></span>
            {/if}
          </a>
        {/each}

        <LanguageSelector />
      </div>
    </div>

    <div class="flex shrink-0 items-center gap-2 sm:gap-3">
      <div class="relative hidden lg:block">
        <SearchBar
          placeholder={translations.nav.search[currentLang]}
          class="w-56 focus-within:w-72"
          shortcut
        />
      </div>

      <button
        type="button"
        onclick={onOpenSearch}
        class="hidden h-11 w-11 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-white/[0.06] hover:text-ink md:flex lg:hidden"
        aria-label={translations.nav.searchTitle[currentLang]}
      >
        <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      </button>

      {#if user}
        <div class="relative flex items-center gap-2 border-l border-line pl-2 sm:pl-3">
          <button
            bind:this={avatarButtonEl}
            type="button"
            class="relative flex h-9 w-9 items-center justify-center rounded-full"
            onclick={handleAvatarClick}
            aria-haspopup="menu"
            aria-expanded={isDropdownOpen}
            aria-label={`${currentProfile?.name || user?.username || 'Usuario'}`}
          >
            <img
              src={currentProfile?.photo || 'https://i.pravatar.cc/150?img=32'}
              alt=""
              class="h-9 w-9 rounded-full border border-line object-cover"
            />
          </button>

          {#if isDropdownOpen}
            <div
              bind:this={dropdownEl}
              class="absolute right-0 top-full z-50 max-md:hidden pt-2"
            >
              <div
                role="menu"
                aria-label={translations.nav.account[currentLang]}
                class="w-60 origin-top-right rounded-[var(--radius-panel)] border border-line bg-surface-overlay p-1.5 shadow-panel animate-scale-in"
              >
                <div class="px-3 py-2.5">
                  <p class="truncate text-sm font-medium text-ink">{currentProfile?.name || user?.username || 'Usuario'}</p>
                  {#if user?.username && currentProfile?.name && currentProfile.name !== user.username}
                    <p class="truncate text-xs text-ink-subtle">{user.username}</p>
                  {/if}
                </div>

                <div class="my-1 h-px bg-line" role="separator"></div>

                <a
                  href="/lists"
                  role="menuitem"
                  class="flex items-center gap-3 rounded-[var(--radius-control)] px-3 py-2 text-sm text-ink-muted transition-colors hover:bg-white/[0.06] hover:text-ink"
                >
                  <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                  {translations.nav.myLists[currentLang]}
                </a>

                <a
                  href="/history"
                  role="menuitem"
                  class="flex items-center gap-3 rounded-[var(--radius-control)] px-3 py-2 text-sm text-ink-muted transition-colors hover:bg-white/[0.06] hover:text-ink"
                >
                  <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  {translations.nav.history[currentLang]}
                </a>

                <a
                  href="/selectprofile"
                  role="menuitem"
                  class="flex items-center gap-3 rounded-[var(--radius-control)] px-3 py-2 text-sm text-ink-muted transition-colors hover:bg-white/[0.06] hover:text-ink"
                >
                  <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  {translations.nav.changeProfile[currentLang]}
                </a>

                <a
                  href="/admin"
                  role="menuitem"
                  class="flex items-center gap-3 rounded-[var(--radius-control)] px-3 py-2 text-sm text-ink-muted transition-colors hover:bg-white/[0.06] hover:text-ink"
                >
                  <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  {translations.nav.adminPanel[currentLang]}
                </a>

                <div class="my-1 h-px bg-line" role="separator"></div>

                <form method="POST" action="/logout">
                  <button
                    type="submit"
                    role="menuitem"
                    class="flex w-full cursor-pointer items-center gap-3 rounded-[var(--radius-control)] px-3 py-2 text-left text-sm text-red-400 transition-colors hover:bg-red-500/10 hover:text-red-300"
                  >
                    <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                    </svg>
                    {translations.nav.logout[currentLang]}
                  </button>
                </form>
              </div>
            </div>
          {/if}
        </div>
      {:else}
        <div class="flex items-center gap-1 sm:gap-2">
          <a
            href="/login"
            class="inline-flex min-h-9 items-center px-2.5 text-sm font-medium text-ink-muted transition-colors hover:text-ink sm:px-3"
          >
            {translations.nav.login[currentLang]}
          </a>
          <a
            href="/signup"
            class="inline-flex min-h-9 items-center rounded-[var(--radius-control)] bg-accent px-3 text-sm font-medium text-white transition-colors hover:bg-accent-hover whitespace-nowrap sm:px-4"
          >
            {translations.nav.signup[currentLang]}
          </a>
        </div>
      {/if}
    </div>
  </div>
</nav>
