import { useEffect, useState } from 'react';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { Layout, LayoutContent, LayoutFooter } from '@astryxdesign/core/Layout';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Switch } from '@astryxdesign/core/Switch';
import { Button } from '@astryxdesign/core/Button';
import { Banner } from '@astryxdesign/core/Banner';
import { StatusDot } from '@astryxdesign/core/StatusDot';
import {
  SERVICES,
  STATE_LABEL,
  check,
  checkAll,
  getStatus,
  getUrl,
  kusmaBlockers,
  proxyAvailable,
  pushProxyConfig,
  setProxy,
  setUrl,
  useProxy,
} from '../services/config.js';
import { rebuildClient } from '../app/core.js';
import { loadWorkloads, setSettingsOpen, useStore } from '../app/store.js';

function formatCheckedUtc(checkedAt) {
  if (!checkedAt) return null;
  const d = new Date(checkedAt);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.toISOString().slice(11, 19)} UTC`;
}

export function SettingsDialog() {
  const s = useStore();
  const open = !!s.settingsOpen;
  const focusId = s.settingsFocusId;
  const [urls, setUrls] = useState(() => Object.fromEntries(SERVICES.map((x) => [x.id, getUrl(x.id)])));
  const [proxy, setProxyLocal] = useState(() => useProxy());
  const blockers = kusmaBlockers();

  useEffect(() => {
    if (!open) return;
    setUrls(Object.fromEntries(SERVICES.map((x) => [x.id, getUrl(x.id)])));
    setProxyLocal(useProxy());
    if (focusId) {
      queueMicrotask(() => document.getElementById(`svc-${focusId}`)?.focus());
    }
  }, [open, focusId]);

  function close() {
    setSettingsOpen(false);
  }

  async function save() {
    for (const svc of SERVICES) setUrl(svc.id, urls[svc.id] || '');
    if (proxyAvailable()) setProxy(proxy);
    await pushProxyConfig();
    rebuildClient();
    await checkAll();
    await loadWorkloads();
    close();
  }

  return (
    <Dialog
      isOpen={open}
      onOpenChange={(v) => { if (!v) close(); }}
      purpose="form"
      width={640}
      padding={0}
    >
      <Layout
        padding={0}
        header={(
          <DialogHeader
            title="Settings"
            className="jz-settings-header"
            onOpenChange={(v) => { if (!v) close(); }}
          />
        )}
        content={(
          <LayoutContent padding={0} className="jz-settings-body">
            <p className="jz-settings-intro jz-muted">
              Service URLs and health checks for Analyzer, Laya and Jafra Z. KUSMA needs all three reachable before it can answer.
            </p>
            {blockers.length ? (
              <Banner
                status="warning"
                title="KUSMA is blocked"
                description={`Needs: ${blockers.map((b) => b.label || b.id).join(', ')}`}
              />
            ) : null}
            <section className="jz-settings-section" aria-labelledby="jz-svc-health-label">
              <h3 id="jz-svc-health-label" className="jz-settings-label">SERVICE HEALTH</h3>
              {SERVICES.map((svc) => {
                const st = getStatus(svc.id);
                const word = STATE_LABEL[st.state] || st.state;
                const checked = formatCheckedUtc(st.checkedAt);
                return (
                  <div key={svc.id} className="jz-svc-card">
                    <div className="jz-svc-head">
                      <StatusDot variant={st.state === 'healthy' ? 'success' : st.state === 'unhealthy' ? 'error' : 'neutral'} label={word} />
                      <strong>{svc.label}</strong>
                      <span className={`jz-state jz-state-${st.state}`}>{word}</span>
                    </div>
                    <p className="jz-muted jz-small">{svc.what}</p>
                    <p className="jz-muted jz-small">
                      Health: {svc.health}
                      {checked ? ` · checked ${checked}` : ''}
                    </p>
                    {st.error ? <p role="alert" className="jz-err">{st.error}</p> : null}
                    <div className="jz-svc-url">
                      <TextInput
                        id={`svc-${svc.id}`}
                        label={`${svc.label} URL`}
                        value={urls[svc.id] || ''}
                        onChange={(value) => setUrls((u) => ({ ...u, [svc.id]: value }))}
                      />
                      <Button variant="secondary" onClick={() => check(svc.id)}>Test</Button>
                    </div>
                  </div>
                );
              })}
            </section>
            {proxyAvailable() ? (
              <Switch
                value={proxy}
                onChange={setProxyLocal}
                label="Same-origin dev proxy"
                description="Forward analyzer, Laya and Jafra Z through the Vite dev server so CORS is not required."
              />
            ) : null}
          </LayoutContent>
        )}
        footer={(
          <LayoutFooter hasDivider className="jz-settings-footer">
            <Button variant="ghost" onClick={close}>Cancel</Button>
            <Button variant="primary" onClick={save}>Save</Button>
          </LayoutFooter>
        )}
      />
    </Dialog>
  );
}
