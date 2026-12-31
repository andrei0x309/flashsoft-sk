<script lang="ts">
import { getPrjFeatureImage } from '#/lib/utils/common.ts';
import type { ProjectData } from '#/routes/(app)/projects/types/projects.ts';

interface Props {
  data: ProjectData;
  class?: string;
}

const { data, class: className = '' }: Props = $props();
</script>

<div class={`project-list ${className}`}>
  <div class="list-intro">
    <p>SELECTED WORK</p>
    <a href="https://github.com/andrei0x309?tab=repositories" target="_blank" rel="noopener noreferrer external">
      Explore all repositories on GitHub <span aria-hidden="true">↗</span>
    </a>
  </div>
  <div class="project-grid">
    {#each data.res.data as project}
      <article class="project-card">
        <div class="card-content">
          <div class="intro">
            <p class="eyebrow">PROJECT SHOWCASE</p>
            <h2 title={project.title}><a href={`/projects/view/${project.slug}`}>{project.title}</a></h2>
            <div class="meta">
              {#if project.cat?.cat_name}
                <a href={`/projects/category/${project.cat.slug}`} title={project.cat.cat_name}>{project.cat.cat_name}</a>
              {/if}
              {#if project.open_source !== null && project.open_source !== undefined}
                <span>{project.open_source ? 'Open source' : 'Closed source'}</span>
              {/if}
            </div>
            {#if project.short_description}<p class="description">{project.short_description}</p>{/if}
            <a class="details" href={`/projects/view/${project.slug}`} aria-label={`View details for ${project.title}`}>View project <span aria-hidden="true">→</span></a>
          </div>
          {#if project.feature_image}
            <a class="feature" href={`/projects/view/${project.slug}`} aria-label={`View ${project.title}`}>
              <img src={getPrjFeatureImage(project.feature_image)} alt="" width="800" height="600" />
            </a>
          {/if}
        </div>
        {#if project.techs?.length}
          <div class="technologies">
            <p class="eyebrow">BUILT WITH</p>
            <div class="tech-list">
              {#each project.techs as tech}
                <a href={`/projects/technology/${tech.slug}`} title={tech.name}>{tech.name}</a>
              {/each}
            </div>
          </div>
        {/if}
      </article>
    {/each}
  </div>
</div>

<style>
  .project-list { width: 100%; }
  .list-intro { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .75rem; margin: 0 0 1rem; }
  .list-intro p, .eyebrow { margin: 0; color: #d7a268; font-size: .72rem; font-weight: 700; letter-spacing: .14em; }
  .list-intro a { color: #ffdcad; text-decoration: none; font-weight: 600; }
  .list-intro a:hover { text-decoration: underline; }
  .project-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); grid-auto-rows: 1fr; gap: 1.25rem; }
  .project-card { display: flex; flex-direction: column; min-width: 0; overflow: hidden; border: 1px solid #454047; border-radius: 1rem; background: #19191d; color: #e8e4e0; box-shadow: 0 20px 60px #0005; }
  .card-content { display: grid; flex: 1; grid-template-columns: minmax(0, 1fr) minmax(120px, 175px); align-items: center; gap: 1.25rem; padding: 1.5rem; background: linear-gradient(125deg, #292523, #19191d 72%); }
  .intro { min-width: 0; }
  h2 { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden; margin: .55rem 0 0; font-size: clamp(1.35rem, 2vw, 1.7rem); line-height: 1.2; overflow-wrap: anywhere; }
  h2 a { color: #ffd194; text-decoration: none; }
  h2 a:hover { text-decoration: underline; }
  .meta, .tech-list { display: flex; flex-wrap: wrap; gap: .5rem; }
  .meta { margin-top: .9rem; }
  .meta a, .meta span, .tech-list a { padding: .3rem .65rem; border: 1px solid #5b5149; border-radius: 2rem; color: #e3c9a8; font-size: .8rem; line-height: 1.3; text-decoration: none; }
  .meta a, .tech-list a { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .description { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 4; line-clamp: 4; overflow: hidden; margin: 1rem 0; color: #d3ceca; font-size: .95rem; line-height: 1.6; white-space: pre-wrap; overflow-wrap: anywhere; }
  .details { display: inline-block; margin-top: .5rem; padding: .55rem .85rem; border: 1px solid #8e6d4c; border-radius: .45rem; color: #ffdcad; font-weight: 600; text-decoration: none; }
  .details:hover, .meta a:hover, .tech-list a:hover { background: #4a382c; color: #fff; }
  .feature { display: grid; place-items: center; padding: 1rem; border: 1px solid #4b4240; border-radius: .8rem; background: #0e0e10aa; }
  .feature img { display: block; width: 100%; height: auto; max-height: 140px; object-fit: contain; }
  .technologies { padding: 1.1rem 1.5rem 1.4rem; border-top: 1px solid #373338; }
  .tech-list { max-height: 5.8rem; overflow-y: auto; margin-top: .75rem; }
  .tech-list a { color: #ccd9ee; border-color: #45566c; overflow-wrap: anywhere; }
  @media (max-width: 1100px) { .project-grid { grid-template-columns: 1fr; } }
  @media (max-width: 480px) {
    .card-content { grid-template-columns: 1fr; padding: 1.25rem; }
    .feature { grid-row: 1; width: 100%; max-width: 160px; }
    .feature img { max-height: 105px; }
    .technologies { padding: 1.1rem 1.25rem 1.25rem; }
  }
</style>
