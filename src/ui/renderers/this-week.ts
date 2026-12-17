import type { DashboardModel } from '@/domain/models';
import { STAGES, stageIndex } from '@/domain/stages';
import type { Translator } from '@/i18n/translator';

import { renderWindowTitlebar } from './window-frame';

const VISIBLE_LIMIT = 8;

export function renderThisWeek(
  parent: HTMLElement,
  model: DashboardModel,
  openPath: (path: string) => Promise<void>,
  t: Translator,
): void {
  const section = parent.createEl('section', {
    cls: 'curiosity-section curiosity-this-week',
  });
  renderWindowTitlebar(section, t.t('thisWeek.title'));

  const topics = model.thisWeek;
  const today = new Date();
  const offset = (today.getDay() + 6) % 7;
  let selected: string | null = null;
  const filters = new Map<string, HTMLButtonElement>();
  const week = section.createDiv({ cls: 'studio-week' });
  const weekday = new Intl.DateTimeFormat(t.locale, { weekday: 'narrow' });
  for (let i = 0; i < 7; i++) {
    const day = new Date(today);
    day.setDate(today.getDate() - offset + i);
    const iso = [day.getFullYear(), day.getMonth() + 1, day.getDate()]
      .map(n => String(n).padStart(2, '0')).join('-');
    const due = topics.filter(topic => topic.dueDate === iso);
    const button = week.createEl('button', {
      type: 'button',
      attr: {
        'aria-label': day.toLocaleDateString(t.locale, { dateStyle: 'full' }),
        'aria-pressed': 'false',
      },
    });
    button.disabled = !due.length;
    if (due.length) {
      filters.set(iso, button);
      button.addEventListener('click', () => {
        selected = selected === iso ? null : iso;
        for (const [key, control] of filters) control.setAttr('aria-pressed', String(key === selected));
        update();
      });
    }
    const cell = button.createEl('time', { attr: { datetime: iso } });
    if (i === offset) cell.setAttr('aria-current', 'date');
    if (due.length) cell.addClass('has-deadline');
    cell.createSpan({ text: weekday.format(day) });
    cell.createEl('strong', { text: String(day.getDate()) });
  }
  if (topics.length === 0) {
    section.createEl('p', { text: t.t('thisWeek.empty') });
    if (model.focus.kind !== 'none') renderProgressSummary(section, model, t);
    return;
  }

  const agenda = section.createDiv({ cls: 'studio-agenda', attr: { 'aria-live': 'polite' } });
  function update(expanded = false): void {
    agenda.empty();
    const rows = selected ? topics.filter(topic => topic.dueDate === selected) : topics;
    const list = agenda.createEl('ul', { cls: 'curiosity-list curiosity-week-list' });
    for (const topic of expanded ? rows : rows.slice(0, VISIBLE_LIMIT)) {
      const item = list.createEl('li');
      const stage = topic.stage === null ? t.t('common.unset') : t.stageLabel(topic.stage);
      const date = topic.dueDate ?? t.t('common.unset');
      const button = item.createEl('button', {
        type: 'button',
        attr: { 'aria-label': `#${topic.issue} · ${topic.title} · ${stage} · ${date}`, title: topic.title },
      });
      button.createSpan({ cls: 'studio-due', text: topic.dueDate?.slice(5).replace('-', '/') ?? date });
      button.createSpan({ cls: 'studio-topic', text: topic.title });
      button.createSpan({ cls: 'curiosity-item-meta', text: stage });
      button.addEventListener('click', () => void openPath(topic.path));
    }
    if (!expanded && rows.length > VISIBLE_LIMIT) {
      const more = agenda.createEl('button', {
        type: 'button', cls: 'curiosity-overflow-count',
        text: t.t('overflow.items', { count: rows.length - VISIBLE_LIMIT }),
      });
      more.addEventListener('click', () => update(true));
    }
  }
  update();
}

function renderProgressSummary(parent: HTMLElement, model: DashboardModel, t: Translator): void {
  const summary = parent.createDiv({ cls: 'curiosity-week-summary' });
  stat(summary, t.t('thisWeek.statStage'), stageProgressText(model, t));
  const total = model.tasks.length;
  const done = model.tasks.filter((task) => task.checked).length;
  stat(summary, t.t('thisWeek.statChecklist'), `${done}/${total}`);
  stat(summary, t.t('thisWeek.statQueue'), t.t('thisWeek.pendingItems', { count: model.queue.length }));
}

function stageProgressText(model: DashboardModel, t: Translator): string {
  if (model.focus.kind === 'ready') {
    const stage = model.focus.topic.stage;
    return `${t.stageLabel(stage)} · ${stageIndex(stage) + 1}/${STAGES.length}`;
  }
  if (model.focus.kind === 'invalid-stage') return t.t('stage.unknown');
  return t.t('common.unset');
}

function stat(parent: HTMLElement, label: string, value: string): void {
  const item = parent.createDiv({ cls: 'curiosity-week-stat' });
  item.createSpan({ cls: 'curiosity-week-stat-label', text: label });
  item.createEl('strong', { cls: 'curiosity-week-stat-value', text: value });
}
