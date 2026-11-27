import { useMemo, useState } from 'react';
import { Popover } from '@astryxdesign/core/Popover';
import { TextInput } from '@astryxdesign/core/TextInput';
import { StatusDot } from '@astryxdesign/core/StatusDot';
import { flatJvms, startClock } from '../app/core.js';
import { selectJvm, useStore } from '../app/store.js';
import { ChevIcon, PodIcon } from '../ui/icons.jsx';

function nameFor(j) {
  if (!j) return 'No workload selected';
  return `Workload ${j.ns}, ${j.workload}, pod ${j.pod}, container ${j.container}, JVM started ${startClock(j.start)} UTC, JDK ${j.jdk}. Select workload`;
}

export function WorkloadPicker({ mobile = false }) {
  const s = useStore();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const j = s.selected;
  const rows = useMemo(() => {
    const all = flatJvms();
    const needle = q.trim().toLowerCase();
    if (!needle) return all;
    return all.filter((x) => `${x.ns} ${x.workload} ${x.pod} ${x.container}`.toLowerCase().includes(needle));
  }, [s.workloads, q]);

  let empty = null;
  if (s.workloads == null) empty = 'Connecting…';
  else if (!s.workloads.length) empty = 'No JVMs yet';

  const body = (
    <div className="jz-wl-pop" style={{ width: 420, maxWidth: '90vw' }}>
      <TextInput
        label="Search workloads"
        value={q}
        onChange={(value) => setQ(value)}
        hasAutoFocus
      />
      <ul className="jz-wl-list" role="listbox" aria-label="Workloads">
        {rows.map((row) => (
          <li key={`${row.ns}/${row.pod}/${row.container}/${row.start}`}>
            <button
              type="button"
              role="option"
              className="jz-wl-row"
              onClick={() => { selectJvm(row); setOpen(false); }}
            >
              {row.ns} / {row.workload} / {row.pod}
            </button>
          </li>
        ))}
        {!rows.length ? <li className="jz-muted">No matches</li> : null}
      </ul>
    </div>
  );

  return (
    <div className={`tb-card glass ident-card ${mobile ? 'jz-mobile-ident' : ''}`}>
      <Popover
        isOpen={open}
        onOpenChange={setOpen}
        presentation="adaptive"
        placement="below"
        alignment="start"
        width={420}
        content={body}
      >
        {(triggerProps) => (
          <button
            type="button"
            className={`jz-ident-btn ${mobile ? 'jz-ident-btn--mobile' : ''}`}
            aria-label={empty || nameFor(j)}
            {...triggerProps}
          >
            <div className="jz-ident-left">
              <div className="jz-ident-crumb">
                <PodIcon style={{ width: 14, height: 14 }} />
                {j ? <span>{j.ns} › {j.workload} › {j.container}</span> : <span>{empty || 'No workload selected'}</span>}
                <span className="jz-ident-chev"><ChevIcon style={{ width: 12, height: 12 }} /></span>
              </div>
              {j ? (
                <div className="jz-ident-title">
                  <StatusDot variant={j.st === 'live' ? 'success' : j.st === 'stale' ? 'warning' : 'neutral'} label={j.st} />
                  <span className="jz-num jz-ident-start">{startClock(j.start)}Z</span>
                  {j.profile ? <span className="jz-tag">{j.profile}</span> : null}
                  <span className="jz-tag jz-ident-gc">
                    {s.info?.gc?.old || s.info?.gc?.young || s.info?.gc || 'GC'} · JDK {j.jdk}
                  </span>
                </div>
              ) : null}
            </div>
            {j && !mobile ? (
              <div className="jz-ident-fields">
                <div className="jz-ident-field jz-ident-field--wide">
                  <span className="jz-ident-field-label">Namespace</span>
                  <span className="jz-num" title={j.ns}>{j.ns}</span>
                </div>
                <div className="jz-ident-field">
                  <span className="jz-ident-field-label">Pod</span>
                  <span className="jz-num" title={j.pod}>{j.pod}</span>
                </div>
                <div className="jz-ident-field jz-ident-field--wide">
                  <span className="jz-ident-field-label">Container</span>
                  <span className="jz-num" title={j.container}>{j.container}</span>
                </div>
                <div className="jz-ident-field">
                  <span className="jz-ident-field-label">JVM · started</span>
                  <span className="jz-num">{new Date(j.start).toISOString().slice(11, 19)}Z · JDK {j.jdk}</span>
                </div>
              </div>
            ) : null}
          </button>
        )}
      </Popover>
    </div>
  );
}
