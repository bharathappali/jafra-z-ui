import { useMemo, useRef, useState } from 'react';
import { Popover } from '@astryxdesign/core/Popover';
import { TextInput } from '@astryxdesign/core/TextInput';
import { StatusDot } from '@astryxdesign/core/StatusDot';
import { TreeList } from '@astryxdesign/core/TreeList';
import { flatJvms, startClock } from '../app/core.js';
import { selectJvm, useStore } from '../app/store.js';
import { CheckIcon, ChevIcon, PodIcon } from '../ui/icons.jsx';

function nameFor(j) {
  if (!j) return 'No workload selected';
  return `Workload ${j.ns}, ${j.workload}, pod ${j.pod}, container ${j.container}, JVM started ${startClock(j.start)} UTC, JDK ${j.jdk}. Select workload`;
}

export function rowKey(row) {
  return `${row.ns}/${row.pod}/${row.container}/${row.start}`;
}

function isSelectedRow(row, j) {
  return !!j && rowKey(row) === rowKey(j);
}

/** Group flat JVM rows into ns › workload › pod (optional container leaves). */
export function buildWorkloadTreeItems(rows, selected, onPick) {
  const nsMap = new Map();
  for (const row of rows) {
    if (!nsMap.has(row.ns)) nsMap.set(row.ns, new Map());
    const wlMap = nsMap.get(row.ns);
    if (!wlMap.has(row.workload)) wlMap.set(row.workload, new Map());
    const podMap = wlMap.get(row.workload);
    if (!podMap.has(row.pod)) podMap.set(row.pod, []);
    podMap.get(row.pod).push(row);
  }

  const leaf = (row) => {
    const picked = isSelectedRow(row, selected);
    return {
      id: rowKey(row),
      label: `${row.container} · ${startClock(row.start)}`,
      description: row.jdk ? `JDK ${row.jdk}` : undefined,
      isSelected: picked,
      isExpanded: true,
      startContent: picked ? <CheckIcon style={{ width: 14, height: 14 }} /> : null,
      onClick: () => onPick(row),
    };
  };

  const items = [];
  for (const [ns, wlMap] of [...nsMap.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    const workloadItems = [];
    for (const [workload, podMap] of [...wlMap.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
      const podItems = [];
      for (const [pod, jvms] of [...podMap.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
        if (jvms.length === 1) {
          const row = jvms[0];
          const picked = isSelectedRow(row, selected);
          podItems.push({
            id: `${ns}/${workload}/${pod}`,
            label: pod,
            isSelected: picked,
            isExpanded: true,
            startContent: picked ? <CheckIcon style={{ width: 14, height: 14 }} /> : null,
            onClick: () => onPick(row),
          });
        } else {
          podItems.push({
            id: `${ns}/${workload}/${pod}`,
            label: pod,
            isExpanded: true,
            children: jvms.map(leaf),
          });
        }
      }
      workloadItems.push({
        id: `${ns}/${workload}`,
        label: workload,
        isExpanded: true,
        children: podItems,
      });
    }
    items.push({
      id: ns,
      label: ns,
      isExpanded: true,
      children: workloadItems,
    });
  }
  return items;
}

export function focusFirstTreeItem(root) {
  const item = root?.querySelector?.('[role="treeitem"]');
  item?.focus?.();
  return item || null;
}

export function WorkloadPicker({ mobile = false }) {
  const s = useStore();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const popRef = useRef(null);
  const triggerRef = useRef(null);
  const j = s.selected;
  const rows = useMemo(() => {
    const all = flatJvms();
    const needle = q.trim().toLowerCase();
    if (!needle) return all;
    return all.filter((x) => `${x.ns} ${x.workload} ${x.pod} ${x.container}`.toLowerCase().includes(needle));
  }, [s.workloads, q]);

  const needle = q.trim();

  function pickRow(row) {
    selectJvm(row);
    setOpen(false);
    queueMicrotask(() => triggerRef.current?.focus());
  }

  const treeItems = buildWorkloadTreeItems(rows, j, pickRow);

  let empty = null;
  if (s.workloads == null) empty = 'Connecting…';
  else if (!s.workloads.length) empty = 'No JVMs yet';

  function onSearchKeyDown(e) {
    if (e.key !== 'ArrowDown') return;
    e.preventDefault();
    focusFirstTreeItem(popRef.current);
  }

  const body = (
    <div className="jz-wl-pop" ref={popRef} style={{ width: 420, maxWidth: '90vw' }}>
      <div className="jz-wl-search" onKeyDown={onSearchKeyDown}>
        <TextInput
          label="Search workloads"
          value={q}
          onChange={(value) => setQ(value)}
          hasAutoFocus
        />
      </div>
      {needle ? (
        <p className="jz-wl-match">
          {rows.length} match{rows.length === 1 ? '' : 'es'}
        </p>
      ) : null}
      {rows.length ? (
        <TreeList
          className="jz-wl-tree"
          variant="noGuides"
          density="compact"
          aria-label="Workloads"
          items={treeItems}
        />
      ) : (
        <p className="jz-muted jz-wl-empty">No matches</p>
      )}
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
        label="Workload picker"
        content={body}
      >
        {(triggerProps) => (
          <button
            type="button"
            className={`jz-ident-btn ${mobile ? 'jz-ident-btn--mobile' : ''}`}
            aria-label={empty || nameFor(j)}
            {...triggerProps}
            ref={(node) => {
              triggerRef.current = node;
              const r = triggerProps.ref;
              if (typeof r === 'function') r(node);
              else if (r) r.current = node;
            }}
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
