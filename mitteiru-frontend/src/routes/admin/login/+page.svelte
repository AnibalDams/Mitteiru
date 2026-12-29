<script lang="ts">
  import { goto } from '$app/navigation';

  let email = $state('');
  let password = $state('');
  let loading = $state(false);
  let error = $state('');

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    if (loading) return;
    error = '';
    loading = true;

    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password })
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        error = data.message || 'Credenciales inválidas';
        return;
      }

      password = '';
      await goto('/admin');
    } catch {
      error = 'No se pudo iniciar sesión';
    } finally {
      loading = false;
    }
  }
</script>

<svelte:head>
  <title>Admin - Mitteiru</title>
</svelte:head>

<div class="max-w-md mx-auto px-4 pt-32 pb-20">
  <div class="rounded-[var(--radius-panel)] border border-line bg-surface-raised p-6 shadow-panel sm:p-8">
    <h1 class="mb-2 text-2xl font-semibold text-ink">Panel de administración</h1>
    <p class="text-sm text-ink-muted mb-6">
      La sesión se guarda en una cookie HttpOnly y expira en 2 horas.
    </p>

    {#if error}
      <div class="mb-5 rounded-[var(--radius-control)] border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
        {error}
      </div>
    {/if}

    <form class="space-y-4" onsubmit={submit}>
      <div>
        <label for="admin-email" class="mb-2 block text-sm font-medium text-ink-muted">
          Email
        </label>
        <input
          id="admin-email"
          type="email"
          bind:value={email}
          required
          autocomplete="username"
          class="w-full rounded-[var(--radius-control)] border border-line bg-white/[0.03] px-3.5 py-2.5 text-ink transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
        />
      </div>

      <div>
        <label for="admin-password" class="mb-2 block text-sm font-medium text-ink-muted">
          Contraseña
        </label>
        <input
          id="admin-password"
          type="password"
          bind:value={password}
          required
          autocomplete="current-password"
          class="w-full rounded-[var(--radius-control)] border border-line bg-white/[0.03] px-3.5 py-2.5 text-ink transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        aria-busy={loading || undefined}
        class="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-[var(--radius-control)] bg-accent px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:opacity-50"
      >
        {#if loading}
          <span class="motion-essential h-3.5 w-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" aria-hidden="true"></span>
        {/if}
        {loading ? 'Entrando...' : 'Entrar'}
      </button>
    </form>
  </div>
</div>
