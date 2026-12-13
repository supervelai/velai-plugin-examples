import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderV2Css, renderV2Js } from '../../shared/v2-host-kit.mjs';

const CSS_RE = /^([ \t]*)\/\* @nmas:v2-css:start (\{[^\n]*\}) \*\/\n[\s\S]*?^[ \t]*\/\* @nmas:v2-css:end \*\//m;
const JS_RE = /^([ \t]*)\/\* @nmas:v2-js:start (\{[^\n]*\}) \*\/\n[\s\S]*?^[ \t]*\/\* @nmas:v2-js:end \*\//m;

export function renderSyncedUiHtml(html) {
  let next = html;
  next = next.replace(CSS_RE, (_m, indent, rawCfg) => {
    const cfg = JSON.parse(rawCfg);
    return `${indent}/* @nmas:v2-css:start ${rawCfg} */\n${renderV2Css(cfg)}\n${indent}/* @nmas:v2-css:end */`;
  });
  next = next.replace(JS_RE, (_m, indent, rawCfg) => {
    const cfg = JSON.parse(rawCfg);
    return `${indent}/* @nmas:v2-js:start ${rawCfg} */\n${renderV2Js(cfg)}\n${indent}/* @nmas:v2-js:end */`;
  });
  return next;
}

export function syncPluginUiKit(pluginDir, { checkOnly = false } = {}) {
  const uiPath = join(pluginDir, 'ui/index.html');
  let html;
  try {
    html = readFileSync(uiPath, 'utf8');
  } catch {
    return false;
  }
  const hasCss = CSS_RE.test(html);
  const hasJs = JS_RE.test(html);
  assert.ok(hasCss && hasJs, `${uiPath} 缺少 @nmas:v2-css / @nmas:v2-js 共享区块标记`);
  const expected = renderSyncedUiHtml(html);
  if (checkOnly) {
    assert.equal(html, expected, `${uiPath} 与 shared/v2-host-kit.mjs 不一致，请先运行 npm run build`);
  } else if (html !== expected) {
    writeFileSync(uiPath, expected, 'utf8');
    return true;
  }
  return false;
}
