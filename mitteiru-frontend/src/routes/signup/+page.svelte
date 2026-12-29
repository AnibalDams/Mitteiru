<script lang="ts">
  import { language, translations } from '$lib/i18n';
  import Button from '$lib/components/ui/Button.svelte';

  let { form } = $props();
  let currentLang = $derived($language);

  let username = $state('');
  let email = $state('');
  let password = $state('');
  let loading = $state(false);
</script>

<svelte:head>
  <title>Crear cuenta - Mitteiru</title>
</svelte:head>

<div class="flex min-h-[80vh] items-center justify-center px-4 py-24">
  <div class="w-full max-w-md animate-slide-up">
    <div class="rounded-[var(--radius-panel)] border border-line bg-surface-raised p-6 shadow-panel sm:p-8">
      <div class="text-center mb-8">
        <h1 class="mb-2 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">{translations.auth.signupTitle[currentLang]}</h1>
        <p class="text-sm text-ink-muted">{translations.auth.signupSubtitle[currentLang]}</p>
      </div>

      {#if form?.error}
        <div class="mb-6 rounded-[var(--radius-control)] border border-red-500/30 bg-red-500/10 px-4 py-3 text-center text-sm text-red-300">
          {form.error}
        </div>
      {/if}

      <form method="POST" action="?/signup" class="space-y-6" onsubmit={() => (loading = true)}>
        <div>
          <label for="signup-username" class="mb-2 block text-sm font-medium text-ink-muted">
            {translations.auth.username[currentLang]}
          </label>
          <input
            id="signup-username"
            type="text"
            name="username"
            required
            autocomplete="username"
            bind:value={username}
            placeholder={translations.auth.usernamePlaceholder[currentLang]}
            class="w-full rounded-[var(--radius-control)] border border-line bg-white/[0.03] px-3.5 py-2.5 text-ink placeholder:text-ink-subtle transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
          />
        </div>

        <div>
          <label for="signup-email" class="mb-2 block text-sm font-medium text-ink-muted">
            {translations.auth.email[currentLang]}
          </label>
          <input
            id="signup-email"
            type="email"
            name="email"
            required
            autocomplete="email"
            bind:value={email}
            placeholder={translations.auth.emailPlaceholder[currentLang]}
            class="w-full rounded-[var(--radius-control)] border border-line bg-white/[0.03] px-3.5 py-2.5 text-ink placeholder:text-ink-subtle transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
          />
        </div>

        <div>
          <label for="signup-password" class="mb-2 block text-sm font-medium text-ink-muted">
            {translations.auth.password[currentLang]}
          </label>
          <input
            id="signup-password"
            type="password"
            name="password"
            required
            minlength="8"
            autocomplete="new-password"
            bind:value={password}
            placeholder={translations.auth.passwordPlaceholder[currentLang]}
            class="w-full rounded-[var(--radius-control)] border border-line bg-white/[0.03] px-3.5 py-2.5 text-ink placeholder:text-ink-subtle transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
          />
        </div>

        <Button variant="primary" type="submit" fullWidth loading={loading}>
          {loading ? translations.auth.creatingAccount[currentLang] : translations.auth.submitSignup[currentLang]}
        </Button>
      </form>

      <div class="mt-8 text-center text-sm text-ink-muted">
        <span>{translations.auth.hasAccount[currentLang]}</span>
        <a href="/login" class="ml-1 font-medium text-accent-ink transition-colors hover:text-ink">
          {translations.auth.submitLogin[currentLang]}
        </a>
      </div>
    </div>
  </div>
</div>
