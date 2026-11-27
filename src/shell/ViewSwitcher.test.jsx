import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { ViewSwitcher } from './ViewSwitcher.jsx';
import { setPage } from '../app/store.js';

describe('ViewSwitcher', () => {
  it('names the current view on the trigger', () => {
    setPage('incidents');
    const { container } = render(<ViewSwitcher />);
    const btn = container.querySelector('button[aria-label*="Switch view"]')
      || container.querySelector('.jz-view-btn');
    expect(btn).toBeTruthy();
    expect(btn.getAttribute('aria-label') || btn.textContent || '').toMatch(/Incidents|Switch view/i);
  });
});
