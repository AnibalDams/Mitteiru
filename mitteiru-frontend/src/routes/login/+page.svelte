<script lang="ts">
  import { language, translations } from '$lib/i18n';
  import Button from '$lib/components/ui/Button.svelte';

  let { form, data } = $props();
  let currentLang = $derived($language);

  let email = $state('');
  let password = $state('');
  let loading = $state(false);
</script>

<svelte:head>
  <title>Iniciar sesión - Mitteiru</title>
</svelte:head>

<div class="flex min-h-[80vh] items-center justify-center px-4 py-24">
  <div class="w-full max-w-md animate-slide-up">
    <div class="rounded-[var(--radius-panel)] border border-line bg-surface-raised p-6 shadow-panel sm:p-8">
      <div class="text-center mb-8">
        <h1 class="mb-2 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">{translations.auth.loginTitle[currentLang]}</h1>
        <p class="text-sm text-ink-muted">{translations.auth.loginSubtitle[currentLang]}</p>
      </div>

      {#if form?.error}
        <div class="mb-6 rounded-[var(--radius-control)] border border-red-500/30 bg-red-500/10 px-4 py-3 text-center text-sm text-red-300">
          {form.error}
        </div>
      {/if}

      <form method="POST" action="?/login" class="space-y-6" onsubmit={() => (loading = true)}>
        {#if data?.next}
          <input type="hidden" name="next" value={data.next} />
        {/if}
        <div>
          <label for="login-email" class="mb-2 block text-sm font-medium text-ink-muted">
            {translations.auth.email[currentLang]}
          </label>
          <input
            id="login-email"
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
          <label for="login-password" class="mb-2 block text-sm font-medium text-ink-muted">
            {translations.auth.password[currentLang]}
          </label>
          <input
            id="login-password"
            type="password"
            name="password"
            required
            autocomplete="current-password"
            bind:value={password}
            placeholder="••••••••"
            class="w-full rounded-[var(--radius-control)] border border-line bg-white/[0.03] px-3.5 py-2.5 text-ink placeholder:text-ink-subtle transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
          />
        </div>

        <Button variant="primary" type="submit" fullWidth loading={loading}>
          {loading ? translations.auth.signingIn[currentLang] : translations.auth.submitLogin[currentLang]}
        </Button>
      </form>

      <div class="mt-8 text-center text-sm text-ink-muted">
        <span>{translations.auth.noAccount[currentLang]}</span>
        <a href="/signup" class="ml-1 font-medium text-accent-ink transition-colors hover:text-ink">
          {translations.auth.submitSignup[currentLang]}
        </a>
      </div>
    </div>
  </div>
</div>
