// Copies every shared skill (plugins/<plugin>/skills/<skill>) into
// plugins/illinois-splunk-mcp/skills/, so the Claude Code MCP plugin ships all of them.
// A plugin can only ship files inside its own folder, so these are committed copies.
//
//   node scripts/sync-mcp-skills.mjs          rewrite the copies
//   node scripts/sync-mcp-skills.mjs --check  exit 1 if the copies are out of date
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
const pluginsDir = join(repo, 'plugins');
const target = join(pluginsDir, 'illinois-splunk-mcp', 'skills');
const check = process.argv.includes('--check');

function build(outDir) {
  const names = [];
  for (const plugin of readdirSync(pluginsDir).sort()) {
    if (plugin === 'illinois-splunk-mcp') continue;
    const skillsDir = join(pluginsDir, plugin, 'skills');
    if (!existsSync(skillsDir)) continue;
    for (const skill of readdirSync(skillsDir).sort()) {
      const src = join(skillsDir, skill);
      if (!existsSync(join(src, 'SKILL.md'))) continue;
      cpSync(src, join(outDir, skill), { recursive: true });
      // The skills are Apache 2.0; the MCP plugin itself is NCSA, so each skill keeps its license.
      const license = join(pluginsDir, plugin, 'LICENSE');
      if (existsSync(license)) cpSync(license, join(outDir, skill, 'LICENSE'));
      names.push(skill);
    }
  }
  return names;
}

function files(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { recursive: true })
    .map((f) => join(dir, f))
    .filter((f) => statSync(f).isFile())
    .map((f) => relative(dir, f).split('\\').join('/'))
    .sort();
}

if (check) {
  const tmp = mkdtempSync(join(tmpdir(), 'mcp-skills-'));
  try {
    build(tmp);
    const want = files(tmp);
    const have = files(target);
    const stale = [
      ...want.filter((f) => !have.includes(f) || !readFileSync(join(tmp, f)).equals(readFileSync(join(target, f)))),
      ...have.filter((f) => !want.includes(f)),
    ];
    if (stale.length) {
      console.error(`Out of date (run node scripts/sync-mcp-skills.mjs):\n  ${stale.join('\n  ')}`);
      process.exit(1);
    }
    console.log(`Up to date: ${want.length} files.`);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
} else {
  rmSync(target, { recursive: true, force: true });
  const names = build(target);
  console.log(`Copied ${names.length} skills into plugins/illinois-splunk-mcp/skills: ${names.join(', ')}`);
}
