import assert from 'node:assert/strict';

export async function verify({ createHarness }) {
  const h = await createHarness();
  const init = await h.action('notes.list', {});
  assert.equal(init.items.length, 0);

  const saved = await h.action('notes.save', {
    expected_revision: init.revision,
    title: '第一条便签',
    tag: 'work',
    body: '演示 CAS 持久化读写',
  });
  assert.equal(saved.status, 'saved');

  // Agent Tools: add & list
  const added = await h.tool('demo.notes_add', {
    title: '助手写入的便签',
    tag: 'assistant',
  });
  assert.equal(added.success, true);
  assert.equal(added.status, 'saved');

  const listed = await h.tool('demo.notes_list', {});
  assert.equal(listed.success, true);
  assert.equal(listed.items.length, 2);

  // Delete
  const latest = await h.action('notes.list', {});
  const del = await h.action('notes.delete', {
    expected_revision: latest.revision,
    id: saved.id,
  });
  assert.equal(del.status, 'deleted');
}
