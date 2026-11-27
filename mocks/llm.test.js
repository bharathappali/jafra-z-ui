import { describe, expect, it, beforeAll, afterAll } from 'vitest';
import { listenLaya, listenJafraz } from './llm.mjs';

async function readSse(res) {
  const text = await res.text();
  const events = [];
  for (const line of text.split('\n')) {
    if (!line.startsWith('data: ') || line === 'data: [DONE]') continue;
    events.push(JSON.parse(line.slice(6)));
  }
  return { text, events };
}

describe('mock Laya + Jafra Z tool loop', () => {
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

  it('first completion ends at tool_calls without an answer', async () => {
    const res = await fetch(`${jafraz.baseUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ messages: [{ role: 'user', content: 'hi' }] }),
    });
    expect(res.status).toBe(200);
    const { events } = await readSse(res);
    const finish = events.find((e) => e.choices?.[0]?.finish_reason);
    expect(finish.choices[0].finish_reason).toBe('tool_calls');
    const contents = events.map((e) => e.choices?.[0]?.delta?.content).filter(Boolean);
    expect(contents).toEqual([]);
    expect(events.some((e) => e.choices?.[0]?.delta?.tool_calls)).toBe(true);
  });

  it('follow-up with tool result streams answer and keeps newlines', async () => {
    const res = await fetch(`${jafraz.baseUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        messages: [
          { role: 'user', content: 'hi' },
          { role: 'assistant', tool_calls: [{ id: 'call_1', function: { name: 'get_jvm_info' } }] },
          { role: 'tool', tool_call_id: 'call_1', content: '{"jdk":21}' },
        ],
      }),
    });
    expect(res.status).toBe(200);
    const { events } = await readSse(res);
    const contents = events.map((e) => e.choices?.[0]?.delta?.content).filter((c) => typeof c === 'string' && c.length);
    expect(contents.some((c) => c.includes('\n'))).toBe(true);
    expect(contents.join('')).toContain('## Summary\n\n- Allocation');
    expect(events.some((e) => e.choices?.[0]?.finish_reason === 'stop')).toBe(true);
  });
});
