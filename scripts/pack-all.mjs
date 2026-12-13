import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { buildArchiveFromDir } from './lib/archive.mjs';
import { validateArchiveForDesktop } from './lib/validator.mjs';

const ROOT = resolve(process.cwd());
const EXAMPLES_DIR = join(ROOT, 'examples');
const DIST_DIR = join(ROOT, 'dist');
const checkOnly = process.argv.includes('--check');

const dirs = readdirSync(EXAMPLES_DIR, { withFileTypes: true })
  .filter(d => d.isDirectory())
  .map(d => d.name)
  .sort();

if (!checkOnly) mkdirSync(DIST_DIR, { recursive: true });

const catalog = [];
let totalTools = 0;

for (const dir of dirs) {
  const pluginDir = join(EXAMPLES_DIR, dir);
  if (!existsSync(join(pluginDir, 'manifest.json'))) continue;
  const archive = buildArchiveFromDir(pluginDir);
  const summary = validateArchiveForDesktop(archive.text);
  totalTools += summary.toolsCount;

  const outFile = join(DIST_DIR, `${summary.plugin_id}.velai-plugin`);
  if (checkOnly) {
    if (!existsSync(outFile)) {
      throw new Error(`缺少构建产物: dist/${summary.plugin_id}.velai-plugin（请先运行 npm run build）`);
    }
    const existing = readFileSync(outFile, 'utf8');
    if (existing !== archive.text) {
      throw new Error(`dist/${summary.plugin_id}.velai-plugin 与源码不一致（请先运行 npm run build）`);
    }
  } else {
    writeFileSync(outFile, archive.text, 'utf8');
  }

  catalog.push({
    dir,
    plugin_id: summary.plugin_id,
    name: summary.name,
    version: summary.version,
    manifest_version: summary.manifest_version,
    host_api: summary.host_api,
    file: `dist/${summary.plugin_id}.velai-plugin`,
    asset_name: `${summary.plugin_id}.velai-plugin`,
    bytes: archive.bytes,
    file_sha256: archive.archiveDigest,
    package_digest: archive.packageDigest,
    icon: archive.manifest.ui?.icon ?? 'app',
    surfaces: archive.manifest.ui?.surfaces ?? ['workspace'],
    permissions: archive.manifest.permissions ?? [],
    data_scope: archive.manifest.data?.[0]?.scope ?? 'none',
    actions: archive.manifest.actions.map(a => a.id),
    tools: (archive.manifest.tools ?? []).map(t => ({
      id: t.id,
      title: t.title,
      permissions: t.permissions,
    })),
  });

  console.log(
    `[OK] ${summary.plugin_id.padEnd(22)} v${summary.version} (api=${summary.host_api})  ${String(archive.bytes).padStart(6)} B  tools=${summary.toolsCount}  actions=${summary.actionsCount}`,
  );
}

const catalogText = `${JSON.stringify({
  schema_version: 2,
  repository: 'supervelai/velai-plugin-examples',
  total_plugins: catalog.length,
  total_tools: totalTools,
  plugins: catalog,
}, null, 2)}\n`;

const catalogPath = join(ROOT, 'catalog.json');
if (checkOnly) {
  if (!existsSync(catalogPath) || readFileSync(catalogPath, 'utf8') !== catalogText) {
    throw new Error('catalog.json 与当前源码不一致（请先运行 npm run build）');
  }
} else {
  writeFileSync(catalogPath, catalogText, 'utf8');
}

console.log(`\n共打包 ${catalog.length} 个示例插件，合计 Agent Tools: ${totalTools}/96`);
