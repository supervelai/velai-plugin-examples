import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const WORKFLOW_MARKER = '<!-- velai:workflow -->';
const WORKFLOW_JS_PATH = resolve(fileURLToPath(new URL('../../shared/velai-workflow.js', import.meta.url)));

function injectWorkflowHelper(html, manifest) {
  if (!html.includes(WORKFLOW_MARKER)) return html;
  if (html.indexOf(WORKFLOW_MARKER) !== html.lastIndexOf(WORKFLOW_MARKER)) {
    throw new Error('velai:workflow 标记只能出现一次');
  }
  const names = (manifest.actions ?? [])
    .filter(a => Array.isArray(a.permissions) && a.permissions.includes('ai.complete'))
    .map(a => a.id);
  if (!names.length) {
    throw new Error('velai:workflow 需要至少一个声明 ai.complete 的业务动作');
  }
  const script = readFileSync(WORKFLOW_JS_PATH, 'utf8').replace('/*__AI_ACTIONS__*/', JSON.stringify(names));
  return html.replace(WORKFLOW_MARKER, () => `<script>${script}</script>`);
}

export function sha256(data) {
  return createHash('sha256').update(data).digest('hex');
}

export function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value !== null && typeof value === 'object') {
    const out = {};
    for (const key of Object.keys(value).sort()) {
      out[key] = canonicalize(value[key]);
    }
    return out;
  }
  return value;
}

export function buildArchiveFromDir(pluginDir) {
  const manifestPath = join(pluginDir, 'manifest.json');
  const rawManifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const filePaths = [rawManifest.backend];
  if (rawManifest.page) filePaths.push(rawManifest.page);
  const migrationPath = join(pluginDir, 'data', 'migration.json');
  if (existsSync(migrationPath)) filePaths.push('data/migration.json');
  filePaths.sort();

  const files = filePaths.map(relPath => {
    const rawContent = readFileSync(join(pluginDir, relPath), 'utf8');
    const content = relPath === 'ui/index.html' ? injectWorkflowHelper(rawContent, rawManifest) : rawContent;
    return { path: relPath, content };
  });

  const manifest = {
    ...rawManifest,
    files: files.map(({ path, content }) => ({ path, sha256: sha256(content) })),
  };

  const archiveObject = canonicalize({
    format: 'velai-plugin',
    version: 1,
    manifest,
    files,
  });
  const text = JSON.stringify(archiveObject);
  const archiveDigest = sha256(text);
  const backendContent = files.find(f => f.path === manifest.backend).content;
  const boundSource = `// nmas-package-sha256:${archiveDigest}\n${backendContent}`;
  const packageDigest = sha256(boundSource);

  return {
    manifest,
    files,
    text,
    bytes: Buffer.byteLength(text, 'utf8'),
    archiveDigest,
    packageDigest,
  };
}
