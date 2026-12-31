<script lang="ts">
import '#/routes/(app)/projects.scss';
import { config } from '#/lib/config/config.ts';
import { isClientNavigationPending } from '#/lib/utils/navigation.ts';
import GoBack from '#/routes/(app)/components/GoBack.svelte';
import Header from '#/routes/(app)/components/Header.svelte';
import ProjectList from '#/routes/(app)/projects/components/ProjectList.svelte';
import type { ProjectDataPage } from '#/routes/(app)/projects/types/projects.ts';
import { navigating, page as SveltePage } from '$app/state';

interface Props {
  data: ProjectDataPage;
}

let { data }: Props = $props();
const showSpinner = $derived(isClientNavigationPending(navigating));

let page: number = $state(0);

$effect(() => {
  page = data.res.page;
});

const pageUrl = SveltePage.url.href.replace('http://', 'https://');
</script>

<svelte:head>
	<title>{data.pageTitle}</title>
	<meta name="description" content={data.pageDescription} />
	<meta property="og:title" content={data.pageTitle} />
	<meta property="og:description" content={data.pageDescription} />
	<meta property="og:type" content="website" />
	<meta property="og:url" content={pageUrl} />
	<meta
		property="og:image"
		content={config.defaultOpenGraphImage}
	/>
</svelte:head>

<Header segment="projects" />

<main class={`project-main md:mx-4 mb-2 ${showSpinner ? 'blink-loading' : ''}`} id="app">
	{#if showSpinner}
		<div class="project-spinner"></div>
	{/if}
	<div>
		<GoBack backRoute="/projects" />

		<h1 class="project-list-heading">List of all projects</h1>

		<ProjectList data={data} />
	</div>
</main>
