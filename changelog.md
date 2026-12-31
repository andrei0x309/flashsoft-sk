# Change Log

<!-- last-commit: 0aec31db0c3e3072a7157e3b8d48573dd3981afe -->

## main - 12/31/2026

### Features

- enhance navigation loading state and UI improvements
- add admin page for content management with authentication and CRUD operations

## main - 12/31/2026

### Fixes

- improve error handling in project loading functions and validate page numbers
- handle HTTP errors in loadProjectByCat function

## main - 12/29/2026

### Refactors

- allow cloudflare to manage robots.txt

## dev/10 - 12/29/2026

### Refactors

- remove unused import statements from +page.server.ts and +server.ts

## dev/10 - 12/29/2026

### Refactors

- standardize formatting in changelog.yml, README.md, and various TypeScript files; optimize code readability

## dev/10 - 12/29/2026

### Features

- update README with project features and local development instructions; add changelog automation script and workflow

### Refactors

- migrate from Playwright to Bun for testing, update service worker registration logic, and clean up unused test files

## dev/2 - 10/27/2026

- refactored sitemap generation
- removed some links and icons
- updated dependencies
- used cheerio for parsing GitHub Contributions
- migrated to SvelteKit v3

## dev/2 - 5/9/2025

- ensured all titles are unique on paginated pages
- refactored the rest route for certs
- added new entries to sitemap generation

## dev/2 - 5/8/2025

- added script and local route to generate og images for projects
- minor fixes and reseed some parts of the database
- minor accessibility, and performance improvements
- added special route to copy redirects to root

## dev/1 - 5/4/2025

- added custom error pages
- removed some heavy files from history
- changes in design
- refactored some parts of /app/projects/...
- refactored some parts of /app/certs/...

## dev/1 - 5/2/2025

- created this changelog project is much older than this changelog
- replaced HCaptcha with Cap
- refactored many parts of /app/projects/...
- updated all dependencies
- prepering to open source
- removed deno scripting in favor of bun
- restructured database
- removed partytown
- discarded server side hooks in favor of _redirects file as no major on fly transformations were needed
