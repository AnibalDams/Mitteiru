<script lang="ts">
  import type { Snippet } from 'svelte';

  type Variant = 'primary' | 'secondary' | 'glass' | 'outline' | 'danger' | 'ghost';
  type Size = 'sm' | 'md' | 'lg' | 'icon';

  let {
    variant = 'primary',
    size = 'md',
    disabled = false,
    loading = false,
    fullWidth = false,
    type = 'button',
    onclick,
    children,
    class: className = '',
    'aria-label': ariaLabel
  }: {
    variant?: Variant;
    size?: Size;
    disabled?: boolean;
    loading?: boolean;
    fullWidth?: boolean;
    type?: 'button' | 'submit' | 'reset';
    onclick?: (e: MouseEvent) => void;
    children?: Snippet;
    class?: string;
    'aria-label'?: string;
  } = $props();

  const variantStyles: Record<Variant, string> = {
    primary: 'bg-accent hover:bg-accent-hover text-white border border-transparent',
    secondary: 'bg-white/[0.06] hover:bg-white/[0.06] text-ink border border-line',
    glass: 'bg-surface-raised hover:bg-surface-overlay text-ink border border-line',
    outline: 'border border-line-strong hover:border-line-strong text-ink-muted hover:text-ink',
    danger: 'bg-red-600/90 hover:bg-red-600 text-white border border-transparent',
    ghost: 'bg-transparent hover:bg-white/[0.06] text-ink-muted hover:text-ink'
  };

  const sizeStyles: Record<Size, string> = {
    sm: 'min-h-9 px-3 py-1.5 text-xs',
    md: 'min-h-10 px-4 py-2 text-sm',
    lg: 'min-h-11 px-5 py-2.5 text-sm',
    icon: 'h-10 w-10 p-0'
  };
</script>

<button
  {type}
  disabled={disabled || loading}
  aria-busy={loading || undefined}
  {onclick}
  aria-label={ariaLabel}
  class="inline-flex touch-manipulation cursor-pointer items-center justify-center gap-2 rounded-[var(--radius-control)] font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-40 max-md:min-h-11 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-ink {variantStyles[variant]} {sizeStyles[size]} {fullWidth ? 'w-full' : ''} {className}"
>
  {#if loading}
    <span
      class="motion-essential h-3.5 w-3.5 shrink-0 rounded-full border-2 border-current border-t-transparent animate-spin"
      aria-hidden="true"
    ></span>
  {/if}
  {#if children}
    {@render children()}
  {/if}
</button>
