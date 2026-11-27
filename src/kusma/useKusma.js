import { useCallback, useEffect, useRef, useState } from 'react';
import { jvmKey, jvmRef } from '../app/core.js';
import { useStore } from '../app/store.js';
import { baseFor } from '../services/config.js';
import { runKusma } from './harness.js';
import { contextFor, incidentCardCtx, chartCardCtx } from './context.js';
import { onAskKusma } from './bus.js';

export function useKusma() {
  const s = useStore();
  const key = jvmKey(s.selected);
  const [chats, setChats] = useState({});
  const [draft, setDraft] = useState('');
  const [card, setCard] = useState(null);
  const [queue, setQueue] = useState([]);
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState(null);
  const abortRef = useRef(null);
  const turns = chats[key] || [];
  const turnsRef = useRef(turns);
  turnsRef.current = turns;

  const setTurns = useCallback((updater) => {
    setChats((prev) => {
      const cur = prev[key] || [];
      const next = typeof updater === 'function' ? updater(cur) : updater;
      return { ...prev, [key]: next };
    });
  }, [key]);

  const clear = useCallback(() => {
    setTurns([]);
    setDraft('');
    setCard(null);
    setQueue([]);
    setError(null);
  }, [setTurns]);

  const stop = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setRunning(false);
    setStatus('');
  }, []);

  const send = useCallback(async (text, attach = card) => {
    const msg = String(text || '').trim();
    if (!msg || !s.selected) return;
    if (running) {
      setQueue((q) => [...q, { text: msg, card: attach }]);
      setDraft('');
      return;
    }
    setRunning(true);
    setError(null);
    setStatus('KUSMA is answering');
    const prevTurns = turnsRef.current;
    const userTurn = { id: `u-${Date.now()}`, role: 'user', text: msg, card: attach, at: Date.now() };
    const assistant = {
      id: `a-${Date.now()}`,
      role: 'assistant',
      thought: '',
      tools: [],
      answer: '',
      at: Date.now(),
    };
    setTurns((t) => [...t, userTurn, assistant]);
    setDraft('');
    setCard(null);
    const ac = new AbortController();
    abortRef.current = ac;
    const prevUser = [...prevTurns].reverse().find((t) => t.role === 'user')?.text;
    const lastAnswer = [...prevTurns].reverse().find((t) => t.role === 'assistant')?.answer;
    try {
      await runKusma({
        signal: ac.signal,
        message: msg,
        persona: s.persona,
        previous: prevUser,
        lastAnswer,
        jvm: jvmRef(s.selected),
        urls: {
          analyzer: baseFor('analyzer'),
          laya: baseFor('laya'),
          jafraz: baseFor('jafraz'),
        },
        context: contextFor({
          selection: attach?.type === 'incident' || attach?.id
            ? incidentCardCtx(attach)
            : attach
              ? chartCardCtx(attach)
              : null,
          openIncidents: (s.incidents || []).filter((i) => i.status === 'open' || !i.closed),
          persona: s.persona,
        }),
        onEvent: (name, payload = {}) => {
          setTurns((list) => {
            const copy = [...list];
            const last = { ...copy[copy.length - 1] };
            if (name === 'thought_delta') last.thought = (last.thought || '') + (payload.text || '');
            if (name === 'answer_delta') last.answer = (last.answer || '') + (payload.text || '');
            if (name === 'tool_call_start' || (name === 'tool_call' && payload.phase === 'start')) {
              last.tools = [...(last.tools || []), {
                name: payload.name,
                status: 'running',
                target: payload.args,
                started: Date.now(),
              }];
            }
            if (name === 'tool_call_end' || (name === 'tool_call' && payload.phase === 'end')) {
              const tools = [...(last.tools || [])];
              const i = tools.findLastIndex((t) => t.name === payload.name && t.status === 'running');
              if (i >= 0) {
                tools[i] = {
                  ...tools[i],
                  status: payload.error ? 'error' : 'complete',
                  errorMessage: payload.error,
                  resultDetail: payload.result,
                  duration: Date.now() - (tools[i].started || Date.now()),
                };
              }
              last.tools = tools;
            }
            copy[copy.length - 1] = last;
            return copy;
          });
        },
      });
      setStatus('Answer ready');
    } catch (e) {
      if (e.name !== 'AbortError') setError(e);
      setStatus('');
    } finally {
      setRunning(false);
      abortRef.current = null;
    }
  }, [card, running, s.selected, s.persona, s.incidents, setTurns]);

  useEffect(() => {
    if (running || !queue.length) return undefined;
    const [next, ...rest] = queue;
    setQueue(rest);
    send(next.text, next.card);
    return undefined;
  }, [running, queue, send]);

  useEffect(() => onAskKusma(({ card: c, text, send: doSend }) => {
    if (c) setCard(c);
    if (text && doSend) send(text, c);
    else if (text) setDraft(text);
  }), [send]);

  return {
    turns, draft, setDraft, card, setCard, queue, setQueue,
    running, status, error, send, stop, clear,
  };
}
