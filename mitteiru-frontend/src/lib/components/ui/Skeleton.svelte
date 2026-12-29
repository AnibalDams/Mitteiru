<script lang="ts">
  let {
    class: className = '',
    rounded = 'rounded-[var(--radius-card)]'
  }: {
    class?: string;
    rounded?: string;
  } = $props();
</script>

<div class="skeleton {rounded} {className}" aria-hidden="true"></div>
