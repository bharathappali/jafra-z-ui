import { beforeAll, afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Theme } from '@astryxdesign/core/theme';
import { jafraTheme } from '../theme/generated/jafra.js';

const setSettingsOpen = vi.fn();

vi.mock('../services/config.js', async (orig) => {
  const mod = await orig();
  return {
    ...mod,
    getUrl: () => 'http://localhost:8080',
    getStatus: () => ({ state: 'healthy', checkedAt: Date.parse('2024-06-01T14:05:06.000Z') }),
    kusmaBlockers: () => [],
    useProxy: () => false,
    proxyAvailable: () => false,
    check: vi.fn(),
    checkAll: vi.fn(),
    pushProxyConfig: vi.fn(),
    setUrl: vi.fn(),
    setProxy: vi.fn(),
  };
});

vi.mock('../app/store.js', async (orig) => {
  const mod = await orig();
  return {
    ...mod,
    useStore: () => ({
      settingsOpen: true,
      settingsFocusId: null,
    }),
    setSettingsOpen: (...args) => setSettingsOpen(...args),
    loadWorkloads: vi.fn(),
  };
});

vi.mock('../app/core.js', async (orig) => {
  const mod = await orig();
  return { ...mod, rebuildClient: vi.fn() };
});

describe('SettingsDialog', () => {
  beforeAll(() => {
    if (typeof HTMLDialogElement !== 'undefined' && !HTMLDialogElement.prototype.showModal) {
      HTMLDialogElement.prototype.showModal = function showModal() {
        this.open = true;
      };
      HTMLDialogElement.prototype.close = function close() {
        this.open = false;
      };
    }
  });

  afterEach(() => {
    cleanup();
    setSettingsOpen.mockClear();
  });

  it('shows the service health section, intro, and UTC check time', async () => {
    const { SettingsDialog } = await import('./SettingsDialog.jsx');
    render(
      <Theme theme={jafraTheme} mode="light">
        <SettingsDialog />
      </Theme>,
    );
    expect(screen.getByRole('dialog', { name: 'Settings' })).toBeTruthy();
    expect(screen.getByText(/Service URLs and health/i)).toBeTruthy();
    expect(screen.getByText('SERVICE HEALTH')).toBeTruthy();
    expect(screen.getAllByText(/checked 14:05:06 UTC/).length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'Save' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeTruthy();
  });

  it('close button closes the dialog via onOpenChange', async () => {
    const { SettingsDialog } = await import('./SettingsDialog.jsx');
    render(
      <Theme theme={jafraTheme} mode="light">
        <SettingsDialog />
      </Theme>,
    );
    const closeBtn = screen.getByRole('button', { name: /close/i });
    fireEvent.click(closeBtn);
    await waitFor(() => {
      expect(setSettingsOpen).toHaveBeenCalledWith(false);
    });
  });
});
