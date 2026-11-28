import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { make, NewChatIcon, CubeIcon, CheckIcon, PauseIcon, PlayIcon } from './icons.jsx';

describe('icons', () => {
  it('make renders aria-hidden svg with sprite href', () => {
    const { container } = render(make('search'));
    const svg = container.querySelector('svg');
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(container.querySelector('use').getAttribute('href')).toBe('#i-search');
  });

  it('inline icons render without sprite use', () => {
    const a = render(<NewChatIcon />);
    expect(a.container.querySelector('use')).toBeNull();
    const b = render(<CubeIcon />);
    expect(b.container.querySelector('svg')).toBeTruthy();
    const c = render(<CheckIcon />);
    expect(c.container.querySelector('svg')).toBeTruthy();
    const d = render(<PauseIcon />);
    expect(d.container.querySelector('svg')).toBeTruthy();
    const e = render(<PlayIcon />);
    expect(e.container.querySelector('svg')).toBeTruthy();
  });
});
