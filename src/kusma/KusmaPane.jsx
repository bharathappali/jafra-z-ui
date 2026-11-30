import { useEffect, useRef } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { IconButton } from '@astryxdesign/core/IconButton';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Spinner } from '@astryxdesign/core/Spinner';
import {
  ChatMessageList,
  ChatMessage,
  ChatMessageBubble,
  ChatToolCalls,
  ChatComposer,
} from '@astryxdesign/core/Chat';
import { Markdown } from '@astryxdesign/core/Markdown';
import { kusmaBlockers } from '../services/config.js';
import { startersFor } from '../chat/questions.js';
import { setChatOpen, setPersona, setSettingsOpen, useStore } from '../app/store.js';
import { NewChatIcon, XIcon } from '../ui/icons.jsx';
import { useKusma } from './useKusma.js';

function formatToolDuration(ms) {
  if (ms == null || !Number.isFinite(ms)) return undefined;
  return `${Math.round(ms)} ms`;
}

function formatToolTarget(target) {
  if (typeof target === 'string') return target;
  if (target == null) return '';
  try {
    return JSON.stringify(target);
  } catch {
    return String(target);
  }
}

function isIncidentCard(card) {
  return !!(card && (card.type === 'incident' || card.id || card.level || card.when));
}

/** Visible mid-run status for the single live region (F10). */
export function paneStatus(k) {
  if (!k.running) return '';
  const last = k.turns.at(-1);
  if (last?.role !== 'assistant') return k.status || 'Thinking…';
  const tools = last.tools || [];
  if (tools.some((t) => t.status === 'running')) return '';
  if (tools.length && !last.answer) return 'Writing the answer…';
  if (!tools.length && !last.answer) return k.status || 'Thinking…';
  return k.status || 'Thinking…';
}

export function composerPlaceholder(k) {
  if (k.running) return 'Queued when you send…';
  if (k.turns.length) return 'Ask a follow-up…';
  return 'Ask KUSMA…';
}

function ContextCard({ card, onRemove }) {
  if (!card) return null;
  const incident = isIncidentCard(card);
  const severity = card.level || card.severity || '';
  const windowText = card.when?.text || card.window || '';
  return (
    <div className={`jz-ctx-card${incident ? ' jz-ctx-card--incident' : ''}`}>
      <div className="jz-ctx-card-title">{card.title || card.type || 'Attached context'}</div>
      {incident ? (
        <div className="jz-ctx-card-meta">
          {[severity, card.group, windowText || card.felt].filter(Boolean).join(' · ')}
        </div>
      ) : null}
      {onRemove ? (
        <Button variant="ghost" label="Remove" onClick={onRemove} />
      ) : null}
    </div>
  );
}

export function KusmaPane() {
  const s = useStore();
  const k = useKusma();
  const scrollRef = useRef(null);
  const blockers = kusmaBlockers();
  const starters = startersFor(s.persona, s.starters) || [];
  const statusLine = paneStatus(k);
  const lastAssistant = k.turns.at(-1);
  const writingAnswer = k.running
    && lastAssistant?.role === 'assistant'
    && (lastAssistant.tools || []).length > 0
    && !(lastAssistant.tools || []).some((t) => t.status === 'running')
    && !lastAssistant.answer;
  const showStarters = !k.turns.length || (!!k.card && isIncidentCard(k.card) && !k.running);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !k.running) return;
    el.scrollTop = el.scrollHeight;
  }, [k.turns, k.running]);

  return (
    <aside id="jz-kusma" className="jz-kusma" aria-label="KUSMA">
      <header className="jz-kusma-header">
        <div className="jz-kusma-avatar" aria-hidden="true" />
        <h2>KUSMA</h2>
        <p className="jz-muted jz-small">
          {s.selected ? `${s.selected.ns}/${s.selected.pod}` : 'No JVM'}
        </p>
        <IconButton label="New chat" icon={<NewChatIcon />} onClick={k.clear} />
        <IconButton label="Close KUSMA" icon={<XIcon />} onClick={() => setChatOpen(false)} />
      </header>

      {blockers.length ? (
        <Banner
          status="warning"
          title="KUSMA needs these services"
          description={blockers.map((b) => b.label || b.id).join(', ')}
          endContent={blockers.map((b) => (
            <Button key={b.id} variant="ghost" label={b.label} onClick={() => setSettingsOpen(true, b.id)} />
          ))}
        />
      ) : null}

      <div className="jz-kusma-scroll" ref={scrollRef}>
        <div className="jz-kusma-chat">
          {!k.turns.length ? (
            <div className="jz-kusma-empty">
              <p className="jz-muted">Ask about this JVM’s incidents and charts.</p>
            </div>
          ) : (
            <ChatMessageList>
              {k.turns.map((t) => (
                <ChatMessage key={t.id} sender={t.role === 'user' ? 'user' : 'assistant'}>
                  {t.role === 'user' ? (
                    <ChatMessageBubble>
                      {t.card ? <ContextCard card={t.card} /> : null}
                      {t.text}
                    </ChatMessageBubble>
                  ) : (
                    <>
                      {t.thought ? (
                        <details className="jz-think">
                          <summary>{k.running && t === k.turns.at(-1) ? 'Thinking…' : 'Thought'}</summary>
                          <pre>{t.thought}</pre>
                        </details>
                      ) : null}
                      {t.tools?.length ? (
                        <ChatToolCalls
                          calls={t.tools.map((c) => ({
                            name: c.name,
                            status: c.status,
                            target: formatToolTarget(c.target),
                            duration: formatToolDuration(c.duration),
                            errorMessage: c.errorMessage,
                            resultDetail: typeof c.resultDetail === 'string' ? c.resultDetail : JSON.stringify(c.resultDetail || {}, null, 2),
                          }))}
                        />
                      ) : null}
                      {writingAnswer && t === lastAssistant ? (
                        <div className="jz-kusma-writing">
                          <Spinner aria-label="Writing the answer" />
                          <span>Writing the answer…</span>
                        </div>
                      ) : null}
                      {t.answer ? (
                        <ChatMessageBubble variant="ghost">
                          <Markdown isStreaming={k.running && t === k.turns.at(-1)}>{t.answer}</Markdown>
                        </ChatMessageBubble>
                      ) : null}
                    </>
                  )}
                </ChatMessage>
              ))}
            </ChatMessageList>
          )}

          {showStarters && starters.length ? (
            <div className="jz-starters">
              {starters.map((t) => (
                <Button key={t} variant="secondary" label={t} isDisabled={!!blockers.length} onClick={() => k.send(t)} />
              ))}
            </div>
          ) : null}
        </div>
      </div>

      {statusLine ? (
        <div className="jz-kusma-status" aria-live="polite">
          <Spinner aria-label="KUSMA is working" />
          <span>{statusLine}</span>
        </div>
      ) : null}

      {k.error ? (
        <Banner status="error" title="KUSMA could not answer" description={String(k.error.message || k.error)} />
      ) : null}

      {k.queue.length ? (
        <ul className="jz-queue">
          {k.queue.map((q, i) => (
            <li key={i}>
              {q.text}
              <Button variant="ghost" label="Remove" onClick={() => k.setQueue((list) => list.filter((_, j) => j !== i))} />
            </li>
          ))}
        </ul>
      ) : null}

      <ChatComposer
        value={k.draft}
        onChange={k.setDraft}
        onSubmit={() => k.send(k.draft)}
        onStop={k.running ? k.stop : undefined}
        placeholder={composerPlaceholder(k)}
        drawer={k.card ? (
          <ContextCard card={k.card} onRemove={() => k.setCard(null)} />
        ) : null}
        footerActions={(
          <SegmentedControl
            value={s.persona}
            onChange={setPersona}
            label="Answer style"
          >
            <SegmentedControlItem value="developer" label="Developer" />
            <SegmentedControlItem value="expert" label="JVM expert" />
          </SegmentedControl>
        )}
      />
    </aside>
  );
}
