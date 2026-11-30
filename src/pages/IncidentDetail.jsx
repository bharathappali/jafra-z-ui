import { useEffect, useState } from 'react';
import { Badge } from '@astryxdesign/core/Badge';
import { Button } from '@astryxdesign/core/Button';
import { StatusDot } from '@astryxdesign/core/StatusDot';
import { Tooltip } from '@astryxdesign/core/Tooltip';
import { api, jvmRef, state as coreState } from '../app/core.js';
import { cardModel, CONF_TIP, typeTitle } from '../incidents/model.js';
import { pickQuestions } from '../chat/questions.js';
import { askKusma } from '../kusma/bus.js';
import { setChatOpen, useStore } from '../app/store.js';
import { clock, fmtUnit, groupName, isOpen } from '../views/shared.js';
import { SparkleIcon } from '../ui/icons.jsx';
import { EvidenceDialog } from './EvidenceDialog.jsx';

const cache = new Map();

function durationSec(raw, card) {
  if (card.when?.duration_s != null) return card.when.duration_s;
  const t0 = Date.parse(raw.t0 || card.when?.t0 || 0);
  const t1 = raw.t1 || card.when?.t1;
  const end = t1 ? Date.parse(t1) : Date.now();
  if (!t0 || Number.isNaN(t0)) return null;
  return Math.max(0, Math.round((end - t0) / 1000));
}

function relatedRow(rid, incidents) {
  const hit = incidents.find((i) => i.id === rid);
  if (hit) {
    return {
      id: rid,
      title: typeTitle(hit.type) || hit.headline || 'Related incident',
      time: clock(hit.t0),
    };
  }
  const guess = typeof rid === 'string' ? rid.split('-')[0] : '';
  return {
    id: rid,
    title: typeTitle(guess) || 'Related incident',
    time: '—',
  };
}

function worstPeakText(card, raw) {
  const worst = card.how_bad?.evidence?.worst || card.how_bad?.worst;
  if (worst && typeof worst === 'object' && worst.value != null) {
    const at = worst.at ? ` at ${clock(worst.at)}` : '';
    return `${fmtUnit(worst.value, worst.unit)}${at}`;
  }
  if (card.how_bad?.worst != null) return String(card.how_bad.worst);
  return raw.headline || '—';
}

export function IncidentDetail({ id, onSelect }) {
  const s = useStore();
  const incidents = s.incidents || [];
  const listItem = incidents.find((i) => i.id === id);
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
  const closed = !isOpen(raw) && card.status === 'closed';
  const questions = (pickQuestions(raw.questions ? raw : card, coreState.persona) || [])
    .filter((q) => typeof q === 'string' && q.trim() && !/\{\w+\}/.test(q) && !q.includes('undefined'));
  const openSince = clock(raw.t0);
  const dur = durationSec(raw, card);
  const chain = card.together?.chain || [];
  const where0 = card.where?.[0];
  const frame = typeof where0 === 'string' ? where0 : where0?.frame;
  const share = where0 && typeof where0 === 'object' ? where0.share_pct : null;
  const latest = card.how_bad?.evidence?.latest;
  const latestText = latest?.value != null ? fmtUnit(latest.value, latest.unit) : (card.how_bad?.latest != null ? String(card.how_bad.latest) : '—');
  const topThread = card.who?.name ? `${card.who.name}${card.who.share_pct != null ? ` · ${card.who.share_pct}%` : ''}` : '—';

  return (
    <article className="jz-detail jz-detail-card jz-panel-card">
      <header className="jz-detail-header">
        <div className="jz-detail-title-row">
          <StatusDot variant={closed ? 'neutral' : 'error'} label={closed ? 'Closed' : 'Open'} />
          <h3>{card.title || typeTitle(card.type)}</h3>
          <span className="jz-muted">{groupName(card.group)} ·</span>
          <Badge
            variant={closed ? 'neutral' : 'error'}
            label={closed ? 'Closed' : `Open since ${openSince}`}
          />
        </div>
        {card.confidence != null ? (
          <Tooltip content={CONF_TIP[card.confidence] || `Confidence ${card.confidence}`} focusTrigger="always">
            <span className="jz-detail-conf" tabIndex={0}>
              <Badge variant="neutral" label={`Confidence ${String(card.confidence)}`} />
            </span>
          </Tooltip>
        ) : null}
      </header>

      <div className="jz-detail-grid">
        <section className="jz-detail-section">
          <h4 className="jz-detail-label">What you felt</h4>
          <p>{card.felt || raw.headline || '—'}</p>
        </section>
        <section className="jz-detail-section">
          <h4 className="jz-detail-label">When</h4>
          <ul className="jz-detail-facts">
            <li><span className="jz-muted">Duration</span> <span>{dur != null ? `${dur} s` : '—'}</span></li>
            <li><span className="jz-muted">Chunks</span> <span>{card.chunks ?? '—'}</span></li>
            <li><span className="jz-muted">Peak</span> <span>{worstPeakText(card, raw)}</span></li>
          </ul>
        </section>
        <section className="jz-detail-section">
          <h4 className="jz-detail-label">How bad</h4>
          <ul className="jz-detail-facts">
            <li><span className="jz-muted">Worst</span> <span>{worstPeakText(card, raw)}</span></li>
            <li><span className="jz-muted">Latest</span> <span>{latestText}</span></li>
            <li><span className="jz-muted">Top thread</span> <span>{topThread}</span></li>
          </ul>
        </section>
        <section className="jz-detail-section">
          <h4 className="jz-detail-label">Why together</h4>
          {chain.length ? (
            <ol className="jz-detail-together">
              {chain.map((rid) => {
                const row = relatedRow(rid, incidents);
                return (
                  <li key={rid}>
                    <button
                      type="button"
                      className="jz-detail-link"
                      aria-current={rid === id ? 'true' : undefined}
                      onClick={() => onSelect?.(rid)}
                    >
                      <span>{row.title}</span>
                      <span className="jz-muted">{row.time}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className="jz-muted">Nothing else happened in this window.</p>
          )}
          {card.together?.groupsLine ? <p className="jz-muted jz-small">Also off normal: {card.together.groupsLine}</p> : null}
        </section>
        <section className="jz-detail-section jz-detail-section--where">
          <h4 className="jz-detail-label">Where in code</h4>
          <div className="jz-detail-where-strip">
            <code className="jz-frame-name">{frame || '—'}</code>
            {share != null ? <span className="jz-num jz-frame-share">{share}%</span> : null}
            <button
              type="button"
              className="jz-detail-flame-link"
              aria-haspopup="dialog"
              onClick={() => setEvidenceOpen(true)}
            >
              Stack frames and flame graph
            </button>
          </div>
        </section>
        {card.todo?.length ? (
          <section className="jz-detail-section jz-detail-section--todo">
            <h4 className="jz-detail-label">What to do</h4>
            <ol className="jz-detail-todo">
              {card.todo.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </section>
        ) : null}
      </div>

      {questions.length ? (
        <section className="jz-detail-starters">
          <h4 className="jz-detail-label">Starter questions</h4>
          <ul className="jz-qs jz-qs--grid">
            {questions.map((q) => (
              <li key={q}>
                <Button variant="ghost" onClick={() => { askKusma({ card, text: q, send: true }); setChatOpen(true); }}>
                  <SparkleIcon style={{ width: 14, height: 14 }} aria-hidden="true" />
                  <span>{q}</span>
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <footer className="jz-detail-actions">
        <Button variant="primary" label="Ask KUSMA" onClick={() => { askKusma({ card, send: false }); setChatOpen(true); }} />
        <Button variant="secondary" label="Show on chart" onClick={() => document.getElementById(`sub-${card.group}`)?.scrollIntoView({ behavior: 'smooth' })} />
      </footer>

      <EvidenceDialog
        open={evidenceOpen}
        onOpenChange={setEvidenceOpen}
        incident={card}
      />
    </article>
  );
}