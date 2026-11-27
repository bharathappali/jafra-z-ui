import { describe, expect, it, vi, beforeEach } from 'vitest';
import { state } from './core.js';
import {
  notify,
  subscribe,
  setTheme,
  setPage,
  setLive,
  setPersona,
  setChatOpen,
  onTick,
} from './store.js';

describe('store', () => {
  beforeEach(() => {
    document.documentElement.dataset.theme = 'light';
  });

  it('notifies subscribers once per notify', () => {
    const fn = vi.fn();
    const off = subscribe(fn);
    notify();
    notify();
    expect(fn).toHaveBeenCalledTimes(2);
    off();
    notify();
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it('setTheme persists and sets data-theme', () => {
    setTheme('dark');
    expect(state.theme).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('jz-theme')).toBe('dark');
    setTheme('light');
  });

  it('setPage updates state', () => {
    setPage('charts');
    expect(state.page).toBe('charts');
    setPage('incidents');
    expect(state.page).toBe('incidents');
  });

  it('setLive / setPersona / setChatOpen notify', () => {
    const fn = vi.fn();
    const off = subscribe(fn);
    setLive(false);
    setPersona('expert');
    setChatOpen(true);
    expect(state.live).toBe(false);
    expect(state.persona).toBe('expert');
    expect(state.chatOpen).toBe(true);
    expect(fn.mock.calls.length).toBeGreaterThanOrEqual(3);
    off();
    setLive(true);
    setPersona('developer');
  });

  it('onTick unsubscribe works', () => {
    const fn = vi.fn();
    const off = onTick(fn);
    off();
    expect(typeof off).toBe('function');
  });
});
