/** React subscription bridge over v43 `state` in core.js. */
import { useSyncExternalStore } from 'react';
import { api, flatJvms, jvmKey, jvmRef, qs, rangeQ, state } from './core.js';
import { openStream } from '../api/stream.js';
import {
  baseFor,
  checkAll,
  getStatus,
  onStatus,
  pushProxyConfig,
  startPolling,
} from '../services/config.js';

let version = 0;
const listeners = new Set();
const tickListeners = new Set();

export function notify() {
  version += 1;
  listeners.forEach((fn) => fn());
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getVersion() {
  return version;
}

export function useStore() {
  // Read the snapshot so the subscription cannot be treated as unused.
  const _v = useSyncExternalStore(subscribe, getVersion, getVersion);
  void _v;
  return state;
}

export function onTick(fn) {
  tickListeners.add(fn);
  return () => tickListeners.delete(fn);
}

function fireTicks() {
  tickListeners.forEach((fn) => {
    try { fn(); } catch { /* panel errors stay local */ }
  });
}

function applyThemeDom() {
  document.documentElement.dataset.theme = state.theme;
  document.documentElement.dataset.astryxMode = state.theme;
}

export function setLive(v) {
  state.live = !!v;
  if (state.live && state.pending) refreshLive();
  notify();
}

export function setTheme(mode) {
  state.theme = mode === 'dark' ? 'dark' : 'light';
  localStorage.setItem('jz-theme', state.theme);
  applyThemeDom();
  notify();
}

export function setPage(page) {
  state.page = page === 'charts' ? 'charts' : 'incidents';
  const u = new URL(location.href);
  u.searchParams.set('page', state.page);
  history.replaceState(null, '', u);
  notify();
}

export function setPersona(p) {
  state.persona = p === 'expert' ? 'expert' : 'developer';
  localStorage.setItem('jz.persona', state.persona);
  notify();
}

export function setChatOpen(open) {
  state.chatOpen = !!open;
  notify();
}

export function setSettingsOpen(open, focusId = null) {
  state.settingsOpen = !!open;
  state.settingsFocusId = focusId;
  notify();
}

let STREAM = null;
let refreshTimer = null;
let liveBusy = false;
let liveAgain = false;
let wlSeq = 0;
let jvmSeq = 0;
let wlBusy = false;

export function closeStream() {
  if (STREAM) { STREAM.close(); STREAM = null; }
}

function writeJvmUrl(j) {
  const u = new URL(location.href);
  u.searchParams.set('jvm', `${j.ns}/${j.pod}/${j.container}`);
  u.searchParams.set('start', String(j.startMs));
  if (j.cluster) u.searchParams.set('cluster', j.cluster);
  history.replaceState(null, '', u);
}

function pickFromUrl(all) {
  const spec = qs.get('jvm');
  if (spec) {
    const [ns, pod, container] = spec.split('/');
    const start = qs.get('start');
    const hit = all.find((j) => j.ns === ns && j.pod === pod && j.container === container
      && (!start || String(j.startMs) === start || j.start === start));
    if (hit) return hit;
  }
  return all.find((j) => j.st === 'live') || all[0] || null;
}

export async function loadWorkloads() {
  const seq = ++wlSeq;
  state.wlError = null;
  if (getStatus('analyzer').state !== 'healthy') {
    state.workloads = getStatus('analyzer').state === 'unset' ? [] : null;
    closeStream();
    notify();
    return;
  }
  wlBusy = true;
  state.workloads = null;
  notify();
  try {
    const w = await api.client.workloads();
    if (seq !== wlSeq) return;
    state.workloads = Array.isArray(w) ? w : [];
  } catch (e) {
    if (seq !== wlSeq) return;
    state.workloads = [];
    state.wlError = e.message;
  } finally {
    if (seq === wlSeq) wlBusy = false;
  }
  if (seq !== wlSeq) return;
  const all = flatJvms();
  const keep = state.selected && all.find((j) => jvmKey(j) === jvmKey(state.selected));
  const pick = keep || pickFromUrl(all);
  if (pick && (!state.selected || jvmKey(pick) !== jvmKey(state.selected) || !state.report)) {
    await selectJvm(pick);
    return;
  }
  if (!pick) { state.selected = null; closeStream(); }
  notify();
}

export function selectJvm(j) {
  state.selected = j;
  state.report = null;
  state.timeline = null;
  state.incidents = [];
  state.chartList = [];
  state.starters = null;
  state.info = null;
  state.loadError = null;
  writeJvmUrl(j);
  notify();
  return loadJvm();
}

export async function loadJvm() {
  const j = state.selected;
  if (!j) return;
  const seq = ++jvmSeq;
  const ref = jvmRef(j);
  const c = api.client;
  state.loadError = null;
  try {
    const [report, timeline, incs, charts, info, starters] = await Promise.all([
      c.report(ref, rangeQ()),
      c.timeline(ref, rangeQ()),
      c.incidents(ref, rangeQ()),
      c.charts(ref),
      c.jvmInfo(ref).catch(() => null),
      c.starters(ref).catch(() => null),
    ]);
    if (seq !== jvmSeq) return;
    Object.assign(state, {
      report,
      timeline,
      incidents: incs.incidents || [],
      chartList: charts.charts || [],
      info,
      starters: starters && (starters.developer || starters.expert) ? starters : null,
    });
  } catch (e) {
    if (seq !== jvmSeq) return;
    state.loadError = e;
  }
  notify();
  openJvmStream();
}

export function openJvmStream() {
  closeStream();
  const j = state.selected;
  if (!j || getStatus('analyzer').state !== 'healthy') return;
  STREAM = openStream(baseFor('analyzer'), jvmRef(j), {
    onWindow: () => {
      if (!state.live) { state.pending = true; notify(); return; }
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(refreshLive, 250);
    },
  });
}

export async function refreshLive() {
  if (liveBusy) { liveAgain = true; return; }
  const j = state.selected;
  if (!j) return;
  const ref = jvmRef(j);
  const c = api.client;
  const seq = jvmSeq;
  liveBusy = true;
  try {
    const [report, timeline, incs] = await Promise.all([
      c.report(ref, rangeQ()),
      c.timeline(ref, rangeQ()),
      c.incidents(ref, rangeQ()),
    ]);
    if (seq !== jvmSeq) return;
    Object.assign(state, {
      report,
      timeline,
      incidents: incs.incidents || [],
      lastWindow: Date.now(),
      pending: false,
    });
    notify();
    fireTicks();
  } catch { /* keep last good */ } finally {
    liveBusy = false;
    if (liveAgain) {
      liveAgain = false;
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(refreshLive, 250);
    }
  }
}

let booted = false;
export async function boot() {
  if (booted) return;
  booted = true;

  if (qs.get('settings') === '1') state.settingsOpen = true;
  if (qs.get('chat') === '0') state.chatOpen = false;
  else if (qs.get('chat') === '1') state.chatOpen = true;
  else if (typeof window !== 'undefined' && window.innerWidth < 1180) state.chatOpen = false;

  applyThemeDom();
  // Only react to Analyzer health — Laya/Jafra Z emits used to re-enter loadWorkloads
  // while workloads was still null mid-fetch and cancel the in-flight load (stuck "Connecting…").
  onStatus((id) => {
    notify();
    if (
      id === 'analyzer'
      && getStatus('analyzer').state === 'healthy'
      && state.workloads == null
      && !wlBusy
    ) {
      loadWorkloads();
    }
  });
  await pushProxyConfig();
  await checkAll();
  startPolling(15000);
  if (getStatus('analyzer').state === 'healthy' && (state.workloads == null || !state.report)) {
    await loadWorkloads();
  }
  notify();
}
