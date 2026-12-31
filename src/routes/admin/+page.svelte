<script lang="ts">
  import type { PageProps } from './$types';

  let { data, form }: PageProps = $props();
  let search = $state('');
  const project = $derived(data.authenticated && data.kind === 'projects');
  const settings = $derived(data.authenticated ? data.settings : null);
  const settingsLabel = $derived(settings === 'categories' ? 'Categories' : 'Technologies');
  const item = $derived(data.authenticated ? data.selected : null);
  const values = $derived(form && 'values' in form ? form.values : undefined);
  const relationIds = $derived(
    form && 'relationIds' in form
      ? form.relationIds
      : (item?.relations ?? []).map((r: { tech_id?: number; tag_id?: number }) => r.tech_id ?? r.tag_id)
  );
  const value = (name: string, fallback: unknown = '') => String(values?.[name] ?? fallback ?? '');
  const json = (v: unknown) => JSON.stringify(v ?? {}, null, 2);
  const filtered = $derived(data.authenticated
    ? data.items.filter((entry) => String(entry.name).toLowerCase().includes(search.toLowerCase()))
    : []);
  const filteredTaxonomy = $derived(data.authenticated
    ? (data.taxonomy ?? []).filter((entry) => String(entry.name).toLowerCase().includes(search.toLowerCase()))
    : []);

  $effect(() => {
    const scope = data.authenticated ? `${data.kind}:${data.settings ?? ''}` : '';
    if (scope) search = '';
  });
</script>

<svelte:head>
  <title>Admin | Flashsoft</title>
  <meta name="robots" content="noindex, nofollow" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <style>
    html { background: #10161d; }
    html body {
      background: linear-gradient(142deg, #6b7280, #171717), url('/images/bg-a0f21.webp') 0 0;
      background-attachment: fixed;
      background-blend-mode: overlay;
      color: #e9f1ef;
      font: 400 1rem/1.5 system-ui, sans-serif;
      min-height: 100vh;
    }
  </style>
</svelte:head>

<main>
  <header>
    <div><a class="brand" href="/">FLASH<span>⚡</span>SOFT</a><p class="eyebrow">CONTENT ADMINISTRATION</p></div>
    {#if data.authenticated}
      <form method="POST" action="?/logout"><button class="secondary" type="submit">Sign out</button></form>
    {/if}
  </header>

  {#if form?.message}<p class="notice" role="alert">{form.message}</p>{/if}

  {#if !data.authenticated}
    <section class="login panel">
      <p class="eyebrow">RESTRICTED ACCESS</p>
      <h1>Welcome back</h1>
      <p>Sign in with a blog administrator account.</p>
      {#if !data.configured}<p class="notice">Set SECRET_ADMIN_SESSION to at least 32 characters and restart the server.</p>{/if}
      <form method="POST" action="?/login" class="form-grid">
        <label>Username <input name="username" autocomplete="username" required /></label>
        <label>Password <input name="password" type="password" autocomplete="current-password" required /></label>
        <button type="submit" disabled={!data.configured}>Sign in</button>
      </form>
    </section>
  {:else}
    <div class="heading">
      <div><p class="eyebrow">YOUR CONTENT</p><h1>{settings ? settingsLabel : project ? 'Projects' : 'Certificates'}</h1><p>Manage your portfolio in one place.</p></div>
      {#if settings}
        <a class="button" href="?kind=projects&settings={settings}&settingsEdit=new">+ Add {settings === 'categories' ? 'category' : 'technology'}</a>
      {:else}
        <a class="button" href="?kind={data.kind}&edit=new">+ Add {project ? 'project' : 'certificate'}</a>
      {/if}
    </div>
    <nav aria-label="Admin sections">
      <a class:active={project && !settings} href="?kind=projects">Projects</a>
      <a class:active={!project} href="?kind=certs">Certificates</a>
      <a class:active={settings === 'categories'} href="?kind=projects&settings=categories">Project categories</a>
      <a class:active={settings === 'technologies'} href="?kind=projects&settings=technologies">Project technologies</a>
    </nav>
    {#if settings}
      {#if data.taxonomyEditing}
        <section class="panel editor">
          <div class="section-title"><h2>{data.taxonomySelected ? 'Edit' : 'Add'} {settings === 'categories' ? 'category' : 'technology'}</h2><a href="?kind=projects&settings={settings}">Cancel</a></div>
          <form method="POST" action="?/saveTaxonomy&kind=projects&settings={settings}&settingsEdit={data.taxonomySelected?.id ?? 'new'}" class="form-grid">
            <input type="hidden" name="kind" value={settings} />
            {#if data.taxonomySelected}<input type="hidden" name="id" value={data.taxonomySelected.id} />{/if}
            <div class="columns">
              <label>Name <input name="name" value={value('name', data.taxonomySelected?.name)} required maxlength="191" /></label>
              <label>Slug <input name="slug" value={value('slug', data.taxonomySelected?.slug)} pattern="[a-z0-9]+(-[a-z0-9]+)*" required /></label>
            </div>
            <label>Description <textarea name="description" rows="4">{value('description', data.taxonomySelected?.description)}</textarea></label>
            <div><button type="submit">Save {settings === 'categories' ? 'category' : 'technology'}</button> <a class="cancel" href="?kind=projects&settings={settings}">Cancel</a></div>
          </form>
        </section>
      {:else}
        <section class="panel">
          <div class="section-title">
            <h2>Project {settingsLabel.toLowerCase()}</h2>
            <label class="search">Filter this page <input bind:value={search} placeholder="Search by name" /></label>
          </div>
          <p>Items used by a project cannot be deleted until their associations are removed.</p>
          {#if filteredTaxonomy.length === 0}<p>No items found on this page.</p>{/if}
          <div class="list">
            {#each filteredTaxonomy as entry}
              <article>
                <div><strong>{entry.name}</strong><p>/{entry.slug}</p>{#if entry.description}<p>{entry.description}</p>{/if}</div>
                <div class="item-actions">
                  <a href="?kind=projects&settings={settings}&settingsEdit={entry.id}">Edit</a>
                  <form method="POST" action="?/deleteTaxonomy&kind=projects&settings={settings}" onsubmit={(event) => { if (!confirm(`Delete "${entry.name}"?`)) event.preventDefault(); }}>
                    <input type="hidden" name="kind" value={settings} /><input type="hidden" name="id" value={entry.id} />
                    <button class="danger" type="submit">Delete</button>
                  </form>
                </div>
              </article>
            {/each}
          </div>
        </section>
      {/if}
    {:else if data.editing}
      <section class="panel editor">
        <div class="section-title"><h2>{item ? 'Edit' : 'Add'} {project ? 'project' : 'certificate'}</h2><a href="?kind={data.kind}">Cancel</a></div>
        <form method="POST" action="?/save&kind={data.kind}&edit={item?.id ?? 'new'}" class="form-grid">
          <input type="hidden" name="kind" value={data.kind} />
          {#if item}<input type="hidden" name="id" value={item.id} />{/if}
          <div class="columns">
            <label>{project ? 'Title' : 'Name'} <input name="title" value={value('title', project ? item?.title : item?.cert_name)} required maxlength="191" /></label>
            <label>Slug <input name="slug" value={value('slug', project ? item?.slug : item?.cert_slug)} pattern="[a-z0-9]+(-[a-z0-9]+)*" required /></label>
            <label>Category
              <select name="cat_id" required>
                <option value="">Select a category</option>
                {#each data.categories as category}
                  <option value={category.id} selected={value('cat_id', item?.cat_id) === String(category.id)}>{category.cat_name}</option>
                {/each}
              </select>
            </label>
            <label>Weight <input name="weight" type="number" step="1" value={value('weight', item?.weight ?? (project ? 1 : 0))} required /></label>
          </div>
          <label>Description <textarea name="description" rows="4">{value('description', project ? item?.short_description : item?.cert_description)}</textarea></label>
          <label>Feature image filename <input name="feature_image" value={value('feature_image', project ? item?.feature_image : item?.cert_feature_image)} /></label>
          {#if project}
            <label>Open source
              <select name="open_source">
                <option value="" selected={value('open_source', item?.open_source) === ''}>Not specified</option>
                <option value="true" selected={value('open_source', item?.open_source) === 'true'}>Yes</option>
                <option value="false" selected={value('open_source', item?.open_source) === 'false'}>No</option>
              </select>
            </label>
            <div class="columns">
              <label>Status <input name="status" value={value('status', item?.status)} /></label>
              <label>Creation date <input type="date" name="creation_date" value={value('creation_date', item?.creation_date)} /></label>
              <label>Open Graph image <input name="og_image" value={value('og_image', item?.og_image)} /></label>
              <label>MEGA video <input name="mega" value={value('mega', item?.mega)} /></label>
              <label>YouTube video <input name="youtube" value={value('youtube', item?.youtube)} /></label>
            </div>
            <label>Links (JSON object of label and URL) <textarea name="links" rows="4">{value('links', json(item?.links))}</textarea></label>
            <label>Screenshots (JSON object of label and URL) <textarea name="screen_pics" rows="4">{value('screen_pics', json(item?.screen_pics))}</textarea></label>
          {:else}
            <label>Certificate PDF URL <input name="cert_file_name" value={value('cert_file_name', item?.cert_file_name)} required /></label>
            <label>Instructor <input name="cert_instructor" value={value('cert_instructor', item?.cert_instructor)} /></label>
          {/if}
          <fieldset>
            <legend>{project ? 'Technologies' : 'Tags'} (select at least one)</legend>
            <div class="choices">
              {#each data.relations as relation}
                <label class="checkbox"><input type="checkbox" name="relations" value={relation.id} checked={relationIds?.includes(relation.id)} /> {relation.name}</label>
              {/each}
            </div>
          </fieldset>
          <div><button type="submit">Save {project ? 'project' : 'certificate'}</button> <a class="cancel" href="?kind={data.kind}">Cancel</a></div>
        </form>
      </section>
    {:else}
      <section class="panel">
        <div class="section-title"><h2>All {project ? 'projects' : 'certificates'}</h2><label class="search">Filter this page <input bind:value={search} placeholder="Search by name" /></label></div>
        {#if filtered.length === 0}<p>No items found on this page.</p>{/if}
        <div class="list">
          {#each filtered as entry}
            {@const name = entry.name}
            {@const slug = entry.slug}
            <article>
              <div><strong>{name}</strong><p>/{slug}</p></div>
              <div class="item-actions">
                <a href="/{data.kind}/view/{encodeURIComponent(slug)}" target="_blank" rel="noopener noreferrer">View</a>
                <a href="?kind={data.kind}&edit={entry.id}">Edit</a>
                <form method="POST" action="?/delete&kind={data.kind}&page={data.page}" onsubmit={(event) => { if (!confirm(`Delete "${name}"? This cannot be undone.`)) event.preventDefault(); }}>
                  <input type="hidden" name="kind" value={data.kind} /><input type="hidden" name="id" value={entry.id} />
                  <button class="danger" type="submit">Delete</button>
                </form>
              </div>
            </article>
          {/each}
        </div>
        <div class="pagination">
          {#if data.page > 1}<a href="?kind={data.kind}&page={data.page - 1}">← Previous</a>{/if}
          <span>Page {data.page} of {data.totalPages}</span>
          {#if data.page < data.totalPages}<a href="?kind={data.kind}&page={data.page + 1}">Next →</a>{/if}
        </div>
      </section>
    {/if}
  {/if}
</main>

<style>
  :global(body) { margin: 0; }
  :global(*) { box-sizing: border-box; }
  main { max-width: 1100px; margin: auto; padding: 1.5rem; }
  header, .heading, .section-title, article, .item-actions, .pagination { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
  header { border-bottom: 1px solid #29363e; padding-bottom: 1.5rem; margin-bottom: 3rem; }
  h1, h2, p { margin: 0; }
  h1 { font-size: 2rem; margin-bottom: .4rem; }
  h2 { font-size: 1.2rem; }
  p { color: #a4b4b1; }
  a { color: #6de0a7; text-decoration: none; }
  a:hover { text-decoration: underline; }
  .brand { color: #fff; font-weight: 900; letter-spacing: .12em; font-size: 1.2rem; }
  .brand span { color: #47d88d; }
  .eyebrow { color: #6de0a7; font-size: .7rem; font-weight: 700; letter-spacing: .15em; margin: .4rem 0; }
  .heading { margin-bottom: 2rem; }
  nav { display: flex; flex-wrap: wrap; gap: 0 1.5rem; border-bottom: 1px solid #29363e; margin-bottom: 1.5rem; }
  nav a { padding: .8rem 0; color: #a4b4b1; }
  nav a.active { color: #6de0a7; border-bottom: 2px solid #6de0a7; }
  .panel { background: #1b252c; border: 1px solid #304038; border-radius: .8rem; padding: 1.5rem; }
  .login { max-width: 440px; margin: 5rem auto; }
  .login > p { margin-bottom: 1.5rem; }
  .notice { background: #592e31; color: #ffe2dd; padding: .8rem; border-radius: .4rem; margin-bottom: 1rem; }
  .form-grid { display: grid; gap: 1.1rem; margin-top: 1.5rem; }
  .columns { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1rem; }
  label { display: grid; gap: .4rem; font-size: .9rem; color: #c9d6d2; }
  input, select, textarea { width: 100%; padding: .7rem; border: 1px solid #42544d; border-radius: .4rem; background: #101a20; color: #fff; font: inherit; }
  textarea { resize: vertical; }
  button, .button { border: 0; border-radius: .4rem; background: #54d89b; color: #10251b; font: inherit; font-weight: 700; padding: .7rem 1rem; cursor: pointer; display: inline-block; }
  button:disabled { opacity: .5; cursor: not-allowed; }
  button.secondary { background: #293b3a; color: #fff; }
  button.danger { background: transparent; color: #ff9a94; padding: 0; font-weight: 400; }
  fieldset { border: 1px solid #42544d; border-radius: .4rem; }
  legend { color: #c9d6d2; padding: 0 .4rem; }
  .choices { display: flex; flex-wrap: wrap; gap: .8rem 1.2rem; padding: .5rem; max-height: 16rem; overflow: auto; }
  .checkbox { display: inline-flex; align-items: center; gap: .4rem; }
  .checkbox input { width: auto; }
  .cancel { margin-left: .8rem; }
  .section-title { margin-bottom: 1rem; }
  .search { min-width: 220px; }
  article { padding: 1rem 0; border-top: 1px solid #304038; }
  article p { font-size: .85rem; margin-top: .25rem; overflow-wrap: anywhere; }
  .item-actions { justify-content: flex-end; white-space: nowrap; }
  .pagination { justify-content: center; padding-top: 1.5rem; color: #a4b4b1; }
  @media (max-width: 600px) { .heading, .section-title, article { align-items: flex-start; flex-direction: column; } .search { width: 100%; } .item-actions { flex-wrap: wrap; } }
</style>
