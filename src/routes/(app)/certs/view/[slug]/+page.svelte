<script lang="ts">
import '#/routes/(app)/cert.scss';
import { config } from '#/lib/config/config.ts';
import { isClientNavigationPending } from '#/lib/utils/navigation.ts';
import CertFilter from '#/routes/(app)/certs/components/CertFilter.svelte';
import CertSearch from '#/routes/(app)/certs/components/CertSearch.svelte';
import CertSingle from '#/routes/(app)/certs/components/CertSingle.svelte';
import type { CertData } from '#/routes/(app)/certs/types/cert.ts';
import Header from '#/routes/(app)/components/Header.svelte';
import { navigating, page as SveltePage } from '$app/state';

interface Props {
  data: CertData;
}

let { data }: Props = $props();
const isLoading = $derived(isClientNavigationPending(navigating));

const pageUrl = SveltePage.url.href.replace('http://', 'https://');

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
    content={config.defaultOpenGraphImageCerts}
  />
</svelte:head>

<main id="app">
    
  <Header segment="cert" single={true}>
    {#snippet filter()}
                    <CertFilter  selectedTags={ data?.res?.tag_ids ?? []} expanded={(data?.res?.tag_ids ?? []).length > 0} />
    {/snippet}
    {#snippet search()}
                    <CertSearch  searchInput={data?.searchInput ?? ''} expanded={(data?.searchInput ?? '').length > 0} />
    {/snippet}
  </Header>

    <CertSingle class={isLoading? 'blink-loading': ''} data={data ?? {}} />
</main>    
