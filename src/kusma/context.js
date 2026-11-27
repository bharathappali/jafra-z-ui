import { buildContext } from '../chat/context.js';
import { state } from '../app/core.js';

export function incidentCardCtx(card) {
  if (!card) return null;
  return {
    type: 'incident',
    id: card.id,
    title: card.title || card.type,
    group: card.group,
    felt: card.felt,
  };
}

export function chartCardCtx(card) {
  if (!card) return null;
  return {
    type: 'chart',
    chart: card.chart || card.id,
    title: card.title,
  };
}

export function contextFor(extra = {}) {
  return buildContext({
    jvm: state.selected,
    range: state.range,
    report: state.report,
    incidents: state.incidents,
    ...extra,
  });
}
