import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ChartTable } from './ChartTable.jsx';

describe('ChartTable', () => {
  it('renders rows from series payload', () => {
    render(
      <ChartTable
        series={[{ name: 'heap', latest: 10, min: 1, max: 20, normal: 8 }]}
      />,
    );
    expect(screen.getByText('heap')).toBeTruthy();
    expect(screen.getByText('10')).toBeTruthy();
    expect(screen.getByText('20')).toBeTruthy();
  });
});
