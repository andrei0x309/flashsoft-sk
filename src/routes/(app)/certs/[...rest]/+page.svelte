<script lang="ts">
import CertListPage from '#/routes/(app)/certs/components/CertListPage.svelte';
import type { CertData } from '#/routes/(app)/certs/types/cert.ts';

interface Props {
  data: CertData;
}

let { data }: Props = $props();
</script>

<main id="app">
<CertListPage data={data} />
</main>
