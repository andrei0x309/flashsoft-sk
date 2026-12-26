<script lang="ts">
import { onMount } from 'svelte';
import { Lightbox } from 'svelte-lightbox';
import { getPrjFeatureImage } from '#/lib/utils/common.ts';
import type { ProjectData } from '#/routes/(app)/projects/types/projects.ts';
import { projectBackRoute } from '#/stores/client-route.ts';
import { browser } from '$app/env';
import { afterNavigate, beforeNavigate } from '$app/navigation';
import MegaEmbed from './MegaEmbed.svelte';

let backRoute: string = $state('');

let showSpinner = $state(false);

interface Props {
  data: ProjectData;
}

let { data }: Props = $props();
const megaLink = $derived(data?.res?.data?.[0]?.mega);
const youtubeLink = $derived(data?.res?.data?.[0]?.youtube || false);
const hasMegaOrYoutube = $derived(megaLink || youtubeLink);
const links = $derived(data?.res?.data?.[0]?.links);
const screenPics = $derived(data?.res?.data?.[0]?.screen_pics);
const techs = $derived(data?.res?.data?.[0]?.techs);

beforeNavigate(({ shallow, type }) => {
  if (shallow && type === 'goto') return;

  showSpinner = true;
});

afterNavigate(({ shallow, type }) => {
  if (shallow && type === 'goto') return;

  showSpinner = false;
});

onMount(() => {
  projectBackRoute.subscribe((val) => {
    backRoute = val || '/projects';
  });
});
</script>

<main
	class={`project-main text-center md:mx-4 mb-2 flex ${showSpinner ? 'blink-loading' : ''}`}
	id="app"
>
	<div class="card flex-col justify-start mx-auto min-w-[70%]">
		<h1 class="card-title header-card-title">
			{data?.res?.data?.[0]?.title}
		</h1>

		<div class="card-body">
			<img
				class="project-img-feature mx-auto max-w-[16rem]"
				src={getPrjFeatureImage(data?.res?.data?.[0]?.feature_image)}
				alt={'Project ' + data?.res?.data?.[0]?.title + 'image'}
				width="800"
				height="600"
			/>

			<div class="card-text">
        <h2 class="headings mt-4 mb-2">Open Source</h2>
				{#if data?.res?.data?.[0]?.open_source === true}
					<p>YES</p>
				{:else if data?.res?.data?.[0]?.open_source === false}
					<p>NO</p>
				{/if}
				<h2 class="headings mt-4 mb-2">Category</h2>
				<p class="text-muted">
					{data?.res?.data?.[0]?.cat?.cat_name}
				</p>
				<h2 class="headings mt-4 mb-2">Description</h2>
				<p>
					{data?.res?.data?.[0]?.short_description}
				</p>
				{#if Object.keys(links ?? {}).length > 0}
					<h2 class="headings mt-4 mb-2">Links</h2>
					<ul class="list-group">
						{#each Object.entries(links) as [name, href]}
							<li class="list-group-item my-1">
								<a
									class="underline hover:font-bold"
									href={href}
									target="_blank"
									rel="noopener noreferrer external"
								>{name}</a>
							</li>
						{/each}
					</ul>
				{/if}
				{#if hasMegaOrYoutube}
					<h2 class="headings mt-4">Demo Video</h2>
				{/if}
				{#if megaLink}
					<MegaEmbed source={megaLink} />
				{:else if youtubeLink}
					<!-- Implement YouTube video here -->
				{/if}

				{#if Object.keys(screenPics ?? {}).length > 0}
					<h2 class="headings mt-4">Screenshots</h2>
					<small>click to Zoom</small>
					<div
						class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 max-w-[20rem] mx-auto my-4 gap-2 md:gap-4"
					>
						{#if browser}
							{#each Object.entries(screenPics) as [name, src]}
								<Lightbox>
									<img
										class="project-img-feature"
										src={src}
										alt={name}
										width="800"
										height="600"
									/>
								</Lightbox>
							{/each}
						{:else}
							{#each Object.entries(screenPics) as [name, src]}
								<img
									class="project-img-feature"
									src={src}
									alt={name}
									width="800"
									height="600"
								/>
							{/each}
						{/if}
					</div>
				{/if}
				{#if techs?.length > 0}
					<h3 class="headings mt-4 mb-2">Techs</h3>
				<div class="flex flex-wrap justify-center gap-2">
					{#each techs as tech}
					<a href={`/projects/technology/${tech.slug}`} class="tag inline cursor-pointer">{tech.name}</a>
					{/each}
				</div>
				{/if}
			</div>

			<a
				href={backRoute}
				class="button center btn-pagination btn-projects px-4 pt-2 pb-3 inline-block text-[1.2rem] mt-8"
			>
				<small class="text-muted">Back</small>
			</a>
		</div>
	</div>
</main>

<style lang="scss">
	.headings {
		font-size: 1.5rem;
		font-weight: 600;
	}
</style>
