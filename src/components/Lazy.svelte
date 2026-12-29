<script lang="ts">
import type { Snippet } from 'svelte';
import { fade } from 'svelte/transition';

interface Props {
  children?: Snippet;
}

let { children }: Props = $props();

let loaded = $state(false);
let root = $state<HTMLElement>();

$effect(() => {
  if (!root || loaded) return;

  const observer = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      loaded = true;
      observer.disconnect();
    }
  });

  observer.observe(root);

  return () => observer.disconnect();
});
</script>

<div bind:this={root}>
  {#if loaded}
    <div transition:fade|global>
      {@render children?.()}
    </div>
  {/if}
</div>
