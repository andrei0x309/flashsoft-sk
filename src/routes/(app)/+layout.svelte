<script lang="ts">
import { onMount } from 'svelte';
import { analyticsCode } from '#lib/utils/analytics.ts';
import { dev } from '$app/env';
import '../tailwind.css';
import Status from '#/routes/(index)/left-side/Status.svelte';
import BackToTop from '#/routes/(index)/right-side/BackToTop.svelte';


interface Props {
  children?: import('svelte').Snippet;
}

let { children }: Props = $props();

onMount(() => {
  if (!dev && 'serviceWorker' in navigator) {
    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => console.log('Service Worker registered successfully scope:', reg.scope))
      .catch((err) => console.error('Service Worker registration failed:', err));
  }
});
</script>

<svelte:head>
	<meta content="utf-8">
	<meta name="viewport" content="width=device-width, initial-scale=1">
	<meta name="author" content="andrei0x309">

	<!-- FavIcon  -->
	<link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180">
	<link rel="icon" type="image/png"  href="/favicon-32x32.png" sizes="32x32">
	<link rel="icon" type="image/png" href="/favicon-16x16.png"  sizes="16x16">
	<link rel="icon" type="image/png" href="/favicon-96x96.png" sizes="96x96" />
	<link rel="icon" href="/favicon.ico">
	<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
	<link rel="mask-icon" href="/fs-icon-mask.svg" color="#5bbad5">
	<!-- FavIcon  -->
  
 	<link rel="dns-prefetch preconnect" href="https://fonts.gstatic.com"/>
	<link rel="manifest" href="/site.webmanifest" />

</svelte:head>

{@render children?.()}

<Status class="mb-4" />

<BackToTop />

{#if analyticsCode}
 {@html analyticsCode}
{/if}
