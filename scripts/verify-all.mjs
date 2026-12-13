import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createPluginHarness } from './lib/sandbox.mjs';
import { validateArchiveForDesktop } from './lib/validator.mjs';

const ROOT = resolve(process.cwd());
const EXAMPLES_DIR = join(ROOT, 'examples');
const DIST_DIR = join(ROOT, 'dist');

const dirs = readdirSync(EXAMPLES_DIR, { withFileTypes: true })
  .filter(d => d.isDirectory())
  .map(d => d.name)
  .sort();

let passed = 0;

for (const dir of dirs) {
  const pluginDir = join(EXAMPLES_DIR, dir);
  const manifestPath = join(pluginDir, 'manifest.json');
  const verifyPath = join(pluginDir, 'verify.mjs');
  if (!existsSync(manifestPath)) continue;

  const rawManifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const archivePath = join(DIST_DIR, `${rawManifest.plugin_id}.velai-plugin`);
  if (!existsSync(archivePath)) {
    throw new Error(`找不到归档 ${archivePath}，请先运行 npm run build`);
  }

  const archiveText = readFileSync(archivePath, 'utf8');
  const summary = validateArchiveForDesktop(archiveText);

  if (!existsSync(verifyPath)) {
    throw new Error(`示例插件 ${dir} 缺少 verify.mjs 测试文件`);
  }
  const mod = await import(pathToFileURL(verifyPath).href);
  if (typeof mod.verify !== 'function') {
    throw new Error(`示例插件 ${dir}/verify.mjs 必须导出 verify 函数`);
  }
  await mod.verify({
    pluginDir,
    manifest: rawManifest,
    archiveText,
    summary,
    createHarness: (opts = {}) => createPluginHarness(pluginDir, rawManifest, opts),
  });
  passed += 1;
  console.log(`[PASS] ${summary.plugin_id} (${summary.name}) v${summary.version}`);
}

console.log(`\n全部 ${passed} 个示例插件通过契约校验与沙箱测试！`);
