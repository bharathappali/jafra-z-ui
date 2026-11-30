import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Theme } from '@astryxdesign/core/theme';
import { jafraTheme } from '../theme/generated/jafra.js';
import { state } from '../app/core.js';
import { buildWorkloadTreeItems, focusFirstTreeItem, rowKey, WorkloadPicker } from './WorkloadPicker.jsx';

const ROWS = [
  { ns: 'fulfillment', workload: 'worker', pod: 'worker-abc-1', container: 'app', start: '2024-01-01T10:00:00.000Z', jdk: '21' },
  { ns: 'fulfillment', workload: 'worker', pod: 'worker-abc-2', container: 'app', start: '2024-01-02T10:00:00.000Z', jdk: '21' },
  { ns: 'payments', workload: 'api', pod: 'api-1', container: 'api', start: '2024-01-03T10:00:00.000Z', jdk: '17' },
];

const FLAT = {
  ns: 'fulfillment', pod: 'worker-abc-1', container: 'app', workload: 'worker',
  start: '2024-01-01T10:00:00.000Z', jdk: 21, profile: 'prod', st: 'live',
  last: new Date().toISOString(),
};

const selectJvm = vi.fn();

vi.mock('../app/store.js', async (orig) => {
  const mod = await orig();
  return {
    ...mod,
    selectJvm: (...args) => selectJvm(...args),
    useStore: () => ({
      workloads: [{
        ns: 'fulfillment', pod: 'worker-abc-1', container: 'app', cluster: 'demo',
        jvms: [{ start: '2024-01-01T10:00:00.000Z', jdk: 21, profile: 'prod', first: '2024-01-01T10:00:00.000Z', last: new Date().toISOString() }],
      }],
      selected: FLAT,
      info: { gc: { old: 'G1Old', young: 'G1Young' }, jdk: 21 },
    }),
  };
});

describe('WorkloadPicker tree', () => {
  it('groups rows as ns › workload › pod', () => {
    const items = buildWorkloadTreeItems(ROWS, null, () => {});
    expect(items.map((i) => i.label)).toEqual(['fulfillment', 'payments']);
    expect(items[0].children?.map((w) => w.label)).toEqual(['worker']);
    expect(items[0].children?.[0].children?.map((p) => p.label)).toEqual(['worker-abc-1', 'worker-abc-2']);
  });

  it('marks the selected JVM with a leaf selection', () => {
    const selected = ROWS[0];
    const onPick = vi.fn();
    const items = buildWorkloadTreeItems(ROWS, selected, onPick);
    const pod = items[0].children?.[0].children?.[0];
    expect(pod?.isSelected).toBe(true);
    expect(pod?.startContent).toBeTruthy();
    pod?.onClick?.();
    expect(onPick).toHaveBeenCalledWith(selected);
  });

  it('uses stable row keys', () => {
    expect(rowKey(ROWS[0])).toBe('fulfillment/worker-abc-1/app/2024-01-01T10:00:00.000Z');
  });
});

describe('WorkloadPicker popover', () => {
  beforeEach(() => {
    selectJvm.mockClear();
    state.workloads = [{
      ns: 'fulfillment', pod: 'worker-abc-1', container: 'app', cluster: 'demo',
      jvms: [{ start: '2024-01-01T10:00:00.000Z', jdk: 21, profile: 'prod', first: '2024-01-01T10:00:00.000Z', last: new Date().toISOString() }],
    }];
    state.selected = FLAT;
  });
  afterEach(() => {
    cleanup();
  });

  it('names the popover Workload picker', async () => {
    render(
      <Theme theme={jafraTheme} mode="light">
        <WorkloadPicker />
      </Theme>,
    );
    fireEvent.click(screen.getByRole('button', { name: /workload fulfillment/i }));
    await waitFor(() => {
      expect(screen.getByRole('dialog', { name: 'Workload picker' })).toBeTruthy();
    });
  });

  it('ArrowDown from search focuses the first treeitem', async () => {
    render(
      <Theme theme={jafraTheme} mode="light">
        <WorkloadPicker />
      </Theme>,
    );
    fireEvent.click(screen.getByRole('button', { name: /workload fulfillment/i }));
    const search = await screen.findByLabelText('Search workloads');
    search.focus();
    fireEvent.keyDown(search, { key: 'ArrowDown' });
    await waitFor(() => {
      const item = document.activeElement;
      expect(item?.getAttribute('role')).toBe('treeitem');
    });
  });

  it('selecting a pod closes the popover and returns focus to the trigger', async () => {
    render(
      <Theme theme={jafraTheme} mode="light">
        <WorkloadPicker />
      </Theme>,
    );
    const trigger = screen.getByRole('button', { name: /workload fulfillment/i });
    fireEvent.click(trigger);
    await screen.findByRole('dialog', { name: 'Workload picker' });
    const leaf = screen.getAllByRole('treeitem').find((el) => (
      (el.textContent || '').includes('worker-abc-1') && !el.querySelector('[role="treeitem"]')
    ));
    expect(leaf).toBeTruthy();
    const rowBtn = leaf.querySelector('button') || leaf;
    fireEvent.click(rowBtn);
    await waitFor(() => {
      expect(selectJvm).toHaveBeenCalled();
    });
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Workload picker' })).toBeNull();
      expect(document.activeElement).toBe(trigger);
    });
  });

  it('focusFirstTreeItem focuses the first treeitem node', () => {
    const root = document.createElement('div');
    const item = document.createElement('div');
    item.setAttribute('role', 'treeitem');
    item.tabIndex = 0;
    root.appendChild(item);
    document.body.appendChild(root);
    expect(focusFirstTreeItem(root)).toBe(item);
    expect(document.activeElement).toBe(item);
    root.remove();
  });
});
