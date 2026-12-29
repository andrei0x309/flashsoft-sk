import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const CHANGELOG_PATH = 'changelog.md';

const run = (cmd: string[]): string => {
  const proc = Bun.spawnSync(cmd);
  if (proc.exitCode !== 0) {
    throw new Error(new TextDecoder().decode(proc.stderr));
  }
  return new TextDecoder().decode(proc.stdout).trim();
};

const existing = existsSync(CHANGELOG_PATH) ? readFileSync(CHANGELOG_PATH, 'utf8') : '# Change Log\n\n';

// Read the last processed commit SHA from the hidden HTML comment
const lastShaMatch = existing.match(/<!--\s*last-commit:\s*([a-f0-9]{7,40})\s*-->/i);
const lastSha = lastShaMatch?.[1];

// Verify the SHA still exists in git history (in case of rebase/force-push)
let rangeArg: string[] = [];
if (lastSha) {
  const check = Bun.spawnSync(['git', 'cat-file', '-e', `${lastSha}^{commit}`]);
  if (check.exitCode === 0) {
    rangeArg = [`${lastSha}..HEAD`];
  }
}

// Fallback to the last changelog heading date if no valid SHA marker exists yet
if (rangeArg.length === 0) {
  const lastDateMatch = existing.match(/^##\s+.+?\s+-\s+(\d{1,2}\/\d{1,2}\/\d{4})/m);
  if (lastDateMatch) {
    rangeArg = [`--since=${lastDateMatch[1]}`];
  }
}

const headSha = run(['git', 'rev-parse', 'HEAD']);
const branch = run(['git', 'rev-parse', '--abbrev-ref', 'HEAD']);
const rawCommits = run(['git', 'log', ...rangeArg, '--no-merges', '--pretty=format:%s']);

if (!rawCommits) {
  console.log('No new commits found.');
  process.exit(0);
}

const groups: Record<'Features' | 'Fixes' | 'Refactors' | 'Other', string[]> = {
  Features: [],
  Fixes: [],
  Refactors: [],
  Other: []
};

for (const rawLine of rawCommits.split('\n')) {
  const line = rawLine.trim();
  if (!line) continue;

  // Skip automated changelog commits
  if (/^chore(\(changelog\))?:/i.test(line) || /update changelog/i.test(line)) {
    continue;
  }

  const match = line.match(/^([a-z]+)(?:\(([^)]+)\))?:\s*(.+)$/i);

  if (match) {
    const [, rawType, scope, description] = match;
    const type = rawType.toLowerCase();
    const formatted = scope ? `**${scope}:** ${description}` : description;

    if (type === 'feat' || type === 'feature') {
      groups.Features.push(`- ${formatted}`);
    } else if (type === 'fix' || type === 'bugfix') {
      groups.Fixes.push(`- ${formatted}`);
    } else if (type === 'refactor' || type === 'perf') {
      groups.Refactors.push(`- ${formatted}`);
    } else {
      groups.Other.push(`- ${formatted}`);
    }
  } else {
    groups.Other.push(`- ${line}`);
  }
}

const sections: string[] = [];
for (const [heading, items] of Object.entries(groups)) {
  if (items.length > 0) {
    sections.push(`### ${heading}\n\n${items.join('\n')}`);
  }
}

if (sections.length === 0) {
  console.log('No relevant commits to add to changelog.');
  process.exit(0);
}

const now = new Date();
const dateStr = `${now.getMonth() + 1}/${now.getDate()}/${now.getFullYear()}`;
const newEntry = `## ${branch} - ${dateStr}\n\n${sections.join('\n\n')}\n\n`;

// Strip any previous SHA marker and place the new HEAD SHA right under "# Change Log"
const cleanedExisting = existing
  .replace(/<!--\s*last-commit:\s*[a-f0-9]{7,40}\s*-->\n*/gi, '')
  .replace(/^#\s+Change Log\s*\n*/i, '');

const updated = `# Change Log\n\n<!-- last-commit: ${headSha} -->\n\n${newEntry}${cleanedExisting}`;

writeFileSync(CHANGELOG_PATH, updated, 'utf8');

// Format changelog.md with Biome
run(['bun', 'x', 'biome', 'format', '--write', CHANGELOG_PATH]);

console.log(`Updated and formatted ${CHANGELOG_PATH} (${branch} - ${dateStr}) up to ${headSha.slice(0, 7)}.`);
