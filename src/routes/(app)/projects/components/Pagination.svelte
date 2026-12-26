<script lang="ts">
interface Props {
  page: number;
  totalPages: number;
  basePath?: string;
}

const { page, totalPages, basePath = '/projects' }: Props = $props();

const prevHref = $derived(page - 1 === 1 ? basePath : `${basePath}/page/${page - 1}`);
const nextHref = $derived(`${basePath}/page/${page + 1}`);
</script>

{#if totalPages > 1}
  <div class="flex justify-center">
    {#if page > 1}
      <a href={prevHref} class="btn-projects p-2 mx-2 my-1">&#8249; Previous </a>
    {/if}
    {#if page < totalPages}
      <a href={nextHref} class="btn-projects p-2 mx-2 my-1">Next &#8250;</a>
    {/if}
  </div>
{/if}