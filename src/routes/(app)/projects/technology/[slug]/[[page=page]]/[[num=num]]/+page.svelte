<script lang="ts">
import '#/routes/(app)/projects.scss';
import { onMount } from 'svelte';
import { config } from '#/lib/config/config.ts';
import GoBack from '#/routes/(app)/components/GoBack.svelte';
import Header from '#/routes/(app)/components/Header.svelte';
import Pagination from '#/routes/(app)/projects/components/Pagination.svelte';
import ProjectList from '#/routes/(app)/projects/components/ProjectList.svelte';
import type { ProjectDataPage } from '#/routes/(app)/projects/types/projects.ts';
import { afterNavigate, beforeNavigate } from '$app/navigation';
import { page as SveltePage } from '$app/state';

interface Props {
  data: ProjectDataPage;
}

let { data }: Props = $props();
let showSpinner = $state(false);

beforeNavigate(({ shallow, type }) => {
  if (shallow && type === 'goto') return;

  showSpinner = true;
});

afterNavigate(({ shallow, type }) => {
  if (shallow && type === 'goto') return;

  showSpinner = false;
});

const page = $derived(data.res.page ?? 1);
const techName = $derived(data.res.tech?.name || '');
const basePath = $derived(`/projects/technology/${data.res.tech?.slug ?? SveltePage.params.slug}`);

onMount(() => {
  showSpinner = false;
});

const pageUrl = $derived(SveltePage.url.href.replace('http://', 'https://'));
</script>

<svelte:head>
  <title>{data.pageTitle}</title>
  <meta name="description" content={data.pageDescription} />
  <meta property="og:title" content={data.pageTitle} />
  <meta property="og:description" content={data.pageDescription} />
  <meta property="og:type" content="website" />
  {#if SveltePage.status === 200}
    <meta property="og:url" content={pageUrl} />
    <meta
      property="og:image"
      content={config.defaultOpenGraphImageProjects}
    />
  {/if}
  {#if page > 1}
    <link rel="prev" href={page - 1 === 1 ? basePath : `${basePath}/page/${page - 1}`} />
  {/if}
  {#if page < data.res.totalPages}
    <link rel="next" href={`${basePath}/page/${page + 1}`} />
  {/if}
</svelte:head>

<Header segment="projects" />

<main class={`project-main md:mx-4 mb-2 ${showSpinner ? 'blink-loading' : ''}`} id="app">
  {#if showSpinner}
    <div class="project-spinner"></div>
  {/if}
  <div>
    <GoBack backRoute="/projects" />

    {#if data.res.totalPages > 1}
      <h1 class="text-left text-1xl font-bold p-4 cursor-default -mt-4">
        Projects {techName ? `in ${techName}` : ''}: page {page} of {data.res.totalPages}
      </h1>
    {:else}
      <h1 class="text-left text-1xl font-bold p-4 cursor-default -mt-4">
        Projects {techName ? `in ${techName}` : ''}
      </h1>
    {/if}

    <ProjectList data={data} />
    <Pagination {page} totalPages={data.res.totalPages} {basePath} />
  </div>
</main>
