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

    <ProjectList data={data} class="project-list-overide" />
  </div>
</main>

<style>
  :global(#app .project-list-overide .list-intro) { display: none; }
  :global(#app .project-list-overide .project-grid) { grid-template-columns: 1fr; }
  :global(#app .project-list-overide .project-card) { width: 1200px; height: 630px; display: flex; flex-direction: column; justify-content: center; }
  :global(#app .project-list-overide .card-content) { grid-template-columns: minmax(0, 1fr) 300px; padding: 3rem; }
  :global(#app .project-list-overide h2) { font-size: 2.5rem; }
  :global(#app .project-list-overide .description) { font-size: 1.5rem; max-height: 120px; overflow: hidden; }
  :global(#app .project-list-overide .feature img) { max-height: 220px; }
  :global(#app .project-list-overide .tech-list a) { font-size: 1.2rem; }
  :global(#app .project-list-overide .technologies) { padding: 1.5rem 3rem; }
</style>
