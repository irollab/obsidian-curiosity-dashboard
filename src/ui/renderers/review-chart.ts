import type { MetricRow } from '@/domain/models';
import type { Translator } from '@/i18n/translator';
import { renderPager } from './pager';

const METRICS = ['views', 'likes', 'favorites', 'comments', 'shares'] as const;
const PAGE_SIZE = 8;

// Compare counts only. Never turn a missing value, a percentage or a numeric prefix into a count.
export function parseMetricValue(raw: string | null): number | null {
  if (!raw) return null;
  const match = /^((?:\d{1,3}(?:[,，]\d{3})+|\d+)(?:\.\d+)?)\s*(亿|万|w|k)?$/i.exec(raw.trim());
  if (!match) return null;
  const unit = match[2]?.toLowerCase();
  const scale = unit === '亿' ? 1e8 : unit === '万' || unit === 'w' ? 1e4 : unit === 'k' ? 1e3 : 1;
  const value = Number(match[1]!.replace(/[,，]/g, '')) * scale;
  return Number.isFinite(value) ? value : null;
}

export function renderReviewChart(parent: HTMLElement, rows: MetricRow[], t: Translator): void {
  const series = METRICS.map(key => {
    const points = rows.flatMap(row => {
      const value = parseMetricValue(row[key]);
      return value === null ? [] : [{ row, value }];
    }).sort((a, b) => b.value - a.value);
    return { key, points };
  }).filter(item => item.points.length);
  if (!series.length) return;

  const panel = parent.createDiv({ cls: 'curiosity-review-chart' });
  panel.createEl('h3', { text: t.t('chart.title') });
  panel.createEl('p', { text: t.t('chart.hint') });
  const tabs = panel.createDiv({ cls: 'curiosity-metric-switch' });
  const bars = panel.createDiv({ cls: 'curiosity-chart-bars', attr: { 'aria-live': 'polite' } });
  const pager = panel.createDiv({ cls: 'curiosity-discover-pager' });
  const buttons = series.map(({ key, points }, index) => {
    const best = points[0]!.row;
    const button = tabs.createEl('button', { type: 'button', cls: 'curiosity-metric-tile' });
    button.createSpan({ text: t.t(`pulse.col.${key}`) });
    button.createEl('strong', { text: best[key]! });
    button.createSpan({ text: best.platform });
    button.addEventListener('click', () => draw(index, 0));
    return button;
  });
  function draw(index: number, page: number): void {
    const { key, points } = series[index]!;
    buttons.forEach((button, i) => button.setAttr('aria-pressed', String(i === index)));
    bars.empty();
    bars.createEl('strong', { text: t.t('chart.coverage', {
      metric: t.t(`pulse.col.${key}`), count: points.length, total: rows.length,
    }) });
    const max = points[0]!.value;
    const start = page * PAGE_SIZE;
    for (const { row, value } of points.slice(start, start + PAGE_SIZE)) {
      const line = bars.createDiv({ cls: 'curiosity-chart-row' });
      const name = line.createDiv();
      name.createSpan({ text: row.platform });
      if (row.collectedAt) name.createEl('small', { text: row.collectedAt });
      const track = line.createDiv({ cls: 'curiosity-chart-track', attr: { 'aria-hidden': 'true' } });
      track.createSpan().style.setProperty('width', `${max ? value / max * 100 : 0}%`);
      line.createEl('strong', { text: row[key]!, attr: { title: String(value) } });
    }
    renderPager(pager, page, Math.ceil(points.length / PAGE_SIZE), points.length, t,
      next => draw(index, next));
  }
  draw(0, 0);
}
