import { useEffect, useState } from 'react';
import { Badge } from '@astryxdesign/core/Badge';
import { Button } from '@astryxdesign/core/Button';
import { StatusDot } from '@astryxdesign/core/StatusDot';
import { Tooltip } from '@astryxdesign/core/Tooltip';
import { api, jvmRef, state as coreState } from '../app/core.js';
import { cardModel } from '../incidents/model.js';
import { pickQuestions } from '../chat/questions.js';
import { askKusma } from '../kusma/bus.js';
import { setChatOpen, useStore } from '../app/store.js';
import { EvidenceDialog } from './EvidenceDialog.jsx';

const cache = new Map();

export function IncidentDetail({ id, onSelect }) {
  const s = useStore();
  const listItem = (s.incidents || []).find((i) => i.id === id);
  const [detail, setDetail] = useState(() => cache.get(id) || null);
  const [evidenceOpen, setEvidenceOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (cache.has(id)) { setDetail(cache.get(id)); return undefined; }
    const j = s.selected;
    if (!j) return undefined;
    (async () => {
      try {
        const d = await api.client.incident(jvmRef(j), id);
        if (cancelled) return;
        cache.set(id, d);
        setDetail(d);
      } catch {
        if (!cancelled) setDetail(listItem || null);
      }
    })();
    return () => { cancelled = true; };
  }, [id, s.selected, listItem]);

  const raw = detail || listItem;
  if (!raw) return <p className="jz-muted">Loading…</p>;
  const card = cardModel(raw);
  const closed = card.status === 'closed';
  const questions = pickQuestions(card, coreState.persona) || [];
  const whenText = card.when?.text || '—';
  const howText = card.how_bad?.headline || '—';
  const chain = card.together?.chain || [];
  const topFrame = card.where?.[0]?.frame || card.where?.[0] || 'Show evidence';

  return (
    <article className="jz-detail">
      <header className="jz-detail-header">
        <StatusDot status={closed ? 'neutral' : 'error'} label={closed ? 'Closed' : 'Open'} />
        <h3>{card.title || card.type || id}</h3>
        <span className="jz-muted">{card.group}</span>
        <Badge status={closed ? 'neutral' : 'error'}>
          {closed ? 'Closed' : `Open · ${whenText}`}
        </Badge>
        {card.confidence != null ? (
          <Tooltip content={`Confidence ${card.confidence}`} focusTrigger="always">
            <span className="jz-conf" tabIndex={0}>Confidence {String(card.confidence)}</span>
          </Tooltip>
        ) : null}
      </header>

      <section>
        <h4>What you felt</h4>
        <p>{card.felt || '—'}</p>
      </section>
      <section>
        <h4>When</h4>
        <p>{whenText}</p>
      </section>
      <section>
        <h4>How bad</h4>
        <p>{howText}</p>
      </section>
      <section>
        <h4>What happened together</h4>
        <ol>
          {chain.map((rid) => (
            <li key={rid}>
              <button type="button" aria-current={rid === id ? 'true' : undefined} onClick={() => onSelect?.(rid)}>
                {rid}
              </button>
            </li>
          ))}
        </ol>
        {card.together?.groupsLine ? <p className="jz-muted">Also off normal: {card.together.groupsLine}</p> : null}
      </section>
      <section>
        <h4>Where in code</h4>
        <Button variant="secondary" aria-haspopup="dialog" onClick={() => setEvidenceOpen(true)}>
          {typeof topFrame === 'string' ? topFrame : 'Show evidence'}
        </Button>
      </section>
      <section>
        <h4>What to do</h4>
        <ul>{(card.todo || []).slice(0, 3).map((a) => <li key={a}>{a}</li>)}</ul>
      </section>
      <section>
        <h4>Ask KUSMA</h4>
        <div className="jz-qs">
          {questions.map((q) => (
            <Button key={q} variant="ghost" onClick={() => { askKusma({ card, text: q, send: true }); setChatOpen(true); }}>
              {q}
            </Button>
          ))}
        </div>
      </section>
      <footer className="jz-detail-actions">
        <Button variant="primary" onClick={() => { askKusma({ card, send: false }); setChatOpen(true); }}>Ask KUSMA</Button>
        <Button variant="secondary" onClick={() => document.getElementById(`sub-${card.group}`)?.scrollIntoView({ behavior: 'smooth' })}>
          Show on chart
        </Button>
      </footer>

      <EvidenceDialog
        open={evidenceOpen}
        onOpenChange={setEvidenceOpen}
        incident={card}
      />
    </article>
  );
}
