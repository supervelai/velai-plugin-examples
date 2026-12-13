import assert from 'node:assert/strict';

export async function verify({ createHarness }) {
  const h = await createHarness();
  const res = await h.action('reading.stats', {
    text: '第一段：Velai Pro 原生插件最小示例。\n\n第二段：Zero dependencies and strict JSON schema.',
  });
  assert.ok(res.han > 10);
  assert.equal(res.words, 8);
  assert.equal(res.paragraphs, 2);
  assert.ok(res.seconds >= 1);
}
