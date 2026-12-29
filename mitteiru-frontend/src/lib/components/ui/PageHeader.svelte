<script lang="ts">
  import type { Snippet } from 'svelte';

  let {
    title,
    subtitle = '',
    eyebrow = '',
    actions,
    class: className = ''
  }: {
    title: string;
    subtitle?: string;
    eyebrow?: string;
    actions?: Snippet;
    class?: string;
  } = $props();
</script>

<header class="mb-8 {className}">
  {#if eyebrow}
    <p class="mb-2 text-sm font-medium text-accent-ink">{eyebrow}</p>
  {/if}

  <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
    <div class="min-w-0">
      <h1 class="text-3xl font-semibold tracking-tight text-ink text-balance sm:text-4xl">
        {title}
      </h1>
      {#if subtitle}
        <p class="mt-2 max-w-2xl text-base leading-relaxed text-ink-muted text-pretty">
          {subtitle}
        </p>
      {/if}
    </div>

    {#if actions}
      <div class="shrink-0">
        {@render actions()}
      </div>
    {/if}
  </div>
</header>
