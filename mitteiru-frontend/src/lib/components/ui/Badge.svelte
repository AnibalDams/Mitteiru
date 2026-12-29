<script lang="ts">
  type Variant = 'watching' | 'completed' | 'finished' | 'releasing' | 'new' | 'default';

  let {
    variant = 'default',
    text = '',
    pulse = false,
    class: className = ''
  }: {
    variant?: Variant;
    text: string;
    pulse?: boolean;
    class?: string;
  } = $props();

  const variantStyles: Record<Variant, string> = {
    watching: 'bg-accent-soft text-accent-ink border-accent/25',
    completed: 'bg-white/[0.03] text-ink-muted border-line',
    finished: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20',
    releasing: 'bg-amber-500/10 text-amber-300 border-amber-500/20',
    new: 'bg-accent text-white border-transparent',
    default: 'bg-white/[0.03] text-ink-muted border-line'
  };
</script>

<span
  class="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium {variantStyles[variant]} {className}"
>
  {#if pulse}
    <span class="motion-essential h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true"></span>
  {/if}
  {text}
</span>
