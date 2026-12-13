// 由打包器将已声明的 AI 业务动作注入本页。前台的一次 run 对应一次用户操作。
((allowed) => {
  'use strict';
  let busy = false;
  let unknownId;
  const failure = (code, requestId, cause) => Object.assign(new Error(code, { cause }), { code, requestId });

  function newId() {
    // opaque iframe 中 randomUUID 可能不可用，getRandomValues 与宿主握手使用相同的随机源。
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 15) | 64;
    bytes[8] = (bytes[8] & 63) | 128;
    return Array.from(bytes, (byte, i) => ([4, 6, 8, 10].includes(i) ? '-' : '') + byte.toString(16).padStart(2, '0')).join('');
  }

  async function supports(name) {
    const caps = await nmasPlugin.action('host.capabilities', {});
    if (!Array.isArray(caps?.actions)) throw failure('invalid_response');
    return caps.actions.includes(name);
  }

  async function run(name, input) {
    if (unknownId) throw failure('outcome_unknown', unknownId);
    if (busy) throw failure('busy');
    if (!allowed.includes(name)) throw failure('permission_denied');
    if (!input || typeof input !== 'object' || Array.isArray(input) || 'request_id' in input || 'toJSON' in input) {
      throw failure('invalid_input');
    }
    busy = true;
    let requestId;
    try {
      requestId = newId();
      const result = await nmasPlugin.action(name, { ...input, request_id: requestId });
      // 部分业务后端会把上游未确认包装成正常返回的业务回执。
      if (result?.status === 'outcome_unknown' || (result?.request_id !== undefined && result.request_id !== requestId)) {
        throw failure('outcome_unknown', requestId);
      }
      return result;
    } catch (cause) {
      // 沙箱将已发送后超时、失联统一报告为 Error('outcome_unknown')。
      const code = cause?.code ?? cause?.message ?? 'action_failed';
      if (code === 'outcome_unknown') unknownId = requestId;
      throw failure(code, requestId, cause);
    } finally {
      busy = false;
    }
  }

  Object.defineProperty(globalThis, 'velaiWorkflow', { value: Object.freeze({ run, supports }) });
})(/*__AI_ACTIONS__*/);
