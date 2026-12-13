import { cpSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT = resolve(process.cwd());
const args = process.argv.slice(2);
const rawName = args.find(a => !a.startsWith('-'));
const tplIdx = args.findIndex(a => a === '--template' || a === '-t');
const tplName = tplIdx >= 0 ? args[tplIdx + 1] : 'basic';

const TEMPLATES = {
  basic: '01-basic-stats',
  'ai-review': '02-ai-review-workflow',
  'data-tools': '03-data-and-tools',
};

if (!rawName || !/^[a-z0-9][a-z0-9._-]{1,40}$/.test(rawName)) {
  console.error('用法: npm run new <plugin-slug> -- --template basic|ai-review|data-tools');
  console.error('示例: npm run new my-notes -- --template data-tools');
  process.exit(1);
}

const srcName = TEMPLATES[tplName];
if (!srcName) {
  console.error(`不支持的模板 "${tplName}"，可选: ${Object.keys(TEMPLATES).join(', ')}`);
  process.exit(1);
}

const destDir = join(ROOT, 'examples', rawName);
if (existsSync(destDir)) {
  console.error(`目录已存在: examples/${rawName}`);
  process.exit(1);
}

cpSync(join(ROOT, 'examples', srcName), destDir, { recursive: true });

const manifestPath = join(destDir, 'manifest.json');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
manifest.plugin_id = rawName.includes('.') ? rawName : `custom.${rawName}`;
manifest.name = `自定义插件 (${rawName})`;
writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');

console.log(`已基于模板 ${tplName} 创建示例插件: examples/${rawName}`);
console.log(`下一步:\n  1. 编辑 examples/${rawName}/manifest.json、backend/index.js 与 ui/index.html\n  2. 运行 npm run build && npm run verify\n  3. 在 Velai Pro 插件管理中导入 dist/${manifest.plugin_id}.velai-plugin`);
