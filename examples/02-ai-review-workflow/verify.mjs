import assert from 'node:assert/strict';

export async function verify({ createHarness }) {
  const req1 = '11111111-1111-4111-8111-111111111111';
  const req2 = '22222222-2222-4222-8222-222222222222';
  const req3 = '33333333-3333-4333-8333-333333333333';

  const h = await createHarness({
    aiMock: {
      complete(req) {
        if (req.role === 'editor') {
          return {
            model: 'mock/balanced',
            text: '审校定稿：Velai Pro 支持独立沙箱、结构化 Schema 与受管 AI 工作流。',
            json: null,
            input_tokens: 100,
            output_tokens: 40,
            cost_microcredits: 6,
          };
        }
        return {
          model: 'mock/fast',
          text: '- 独立沙箱\n- 结构化 Schema\n- 独立沙箱\n- 受管 AI 工作流',
          json: null,
          input_tokens: 80,
          output_tokens: 30,
          cost_microcredits: 4,
        };
      },
    },
  });

  // 1. Foreground AI extract + rewrite
  const extracted = await h.action('review.extract', {
    request_id: req1,
    source: '这是一段需要提炼并审校的业务说明原文。',
  });
  assert.equal(extracted.status, 'ok');
  assert.ok(extracted.text.includes('独立沙箱'));

  const rewritten = await h.action('review.rewrite', {
    request_id: req2,
    source: '这是一段需要提炼并审校的业务说明原文。',
    notes: extracted.text,
  });
  assert.equal(rewritten.status, 'ok');
  assert.ok(rewritten.text.includes('审校定稿'));

  // 2. Workbench Job: ai:true stage -> input:"previous" local deduplication stage
  const stage1 = await h.jobStage(
    'review.extract',
    { request_id: req3, source: '测试多阶段作业级联传递。' },
    { ai: true },
  );
  assert.equal(stage1.status, 'ok');

  const stage2 = await h.jobStage('review.organize', stage1);
  assert.equal(stage2.summary.split('\n').length, 3);
}
