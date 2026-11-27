import { describe, expect, it, beforeAll, afterAll } from 'vitest';
import { listenLaya, listenJafraz } from './llm.mjs';

describe('mock Laya + Jafra Z', () => {
  let laya;
  let jafraz;

  beforeAll(async () => {
    laya = await listenLaya({ port: 0 });
    jafraz = await listenJafraz({ port: 0, toolDelayMs: 5 });
  });

  afterAll(async () => {
    await Promise.all([laya.close(), jafraz.close()]);
  });

  it('Laya /healthz is 200', async () => {
    const res = await fetch(`${laya.baseUrl}/healthz`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });

  it('Jafra Z /health is 200', async () => {
    const res = await fetch(`${jafraz.baseUrl}/health`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: 'ok' });
  });

  it('streams chat completions with newlines preserved in delta.content', async () => {
    const res = await fetch(`${jafraz.baseUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{}',
    });
    expect(res.status).toBe(200);
    const text = await res.text();
    const contents = [];
    for (const line of text.split('\n')) {
      if (!line.startsWith('data: ') || line === 'data: [DONE]') continue;
      const payload = JSON.parse(line.slice(6));
      const c = payload.choices?.[0]?.delta?.content;
      if (typeof c === 'string' && c.length) contents.push(c);
    }
    expect(contents.some((c) => c.includes('\n'))).toBe(true);
    expect(contents.join('')).toContain('## Summary\n\n- Allocation');
  });
});
