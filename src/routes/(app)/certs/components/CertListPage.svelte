<script lang="ts">
  import "#/routes/(app)/cert.scss";
  import { onMount } from "svelte";
  import { config } from "#/lib/config/config.ts";
  import CertFilter from "#/routes/(app)/certs/components/CertFilter.svelte";
  import CertList from "#/routes/(app)/certs/components/CertList.svelte";
  import CertSearch from "#/routes/(app)/certs/components/CertSearch.svelte";
  import type { CertData } from "#/routes/(app)/certs/types/cert.ts";
  import Header from "#/routes/(app)/components/Header.svelte";
  import { afterNavigate, beforeNavigate } from "$app/navigation";
  import { page as SveltePage } from "$app/state";

  interface Props {
    data: CertData;
  }

  let { data }: Props = $props();
  let isLoading = $state(false);

  let pagKey = $state(0);
  let page = $derived.by(() => {
    if (SveltePage.url.href?.includes("page/")) {
      const pagenum = Number(SveltePage.url.href.split("page/")?.[1]?.split("/")?.[0]);
      if (pagenum) return pagenum;
    }
    return data?.res?.page;
  });

  let pageUrl = $derived(SveltePage.url.href.replace("http://", "https://"));
  beforeNavigate(({ shallow, type }) => {
    if (shallow && type === "goto") return;

    isLoading = true;
  });

  afterNavigate(({ shallow, type }) => {
    if (shallow && type === "goto") return;

    pagKey = pagKey + 1;
    isLoading = false;
  });

  onMount(() => {
    isLoading = false;
  });
</script>

<svelte:head>
  <title>{data.pageTitle}</title>
  <meta name="description" content={data.pageDescription} />
  <meta property="og:title" content={data.pageTitle} />

  <meta property="og:description" content={data.pageDescription} />

  <meta property="og:type" content="website" />
  <meta property="og:url" content={pageUrl} />
  <meta property="og:image" content={config.defaultOpenGraphImageCerts} />

  {#if page === 1}
    <link rel="canonical" href={`${pageUrl.replace("/page/1", "")}`} />
  {:else}
    <link rel="canonical" href={`${pageUrl}`} />
  {/if}

  {#if page > 1}
    <link rel="prev" href="{data?.rest?.split('/page')?.[0]}/page/{(page ?? 1) - 1}" />
  {/if}
  {#if page < data.res?.totalPages}
    <link rel="next" href="{data?.rest?.split('/page')?.[0]}/page/{(page ?? 1) + 1}" />
  {/if}
</svelte:head>

<Header segment="cert">
  {#snippet filter()}
    <CertFilter selectedTags={data?.res?.tag_ids ?? []} expanded={(data?.res?.tag_ids ?? []).length > 0} />
  {/snippet}
  {#snippet search()}
    <CertSearch searchInput={data?.searchInput ?? ""} expanded={(data?.searchInput ?? "").length > 0} />
  {/snippet}
</Header>

{#key pagKey}
  <CertList class={isLoading ? "blink-loading" : ""} {data} />
{/key}
