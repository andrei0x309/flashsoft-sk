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
  <nav class="pagination" aria-label="Project pages">
    {#if page > 1}
      <a href={prevHref}>‹ Previous</a>
    {/if}
    {#if page < totalPages}
      <a href={nextHref}>Next ›</a>
    {/if}
  </nav>
{/if}

<style>
  .pagination { display: flex; justify-content: center; flex-wrap: wrap; gap: .75rem; margin: 1.5rem 0; }
  a { padding: .65rem 1rem; border: 1px solid #8e6d4c; border-radius: .45rem; color: #ffdcad; text-decoration: none; font-weight: 600; }
  a:hover { background: #4a382c; color: #fff; }
</style>