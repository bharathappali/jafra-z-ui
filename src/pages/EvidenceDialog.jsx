import { useEffect, useRef, useState } from 'react';
import { Dialog } from '@astryxdesign/core/Dialog';
import { IconButton } from '@astryxdesign/core/IconButton';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Badge } from '@astryxdesign/core/Badge';
import { api, jvmRef } from '../app/core.js';
import { useStore } from '../app/store.js';
import { renderFlame } from '../flame/flame.js';
import { XIcon } from '../ui/icons.jsx';

export function EvidenceDialog({ open, onOpenChange, incident }) {
  const s = useStore();
  const [tab, setTab] = useState('frames');
  const [frames, setFrames] = useState([]);
  const [flame, setFlame] = useState(null);
  const flameHost = useRef(null);
  const closeRef = useRef(null);

  useEffect(() => {
    if (!open || !incident || !s.selected) return undefined;
    let cancelled = false;
    const ref = jvmRef(s.selected);
    (async () => {
      try {
        const [fr, fl] = await Promise.all([
          api.client.frames?.(ref, { incident: incident.id }).catch(() => api.client.query?.(ref, { kind: 'frames', incident: incident.id }).catch(() => ({ frames: [] }))),
          api.client.flame?.(ref, incident.group || 'cpu').catch(() => null),
        ]);
        if (cancelled) return;
        setFrames(fr?.frames || fr || []);
        setFlame(fl);
      } catch {
        if (!cancelled) setFrames([]);
      }
    })();
    return () => { cancelled = true; };
  }, [open, incident, s.selected]);

  useEffect(() => {
    if (!open) return undefined;
    queueMicrotask(() => closeRef.current?.focus());
    const onKey = (e) => {
      if (e.key !== 'Tab' || !e.currentTarget) return;
      const root = document.querySelector('.jz-evidence-dialog');
      if (!root) return;
      const focusables = [...root.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')]
        .filter((el) => !el.hasAttribute('disabled') && el.tabIndex !== -1);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [open]);

  useEffect(() => {
    if (!open || tab !== 'flame' || !flame || !flameHost.current) return undefined;
    const host = flameHost.current;
    renderFlame(host, flame, { fill: true });
    const ro = new ResizeObserver(() => {
      requestAnimationFrame(() => renderFlame(host, flame, { fill: true }));
    });
    ro.observe(host);
    return () => ro.disconnect();
  }, [open, tab, flame]);

  const title = `Where in code · ${incident?.title || incident?.type || ''}`;

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      variant="fullscreen"
      padding={0}
      aria-labelledby="jz-evidence-title"
      className="jz-evidence-dialog"
    >
      <div className="jz-evidence">
        <header className="jz-evidence-header">
          <h2 id="jz-evidence-title">{title}</h2>
          <p className="jz-muted jz-small">{incident?.group}</p>
          <IconButton ref={closeRef} aria-label="Close" onClick={() => onOpenChange(false)}>
            <XIcon />
          </IconButton>
        </header>
        <SegmentedControl value={tab} onValueChange={setTab} aria-label="Evidence view">
          <SegmentedControlItem value="frames">Frames</SegmentedControlItem>
          <SegmentedControlItem value="flame">Flame</SegmentedControlItem>
        </SegmentedControl>
        <div className="jz-evidence-body">
          {tab === 'frames' ? (
            <ol className="jz-frames">
              {frames.map((f, i) => (
                <li key={i} title={f.frame || f.name}>
                  <span className="jz-frame-name">{f.frame || f.name}</span>
                  <span className="jz-num">{f.pct != null ? `${f.pct}%` : ''}</span>
                  <Badge>{f.kind || f.bucket || 'App'}</Badge>
                </li>
              ))}
            </ol>
          ) : (
            <div className="jz-flame-host" ref={flameHost} />
          )}
        </div>
      </div>
    </Dialog>
  );
}
