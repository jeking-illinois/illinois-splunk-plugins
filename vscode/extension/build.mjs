// Copies the shared skills from ../../plugins/*/skills/* into ./skills, copies the
// license and icon, and rewrites contributes.chatSkills in package.json.
// Run before packaging: `npm run package`.
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..', '..');
const pluginsDir = join(repo, 'plugins');
const outSkills = join(here, 'skills');

rmSync(outSkills, { recursive: true, force: true });

// Short descriptions for the extension's Features → Chat Skills table.
// (VS Code marks chatSkills name/description as deprecated, but still displays them;
// Copilot itself reads name/description from each SKILL.md.)
const marketplace = JSON.parse(readFileSync(join(repo, '.claude-plugin', 'marketplace.json'), 'utf8'));
const shortDescriptions = Object.fromEntries(marketplace.plugins.map((p) => [p.name, p.description]));

const skills = [];
for (const plugin of readdirSync(pluginsDir).sort()) {
  const skillsDir = join(pluginsDir, plugin, 'skills');
  if (!existsSync(skillsDir)) continue;
  for (const skill of readdirSync(skillsDir).sort()) {
    // Bundles like illinois-splunk-mcp/skills/ repeat skills that also have their own plugin;
    // use the skill's own plugin and bundle each skill once.
    if (plugin !== skill && existsSync(join(pluginsDir, skill, 'skills', skill))) continue;
    const src = join(skillsDir, skill);
    const skillMd = join(src, 'SKILL.md');
    if (!existsSync(skillMd)) continue;
    const name = /^name:\s*(\S+)/m.exec(readFileSync(skillMd, 'utf8'))?.[1];
    if (name !== skill) throw new Error(`${skillMd}: name "${name}" must match folder "${skill}"`);
    const dest = join(outSkills, skill);
    cpSync(src, dest, { recursive: true });
    const license = join(pluginsDir, plugin, 'LICENSE');
    if (existsSync(license)) cpSync(license, join(dest, 'LICENSE'));
    const description = shortDescriptions[plugin] ?? shortDescriptions[skill];
    if (!description) throw new Error(`No marketplace description for plugin "${plugin}"`);
    skills.push({ path: `./skills/${skill}/SKILL.md`, name: skill, description });
  }
}

cpSync(join(repo, 'LICENSE'), join(here, 'LICENSE'));
cpSync(join(pluginsDir, 'illinois-splunk-mcp', 'assets', 'illinois-splunk-directory.png'), join(here, 'icon.png'));

const pkgPath = join(here, 'package.json');
const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
pkg.contributes.chatSkills = skills;
writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');

console.log(`Bundled ${skills.length} skills:`, skills.map((s) => s.path.split('/')[2]).join(', '));
