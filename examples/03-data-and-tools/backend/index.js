/**
 * 示例 03：持久化数据（CAS）+ Agent Tools（供对话与小澜助手调用）
 * 注意：QuickJS Broker 要求所有 nmas.* 调用严格串行，不可对 nmas.* 使用 Promise.all。
 */

async function loadNotes() {
  const r = await nmas.data.read({ collection: 'notes', key: 'list' });
  const items = Array.isArray(r.value) ? r.value : [];
  return { revision: r.revision, items };
}

export default async function ({ kind, contribution, input }) {
  if (kind === 'action' && contribution === 'notes.list') {
    return await loadNotes();
  }

  if (kind === 'action' && contribution === 'notes.save') {
    const { revision, items } = await loadNotes();
    if (input.expected_revision !== revision) {
      return { status: 'conflict', revision, id: '' };
    }
    const id = `note_${Date.now()}`;
    const next = [
      {
        id,
        title: input.title.trim(),
        tag: String(input.tag || 'general').trim().slice(0, 32),
        body: String(input.body || '').trim().slice(0, 2000),
        created_at: new Date().toISOString(),
      },
      ...items,
    ].slice(0, 100);
    const w = await nmas.data.write({
      collection: 'notes',
      key: 'list',
      expected_revision: revision,
      value: next,
    });
    return { status: 'saved', revision: w.revision, id };
  }

  if (kind === 'action' && contribution === 'notes.delete') {
    const { revision, items } = await loadNotes();
    if (input.expected_revision !== revision) {
      return { status: 'conflict', revision };
    }
    const next = items.filter(x => x.id !== input.id);
    if (next.length === items.length) {
      return { status: 'not_found', revision };
    }
    const w = await nmas.data.write({
      collection: 'notes',
      key: 'list',
      expected_revision: revision,
      value: next,
    });
    return { status: 'deleted', revision: w.revision };
  }

  // Agent Tools（output_schema 必须声明必填 boolean success 和 string status）
  if (kind === 'tool' && contribution === 'demo.notes_list') {
    const { items } = await loadNotes();
    return { success: true, status: 'ready', items };
  }

  if (kind === 'tool' && contribution === 'demo.notes_add') {
    const { revision, items } = await loadNotes();
    const id = `note_${Date.now()}`;
    const next = [
      {
        id,
        title: input.title.trim(),
        tag: String(input.tag || 'assistant').trim().slice(0, 32),
        body: String(input.body || '').trim().slice(0, 2000),
        created_at: new Date().toISOString(),
      },
      ...items,
    ].slice(0, 100);
    await nmas.data.write({
      collection: 'notes',
      key: 'list',
      expected_revision: revision,
      value: next,
    });
    return { success: true, status: 'saved', id };
  }

  throw new Error(`未知入口: ${kind}/${contribution}`);
}
