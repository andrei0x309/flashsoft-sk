<script lang="ts">
import { onMount } from 'svelte';
import { Lightbox } from 'svelte-lightbox';
import { getPrjFeatureImage } from '#/lib/utils/common.ts';
import type { ProjectData } from '#/routes/(app)/projects/types/projects.ts';
import { projectBackRoute } from '#/stores/client-route.ts';
import { browser } from '$app/env';
import { afterNavigate, beforeNavigate } from '$app/navigation';
import MegaEmbed from './MegaEmbed.svelte';

interface Props {
  data: ProjectData;
}

let { data }: Props = $props();
let backRoute = $state('/projects');
let showSpinner = $state(false);
const project = $derived(data.res.data[0]);
const links = $derived(Object.entries(project.links ?? {}));
const screenshots = $derived(Object.entries(project.screen_pics ?? {}));

beforeNavigate(({ shallow, type }) => {
  if (!shallow || type !== 'goto') showSpinner = true;
});

afterNavigate(({ shallow, type }) => {
  if (!shallow || type !== 'goto') showSpinner = false;
});

onMount(() => projectBackRoute.subscribe((value) => {
  backRoute = value || '/projects';
}));
</script>

<main class:blink-loading={showSpinner} class="project-main project-detail" id="app">
  <a class="back-link" href={backRoute}>← Back to projects</a>

  <article class="detail-card">
    <div class="hero">
      <div class="intro">
        <p class="eyebrow">PROJECT SHOWCASE</p>
        <h1>{project.title}</h1>
        <div class="meta">
          {#if project.cat?.cat_name}
            <a href={`/projects/category/${project.cat.slug}`}>{project.cat.cat_name}</a>
          {/if}
          {#if project.open_source !== null && project.open_source !== undefined}
            <span>{project.open_source ? 'Open source' : 'Closed source'}</span>
          {/if}
        </div>
        {#if project.short_description}<p class="description">{project.short_description}</p>{/if}
        {#if links.length}
          <div class="links" aria-label="Project links">
            {#each links as [name, href]}
              <a href={href} target="_blank" rel="noopener noreferrer external">{name} <span aria-hidden="true">↗</span></a>
            {/each}
          </div>
        {/if}
      </div>
      {#if project.feature_image}
        <div class="feature">
          <img src={getPrjFeatureImage(project.feature_image)} alt={`${project.title} project image`} width="800" height="600" />
        </div>
      {/if}
    </div>

    {#if project.techs?.length}
      <section class="detail-section">
        <p class="eyebrow">BUILT WITH</p>
        <h2>Technologies</h2>
        <div class="tech-list">
          {#each project.techs as tech}
            <a href={`/projects/technology/${tech.slug}`}>{tech.name}</a>
          {/each}
        </div>
      </section>
    {/if}

    {#if project.mega || project.youtube}
      <section class="detail-section">
        <p class="eyebrow">SEE IT IN ACTION</p>
        <h2>Demo video</h2>
        {#if project.mega}
          <div class="video"><MegaEmbed source={project.mega} /></div>
        {:else}
          <a class="video-link" href={project.youtube} target="_blank" rel="noopener noreferrer external">Watch the demo ↗</a>
        {/if}
      </section>
    {/if}

    {#if screenshots.length}
      <section class="detail-section">
        <p class="eyebrow">A CLOSER LOOK</p>
        <h2>Screenshots</h2>
        <p class="hint">Select an image to zoom in.</p>
        <div class="screenshots">
          {#each screenshots as [name, src]}
            <div class="screenshot">
              {#if browser}
                <Lightbox><img src={src} alt={name} width="800" height="600" loading="lazy" /></Lightbox>
              {:else}
                <img src={src} alt={name} width="800" height="600" loading="lazy" />
              {/if}
            </div>
          {/each}
        </div>
      </section>
    {/if}
  </article>
</main>

<style>
  .project-detail { width: min(100%, 1120px); padding: 1rem; }
  .back-link { display: inline-block; margin: 0 0 1.25rem; color: #e6b979; text-decoration: none; }
  .back-link:hover, .video-link:hover { text-decoration: underline; }
  .detail-card { overflow: hidden; border: 1px solid #454047; border-radius: 1rem; background: #19191d; color: #e8e4e0; box-shadow: 0 20px 60px #0005; }
  .hero { display: grid; grid-template-columns: minmax(0, 1fr) minmax(180px, 310px); align-items: center; gap: 2rem; padding: clamp(1.5rem, 4vw, 3rem); background: linear-gradient(125deg, #292523, #19191d 72%); }
  .eyebrow { margin: 0 0 .6rem; color: #d7a268; font-size: .72rem; font-weight: 700; letter-spacing: .14em; }
  h1 { margin: 0; color: #ffd194; font-size: clamp(2rem, 4vw, 3rem); line-height: 1.1; overflow-wrap: anywhere; }
  h2 { margin: 0 0 1rem; color: #f5ede4; font-size: 1.4rem; }
  .meta, .links, .tech-list { display: flex; flex-wrap: wrap; gap: .6rem; }
  .meta { margin-top: 1.2rem; }
  .meta a, .meta span, .tech-list a { padding: .35rem .7rem; border: 1px solid #5b5149; border-radius: 2rem; color: #e3c9a8; font-size: .85rem; text-decoration: none; }
  .description { max-width: 62ch; margin: 1.5rem 0 0; color: #d3ceca; font-size: 1.05rem; line-height: 1.7; white-space: pre-wrap; overflow-wrap: anywhere; }
  .links { margin-top: 1.5rem; }
  .links a { padding: .65rem 1rem; border: 1px solid #8e6d4c; border-radius: .45rem; color: #ffdcad; text-decoration: none; font-weight: 600; }
  .links a:hover, .meta a:hover, .tech-list a:hover { background: #4a382c; color: #fff; }
  .feature { display: grid; place-items: center; padding: 1.5rem; border: 1px solid #4b4240; border-radius: .8rem; background: #0e0e10aa; }
  .feature img { width: 100%; max-height: 240px; height: auto; object-fit: contain; }
  .detail-section { padding: clamp(1.5rem, 4vw, 2.5rem) clamp(1.5rem, 4vw, 3rem); border-top: 1px solid #373338; }
  .tech-list a { color: #ccd9ee; border-color: #45566c; }
  .video { max-width: 680px; }
  .video :global(iframe) { display: block; width: 100%; height: auto; aspect-ratio: 16 / 9; margin: 0; border-radius: .6rem; background: #080808; }
  .video-link { color: #ffd194; }
  .hint { margin: -.5rem 0 1rem; color: #aaa4a0; font-size: .9rem; }
  .screenshots { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr)); gap: 1rem; }
  .screenshot { min-width: 0; overflow: hidden; border: 1px solid #474147; border-radius: .6rem; background: #101013; }
  .screenshot :global(img) { display: block; width: 100%; height: auto; aspect-ratio: 4 / 3; object-fit: contain; cursor: zoom-in; }
  @media (max-width: 640px) {
    .project-detail { padding: .75rem; }
    .hero { grid-template-columns: 1fr; }
    .feature { grid-row: 1; width: 100%; max-width: 260px; }
    .feature img { max-height: 160px; }
  }
</style>
