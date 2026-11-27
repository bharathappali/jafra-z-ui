import { useEffect, useRef } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { IconButton } from '@astryxdesign/core/IconButton';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Spinner } from '@astryxdesign/core/Spinner';
import {
  ChatLayout,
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

export function KusmaPane() {
  const s = useStore();
  const k = useKusma();
  const scrollRef = useRef(null);
  const blockers = kusmaBlockers();
  const starters = startersFor(s.persona, s.starters) || [];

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
        <ChatLayout>
          {!k.turns.length ? (
            <div className="jz-kusma-empty">
              <p className="jz-muted">Ask about this JVM’s incidents and charts.</p>
              <div className="jz-starters">
                {starters.map((t) => (
                  <Button key={t} variant="secondary" label={t} isDisabled={!!blockers.length} onClick={() => k.send(t)} />
                ))}
              </div>
            </div>
          ) : (
            <ChatMessageList>
              {k.turns.map((t) => (
                <ChatMessage key={t.id} sender={t.role === 'user' ? 'user' : 'assistant'}>
                  {t.role === 'user' ? (
                    <ChatMessageBubble>
                      {t.card ? <div className="jz-ctx-card">{t.card.title || t.card.type || 'Context'}</div> : null}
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
                            target: typeof c.target === 'string' ? c.target : JSON.stringify(c.target || {}),
                            duration: c.duration,
                            errorMessage: c.errorMessage,
                            resultDetail: typeof c.resultDetail === 'string' ? c.resultDetail : JSON.stringify(c.resultDetail || {}, null, 2),
                          }))}
                        />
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
        </ChatLayout>
      </div>

      {k.running ? (
        <div className="jz-kusma-status" aria-live="polite">
          <Spinner aria-label="KUSMA is working" />
          <span>{k.status || 'Working…'}</span>
        </div>
      ) : null}
      <div className="jz-sr-only" aria-live="polite">{k.status}</div>

      {k.error ? (
        <Banner status="error" title="KUSMA could not answer" description={String(k.error.message || k.error)} />
      ) : null}

      {k.queue.length ? (
        <ul className="jz-queue">
          {k.queue.map((q, i) => (
            <li key={i}>
              {q.text}
              <Button variant="ghost" onClick={() => k.setQueue((list) => list.filter((_, j) => j !== i))}>Remove</Button>
            </li>
          ))}
        </ul>
      ) : null}

      <ChatComposer
        value={k.draft}
        onChange={k.setDraft}
        onSubmit={() => k.send(k.draft)}
        onStop={k.running ? k.stop : undefined}
        placeholder={k.running ? 'Queued when you send…' : 'Ask KUSMA…'}
        drawer={k.card ? (
          <div className="jz-ctx-card">
            {k.card.title || k.card.type || 'Attached context'}
            <Button variant="ghost" onClick={() => k.setCard(null)}>Remove</Button>
          </div>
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
