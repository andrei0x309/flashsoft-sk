<script lang="ts">
import '#/routes/(app)/projects.scss';
import { config } from '#/lib/config/config.ts';
import { isClientNavigationPending } from '#/lib/utils/navigation.ts';
import Header from '#/routes/(app)/components/Header.svelte';
import type { ProjectDataPage } from '#/routes/(app)/projects/types/projects.ts';
import { navigating, page as SveltePage } from '$app/state';
import Pagination from '../components/Pagination.svelte';
import ProjectList from '../components/ProjectList.svelte';

interface Props {
  data: ProjectDataPage;
}

const { data }: Props = $props();
const showSpinner = $derived(isClientNavigationPending(navigating));

let page = $derived.by(() => {
  if (SveltePage.url.href?.includes('page/')) {
    const pagenum = Number(SveltePage.url.href.split('page/')?.[1]?.split('/')?.[0]);
    if (pagenum) return pagenum;
  }
  return data?.res?.page;
});

let pageUrl = $derived(SveltePage.url.href.replace('http://', 'https://'));

</script>

<svelte:head>
  <title>{data.pageTitle}</title>
  <meta name="description" content={data.pageDescription} />
  <meta property="og:title" content={data.pageTitle} />

  <meta
    property="og:description"
    content={data.pageDescription}
  />

  <meta property="og:type" content="website" />
  <meta property="og:url" content={pageUrl} />

  <meta
    property="og:image"
    content={config.defaultOpenGraphImageProjects}
  />

  {#if (page ?? 1) === 1 }
  <link rel="canonical" href={`${pageUrl.replace('/page/1', '')}`} />
  {:else}
  <link rel="canonical" href={`${pageUrl}`} />
  {/if}

  {#if page > 1}
    <link rel="prev" href="/projects/page/{page - 1}" />
  {/if}
  {#if page < data.res.totalPages}
    <link rel="next" href="/projects/page/{page + 1}" />
  {/if}
</svelte:head>

<Header segment="projects" />

<main
  class={`project-main md:mx-4 mb-2 ${showSpinner ? 'blink-loading' : ''}`}
  id="app"
>
  {#if showSpinner}
    <div class="project-spinner"></div>
  {/if}
  <div>
    <h1 class="project-list-heading">Projects page {page} of {data.res.totalPages}</h1>

    <ProjectList data={data} />
    <Pagination page={page} totalPages={data.res.totalPages} />
  </div>
</main>
