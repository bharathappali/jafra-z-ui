import { describe, expect, it, vi } from 'vitest';
import { buildWorkloadTreeItems, rowKey } from './WorkloadPicker.jsx';

const ROWS = [
  { ns: 'fulfillment', workload: 'worker', pod: 'worker-abc-1', container: 'app', start: '2024-01-01T10:00:00.000Z', jdk: '21' },
  { ns: 'fulfillment', workload: 'worker', pod: 'worker-abc-2', container: 'app', start: '2024-01-02T10:00:00.000Z', jdk: '21' },
  { ns: 'payments', workload: 'api', pod: 'api-1', container: 'api', start: '2024-01-03T10:00:00.000Z', jdk: '17' },
];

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