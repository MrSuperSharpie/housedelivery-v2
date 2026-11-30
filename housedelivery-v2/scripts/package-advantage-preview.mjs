// A preview-only Build Output API bundle. Never promotes or modifies production.
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';

const destination = process.argv[2];
if (!destination || !path.isAbsolute(destination)) throw new Error('Pass a new absolute staging directory.');
const root = path.resolve(import.meta.dirname, '..');
const project = JSON.parse(await readFile(path.join(root, '.vercel/project.json'), 'utf8'));
if (project.projectId !== 'prj_sAbWmbKd31KAkSvkugVp2udEPK49' || project.orgId !== 'team_a4BOcAiKXJr7KqOHfqPLvAIP') {
  throw new Error('Unexpected Vercel target.');
}
await mkdir(destination, { recursive: false });
const output = path.join(destination, '.vercel/output');
await mkdir(path.join(output, 'static/advantage'), { recursive: true });
await writeFile(path.join(destination, '.vercel/project.json'), JSON.stringify({
  projectId: project.projectId, orgId: project.orgId, projectName: project.projectName,
}));
await cp(path.join(root, 'public/advantage'), path.join(output, 'static/advantage'), { recursive: true });
const html = await readFile(path.join(root, 'src/lib/advantage/template.html'));
await writeFile(path.join(output, 'static/advantage/index.html'), html);
await writeFile(path.join(output, 'config.json'), JSON.stringify({ version: 3, routes: [
  { src: '^/$', status: 307, headers: { Location: '/advantage' } },
  { src: '^/advantage(?:/.*)?$', headers: {
    'X-Robots-Tag': 'noindex, nofollow',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'",
  }, continue: true },
  { src: '^/advantage/?$', dest: '/advantage/index.html' },
  { handle: 'filesystem' },
] }, null, 2));
const config = { framework: null, buildCommand: null, installCommand: null, outputDirectory: null };
await writeFile(path.join(destination, 'vercel.json'), JSON.stringify(config));
// Preserve the existing project's remote rootDirectory without changing settings.
await mkdir(path.join(destination, 'housedelivery-v2/.vercel'), { recursive: true });
await cp(output, path.join(destination, 'housedelivery-v2/.vercel/output'), { recursive: true });
await writeFile(path.join(destination, 'housedelivery-v2/vercel.json'), JSON.stringify(config));
console.log(JSON.stringify({ destination, target: 'preview', project: project.projectId,
  htmlSha256: createHash('sha256').update(html).digest('hex') }));
